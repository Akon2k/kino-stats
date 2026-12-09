@echo off
chcp 65001 >nul
title Kino Estadisticas - Actualizar datos
cd /d "%~dp0"

echo ============================================
echo   Kino Estadisticas - Actualizar historial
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

echo Descargando sorteos desde api.kinohistorico.cl ...
echo.
python scripts\fetch_data.py
echo.

if errorlevel 1 (
    echo [ERROR] No se pudo actualizar. Revisa tu conexion a internet
    echo y vuelve a intentarlo. Los datos anteriores se mantienen.
) else (
    echo [OK] Datos actualizados. Abre index.html para verlos.
)

echo.
pause
