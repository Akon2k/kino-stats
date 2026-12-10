@echo off
chcp 65001 >nul
title Kino Stats - Actualizar datos
cd /d "%~dp0"

echo ============================================
echo   Kino Stats - Actualizar historial
echo ============================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] No se encontro Python en el sistema.
    echo Instala Python 3 desde https://www.python.org/downloads/
    echo y marca la opcion "Add Python to PATH".
    echo.
    pause
    exit /b 1
)

rem Si hay repositorio, sincroniza antes de trabajar
if exist ".git" (
    git pull --rebase --quiet 2>nul
)

echo Descargando sorteos desde api.kinohistorico.cl ...
echo.
python scripts\fetch_data.py
echo.

if errorlevel 1 (
    echo [ERROR] No se pudo actualizar. Revisa tu conexion a internet
    echo y vuelve a intentarlo. Los datos anteriores se mantienen.
    goto :fin
)

echo [OK] Datos actualizados localmente.

if not exist ".git" goto :local

where git >nul 2>&1
if errorlevel 1 goto :local

git diff --quiet -- data\draws.js
if not errorlevel 1 (
    echo Sin sorteos nuevos: el sitio ya esta al dia.
    goto :local
)

echo Publicando cambios en kamus.site ...
git add data\draws.js
git commit -m "chore(data): actualizar sorteos (local)" >nul
git push
if errorlevel 1 (
    echo [AVISO] No se pudo subir a GitHub. El cambio queda solo en este PC.
    echo Revisa tu conexion o credenciales de git y vuelve a intentar.
) else (
    echo [OK] Subido. Cloudflare Pages lo desplegara en ~1 minuto.
)

:local
echo Abre index.html para ver los datos actualizados.

:fin
echo.
pause
