/*
 * charts.js — Gráficos SVG sin librerías externas (funcionan offline en file://)
 * Cada función recibe un contenedor DOM y renderiza SVG dentro.
 * Los elementos interactivos llevan data-tip para el tooltip global de app.js.
 */
"use strict";

var KinoCharts = (function () {

  var NS = "http://www.w3.org/2000/svg";

  var PALETTE = {
    primary: "#111111",
    secondary: "#111111",
    accent: "#E8352B",
    destructive: "#E8352B",
    muted: "#8C8677",
    grid: "rgba(17, 17, 17, 0.14)",
    text: "#111111",
    textMuted: "#5B564C",
    good: "#111111"
  };

  // Serie de colores distinguibles para líneas (además se usan trazos distintos)
  var SERIES = [
    { color: "#111111", dash: "" },
    { color: "#E8352B", dash: "7 3" },
    { color: "#8A5A09", dash: "2 3" },
    { color: "#111111", dash: "11 3 2 3" }
  ];

  // Trama diagonal: codifica el valor sin depender solo del color
  var patternSeq = 0;
  function hatchDefs(id) {
    return '<defs><pattern id="' + id + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<line x1="0" y1="0" x2="0" y2="6" stroke="#F5F1E8" stroke-width="1.4" opacity="0.6"/></pattern></defs>';
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  // Marca el contenedor para el aviso de scroll horizontal en móvil
  function markScrollable(container) {
    if (container && container.classList) container.classList.add("chart-scrollable");
  }

  /* ------------------------------------------------------------------ */
  /* Barra vertical (frecuencias, histogramas, paridad)                  */
  /* ------------------------------------------------------------------ */
  /**
   * items: [{label, value, tip?, highlight?}]
   * opts: { height, yLabel, refLine?: {value, label}, valueFmt, barColor }
   */
  function barChart(container, items, opts) {
    opts = opts || {};
    var W = 960;
    var H = opts.height || 340;
    var mL = 46, mR = 14, mT = 30, mB = 40;
    var plotW = W - mL - mR, plotH = H - mT - mB;

    var maxV = 0;
    for (var i = 0; i < items.length; i++) maxV = Math.max(maxV, items[i].value);
    if (opts.refLine) maxV = Math.max(maxV, opts.refLine.value);
    maxV = maxV || 1;
    var yMax = maxV * 1.12;

    var band = plotW / items.length;
    var barW = Math.min(48, band * 0.72);
    var fmt = opts.valueFmt || function (v) { return String(Math.round(v * 100) / 100); };

    var s = [];
    s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.ariaLabel || "Gráfico de barras") + '" class="chart">');

    // trama para valores sobre la referencia (legible sin color)
    var hatchId = null;
    if (opts.refLine) { patternSeq++; hatchId = "kino-hatch-" + patternSeq; s.push(hatchDefs(hatchId)); }

    // rejilla horizontal + eje Y
    var ticks = 4;
    for (var t = 0; t <= ticks; t++) {
      var v = (yMax / ticks) * t;
      var y = mT + plotH - (v / yMax) * plotH;
      s.push('<line x1="' + mL + '" y1="' + y + '" x2="' + (W - mR) + '" y2="' + y + '" stroke="' + PALETTE.grid + '" stroke-width="1"/>');
      s.push('<text x="' + (mL - 7) + '" y="' + (y + 3.5) + '" text-anchor="end" class="axis">' + (Math.round(v * 10) / 10) + '</text>');
    }

    // línea de referencia (esperado) + leyenda arriba (evita solape con valores de barras)
    if (opts.refLine) {
      var ry = mT + plotH - (opts.refLine.value / yMax) * plotH;
      var refLabel = opts.refLine.label || "esperado";
      s.push('<line x1="' + mL + '" y1="' + ry + '" x2="' + (W - mR) + '" y2="' + ry + '" stroke="' + PALETTE.accent + '" stroke-width="1.5" stroke-dasharray="6 4"/>');
      var lw = refLabel.length * 6.4 + 26;
      s.push('<line x1="' + (W - mR - lw - 18) + '" y1="14" x2="' + (W - mR - lw) + '" y2="14" stroke="' + PALETTE.accent + '" stroke-width="1.5" stroke-dasharray="6 4"/>');
      s.push('<text x="' + (W - mR) + '" y="14" text-anchor="end" dominant-baseline="middle" class="ref-label">' + esc(refLabel) + '</text>');
      if (hatchId) {
        s.push('<rect x="' + mL + '" y="8" width="16" height="11" fill="' + PALETTE.primary + '" stroke="' + PALETTE.primary + '" stroke-width="0.6"/>');
        s.push('<rect x="' + mL + '" y="8" width="16" height="11" fill="url(#' + hatchId + ')" stroke="' + PALETTE.primary + '" stroke-width="0.6" pointer-events="none" class="hatch"/>');
        s.push('<text x="' + (mL + 22) + '" y="18" class="ref-label">trama: sobre el esperado</text>');
      }
    }

    // barras
    for (var b = 0; b < items.length; b++) {
      var it = items[b];
      var x = mL + b * band + (band - barW) / 2;
      var h = (it.value / yMax) * plotH;
      var yb = mT + plotH - h;
      var color = it.highlight ? PALETTE.destructive : (opts.barColor || PALETTE.primary);
      var tip = it.tip || (it.label + ": " + fmt(it.value));
      s.push('<rect x="' + x.toFixed(1) + '" y="' + yb.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) +
        '" fill="' + color + '" data-tip="' + esc(tip) + '" class="bar" tabindex="0"/>');
      // trama diagonal sobre el esperado
      if (hatchId && it.value > opts.refLine.value) {
        s.push('<rect x="' + x.toFixed(1) + '" y="' + yb.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) +
          '" fill="url(#' + hatchId + ')" pointer-events="none" class="hatch"/>');
      }
      // valor encima (rotado cuando hay muchas barras para no colisionar)
      if (items.length <= 30 && h > 14) {
        var vx = (x + barW / 2).toFixed(1);
        var vy = (yb - 6).toFixed(1);
        if (items.length > 14) {
          s.push('<text x="' + vx + '" y="' + vy + '" text-anchor="start" transform="rotate(-90 ' + vx + ' ' + vy + ')" class="bar-value">' + esc(fmt(it.value)) + '</text>');
        } else {
          s.push('<text x="' + vx + '" y="' + vy + '" text-anchor="middle" class="bar-value">' + esc(fmt(it.value)) + '</text>');
        }
      }
      // etiqueta eje X
      var showLabel = items.length <= 40;
      if (showLabel) {
        s.push('<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (mT + plotH + 16) + '" text-anchor="middle" class="axis">' + esc(it.label) + '</text>');
      }
    }

    s.push('<line x1="' + mL + '" y1="' + (mT + plotH) + '" x2="' + (W - mR) + '" y2="' + (mT + plotH) + '" stroke="' + PALETTE.muted + '"/>');
    if (opts.yLabel) {
      s.push('<text x="12" y="' + (mT + plotH / 2) + '" transform="rotate(-90 12 ' + (mT + plotH / 2) + ')" text-anchor="middle" class="axis-title">' + esc(opts.yLabel) + '</text>');
    }
    s.push("</svg>");
    container.innerHTML = s.join("");
    markScrollable(container);
  }

  /* ------------------------------------------------------------------ */
  /* Barras horizontales con valor con signo (deltas de tendencia)       */
  /* ------------------------------------------------------------------ */
  /**
   * rows: [{label, value, tip?}] — valor negativo extiende a la izquierda.
   */
  function divergingBars(container, rows, opts) {
    opts = opts || {};
    var W = 960;
    var rowH = 24;
    var mT = 26, mB = 30, mL = 54, mR = 60;
    var H = mT + mB + rows.length * rowH;
    var plotW = W - mL - mR;

    var maxAbs = 0;
    for (var i = 0; i < rows.length; i++) maxAbs = Math.max(maxAbs, Math.abs(rows[i].value));
    maxAbs = maxAbs || 1;
    var zeroX = mL + plotW / 2;
    var half = plotW / 2;

    var s = [];
    s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.ariaLabel || "Barras de variación") + '" class="chart">');
    s.push('<line x1="' + zeroX + '" y1="' + (mT - 6) + '" x2="' + zeroX + '" y2="' + (H - mB + 6) + '" stroke="' + PALETTE.muted + '" stroke-width="1"/>');
    s.push('<text x="' + zeroX + '" y="' + (mT - 11) + '" text-anchor="middle" class="axis">0</text>');
    s.push('<text x="' + (zeroX - half * 0.5) + '" y="' + (H - mB + 20) + '" text-anchor="middle" class="axis">▼ menos frecuente</text>');
    s.push('<text x="' + (zeroX + half * 0.5) + '" y="' + (H - mB + 20) + '" text-anchor="middle" class="axis">más frecuente ▲</text>');

    for (var r = 0; r < rows.length; r++) {
      var it = rows[r];
      var y = mT + r * rowH;
      var w = (Math.abs(it.value) / maxAbs) * half;
      var x = it.value >= 0 ? zeroX : zeroX - w;
      var color = it.value >= 0 ? PALETTE.secondary : "#B3261E";
      var tip = it.tip || (it.label + ": " + (it.value >= 0 ? "+" : "") + it.value.toFixed(1) + " pts");
      s.push('<text x="' + (mL - 8) + '" y="' + (y + 14) + '" text-anchor="end" class="row-label">' + esc(it.label) + '</text>');
      s.push('<rect x="' + x.toFixed(1) + '" y="' + (y + 4) + '" width="' + Math.max(1, w).toFixed(1) + '" height="' + (rowH - 10) + '" rx="0" fill="' + color + '" data-tip="' + esc(tip) + '" class="bar" tabindex="0"/>');
      var vx = it.value >= 0 ? x + w + 6 : x - 6;
      var anchor = it.value >= 0 ? "start" : "end";
      s.push('<text x="' + vx.toFixed(1) + '" y="' + (y + 14) + '" text-anchor="' + anchor + '" class="bar-value">' + (it.value >= 0 ? "+" : "") + it.value.toFixed(1) + '</text>');
    }
    s.push("</svg>");
    container.innerHTML = s.join("");
    markScrollable(container);
  }

  /* ------------------------------------------------------------------ */
  /* Heatmap número × mes / número × día                                 */
  /* ------------------------------------------------------------------ */
  /**
   * data: { rows:[números], cols: cantidad, matrix: {n: [conteos]}, colTotals, colType }
   * colLabels: ['Ene',...] o ['Dom',...]
   */
  function heatmap(container, data, colLabels, opts) {
    opts = opts || {};
    var labelW = 44, headH = 30, cellGap = 2;
    var cellW = opts.cellW || 72;
    var cellH = opts.cellH || 22;
    var W = labelW + data.cols * cellW + 150; // espacio para leyenda
    var H = headH + data.rows.length * cellH + 46;

    // escala de color: mínimo -> máximo
    var maxV = 0, minV = Infinity;
    for (var i = 0; i < data.rows.length; i++) {
      var arr = data.matrix[data.rows[i]];
      for (var c = 0; c < arr.length; c++) {
        maxV = Math.max(maxV, arr[c]);
        minV = Math.min(minV, arr[c]);
      }
    }
    if (!isFinite(minV)) minV = 0;

    function scale(v) {
      var t = maxV === minV ? 0.5 : (v - minV) / (maxV - minV);
      // papel -> rojo spot -> tinta (caliente)
      if (t < 0.72) {
        var u = t / 0.72;
        return lerpColor([245, 241, 232], [232, 53, 43], u);
      }
      var u2 = (t - 0.72) / 0.28;
      return lerpColor([232, 53, 43], [17, 17, 17], u2);
    }

    var s = [];
    s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.ariaLabel || "Mapa de calor") + '" class="chart">');
    patternSeq++;
    var hatchId = "kino-hatch-" + patternSeq;
    s.push(hatchDefs(hatchId));
    var hotCut = minV + (maxV - minV) * 0.75;

    // encabezados de columnas
    for (var col = 0; col < data.cols; col++) {
      var cx = labelW + col * cellW + cellW / 2;
      s.push('<text x="' + cx + '" y="' + (headH - 8) + '" text-anchor="middle" class="axis">' + esc(colLabels[col] || col) + '</text>');
    }

    // celdas
    for (var r = 0; r < data.rows.length; r++) {
      var num = data.rows[r];
      var ry = headH + r * cellH;
      s.push('<text x="' + (labelW - 8) + '" y="' + (ry + cellH / 2 + 3.5) + '" text-anchor="end" class="row-label">' + num + '</text>');
      var rowArr = data.matrix[num];
      for (var cc = 0; cc < data.cols; cc++) {
        var val = rowArr[cc];
        var rgb = scale(val);
        var dark = (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) > 150;
        var x = labelW + cc * cellW;
        var label = colLabels[cc] || String(cc);
        var tip = "Número " + num + " · " + label + ": " + val + " apariciones";
        s.push('<rect x="' + (x + cellGap / 2) + '" y="' + (ry + cellGap / 2) + '" width="' + (cellW - cellGap) + '" height="' + (cellH - cellGap) +
          '" rx="2" fill="rgb(' + rgb.join(",") + ')" data-tip="' + esc(tip) + '" class="cell" tabindex="0"/>');
        s.push('<text x="' + (x + cellW / 2) + '" y="' + (ry + cellH / 2 + 3.5) + '" text-anchor="middle" class="cell-value" fill="' + (dark ? "#111111" : "#FFFFFF") + '">' + val + '</text>');
        // trama: el cuartil alto se lee aunque el color no se distinga
        if (val >= hotCut) {
          s.push('<rect x="' + (x + cellGap / 2) + '" y="' + (ry + cellGap / 2) + '" width="' + (cellW - cellGap) + '" height="' + (cellH - cellGap) +
            '" fill="url(#' + hatchId + ')" pointer-events="none" class="hatch"/>');
        }
      }
    }

    // leyenda
    var lx = labelW + data.cols * cellW + 24;
    var ly = headH + 4;
    var lh = 140, lw = 22;
    var steps = 24;
    for (var st = 0; st < steps; st++) {
      var t2 = 1 - st / (steps - 1);
      var colr = scale(minV + t2 * (maxV - minV));
      s.push('<rect x="' + lx + '" y="' + (ly + st * (lh / steps)) + '" width="' + lw + '" height="' + (lh / steps + 0.5) + '" fill="rgb(' + colr.join(",") + ')"/>');
    }
    s.push('<text x="' + (lx + lw + 6) + '" y="' + (ly + 8) + '" class="axis">' + maxV + '</text>');
    s.push('<text x="' + (lx + lw + 6) + '" y="' + (ly + lh) + '" class="axis">' + minV + '</text>');
    s.push('<text x="' + lx + '" y="' + (ly + lh + 22) + '" class="axis-title">apariciones</text>');
    s.push('<rect x="' + lx + '" y="' + (ly + lh + 30) + '" width="16" height="11" fill="url(#' + hatchId + ')" stroke="' + PALETTE.primary + '" stroke-width="0.6" pointer-events="none" class="hatch"/>');
    s.push('<text x="' + (lx + 22) + '" y="' + (ly + lh + 40) + '" class="axis">trama: cuartil alto</text>');

    s.push("</svg>");
    container.innerHTML = s.join("");
    markScrollable(container);
  }

  function lerpColor(a, b, t) {
    t = Math.max(0, Math.min(1, t));
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  /* ------------------------------------------------------------------ */
  /* Líneas (tendencias móviles)                                         */
  /* ------------------------------------------------------------------ */
  /**
   * series: [{name, points: [valor]}] — misma longitud.
   * xLabels: etiquetas por índice.
   * opts: { yMin, yMax, refValue (p. ej. 1.0), refLabel }
   */
  function lineChart(container, series, xLabels, opts) {
    opts = opts || {};
    var W = 960, H = 340;
    var mL = 52, mR = 120, mT = 24, mB = 46;
    var plotW = W - mL - mR, plotH = H - mT - mB;

    var yMin = opts.yMin, yMax = opts.yMax;
    if (yMin === undefined || yMax === undefined) {
      var lo = Infinity, hi = -Infinity;
      for (var i = 0; i < series.length; i++) {
        for (var p = 0; p < series[i].points.length; p++) {
          lo = Math.min(lo, series[i].points[p]);
          hi = Math.max(hi, series[i].points[p]);
        }
      }
      if (!isFinite(lo)) { lo = 0; hi = 1; }
      var pad = (hi - lo) * 0.15 || 0.1;
      yMin = yMin !== undefined ? yMin : lo - pad;
      yMax = yMax !== undefined ? yMax : hi + pad;
    }
    if (yMax === yMin) yMax = yMin + 1;

    var n = series.length ? series[0].points.length : 0;
    function px(i) { return mL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW); }
    function py(v) { return mT + plotH - ((v - yMin) / (yMax - yMin)) * plotH; }

    var s = [];
    s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.ariaLabel || "Gráfico de líneas") + '" class="chart">');

    // rejilla Y
    var ticks = 5;
    for (var t = 0; t <= ticks; t++) {
      var v = yMin + ((yMax - yMin) / ticks) * t;
      var y = py(v);
      s.push('<line x1="' + mL + '" y1="' + y + '" x2="' + (W - mR) + '" y2="' + y + '" stroke="' + PALETTE.grid + '"/>');
      s.push('<text x="' + (mL - 7) + '" y="' + (y + 3.5) + '" text-anchor="end" class="axis">' + (Math.round(v * 100) / 100) + '</text>');
    }

    // referencia 1.0 (línea + leyenda arriba a la izquierda)
    if (opts.refValue !== undefined && opts.refValue >= yMin && opts.refValue <= yMax) {
      var ry = py(opts.refValue);
      var refTxt = opts.refLabel || "esperado";
      s.push('<line x1="' + mL + '" y1="' + ry + '" x2="' + (W - mR) + '" y2="' + ry + '" stroke="' + PALETTE.accent + '" stroke-width="1.5" stroke-dasharray="6 4"/>');
      s.push('<line x1="' + mL + '" y1="12" x2="' + (mL + 20) + '" y2="12" stroke="' + PALETTE.accent + '" stroke-width="1.5" stroke-dasharray="6 4"/>');
      s.push('<text x="' + (mL + 26) + '" y="12" dominant-baseline="middle" class="ref-label">' + esc(refTxt) + '</text>');
    }

    // eje X: ~6 etiquetas
    if (xLabels && xLabels.length) {
      var stepL = Math.max(1, Math.ceil(xLabels.length / 6));
      for (var xi = 0; xi < xLabels.length; xi += stepL) {
        s.push('<text x="' + px(xi) + '" y="' + (mT + plotH + 18) + '" text-anchor="middle" class="axis">' + esc(xLabels[xi]) + '</text>');
      }
    }

    // líneas + etiqueta directa al final
    for (var si = 0; si < series.length; si++) {
      var ser = series[si];
      var style = SERIES[si % SERIES.length];
      var d = [];
      for (var pi = 0; pi < ser.points.length; pi++) {
        d.push((pi === 0 ? "M" : "L") + px(pi).toFixed(1) + " " + py(ser.points[pi]).toFixed(1));
      }
      s.push('<path d="' + d.join(" ") + '" fill="none" stroke="' + style.color + '" stroke-width="2.2"' +
        (style.dash ? ' stroke-dasharray="' + style.dash + '"' : "") + ' stroke-linejoin="round"/>');

      // puntos con tooltip (solo puntos de la última serie si hay muchos, si no todos)
      var dotStep = n > 60 ? Math.ceil(n / 60) : 1;
      for (var di = 0; di < ser.points.length; di += dotStep) {
        var tip = ser.name + " · " + (xLabels && xLabels[di] ? xLabels[di] : "#" + di) + ": " + (Math.round(ser.points[di] * 100) / 100);
        s.push('<circle cx="' + px(di).toFixed(1) + '" cy="' + py(ser.points[di]).toFixed(1) + '" r="3" fill="' + style.color + '" data-tip="' + esc(tip) + '" class="dot" tabindex="0"/>');
      }

      // etiqueta directa al final de la línea
      if (ser.points.length) {
        var lastY = py(ser.points[ser.points.length - 1]);
        s.push('<text x="' + (W - mR + 8) + '" y="' + (lastY + 4) + '" class="series-label" fill="' + style.color + '">' + esc(ser.name) + '</text>');
      }
    }

    s.push("</svg>");
    container.innerHTML = s.join("");
    markScrollable(container);
  }

  /* ------------------------------------------------------------------ */
  /* Donut simple (paridad)                                              */
  /* ------------------------------------------------------------------ */
  /** items: [{label, value, color}] */
  function donut(container, items, opts) {
    opts = opts || {};
    var W = 300, H = 240, cx = 120, cy = 120, r = 86, inner = 52;
    var total = 0;
    for (var i = 0; i < items.length; i++) total += items[i].value;
    total = total || 1;

    var s = [];
    s.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.ariaLabel || "Distribución") + '" class="chart donut">');
    var angle = -Math.PI / 2;
    for (var k = 0; k < items.length; k++) {
      var it = items[k];
      var frac = it.value / total;
      var a2 = angle + frac * Math.PI * 2;
      var large = frac > 0.5 ? 1 : 0;
      var x1 = cx + r * Math.cos(angle), y1 = cy + r * Math.sin(angle);
      var x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
      var xi2 = cx + inner * Math.cos(a2), yi2 = cy + inner * Math.sin(a2);
      var xi1 = cx + inner * Math.cos(angle), yi1 = cy + inner * Math.sin(angle);
      var path;
      if (frac >= 0.999) {
        path = "M" + (cx - r) + " " + cy + " A" + r + " " + r + " 0 1 1 " + (cx + r) + " " + cy +
          " A" + r + " " + r + " 0 1 1 " + (cx - r) + " " + cy +
          " M" + (cx - inner) + " " + cy + " A" + inner + " " + inner + " 0 1 0 " + (cx + inner) + " " + cy +
          " A" + inner + " " + inner + " 0 1 0 " + (cx - inner) + " " + cy;
        path = path; // se usa fill-rule evenodd
        s.push('<path d="' + path + '" fill="' + it.color + '" fill-rule="evenodd" data-tip="' + esc(it.label + ": " + it.value) + '" class="bar" tabindex="0"/>');
      } else {
        path = "M" + x1.toFixed(1) + " " + y1.toFixed(1) +
          " A" + r + " " + r + " 0 " + large + " 1 " + x2.toFixed(1) + " " + y2.toFixed(1) +
          " L" + xi2.toFixed(1) + " " + yi2.toFixed(1) +
          " A" + inner + " " + inner + " 0 " + large + " 0 " + xi1.toFixed(1) + " " + yi1.toFixed(1) + " Z";
        s.push('<path d="' + path + '" fill="' + it.color + '" data-tip="' + esc(it.label + ": " + it.value) + '" class="bar" tabindex="0"/>');
      }
      angle = a2;
    }
    // centro
    if (opts.centerTop) {
      s.push('<text x="' + cx + '" y="' + (cy - 2) + '" text-anchor="middle" class="donut-value">' + esc(opts.centerTop) + '</text>');
      s.push('<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" class="axis">' + esc(opts.centerBottom || "") + '</text>');
    }
    // leyenda
    var lx = 216, ly = 60;
    for (var L = 0; L < items.length; L++) {
      var yy = ly + L * 26;
      s.push('<rect x="' + lx + '" y="' + (yy - 10) + '" width="12" height="12" rx="0" fill="' + items[L].color + '"/>');
      s.push('<text x="' + (lx + 18) + '" y="' + (yy + 1) + '" class="legend-text">' + esc(items[L].label + " (" + items[L].value + ")") + '</text>');
    }
    s.push("</svg>");
    container.innerHTML = s.join("");
    markScrollable(container);
  }

  return {
    barChart: barChart,
    divergingBars: divergingBars,
    heatmap: heatmap,
    lineChart: lineChart,
    donut: donut,
    PALETTE: PALETTE,
    SERIES: SERIES
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = KinoCharts;
