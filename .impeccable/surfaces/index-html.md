---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# index.html — Kino Estadísticas

## Scope

Superficie **operate**: dashboard de análisis histórico del Kino chileno, uso local
(`file://`), 6 vistas (Resumen, Frecuencias, Heatmaps, Tendencias, Buscador,
Combinación sugerida), filtros globales de juego y rango. Build **code-led**.

## Direction contract

**THESIS:** El dashboard se entrega como la edición de resultados de un tabloide: la cifra
es el titular y la quiniela impresa es el dato. Rechaza el dashboard azul de tarjetas
suaves con sombras que esta categoría envía siempre.

**OWN-WORLD:** Papel de diario `#F5F1E8`, tinta `#111111`, rojo spot `#E8352B`, ámbar
`#F2B33D`; condensada pesada (Arial Narrow / Impact) en titulares y numerales, Segoe UI en
cuerpo; reglas de 3px y hairlines, sellos de goma rotados, esquinas rectas, cero sombras.

**STORY:** En cinco segundos el visitante sabe qué número manda, cuáles están fríos y cuál
lleva más sorteos sin salir; confía porque ve esperado, desviación y sello de estado; actúa
filtrando y llevándose una combinación con su razonamiento visible.

**FIRST VIEWPORT:** Nameplate «KINO STATS» centrado con dateline (último sorteo, próximo
sorteo, edición) y doble regla; debajo «RESUMEN» y los filtros Juego/Rango; franja de KPIs
con numerales condensados gigantes (2517, #3315, 10, 15) entre reglas verticales; a la
izquierda la columna SECCIONES con el ítem activo invertido; el gráfico de 25 barras con
línea «esperado» y trama sobre el esperado; al lado, tablas densas regladas; al pie, la
tira «COMBINACIÓN SUGERIDA» con casillas numeradas.

**FORM:** Candidate 3 of 7 grounded directions (tabloide de resultados), code-led;
seed:13184fa39bdd4a0f.

**FINISH:** unreviewed and undocumented is unfinished; this build ends with the finish
review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Decisiones posteriores (registradas)

- Folio 01–06 del sidebar: **eliminado, no recoloreado**. El craft floor prohíbe números
  de sección salvo que la secuencia aporte información; la navegación ya se lee por sus
  etiquetas y el ítem activo se invierte en tinta.
- Tooltip: conserva la sombra `0 3px 12px` como overlay (offset + blur), no como
  decoración; no contradice el «cero sombras» del cuerpo de la página.
- Bochas de la combinación sugerida: **redondas** por preferencia explícita del usuario
  (la tira de Resumen usa casillas).
- Dateline: incluye el próximo sorteo («calendario habitual») y el +18 permanente.
- Secciones añadidas después del review de dirección: «Mi combinación» y «Probabilidades».
- Nombre del producto: **Kino Stats** (renombre pedido por el usuario).
