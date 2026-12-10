# Kino Stats 🎱

Sitio web **local** con estadísticas históricas del **Kino chileno** (Lotería de Concepción)
para analizar próximos sorteos: frecuencias, heatmaps, tendencias, buscador de historial,
combinación sugerida y **probabilidades de premio**.

**En línea:** https://kino.kamus.site · **Repo:** https://github.com/Akon2k/kino-stats

- **Sin servidor**: funciona con doble clic en `index.html` (protocolo `file://`).
- **Sin internet para usarlo**: los datos y la fuente viven en el proyecto; solo necesitas
  conexión para *actualizar* datos.
- **Sin dependencias externas**: gráficos SVG hechos a mano y tipografía self-hosted
  (Anton en `assets/fonts/`), cero npm/CDN.
- Todo en español.

---

## Uso rápido

1. **Abre `index.html`** con doble clic (Chrome, Edge o Firefox).
2. Explora las secciones del menú lateral:
   - **Resumen** — KPIs, frecuencia de los 25 números, últimos sorteos, paridad, números
     atrasados y una tira con la combinación sugerida.
   - **Frecuencias** — gráfico + tabla ordenable (apariciones, % sorteos, esperado, desviación, atraso).
   - **Heatmaps** — número × mes y número × día de la semana (color + trama, valores impresos).
   - **Tendencias** — frecuencia móvil en ventanas de 100 sorteos (elige hasta 4 números) y
     cambios recientes vs. histórico.
   - **Buscador** — por número de sorteo, por fecha o por números contenidos (todos / al menos uno).
   - **Combinación sugerida** — 14 números ponderados por frecuencia reciente, histórica y atraso,
     con el detalle de por qué se eligió cada uno.
   - **Cartón** — emulación 5×5 de la boleta: marca tus 14 números, analiza su historial y
     **comprueba el cartón contra el resultado de cualquier sorteo** (aciertos, categoría y
     números coincidentes).
   - **Probabilidades** — probabilidad exacta por categoría (14, 13, 12, 11 y 10 aciertos) y
     explicación de la hipergeométrica. El historial **no** cambia estas cifras.
3. Usa los filtros de arriba (**Juego** y **Rango**) — gráficos y tablas se recalculan.

## Actualizar datos

Doble clic en **`update.bat`** (requiere [Python 3](https://www.python.org/downloads/)).
Actualiza tu copia local y, si el proyecto es un clon con git, además hace commit y push:
Cloudflare publica el cambio en ~1 minuto en https://kino.kamus.site
(`kamus.site` redirige 301 al subdominio).

## Estructura

```
kino-estadisticas/
├── index.html              ← abre esto
├── _worker.js              ← Worker: assets + proxy /api/latest
├── wrangler.toml           ← configuración del Worker
├── update.bat              ← actualiza y publica los datos
├── PRODUCT.md              ← verdad de producto
├── DESIGN.md               ← sistema visual (tokens + reglas)
├── assets/fonts/           ← Anton self-hosted (offline)
├── css/styles.css
├── js/
│   ├── stats.js            motor estadístico (funciones puras)
│   ├── charts.js           gráficos SVG sin dependencias
│   └── app.js              interfaz y filtros
├── data/
│   └── draws.js            2517 sorteos (window.KINO_DATA) — generado
├── scripts/
│   └── fetch_data.py       descarga el historial desde la API
├── .impeccable/            ← briefs, capturas y sidecar de diseño
└── tests/
    ├── run_tests.js        46 pruebas del motor (node tests/run_tests.js)
    ├── browser_test.js     prueba integral de vistas en navegador real
    └── make_test_pages.js  regenera _test.html / _gallery.html
```

## Datos y cobertura

| | |
|---|---|
| Fuente | `https://api.kinohistorico.cl` (API pública de terceros, no oficial) |
| Sorteos | **2517**: #799 (08-01-2006) → #3315 (06-12-2026) |
| Juegos | 22: Kino, ReKino, RequeteKino, Chao Jefe (variantes), Combo/Súper Combo, Chanchito, Gana Más… |
| Formato | 14 de 25 números por sorteo |
| Próximo sorteo | Miércoles, viernes y domingo, 22:00 (Chile) |

**¿Por qué empieza en 2006?** Desde el sorteo #799 (enero de 2006) el Kino pasó de exigir
**15 aciertos a 14** (DS 1.114 del 29-12-2005). Los sorteos anteriores son de otro formato y
no están disponibles en ninguna fuente digital consultada — además, mezclarlos distorsionaría
las estadísticas del juego actual. La serie cubre el **100 % de la era del formato 14/25**.

Los resultados *oficiales* los entrega Lotería de Concepción; esta herramienta no es oficial.

## Probabilidades de premio

El Kino premia 14, 13, 12, 11 y 10 aciertos. Eligiendo 14 números entre 25 hay
**C(25,14) = 4.457.400** combinaciones posibles, todas igual de probables:

| Aciertos | Probabilidad | Equivale a |
|---|---|---|
| 14 (pozo mayor) | 0,0000224 % | 1 en 4.457.400 |
| 13 | 0,00345 % | 1 en 28.944 |
| 12 | 0,1123 % | 1 en 891 |
| 11 | 1,35 % | 1 en 74,2 |
| 10 | 7,41 % | 1 en 13,5 |
| **Algún premio (10+)** | **8,87 %** | **1 en 11,3** |

Son cifras combinatorias exactas: ninguna frecuencia histórica las altera.

## Pruebas

```
node tests/run_tests.js        # 46 pruebas del motor estadístico
node tests/make_test_pages.js  # regenera las páginas de prueba
```

Luego abre `_test.html` en un navegador (o usa Edge headless con `--dump-dom`) para la
prueba integral de 20 pasos: vistas, filtros, buscador, tendencias, sugerencia,
mi combinación y probabilidades.

## Refresco al abrirse

`_worker.js` (Worker con assets estáticos) sirve el sitio y expone `/api/latest`, un proxy de
solo lectura hacia la API. Al cargar, el sitio pide esa ruta e incorpora los sorteos que
falten; si no hay red o el archivo está abierto con `file://`, sigue funcionando con
`data/draws.js`. Así el sitio queda al día aunque el planificador de GitHub se demore.

## Publicar en Cloudflare (Worker + assets)

El sitio es 100 % estático y se puede publicar tal cual; un workflow de GitHub Actions
refresca los datos cada noche.

1. **Crear el repositorio** (una vez, desde la carpeta del proyecto):

   ```
   gh auth login
   gh repo create kino-stats --public --source . --remote origin --push
   ```

   O créalo en github.com y sube esta carpeta con `git remote add origin … && git push -u origin main`.

2. **Conectar Cloudflare Pages**: dashboard → *Workers & Pages* → *Create* → *Pages* →
   *Connect to Git* → elige el repo → **Framework preset: None**, **Build command: (vacío)**,
   **Build output directory: `/`** → *Save and Deploy*. Cada push redeploya solo.

3. **Actualización automática**: `.github/workflows/update-data.yml` corre **cada 2 horas**
   (UTC): cubre los sorteos de las 22:00 de Chile y tolera los retrasos del planificador de
   GitHub. Ejecuta `scripts/fetch_data.py`, valida y —si hay sorteos nuevos— hace commit;
   Pages redeploya. También se puede lanzar a mano: *Actions → Actualizar datos del Kino →
   Run workflow*. En Windows, `update.bat` hace lo mismo y además publica (commit + push).

   `fetch_data.py` rechaza datos truncados o corruptos (menos de 2000 sorteos, números
   inválidos, duplicados o retroceso de la API), así que una caída del proveedor nunca
   publica basura: el job falla y el sitio conserva la última versión buena.

   Las pruebas leen `KINO_META`, así que siguen pasando con cada actualización de datos.

4. **Cabeceras**: `_headers` fija `nosniff`, `Referrer-Policy` y `X-Frame-Options`.
   Pages cachea los assets y los invalida en cada deploy.

## Juego responsable

Los sorteos son aleatorios: **las probabilidades reales no cambian**. La combinación sugerida
es una *tendencia estadística* del histórico, no una predicción, y ningún método aumenta tus
posibilidades de ganar. Juega solo lo que puedas permitirte. +18.
