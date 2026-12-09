---
name: Kino Stats
description: Tabloide de resultados del Kino chileno — cifras como titulares, impresas en papel, tinta y un solo rojo.
colors:
  paper: "#F5F1E8"
  paper-deep: "#EFE9DC"
  paper-raised: "#FFFDF8"
  ink: "#111111"
  ink-soft: "#38352E"
  ink-mute: "#5B564C"
  red-spot: "#E8352B"
  red-deep: "#B3261E"
  amber-spot: "#F2B33D"
  amber-deep: "#8A5A09"
  graphite-faint: "#8C8677"
  rule: "rgba(17, 17, 17, 0.22)"
  rule-faint: "rgba(17, 17, 17, 0.12)"
typography:
  nameplate:
    fontFamily: "Anton, Arial Narrow, Impact, sans-serif"
    fontSize: "clamp(2.8rem, 6vw, 4.2rem)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "-0.012em"
  kpi-numeral:
    fontFamily: "Anton, Arial Narrow, Impact, sans-serif"
    fontSize: "3.5rem"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.012em"
  display:
    fontFamily: "Anton, Arial Narrow, Impact, sans-serif"
    fontSize: "2.4rem"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Anton, Arial Narrow, Impact, sans-serif"
    fontSize: "1.42rem"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  nav:
    fontFamily: "Anton, Arial Narrow, Impact, sans-serif"
    fontSize: "1.04rem"
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: "0.01em"
  body:
    fontFamily: "Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "0.92rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0em"
  label:
    fontFamily: "Segoe UI, system-ui, -apple-system, sans-serif"
    fontSize: "0.6rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.14em"
  mono:
    fontFamily: "Cascadia Mono, Consolas, Courier New, monospace"
    fontSize: "0.84rem"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "0.02em"
rounded:
  none: "0px"
  sm: "2px"
  full: "50%"
spacing:
  xxs: "5px"
  xs: "9px"
  sm: "12px"
  md: "14px"
  lg: "18px"
  xl: "24px"
  xxl: "32px"
components:
  card:
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.35rem 0 0.5rem"
  nav-item:
    textColor: "{colors.ink-soft}"
    typography: "{typography.nav}"
    rounded: "{rounded.none}"
    padding: "0.52rem 0.45rem"
  nav-item-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
  kpi-cell:
    textColor: "{colors.ink}"
    padding: "0.45rem 0.8rem"
  kpi-value:
    textColor: "{colors.ink}"
    typography: "{typography.kpi-numeral}"
  chip:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.sm}"
    size: "34px"
  chip-selected:
    backgroundColor: "{colors.red-deep}"
    textColor: "{colors.paper-raised}"
    rounded: "{rounded.sm}"
  ball:
    backgroundColor: "{colors.red-deep}"
    textColor: "{colors.paper-raised}"
    rounded: "{rounded.full}"
    size: "52px"
  ball-amber:
    backgroundColor: "{colors.amber-spot}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "52px"
  carton-cell:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.nav}"
    rounded: "{rounded.none}"
    size: "91px"
  carton-cell-marked:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "0.5rem 1rem"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.red-deep}"
    textColor: "{colors.paper-raised}"
  button-ghost:
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.none}"
    padding: "0.5rem 1rem"
    height: "40px"
  button-ghost-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  field:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0.35rem 0.5rem"
    height: "36px"
  table-header:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    padding: "0.3rem 0.55rem"
  tooltip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0.4rem 0.6rem"
---

# Design System: Kino Stats

## Overview

**Creative North Star: "La Edición de Resultados"**

Kino Stats no es un dashboard: es la edición impresa de resultados del Kino chileno, una sola copia sobre papel de diario, compuesta con tinta y un rojo spot. La página se lee como una primera plana: nameplate centrado arriba, franja de KPIs como titulares de portada, gráficos dibujados como infografía de prensa y tablas que son la quiniela impresa. La jerarquía es tipográfica y reglada, no cromática: la cifra que importa es la más grande de la página.

El mundo rechaza el dashboard de tarjetas azul-grisáceas con sombras suaves que la categoría envía por defecto. Aquí no hay cajas flotantes: hay reglas de 3px que abren cada sección, dobles reglas que separan cabecera y colofón, hairlines que ordenan filas y bloques invertidos de tinta para el estado activo. La profundidad se declara con tinta sobre papel, nunca con blur. El rojo aparece como acento escaso —el número líder, la línea de esperado, el hover, el sello—, no como decoración.

El artefacto es deliberadamente offline (`file://`): Anton se autoaloja en `assets/fonts/`, los gráficos son SVG escritos a mano y los iconos se reducen a un triángulo de advertencia inline. La densidad es una decisión de producto: 2517 sorteos, cinco KPIs y dos tablas caben en el primer viewport sin scroll. El movimiento existe solo como confirmación (160 ms en estados, 260 ms en la entrada de las bochas) y se anula con `prefers-reduced-motion`.

**Key Characteristics:**
- Papel, tinta, un rojo spot y un ámbar spot; cero grises azulados.
- Titulares y numerales en Anton 400 autoalojada, mayúsculas, tracking negativo en tamaños display.
- Reglas de 3px, dobles reglas 3px + 1px, hairlines de 1px; ninguna sombra de elevación salvo el tooltip.
- Esquinas rectas (0–2px); el único círculo es la bocha impresa de la combinación sugerida.
- Sellos de goma rotados («Caliente», «Atraso») y tramas diagonales como codificación de datos.
- Tablas densas tipo quiniela con numerales tabulares y cifras impresas dentro de cada celda del heatmap.

## Colors

Cuatro tintas de imprenta: papel cálido, tinta casi negra, rojo de portada y ámbar de sello; todos los demás valores son su mezcla o su debilitamiento.

### Primary
- **Spot Red** (#E8352B): el acento de portada. «STATS» en el nameplate, la línea de referencia «esperado» en los gráficos, el borde de foco, el relleno de la bocha alterna, el hover de enlaces y el borde del aviso de juego responsable. Nunca cubre superficies grandes.
- **Deep Spot Red** (#B3261E): la versión imprimible del rojo. Bochas de la combinación, celdas activas de las casillas, hover de botones primarios, sellos «Caliente» y texto de desviación positiva. Es el rojo que carga texto blanco.

### Secondary
- **Stamp Amber** (#F2B33D): el ámbar de los sellos y de la tercera bocha. Fondo de la bocha alterna (con tinta encima), tinte de fila en hover (`rgba(242,179,61,0.16)`) y selección de texto.
- **Aged Amber** (#8A5A09): el ámbar que se puede leer sobre papel. Sello «Atraso», texto de desviación negativa, series de gráfico con trama densa. Nunca como fondo de texto pequeño.

### Neutral
- **Newsprint Paper** (#F5F1E8): fondo de la edición completa, fondo de la cabecera sticky de tablas y de la leyenda de gráficos. Es la superficie, no una tarjeta.
- **Inside Pages** (#EFE9DC): la columna SECCIONES, el track del scrollbar, el fondo de `code` y el track de las mini-barras.
- **Raised Paper** (#FFFDF8): solo controles y casillas — inputs, selects, chips, bloque de fórmula. Un paso más claro que la página, nunca blanco puro.
- **Press Ink** (#111111): texto, filetes principales, botón primario, fondo del tooltip y del ítem de navegación activo.
- **Soft Ink** (#38352E) / **Faded Ink** (#5B564C): cuerpo secundario y etiquetas atenuadas, subtítulos de tarjeta, dateline, colofón.
- **Graphite Faint** (#8C8677): ejes base y líneas cero de los gráficos; el gris neutro más claro que el sistema admite.
- **Hairline Rule** (`rgba(17,17,17,0.22)`) / **Faint Rule** (`rgba(17,17,17,0.12)`): filetes internos de tablas, separadores de navegación y bordes de fila en móvil.

### Named Rules
**The One Spot Rule.** El rojo es tinta de acento, no superficie: ≤10% de cualquier pantalla. Su rareza es lo que hace que la cifra líder se lea primero.

**The Ink-and-Paper Rule.** Toda superficie sale de la familia papel (`#F5F1E8`, `#EFE9DC`, `#FFFDF8`) o de un bloque de tinta invertido. No hay tarjetas blancas, paneles grises ni gradientes.

## Typography

**Display Font:** Anton (self-hosted `anton-400-latin.woff2` + latin-ext, with Arial Narrow, Impact, sans-serif)
**Body Font:** Segoe UI (with system-ui, -apple-system, sans-serif)
**Label/Mono Font:** Cascadia Mono (with Consolas, Courier New)

**Character:** Un titular de tabloide y una ficha de archivo. Anton da el grito de portada —pesada, condensada, siempre mayúsculas—; Segoe UI hace la lectura fina de la nota; la monoaparece solo donde las cifras deben alinearse en columna, como el número de sorteo o la fórmula de probabilidad.

### Hierarchy
- **Nameplate** (400, `clamp(2.8rem, 6vw, 4.2rem)`, 0.9): «KINO STATS» centrado; la segunda palabra en rojo spot. Una vez por edición.
- **KPI Numeral** (400, 3.5rem, 0.95, tracking -0.012em): la cifra titular de la franja de KPIs; tabular, sin envolver (el período es la excepción a 1.6rem).
- **Display** (400, 2.4rem, 1.05): el H1 de la vista activa y los titulares de sección; mayúsculas con Anton.
- **Title** (400, 1.42rem, 1.05): encabezados de tarjeta y bloques («Combinación sugerida» sube a 1.5rem en la tira).
- **Nav** (400, 1.04rem, 1.05): ítems de la columna SECCIONES y numerales de casillas y bochas; Anton a tamaño de lectura corta.
- **Body** (400, 0.92rem, 1.45): prosa de la página; 0.84rem dentro de tablas y 0.7–0.78rem en subtítulos y notas.
- **Label** (700–800, 0.58–0.7rem, tracking 0.14–0.18em, mayúsculas): etiquetas de campo, encabezados de tabla, dateline, labels de KPI y sellos.
- **Mono** (400–600, 0.78–0.84rem): celdas de números de sorteo, fórmula, cifras de heatmap dentro del SVG.

### Named Rules
**The Numeral Is the Headline Rule.** Toda cifra que el visitante debe leer primero se compone en Anton al tamaño display o KPI, con `font-variant-numeric: tabular-nums`; nunca en cuerpo ni en mono.

**The Two-Voice Rule.** Anton para titulares y numerales; Segoe UI para leer; mono solo para columnas de cifras y fórmulas. No se mezclan: un párrafo jamás se compone en Anton.

## Layout

Shell de periódico en dos columnas: una columna fija de **236px** titulada SECCIONES (fondo `#EFE9DC`, borde derecho de 3px de tinta, sticky a `100vh`) y un cuerpo fluido sin ancho máximo. El contenido respira con `0.9rem 1.5rem 2rem` y un gap vertical de `0.72rem`; las vistas apilan bloques con `0.85rem`. La rejilla de dos columnas es `repeat(auto-fit, minmax(430px, 1fr))` con `align-items: start`, de modo que el gráfico y su tabla vecina se alinean por la regla superior, no por la altura.

La franja de KPIs es una rejilla de cinco columnas iguales entre un filete de 1px arriba y uno de 3px abajo, con divisores verticales de 1px; es el banner de titulares de la portada. Las tablas son densas por diseño (padding `0.3rem 0.55rem`, 0.84rem) y scrollean horizontalmente antes de comprimirse. Los gráficos SVG se dibujan en un viewBox de 960px de ancho; los heatmaps fijan `min-width: 720px` y hacen scroll con aviso.

Responsive en tres cortes: **1080px** colapsa la rejilla de tarjetas a una columna y alinea a la izquierda los subtítulos; **900px** convierte el shell en una sola columna, la columna SECCIONES pasa a tira superior con navegación en fila envuelta y se oculta el meta lateral; **560px** baja la raíz a 15px, los KPIs a dos columnas, la bocha a 42px y la casilla a 32px, y los gráficos conservan 560px mínimos con el aviso «Desliza para ver el gráfico completo →». En impresión desaparecen sidebar, filtros, botones y casillas; la página queda a una columna sobre blanco.

## Elevation & Depth

El sistema es **plano por completo**. No hay sombras de tarjeta, ni hover elevado, ni capas flotantes. La profundidad se construye con tres recursos: el grosor del filete (3px abre sección, 3px + 1px doble cierra cabecera y colofón, 1px ordena filas), el escalón tonal del papel (`#F5F1E8` → `#EFE9DC` → `#FFFDF8`) y la inversión a tinta para el estado activo. El único elemento que se despega de la página es el tooltip de los gráficos, y lo hace con un desplazamiento corto y difuso, no con una sombra dura.

### Shadow Vocabulary
- **Tooltip lift** (`box-shadow: 0 3px 12px rgba(17, 17, 17, 0.3)`): solo `#tooltip`, el tooltip global de los gráficos. Es la única sombra de elevación de la edición.
- **Focus halo** (`box-shadow: 0 0 0 2px rgba(232, 53, 43, 0.25)`): reacción de foco en inputs y selects, junto al borde rojo. Es un anillo de estado, no una elevación.

### Named Rules
**The No-Shadow Rule.** Nada se eleva. Si un bloque necesita separarse, se resuelve con un filete de 3px, un escalón de papel o un bloque invertido de tinta.

**The Stamped-State Rule.** Los estados de dato se estampan: sello rotado (-9° «Caliente» en rojo profundo, +7° «Atraso» en ámbar oscuro) sobre la etiqueta del KPI, con borde de 3px `currentColor` y fondo papel. No se usan badges redondeados.

## Shapes

Lenguaje de corte recto: el radio por defecto es **0** y el máximo es **2px**. Botones, inputs, tarjetas, bloques de fórmula y tooltip son rectángulos; las casillas numeradas y las celdas del heatmap redondean 2px; la bocha de la combinación sugerida es el único círculo (`50%`, 52px, borde de tinta de 1.5px). Los controles llevan borde de 1.5px de tinta; los contenedores no llevan borde lateral, solo reglas horizontales.

La geometría firma son las reglas dobles: 3px sólido, 6px de aire y 1px sólido bajo el nameplate y sobre el colofón; 3px `double` en la cabecera de la columna SECCIONES y en su meta inferior. La trama diagonal (patrón de 45°, 6px, línea de papel de 1.4px al 60%) es una forma recurrente de datos, no un adorno: rellena las barras sobre el esperado y el cuartil alto del heatmap.

### Named Rules
**The Straight-Cut Rule.** 0px por defecto, 2px como máximo. Cualquier radio mayor, o una píldora, rompe el pliego.

**The Hatch-Not-Only-Color Rule.** Toda codificación que use color lleva además trama diagonal o la cifra impresa. El color nunca es la única señal.

## Components

### Buttons
- **Shape:** rectángulo de corte recto (0px), borde de 1.5px de tinta, altura mínima 40px.
- **Primary:** fondo tinta, texto papel, Segoe UI 800 a 0.78rem, mayúsculas, tracking 0.1em, padding `0.5rem 1rem`. Hover: fondo y borde rojo profundo con texto blanco. Activo: `translateY(1px)`.
- **Ghost:** fondo transparente, texto tinta suave, mismo borde. Hover: se invierte a bloque de tinta con texto papel. Se usa para acciones secundarias («Ver por qué», «Limpiar»).

### Chips (casillas numeradas)
- **Style:** cuadrado de 34px (32px bajo 560px), radio 2px, borde de 1.5px de tinta, fondo papel elevado, numeral Anton 1rem centrado.
- **State:** hover con borde rojo y `translateY(-1px)`; seleccionado en rojo profundo con texto blanco; deshabilitado al 40% de opacidad. La variante estática (tira del Resumen) no reacciona al puntero.

### Cards / Containers
- **Corner Style:** 0px.
- **Background:** transparente sobre el papel de la página; nunca una tarjeta blanca.
- **Shadow Strategy:** ninguna (ver Elevation & Depth).
- **Border:** solo regla superior de 3px de tinta; la cabecera se cierra con un hairline de 1px de tinta. Sin bordes laterales ni inferiores.
- **Internal Padding:** `0.35rem 0 0.5rem`, cabecera con `0.15rem` bajo el título y `0.45rem` hasta el contenido.

### Inputs / Fields
- **Style:** fondo papel elevado, borde de 1.5px de tinta, radio 0, altura mínima 36px, texto 0.86rem en peso 600. El select dibuja su propio chevron SVG inline a la derecha.
- **Focus:** borde rojo spot, `outline: none` y halo de 2px `rgba(232,53,43,0.25)`; el foco global usa `outline: 2px solid` rojo con 2px de offset.
- **Label:** encima del control, 0.58rem, 700, mayúsculas, tracking 0.18em, tinta atenuada.

### Navigation
- **Style:** columna de 236px sobre papel interior con borde derecho de 3px de tinta. Cada ítem es un botón de ancho completo en Anton 1.04rem mayúsculas, tinta suave, con hairline inferior de 1px; el último no lleva filete.
- **States:** hover en papel elevado con tinta plena; activo invertido (fondo tinta, texto papel) y `aria-current="page"`. Bajo 900px la columna se convierte en tira horizontal con botones envueltos de 1px de borde; el meta lateral se oculta.

### Tables (quiniela impresa)
- **Shape:** regla superior de 2px de tinta, celdas con padding `0.3rem 0.55rem` y hairline inferior.
- **Header:** 0.6rem, 800, mayúsculas, tracking 0.14em, fondo papel, borde inferior de 2px, sticky dentro del contenedor con scroll.
- **Cells:** cifras en Anton 1.02rem tabular; hover de fila en ámbar al 16%. Desviaciones positivas en rojo profundo con tinte al 10%; negativas en ámbar oscuro con tinte al 24%; la fila total cierra con 2px de tinta y un tinte rojo al 6%.

### Signature: Bochas de la combinación
Catorce círculos de 52px (42px bajo 560px) con borde de 1.5px de tinta y numeral Anton 1.35rem. Alternan rojo profundo con texto blanco y ámbar con texto tinta cada tercera posición (`nth-child(3n+2)`); entran con `pop` de 260ms y un retraso escalonado de 40ms. Son la única forma circular del sistema y se leen como la jugada marcada en una boleta.

### Signature: Franja de KPIs
Cinco celdas entre filetes de 1px y 3px, cada una con etiqueta de 0.58rem y numeral Anton 3.5rem (1.9rem en Probabilidades, 2.1rem en móvil). La celda «Más frecuente» estampa «Caliente» y la de «Más atrasado» estampa «Atraso», rotados y con borde de 3px, sin tapar la cifra.

### Signature: Cartón de simulación
La boleta de 25 números en una grilla 5×5 (máx. 470px) dentro de un marco de 2px: cabecera en versalitas con «Kino · Simulación de cartón», pie con contador y la nota «no es un boleto válido». Cada celda es una casilla de 91px con el numeral en Anton; al marcar, la casilla se invierte a tinta con numeral papel, sin transición (el llenado es instantáneo, como el lápiz). Al comprobar un sorteo, los aciertos llevan una barra roja de 5px al pie de la casilla y la fila de resultado lista los 14 números, con los acertados en rojo profundo.

## Do's and Don'ts

### Do:
- **Do** componer titulares, KPIs y numerales de tabla en Anton 400, mayúsculas, con tracking negativo (-0.012em) en tamaños display.
- **Do** abrir cada bloque con una regla de 3px de tinta y cerrar cabecera y colofón con la doble regla 3px + 1px separadas 6px.
- **Do** dibujar la combinación sugerida como bochas redondas de 52px (42px bajo 560px), borde de tinta de 1.5px, alternando rojo profundo y ámbar cada tercera.
- **Do** reservar el rojo spot para ≤10% de la pantalla: cifra líder, línea de esperado, foco y hover.
- **Do** estampar los estados de dato con sellos rotados de 3px de borde y tipografía Anton, no con badges.
- **Do** imprimir el valor dentro de cada celda del heatmap y tramar el cuartil alto; repetir la trama en las barras sobre el esperado.
- **Do** dibujar el cartón como grilla 5×5 dentro de un marco de 2px, marcar en tinta y señalar los aciertos con barra roja de 5px; nunca con badges redondeados.
- **Do** usar cifras tabulares en KPIs y tablas para que las columnas no bailen.
- **Do** mantener etiquetas en mayúsculas con tracking 0.14–0.18em y prosa en español con caja de oración.
- **Do** sostener la densidad: cinco KPIs, dos gráficos y dos tablas en el primer viewport de escritorio.

### Don't:
- **Don't** usar sombras suaves, tarjetas flotantes, gradientes ni chrome de dashboard azul-grisáceo; la edición es plana.
- **Don't** anteponer kickers, eyebrows o números de sección a los titulares: el titular se sostiene solo.
- **Don't** encerrar contenido con barras o bordes laterales de color; el filete es horizontal y de tinta.
- **Don't** superar 2px de radio ni convertir las casillas o botones en píldoras; la bocha es la única forma circular y no se aplana.
- **Don't** usar Anton para párrafos ni mono para prosa: Anton es titular y numeral; la mono es columna de cifras.
- **Don't** introducir un tercer acento cromático; el ámbar oscuro solo aparece sobre papel y en señales de atraso.
- **Don't** codificar un valor solo con color: sin trama o cifra impresa, el dato no es legible en impresión ni para daltonismo.
- **Don't** cambiar las fuentes por alternativas de sistema en la build: Anton se autoaloja porque el artefacto debe funcionar sin internet.
- **Don't** redondear o agrandar el nameplate con caja alta y tracking positivo; su fuerza está en el bloque condensado y apretado.
