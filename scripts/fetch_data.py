# -*- coding: utf-8 -*-
"""
Descarga el historial completo de sorteos de Kino (Chile) desde la API
publica https://api.kinohistorico.cl y lo guarda en data/draws.js

Se usa un archivo .js (window.KINO_DATA) en vez de .json para que el sitio
funcione con doble clic en index.html bajo protocolo file:// (Chrome bloquea
fetch de archivos JSON locales).

Uso:
    python scripts/fetch_data.py

Requiere: Python 3.8+ (solo libreria estandar).
"""

import json
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

API_BASE = "https://api.kinohistorico.cl"
PAGE_SIZE = 50          # maximo permitido por la API (100 -> 400)
MAX_RETRIES = 5
RETRY_DELAY = 2.0       # segundos entre reintentos
MIN_DRAWS = 2000        # piso de sanidad para no commitear una descarga truncada

ROOT = Path(__file__).resolve().parent.parent
OUT_FILE = ROOT / "data" / "draws.js"


def fetch_json(url: str, retries: int = MAX_RETRIES):
    """GET con reintentos y espera progresiva."""
    last_err = None
    for attempt in range(1, retries + 1):
        try:
            req = urllib.request.Request(
                url,
                headers={"User-Agent": "kino-estadisticas/1.0 (uso local)"},
            )
            with urllib.request.urlopen(req, timeout=30) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, ValueError) as e:
            last_err = e
            if attempt < retries:
                wait = RETRY_DELAY * attempt
                print(f"  ! intento {attempt} fallo ({e}); reintento en {wait:.0f}s")
                time.sleep(wait)
    raise RuntimeError(f"No se pudo obtener {url}: {last_err}")


def fetch_all_draws():
    """Pagina la API y devuelve la lista completa de sorteos (ascendente)."""
    first = fetch_json(f"{API_BASE}/draws?page=1&limit={PAGE_SIZE}")
    total = first["meta"]["total"]
    pages = first["meta"]["total_pages"]
    print(f"Sorteos en la API: {total} ({pages} paginas)")

    draws = list(first["data"])
    for page in range(2, pages + 1):
        payload = fetch_json(f"{API_BASE}/draws?page={page}&limit={PAGE_SIZE}")
        draws.extend(payload["data"])
        done = len(draws)
        print(f"  pagina {page}/{pages}  ({done}/{total})", end="\r")
        time.sleep(0.15)  # cortesia para el servidor

    print()
    # La API devuelve los mas recientes primero: ordenamos ascendente.
    draws.sort(key=lambda d: d["draw_number"])

    # Validacion basica
    nums = [d["draw_number"] for d in draws]
    if len(nums) != total:
        print(f"AVISO: se recibieron {len(nums)} sorteos, la API indica {total}")
    if len(set(nums)) != len(nums):
        print("AVISO: hay numeros de sorteo duplicados")

    return draws


def compact(draws):
    """
    Formato compacto por sorteo:
      {n: numero, d: 'AAAA-MM-DD', g: {CODIGO: {w: ganadores, x: [14 numeros]}}}
    """
    out = []
    for d in draws:
        games = {}
        for g in d.get("games", []):
            code = g.get("game_code", "?")
            games[code] = {
                "w": g.get("winners_count", 0),
                "x": g.get("numbers", []),
            }
        out.append({"n": d["draw_number"], "d": d["draw_date"], "g": games})
    return out


def data_line(data):
    return "window.KINO_DATA = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";"


def old_data_line():
    """Linea de datos del archivo actual, para detectar un no-op real."""
    if not OUT_FILE.exists():
        return None
    for line in OUT_FILE.read_text(encoding="utf-8").splitlines():
        if line.startswith("window.KINO_DATA = "):
            return line
    return None


def previous_last_draw():
    """Ultimo sorteo ya guardado, para detectar retrocesos de la API."""
    if not OUT_FILE.exists():
        return None
    text = OUT_FILE.read_text(encoding="utf-8")
    m = re.search(r'"last_draw"\s*:\s*(\d+)', text)
    return int(m.group(1)) if m else None


def validate(draws):
    """
    Sanidad antes de escribir: evita commitear datos truncados o corruptos
    (el workflow nocturno falla visiblemente en vez de publicar basura).
    """
    problems = []
    if len(draws) < MIN_DRAWS:
        problems.append(f"muy pocos sorteos: {len(draws)}")

    seen = set()
    prev = None
    for d in draws:
        n = d.get("draw_number")
        if n is None or n in seen:
            problems.append(f"sorteo duplicado o sin numero: {n}")
            break
        seen.add(n)
        if prev is not None and n <= prev:
            problems.append(f"orden roto en #{n}")
            break
        prev = n

        kino = next((g for g in d.get("games", []) if g.get("game_code") == "KINO"), None)
        if kino is None:
            problems.append(f"#{n} sin resultado KINO")
            break
        nums = kino.get("numbers") or []
        if len(nums) != 14 or len(set(nums)) != 14 or any(not (1 <= v <= 25) for v in nums):
            problems.append(f"#{n} con numeros invalidos")
            break

    old_last = previous_last_draw()
    if old_last is not None and draws and draws[-1]["draw_number"] < old_last:
        problems.append(f"la API retrocedio: ultimo #{draws[-1]['draw_number']} < #{old_last}")

    if problems:
        raise ValueError("; ".join(problems))


def main() -> int:
    print(f"Descargando historial desde {API_BASE} ...")
    try:
        draws = fetch_all_draws()
    except RuntimeError as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1

    if not draws:
        print("ERROR: no se recibio ningun sorteo", file=sys.stderr)
        return 1

    try:
        validate(draws)
    except ValueError as e:
        print(f"ERROR: datos rechazados: {e}", file=sys.stderr)
        return 1

    data = compact(draws)
    first, last = draws[0], draws[-1]

    new_line = data_line(data)
    if old_data_line() == new_line:
        print("Sin sorteos nuevos: el archivo ya esta al dia (no se reescribe).")
        return 0

    meta = {
        "source": API_BASE,
        "fetched_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "total": len(data),
        "first_draw": first["draw_number"],
        "first_date": first["draw_date"],
        "last_draw": last["draw_number"],
        "last_date": last["draw_date"],
    }

    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT_FILE, "w", encoding="utf-8", newline="\n") as f:
        f.write("// Generado automaticamente por scripts/fetch_data.py\n")
        f.write("// Fuente: https://api.kinohistorico.cl (datos no oficiales de consulta)\n")
        f.write("window.KINO_META = " + json.dumps(meta, ensure_ascii=False) + ";\n")
        f.write(new_line + "\n")

    size_mb = OUT_FILE.stat().st_size / (1024 * 1024)
    print(f"OK: {len(data)} sorteos guardados en {OUT_FILE} ({size_mb:.2f} MB)")
    print(f"    rango: #{first['draw_number']} ({first['draw_date']}) -> "
          f"#{last['draw_number']} ({last['draw_date']})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
