# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS sin framework ni build step (plan aprobado por el usuario). Se abre con doble clic vía `file://`. Python 3 solo para actualizar datos (`update.bat`).

## Users

Usuario único: el dueño de la computadora (inferido del requisito "solo uso local en su computador"). Jugador/analista de Kino chileno que revisa el historial antes de cada sorteo. Situación: escritorio Windows en casa, uso esporádico pero recurrente (2–3 veces por semana), sin garantía de internet.

## Product Purpose

Sitio local de estadísticas del Kino (Chile) que analiza próximos sorteos a partir del historial completo: frecuencias, heatmaps, tendencias, buscador de historial y una combinación sugerida con su razonamiento. Éxito: doble clic en `index.html` → análisis completo en segundos, sin servidor ni internet.

## Positioning

Cubre el **100% de la era del formato actual** (2517 sorteos, #799 2006 → #3315 2026, 22 juegos: Kino, ReKino, RequeteKino, Chao Jefe, Súper Combo, Chanchito, etc.) en un solo archivo offline, con motor de sugerencia explicable. Ninguna otra herramienta combina esos juegos con análisis local sin servicios externos.

## Operating Context

- Windows, doble clic en `index.html` (protocolo `file://`).
- Actualización de datos solo cuando hay conexión: `update.bat` → `scripts/fetch_data.py` → `https://api.kinohistorico.cl`.
- Interfaz 100% en español.

## Capabilities and Constraints

- 8 vistas: Resumen, Frecuencias, Heatmaps, Tendencias, Buscador, Combinación sugerida, Cartón y Probabilidades.
- Resumen incluye una tira con la combinación sugerida (14 casillas) y acceso a su explicación.
- Cartón: emulación 5×5 de la boleta — el usuario marca 14 números y puede comprobar el cartón contra el resultado de un sorteo (aciertos, categoría premiada y números coincidentes), además del análisis histórico completo.
- Probabilidades: combinatoria exacta del Kino (14→10 aciertos; pozo mayor 1 en 4.457.400; algún premio 1 en 11,3), presentada como odds, nunca como pronóstico.
- El dateline muestra el próximo sorteo según calendario habitual (mié/vie/dom 22:00), rotulado como tal.
- Filtros globales: juego (22) y rango (todo/1000/500/100/1año/2años/personalizado).
- **Constraint duro: cero dependencias externas** — sin CDN, sin Google Fonts, sin npm; todo debe funcionar sin internet.
- Datos en `data/draws.js` (`window.KINO_DATA` / `window.KINO_META`), regenerado por `scripts/fetch_data.py`.
- Formato 14 de 25 números; los sorteos pre-2006 (formato 15 aciertos) quedan excluidos a propósito.
- Copy en español; aviso de juego responsable +18 obligatorio y visible.

## Brand Commitments

- Nombre: **Kino Stats**.
- Idioma: español (no negociable).
- Aviso de juego responsable +18 permanente.
- Sin promesas de predicción: la combinación sugerida se presenta como tendencia estadística, nunca como forecast.

## Evidence on Hand

- `data/draws.js` — 2517 sorteos reales (0.97 MB).
- `tests/run_tests.js` — 46 pruebas del motor; `tests/browser_test.js` — 20 pasos de integración en navegador real.
- `README.md` — documentación de uso y cobertura.
- Ausencias que no deben inventarse: sin logos ni marca de Lotería de Concepción (no licenciados), sin datos pre-2006, sin resultados oficiales en vivo.

## Product Principles

1. Offline-first: el doble clic en `index.html` debe funcionar siempre, sin excepción.
2. Mostrar el cálculo: cada número sugerido expone su razonamiento (reciente, histórico, atraso).
3. Honestidad de datos: siempre visibles esperado vs. real, desviaciones y calendario real de sorteos.
4. Sin hype: nada de gamificación del juego de apuestas; encuadre de juego responsable.
5. Respuesta inmediata: los filtros recalculan al instante en el navegador.

## Accessibility & Inclusion

Focus-visible para teclado, `prefers-reduced-motion` respetado, contraste ≥4.5:1, valores impresos en heatmaps (nunca solo color), diseño responsive (900px/560px).
