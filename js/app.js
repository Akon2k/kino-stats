/*
 * app.js — Lógica de la interfaz
 * Une data/draws.js + js/stats.js + js/charts.js. Sin dependencias externas.
 */
"use strict";

(function () {

  /* ============================================================ */
  /* Estado                                                       */
  /* ============================================================ */

  var DATA = (typeof window !== "undefined" && window.KINO_DATA) || [];
  var META = (typeof window !== "undefined" && window.KINO_META) || {};

  var TITLES = {
    resumen: "Resumen",
    frecuencias: "Frecuencias",
    heatmaps: "Heatmaps",
    tendencias: "Tendencias",
    buscador: "Buscador",
    sugerencia: "Combinación sugerida",
    "mi-combinacion": "Cartón",
    probabilidades: "Probabilidades"
  };

  var state = {
    view: "resumen",
    game: "KINO",
    range: "all",
    from: "",
    to: "",
    freqSort: { key: "number", dir: "asc" },
    trendNumbers: [],       // números elegidos en la línea de tiempo (máx 4)
    searchMode: "draw",
    searchMatch: "all",
    selectedNumbers: [],    // números elegidos en el buscador
    mineNumbers: [],        // números de "Mi combinación"
    sugSeed: null
  };

  var cache = { draws: null, key: "" };

  /* ============================================================ */
  /* Utilidades DOM                                               */
  /* ============================================================ */

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function numCell(v) {
    var td = el("td", "num");
    td.textContent = v;
    return td;
  }

  /* ============================================================ */
  /* Datos filtrados                                              */
  /* ============================================================ */

  function isoDate(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function shiftYears(iso, years) {
    var p = iso.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setFullYear(d.getFullYear() + years);
    return isoDate(d);
  }

  /** Sorteos según juego + rango global. */
  function getDraws() {
    var key = state.game + "|" + state.range + "|" + state.from + "|" + state.to;
    if (cache.key === key && cache.draws) return cache.draws;

    var d = KinoStats.filterDraws(DATA, { game: state.game });

    if (state.range === "1000" || state.range === "500" || state.range === "100") {
      d = d.slice(-parseInt(state.range, 10));
    } else if (state.range === "1y" || state.range === "2y") {
      if (d.length) {
        var years = state.range === "1y" ? -1 : -2;
        var cutoff = shiftYears(d[d.length - 1].d, years);
        d = d.filter(function (x) { return x.d >= cutoff; });
      }
    } else if (state.range === "custom") {
      var from = state.from || null;
      var to = state.to || null;
      d = d.filter(function (x) { return (!from || x.d >= from) && (!to || x.d <= to); });
    }

    cache.draws = d;
    cache.key = key;
    return d;
  }

  /* ============================================================ */
  /* Tooltip                                                      */
  /* ============================================================ */

  var tooltip = null;

  function showTip(text, x, y) {
    if (!tooltip) tooltip = $("#tooltip");
    tooltip.textContent = text;
    tooltip.hidden = false;
    var pad = 14;
    var r = tooltip.getBoundingClientRect();
    var tx = x + pad, ty = y + pad;
    if (tx + r.width > window.innerWidth - 8) tx = x - r.width - pad;
    if (ty + r.height > window.innerHeight - 8) ty = y - r.height - pad;
    tooltip.style.left = Math.max(4, tx) + "px";
    tooltip.style.top = Math.max(4, ty) + "px";
  }

  function hideTip() {
    if (!tooltip) tooltip = $("#tooltip");
    if (tooltip) tooltip.hidden = true;
  }

  function bindTooltip() {
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tip]") : null;
      if (t) showTip(t.getAttribute("data-tip"), e.clientX, e.clientY);
    });
    document.addEventListener("mousemove", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tip]") : null;
      if (t && tooltip && !tooltip.hidden) showTip(t.getAttribute("data-tip"), e.clientX, e.clientY);
      else if (!t) hideTip();
    });
    document.addEventListener("mouseout", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tip]") : null;
      if (t) hideTip();
    });
    document.addEventListener("focusin", function (e) {
      var t = e.target.closest ? e.target.closest("[data-tip]") : null;
      if (t) {
        var r = t.getBoundingClientRect();
        showTip(t.getAttribute("data-tip"), r.left + r.width / 2, r.bottom);
      }
    });
    document.addEventListener("focusout", hideTip);
  }

  /* ============================================================ */
  /* Cabecera: juego, rango, KPIs, meta lateral                    */
  /* ============================================================ */

  function initFilters() {
    var sel = $("#f-game");
    var games = KinoStats.listGames(DATA);
    games.forEach(function (g) {
      var o = document.createElement("option");
      o.value = g.code;
      o.textContent = g.name + " (" + g.draws + ")";
      if (g.code === "KINO") o.selected = true;
      sel.appendChild(o);
    });

    // límites de fechas para el rango personalizado
    if (DATA.length) {
      $("#f-from").min = DATA[0].d;
      $("#f-from").max = DATA[DATA.length - 1].d;
      $("#f-to").min = DATA[0].d;
      $("#f-to").max = DATA[DATA.length - 1].d;
      $("#q-date").min = DATA[0].d;
      $("#q-date").max = DATA[DATA.length - 1].d;
    }

    sel.addEventListener("change", function () {
      state.game = sel.value;
      renderAll();
    });

    $("#f-range").addEventListener("change", function (e) {
      state.range = e.target.value;
      var custom = state.range === "custom";
      $("#f-from-wrap").hidden = !custom;
      $("#f-to-wrap").hidden = !custom;
      if (custom && !state.from && DATA.length) {
        state.from = DATA[0].d;
        state.to = DATA[DATA.length - 1].d;
        $("#f-from").value = state.from;
        $("#f-to").value = state.to;
      }
      renderAll();
    });

    $("#f-from").addEventListener("change", function (e) { state.from = e.target.value; renderAll(); });
    $("#f-to").addEventListener("change", function (e) { state.to = e.target.value; renderAll(); });
  }

  function renderSideMeta() {
    var box = $("#side-meta");
    clear(box);
    var rows = [
      ["Sorteos en archivo", META.total || DATA.length],
      ["Juego activo", KinoStats.gameName(state.game)],
      ["Sorteos del juego", String(KinoStats.filterDraws(DATA, { game: state.game }).length)],
      ["Datos al", META.last_date ? KinoStats.fmtDate(META.last_date) : "—"],
      ["Actualizado", META.fetched_at ? META.fetched_at.slice(0, 10) : "—"]
    ];
    rows.forEach(function (r) {
      var row = el("div", "side-meta-row");
      row.appendChild(el("span", null, r[0]));
      row.appendChild(el("b", null, String(r[1])));
      box.appendChild(row);
    });
  }

  function renderKPIs(draws) {
    $("#kpi-draws").innerHTML = "";
    $("#kpi-draws").textContent = draws.length ? String(draws.length) : "—";

    if (draws.length) {
      $("#kpi-period").textContent = KinoStats.fmtDate(draws[0].d) + " – " + KinoStats.fmtDate(draws[draws.length - 1].d);
      var last = draws[draws.length - 1];
      $("#kpi-last").innerHTML = "";
      var a = el("span", null, "#" + last.n);
      var sub = el("span", "sub", " " + KinoStats.fmtDate(last.d));
      $("#kpi-last").appendChild(a);
      $("#kpi-last").appendChild(sub);

      var f = KinoStats.frequencies(draws, state.game);
      var hot = f.numbers.slice().sort(function (x, y) { return y.count - x.count; })[0];
      var cold = KinoStats.laggards(draws, state.game)[0];

      $("#kpi-hot").innerHTML = "";
      $("#kpi-hot").appendChild(document.createTextNode(String(hot.number)));
      $("#kpi-hot").appendChild(el("span", "sub", hot.count + " veces"));

      $("#kpi-cold").innerHTML = "";
      $("#kpi-cold").appendChild(document.createTextNode(cold.gapDraws === null ? "—" : String(cold.number)));
      $("#kpi-cold").appendChild(el("span", "sub", cold.gapDraws === null ? "nunca" : cold.gapDraws + " sorteos"));
    } else {
      $("#kpi-period").textContent = "—";
      $("#kpi-last").textContent = "—";
      $("#kpi-hot").textContent = "—";
      $("#kpi-cold").textContent = "—";
    }
  }

  /* ============================================================ */
  /* Vista: Resumen                                               */
  /* ============================================================ */

  function renderResumen(draws) {
    var sub = $("#res-freq-sub");
    var chartBox = $("#res-freq-chart");

    if (!draws.length) {
      sub.textContent = "Sin sorteos en el rango seleccionado.";
      chartBox.innerHTML = "";
      clear($("#res-recent").querySelector("tbody"));
      clear($("#res-laggards").querySelector("tbody"));
      $("#res-parity-sub").textContent = "—";
      $("#res-parity-chart").innerHTML = "";
      return;
    }

    var f = KinoStats.frequencies(draws, state.game);
    sub.textContent = draws.length + " sorteos · esperado por número: " + f.expected.toFixed(1) + " apariciones";

    KinoCharts.barChart(chartBox,
      f.numbers.map(function (r) {
        return {
          label: String(r.number),
          value: r.count,
          tip: "Número " + r.number + ": " + r.count + " apariciones (" + KinoStats.fmtPct(r.pct) + " de los sorteos) · desviación " +
               (r.deviation >= 0 ? "+" : "") + r.deviation.toFixed(1) + "% · último: " + (r.lastDraw ? "#" + r.lastDraw + " (" + KinoStats.fmtDate(r.lastDate) + ")" : "nunca"),
          highlight: r.count === Math.max.apply(null, f.numbers.map(function (x) { return x.count; }))
        };
      }),
      { refLine: { value: f.expected, label: "esperado (" + f.expected.toFixed(1) + ")" }, ariaLabel: "Frecuencia de los 25 números" });

    // últimos sorteos (5 filas: el pliego cabe en el primer viewport)
    var tbody = $("#res-recent").querySelector("tbody");
    clear(tbody);
    draws.slice(-5).reverse().forEach(function (d) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell("#" + d.n));
      tr.appendChild(numCell(KinoStats.fmtDate(d.d)));
      var td = el("td");
      var span = el("span", "numbers-cell", d.g[state.game].x.join(" "));
      td.appendChild(span);
      tr.appendChild(td);
      tbody.appendChild(tr);
    });

    // paridad
    var par = KinoStats.parity(draws, state.game);
    $("#res-parity-sub").textContent = "En promedio salen " + par.meanOdd.toFixed(1) + " impares por sorteo (de 14 números)";
    KinoCharts.barChart($("#res-parity-chart"),
      par.rows.map(function (r) {
        return {
          label: String(r.odd),
          value: r.count,
          tip: r.odd + " impares / " + r.even + " pares: " + r.count + " sorteos (" + KinoStats.fmtPct(draws.length ? (r.count / draws.length) * 100 : 0) + ")"
        };
      }),
      { height: 340, barColor: "#111111", ariaLabel: "Distribución de impares por sorteo", yLabel: "sorteos" });

    // atrasados (la barra codifica apariciones históricas, la columna lo declara)
    var lag = KinoStats.laggards(draws, state.game).slice(0, 5);
    var lagCounts = lag.map(function (r) { return r.count || 0; });
    var maxCount = Math.max.apply(null, lagCounts) || 1;
    var minCount = Math.min.apply(null, lagCounts);
    var spanCount = Math.max(1, maxCount - minCount);
    var lbody = $("#res-laggards").querySelector("tbody");
    clear(lbody);
    lag.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell(String(r.number)));
      tr.appendChild(numCell(r.gapDraws === null ? "nunca" : r.gapDraws + " sorteos"));
      tr.appendChild(numCell(r.lastDraw ? "#" + r.lastDraw + " · " + KinoStats.fmtDate(r.lastDate) : "—"));
      var td = el("td");
      var bar = el("span", "mini-bar");
      var fill = document.createElement("i");
      var width = 10 + ((r.count || 0) - minCount) / spanCount * 90;
      fill.style.width = width.toFixed(1) + "%";
      bar.appendChild(fill);
      td.appendChild(bar);
      td.setAttribute("data-tip", (r.count || 0) + " apariciones históricas en el rango · " +
        (r.gapDraws === null ? "nunca ha salido" : r.gapDraws + " sorteos sin salir (" + (r.gapDays || 0) + " días)"));
      tr.appendChild(td);
      lbody.appendChild(tr);
    });

    // tira de combinación sugerida al pie del pliego
    var sugBox = $("#res-sug");
    clear(sugBox);
    var sug = KinoStats.suggest(draws, state.game, { seed: state.sugSeed || 3315 });
    if (sug) {
      sug.numbers.forEach(function (n) {
        sugBox.appendChild(el("span", "chip chip-static", String(n)));
      });
    }
  }

  /* ============================================================ */
  /* Vista: Frecuencias                                           */
  /* ============================================================ */

  function renderFrecuencias(draws) {
    var chartBox = $("#freq-chart");
    var tbody = $("#freq-table").querySelector("tbody");

    if (!draws.length) {
      $("#freq-sub").textContent = "Sin sorteos en el rango seleccionado.";
      chartBox.innerHTML = "";
      clear(tbody);
      return;
    }

    var f = KinoStats.frequencies(draws, state.game);
    $("#freq-sub").textContent =
      draws.length + " sorteos · " + f.totalNumbers + " números extraídos · esperado por número: " +
      f.expected.toFixed(1) + " (" + KinoStats.fmtPct(100 / 25) + " de las apariciones)";

    KinoCharts.barChart(chartBox,
      f.numbers.map(function (r) {
        return {
          label: String(r.number),
          value: r.count,
          tip: "Número " + r.number + ": " + r.count + " apariciones · " + KinoStats.fmtPct(r.pct) + " de sorteos · esperado " +
               r.expected.toFixed(1) + " · desviación " + (r.deviation >= 0 ? "+" : "") + r.deviation.toFixed(1) + "%"
        };
      }),
      { refLine: { value: f.expected, label: "esperado" }, ariaLabel: "Apariciones por número" });

    renderFreqTable(f);
  }

  function renderFreqTable(f) {
    var s = state.freqSort;
    var rows = f.numbers.slice();
    rows.sort(function (a, b) {
      var av = a[s.key], bv = b[s.key];
      if (av === null) av = -1;
      if (bv === null) bv = -1;
      var r = (av < bv ? -1 : av > bv ? 1 : 0);
      return s.dir === "asc" ? r : -r;
    });

    var tbody = $("#freq-table").querySelector("tbody");
    clear(tbody);
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell(String(r.number)));
      tr.appendChild(numCell(String(r.count)));
      tr.appendChild(numCell(KinoStats.fmtPct(r.pct)));
      tr.appendChild(numCell(r.expected.toFixed(1)));
      var dev = numCell((r.deviation >= 0 ? "+" : "") + r.deviation.toFixed(1) + "%");
      dev.classList.add(r.deviation >= 0 ? "dev-up" : "dev-down");
      tr.appendChild(dev);
      tr.appendChild(numCell(r.gapDraws === null ? "nunca" : r.gapDraws + " sorteos"));
      tr.appendChild(numCell(r.lastDraw ? "#" + r.lastDraw + " · " + KinoStats.fmtDate(r.lastDate) : "—"));
      tbody.appendChild(tr);
    });

    $$("#freq-table .sortable").forEach(function (th) {
      th.classList.remove("asc", "desc");
      if (th.getAttribute("data-sort") === s.key) th.classList.add(s.dir);
    });
  }

  function bindFreqSort() {
    $$("#freq-table .sortable").forEach(function (th) {
      th.addEventListener("click", function () {
        var key = th.getAttribute("data-sort");
        if (state.freqSort.key === key) {
          state.freqSort.dir = state.freqSort.dir === "asc" ? "desc" : "asc";
        } else {
          state.freqSort.key = key;
          state.freqSort.dir = key === "number" ? "asc" : "desc";
        }
        renderFrecuencias(getDraws());
      });
      th.setAttribute("tabindex", "0");
      th.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); th.click(); }
      });
    });
  }

  /* ============================================================ */
  /* Vista: Heatmaps                                              */
  /* ============================================================ */

  function renderHeatmaps(draws) {
    if (!draws.length) {
      $("#heat-month").innerHTML = "";
      $("#heat-dow").innerHTML = "";
      return;
    }
    var hm = KinoStats.heatmap(draws, state.game, "month");
    KinoCharts.heatmap($("#heat-month"), hm, KinoStats.MESES, { ariaLabel: "Número por mes" });

    var hd = KinoStats.heatmap(draws, state.game, "weekday");
    KinoCharts.heatmap($("#heat-dow"), hd, KinoStats.DIAS, { cellW: 96, ariaLabel: "Número por día de la semana" });
  }

  /* ============================================================ */
  /* Vista: Tendencias                                            */
  /* ============================================================ */

  function initTrendPicker() {
    var box = $("#trend-picker");
    clear(box);
    KinoStats.NUMBERS.forEach(function (n) {
      var b = el("button", "chip", String(n));
      b.type = "button";
      b.setAttribute("data-n", n);
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("data-tip", "Número " + n);
      b.addEventListener("click", function () { toggleTrendNumber(n); });
      box.appendChild(b);
    });
  }

  function toggleTrendNumber(n) {
    var idx = state.trendNumbers.indexOf(n);
    if (idx >= 0) {
      state.trendNumbers.splice(idx, 1);
    } else {
      if (state.trendNumbers.length >= 4) state.trendNumbers.shift();
      state.trendNumbers.push(n);
    }
    renderTendencias(getDraws());
  }

  function renderTendencias(draws) {
    var lineBox = $("#trend-line");
    var deltaBox = $("#trend-delta");

    if (draws.length < 40) {
      lineBox.innerHTML = '<p class="hint">Se necesitan al menos 40 sorteos en el rango para ver tendencias.</p>';
      deltaBox.innerHTML = "";
      $("#trend-delta-sub").textContent = "—";
      return;
    }

    var delta = KinoStats.trendDelta(draws, state.game, Math.min(100, Math.floor(draws.length / 2)));

    // selección por defecto: 3 con mayor variación
    if (!state.trendNumbers.length) {
      state.trendNumbers = [delta.rows[0].number, delta.rows[1].number, delta.rows[2].number];
    }

    // chips activos
    $$("#trend-picker .chip").forEach(function (b) {
      var n = +b.getAttribute("data-n");
      var on = state.trendNumbers.indexOf(n) >= 0;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });

    var roll = KinoStats.rollingFrequencies(draws, state.game, 100, Math.max(10, Math.floor(draws.length / 40)));
    $("#trend-window").textContent = roll.windowSize;

    var series = state.trendNumbers.map(function (n) {
      return {
        name: "Nº " + n,
        points: roll.windows.map(function (w) { return w.rates[n]; })
      };
    });
    var xLabels = roll.windows.map(function (w) { return w.from.slice(5).replace("-", "/"); });
    KinoCharts.lineChart(lineBox, series, xLabels, {
      refValue: 1,
      refLabel: "esperado (1.00)",
      ariaLabel: "Frecuencia móvil por número"
    });

    // barras de cambio: 8 subidas + 8 bajadas
    var up = delta.rows.slice(0, 8);
    var down = delta.rows.slice(-8).reverse();
    var barRows = up.concat(down).map(function (r) {
      return {
        label: "Nº " + r.number,
        value: Math.round(r.delta * 10) / 10,
        tip: "Número " + r.number + ": últimos " + delta.recent + " sorteos " + KinoStats.fmtPct(r.recentPct) +
             " vs. histórico " + KinoStats.fmtPct(r.oldPct) + " (" + (r.delta >= 0 ? "+" : "") + r.delta.toFixed(1) + " pts)"
      };
    });
    KinoCharts.divergingBars(deltaBox, barRows, { ariaLabel: "Variación de frecuencia reciente" });
    $("#trend-delta-sub").textContent =
      "Comparación de los últimos " + delta.recentDraws + " sorteos contra los " + delta.oldDraws + " anteriores (variación en puntos porcentuales de sorteos en que sale el número)";
  }

  /* ============================================================ */
  /* Vista: Buscador                                              */
  /* ============================================================ */

  function initBuscador() {
    var picker = $("#num-picker");
    clear(picker);
    KinoStats.NUMBERS.forEach(function (n) {
      var b = el("button", "chip", String(n));
      b.type = "button";
      b.setAttribute("data-n", n);
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("data-tip", "Agregar número " + n + " al criterio");
      b.addEventListener("click", function () {
        var i = state.selectedNumbers.indexOf(n);
        if (i >= 0) state.selectedNumbers.splice(i, 1);
        else state.selectedNumbers.push(n);
        state.selectedNumbers.sort(function (a, b2) { return a - b2; });
        b.classList.toggle("is-on", i < 0);
        b.setAttribute("aria-pressed", i < 0 ? "true" : "false");
        $("#search-count").textContent = state.selectedNumbers.length
          ? state.selectedNumbers.length + " números seleccionados"
          : "";
      });
      picker.appendChild(b);
    });

    $$('input[name="mode"]').forEach(function (r) {
      r.addEventListener("change", function () {
        state.searchMode = r.value;
        $("#q-draw-wrap").hidden = r.value !== "draw";
        $("#q-date-wrap").hidden = r.value !== "date";
        $("#q-numbers-wrap").hidden = r.value !== "numbers";
      });
    });

    $$('input[name="match"]').forEach(function (r) {
      r.addEventListener("change", function () { state.searchMatch = r.value; });
    });

    $("#q-clear").addEventListener("click", function () {
      state.selectedNumbers = [];
      $$("#num-picker .chip").forEach(function (b) {
        b.classList.remove("is-on");
        b.setAttribute("aria-pressed", "false");
      });
      $("#search-count").textContent = "";
    });

    $("#search-form").addEventListener("submit", function (e) {
      e.preventDefault();
      runSearch();
    });
  }

  function runSearch() {
    var query = {};
    if (state.searchMode === "draw") {
      var v = parseInt($("#q-draw").value, 10);
      if (isNaN(v)) { $("#search-sub").textContent = "Ingresa un número de sorteo válido."; return; }
      query.drawNumber = v;
    } else if (state.searchMode === "date") {
      if (!$("#q-date").value) { $("#search-sub").textContent = "Selecciona una fecha."; return; }
      query.date = $("#q-date").value;
    } else {
      if (!state.selectedNumbers.length) { $("#search-sub").textContent = "Elige al menos un número (1–25)."; return; }
      query.contains = state.selectedNumbers;
      query.mode = state.searchMatch;
    }

    var results = KinoStats.search(DATA, state.game, query);
    var tbody = $("#search-results").querySelector("tbody");
    clear(tbody);

    $("#search-count").textContent = results.length + " resultado" + (results.length === 1 ? "" : "s");
    $("#search-sub").textContent = results.length
      ? "Mostrando hasta 200 de " + results.length + " sorteos encontrados (juego: " + KinoStats.gameName(state.game) + ")."
      : "Sin resultados para ese criterio dentro del juego " + KinoStats.gameName(state.game) + ".";

    results.slice(0, 200).forEach(function (d) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell("#" + d.n));
      tr.appendChild(numCell(KinoStats.fmtDate(d.d)));
      var td = el("td");
      td.appendChild(el("span", "numbers-cell", d.g[state.game].x.join(" ")));
      tr.appendChild(td);

      var td2 = el("td", "num");
      if (query.contains) {
        var set = {};
        d.g[state.game].x.forEach(function (x) { set[x] = true; });
        var hits = query.contains.filter(function (x) { return set[x]; }).length;
        td2.textContent = hits + "/" + query.contains.length;
      } else {
        td2.textContent = "—";
      }
      tr.appendChild(td2);
      tbody.appendChild(tr);
    });
  }

  /* ============================================================ */
  /* Vista: Sugerencia                                            */
  /* ============================================================ */

  function renderSugerencia(draws) {
    var ballsBox = $("#sug-balls");
    var tbody = $("#sug-detail").querySelector("tbody");
    clear(ballsBox);
    clear(tbody);

    if (draws.length < 30) {
      $("#sug-sub").textContent = "Se necesitan al menos 30 sorteos en el rango para calcular la sugerencia.";
      $("#sug-meta").textContent = "";
      return;
    }

    var sug = KinoStats.suggest(draws, state.game, { seed: state.sugSeed });
    if (!sug) {
      $("#sug-sub").textContent = "No hay suficientes datos en el rango seleccionado.";
      return;
    }
    state.sugSeed = sug.seed;

    $("#sug-sub").textContent =
      "Basada en " + draws.length + " sorteos del juego " + KinoStats.gameName(state.game) +
      " · frecuencia de los últimos " + sug.recentN + " sorteos, frecuencia histórica y atraso.";

    sug.numbers.forEach(function (n, i) {
      var b = el("span", "ball", String(n));
      b.style.animationDelay = (i * 40) + "ms";
      b.setAttribute("data-tip", "Número " + n + " · puntaje " + sug.detail[i].score.toFixed(3) + " · " + sug.detail[i].tags.join(", "));
      ballsBox.appendChild(b);
    });

    $("#sug-meta").textContent = "Semilla #" + sug.seed + " · impares: " +
      sug.numbers.filter(function (n) { return n % 2 === 1; }).length +
      " · suma: " + sug.numbers.reduce(function (a, b) { return a + b; }, 0);

    sug.detail.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell(String(r.number)));
      tr.appendChild(numCell(r.score.toFixed(3)));
      tr.appendChild(numCell(KinoStats.fmtPct(r.allPct)));
      tr.appendChild(numCell(KinoStats.fmtPct(r.recentPct)));
      tr.appendChild(numCell(r.gapDraws === null ? "nunca" : r.gapDraws + " sorteos"));
      var td = el("td");
      td.textContent = r.tags.join(" · ");
      tr.appendChild(td);
      tbody.appendChild(tr);
    });
  }

  /* ============================================================ */
  /* Vista: Probabilidades                                        */
  /* ============================================================ */

  function fmtOneIn(x) {
    if (x >= 100) return "1 en " + Math.round(x).toLocaleString("es-CL");
    return "1 en " + (Math.round(x * 10) / 10).toLocaleString("es-CL");
  }

  function fmtProb(p) {
    var pct = p * 100;
    var digits = pct >= 1 ? 2 : pct >= 0.01 ? 4 : 7;
    return pct.toLocaleString("es-CL", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + "%";
  }

  function renderProbabilidades() {
    var odds = KinoStats.prizeOdds();
    var tbody = $("#prob-table").querySelector("tbody");
    clear(tbody);

    odds.rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell(r.hits + " aciertos"));
      tr.appendChild(numCell(r.ways.toLocaleString("es-CL")));
      tr.appendChild(numCell(fmtProb(r.prob)));
      tr.appendChild(numCell(fmtOneIn(r.oneIn)));
      tbody.appendChild(tr);
    });

    var total = document.createElement("tr");
    total.className = "row-total";
    total.appendChild(numCell("10 o más"));
    total.appendChild(numCell(odds.anyWays.toLocaleString("es-CL")));
    total.appendChild(numCell(fmtProb(odds.anyProb)));
    total.appendChild(numCell(fmtOneIn(odds.anyOneIn)));
    tbody.appendChild(total);

    $("#prob-total").textContent = fmtProb(odds.anyProb);
    $("#prob-total-in").textContent = fmtOneIn(odds.anyOneIn);
    $("#prob-jackpot").textContent = fmtOneIn(odds.rows[0].oneIn);
    $("#prob-comb").textContent = odds.total.toLocaleString("es-CL");
  }

  /* ============================================================ */
  /* Vista: Mi combinación                                        */
  /* ============================================================ */

  function initMine() {
    var picker = $("#mine-picker");
    clear(picker);
    KinoStats.NUMBERS.forEach(function (n) {
      var b = el("button", "carton-cell", String(n));
      b.type = "button";
      b.setAttribute("data-n", n);
      b.setAttribute("aria-pressed", "false");
      b.setAttribute("aria-label", "Número " + n);
      b.setAttribute("data-tip", "Marcar el " + n + " en el cartón");
      b.addEventListener("click", function () { toggleMineNumber(n, b); });
      picker.appendChild(b);
    });

    $("#carton-check").addEventListener("click", runCartonCheck);

    var nd = KinoStats.nextDraw(new Date());
    if (nd) $("#carton-target").textContent = nd.weekday.toLowerCase() + " " + nd.label;

    $("#mine-analyze").addEventListener("click", runMine);
    $("#mine-clear").addEventListener("click", function () {
      state.mineNumbers = [];
      syncMinePicker();
      $("#mine-results").hidden = true;
      setMineHint("");
    });
    $("#mine-use-sug").addEventListener("click", function () {
      var sug = KinoStats.suggest(getDraws(), state.game, { seed: state.sugSeed || 3315 });
      if (!sug) return;
      state.mineNumbers = sug.numbers.slice();
      syncMinePicker();
      runMine();
    });
  }

  function toggleMineNumber(n, btn) {
    var i = state.mineNumbers.indexOf(n);
    if (i >= 0) {
      state.mineNumbers.splice(i, 1);
    } else {
      if (state.mineNumbers.length >= 14) {
        setMineHint("Ya tienes 14 números: quita uno para cambiar.");
        return;
      }
      state.mineNumbers.push(n);
      state.mineNumbers.sort(function (a, b) { return a - b; });
    }
    btn.classList.toggle("is-on", i < 0);
    btn.setAttribute("aria-pressed", i < 0 ? "true" : "false");
    $("#carton-result").hidden = true;
    $$("#mine-picker .carton-cell").forEach(function (c) { c.classList.remove("is-match"); });
    setMineHint(state.mineNumbers.length + " de 14 marcados");
    $("#mine-results").hidden = true;
  }

  function syncMinePicker() {
    $$("#mine-picker .carton-cell").forEach(function (b) {
      var on = state.mineNumbers.indexOf(+b.getAttribute("data-n")) >= 0;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    setMineHint(state.mineNumbers.length + " de 14 marcados");
  }

  function setMineHint(txt) { $("#mine-count").textContent = txt; }

  function refreshCartonSelect() {
    var sel = $("#carton-draw");
    if (!sel) return;
    var draws = getDraws();
    var cur = sel.value;
    clear(sel);
    draws.slice(-60).reverse().forEach(function (d) {
      var o = document.createElement("option");
      o.value = d.n;
      o.textContent = "#" + d.n + " · " + KinoStats.fmtDate(d.d);
      sel.appendChild(o);
    });
    if (draws.length) {
      var has = draws.some(function (d) { return String(d.n) === cur; });
      sel.value = has ? cur : String(draws[draws.length - 1].n);
    }
  }

  function runCartonCheck() {
    if (state.mineNumbers.length !== 14) {
      setMineHint("Marca exactamente 14 números (llevas " + state.mineNumbers.length + ").");
      return;
    }
    var n = parseInt($("#carton-draw").value, 10);
    var res = KinoStats.checkAgainst(getDraws(), state.game, state.mineNumbers, n);
    if (!res) { setMineHint("Ese sorteo no está en el rango actual."); return; }

    $("#carton-result").hidden = false;
    $("#carton-result-draw").textContent = "#" + res.draw + " · " + KinoStats.fmtDate(res.date);
    $("#carton-hits").textContent = res.hits + " de 14";
    $("#carton-result-cat").textContent = res.hits >= 10
      ? "Categoría de " + res.hits + " aciertos · habrías obtenido premio"
      : "Sin premio · la categoría mínima es 10 aciertos";

    var win = $("#carton-winner");
    clear(win);
    res.numbers.forEach(function (v) {
      var s = el("span", "wchip" + (res.matched.indexOf(v) >= 0 ? " hit" : ""), String(v));
      win.appendChild(s);
    });

    $$("#mine-picker .carton-cell").forEach(function (b) {
      var v = +b.getAttribute("data-n");
      b.classList.toggle("is-match", res.matched.indexOf(v) >= 0);
    });

    setMineHint(res.hits + " de 14 · comprobado contra #" + res.draw);
  }

  function runMine() {
    if (state.mineNumbers.length !== 14) {
      setMineHint("Elige exactamente 14 números (llevas " + state.mineNumbers.length + ").");
      return;
    }
    var draws = getDraws();
    if (!draws.length) { setMineHint("No hay sorteos en el rango seleccionado."); return; }

    var res = KinoStats.analyzeCombination(draws, state.game, state.mineNumbers);
    $("#mine-results").hidden = false;

    $("#mine-best").textContent = res.maxHits + " de 14";
    $("#mine-ge10").textContent = String(res.ge10);
    $("#mine-total").textContent = res.totalHitCount.toLocaleString("es-CL");
    $("#mine-exact").textContent = String(res.exact);

    var nb = $("#mine-numbers").querySelector("tbody");
    clear(nb);
    res.detail.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell(String(r.number)));
      tr.appendChild(numCell(String(r.count)));
      tr.appendChild(numCell(KinoStats.fmtPct(r.pct)));
      var dev = numCell((r.deviation >= 0 ? "+" : "") + r.deviation.toFixed(1) + "%");
      dev.classList.add(r.deviation >= 0 ? "dev-up" : "dev-down");
      tr.appendChild(dev);
      tr.appendChild(numCell(r.gapDraws === null ? "nunca" : r.gapDraws + " sorteos"));
      tr.appendChild(numCell(r.lastDraw ? "#" + r.lastDraw + " · " + KinoStats.fmtDate(r.lastDate) : "—"));
      nb.appendChild(tr);
    });

    var db = $("#mine-dist").querySelector("tbody");
    clear(db);
    var tail = { count: 0, expected: 0 };
    res.distribution.forEach(function (row) {
      if (row.hits < 6) { tail.count += row.count; tail.expected += row.expected; return; }
      var tr = document.createElement("tr");
      tr.appendChild(numCell(String(row.hits)));
      tr.appendChild(numCell(String(row.count)));
      tr.appendChild(numCell(row.expected.toFixed(1)));
      db.appendChild(tr);
    });
    var trt = document.createElement("tr");
    trt.className = "row-total";
    trt.appendChild(numCell("5 o menos"));
    trt.appendChild(numCell(String(tail.count)));
    trt.appendChild(numCell(tail.expected.toFixed(1)));
    db.appendChild(trt);

    $("#mine-dist-sub").textContent = "Comparado con los " + res.draws + " sorteos del rango · esperado hipergeométrico";

    var bb = $("#mine-best-table").querySelector("tbody");
    clear(bb);
    res.best.slice(0, 6).forEach(function (m) {
      var tr = document.createElement("tr");
      tr.appendChild(numCell("#" + m.draw));
      tr.appendChild(numCell(KinoStats.fmtDate(m.date)));
      tr.appendChild(numCell(m.hits + " de 14"));
      tr.appendChild(numCell(m.matched.join(" ")));
      bb.appendChild(tr);
    });

    setMineHint("14 de 14 marcados · historial analizado");
  }

  /* ============================================================ */
  /* Navegación                                                   */
  /* ============================================================ */

  function setView(view) {
    state.view = view;
    $$(".nav-btn").forEach(function (b) {
      var on = b.getAttribute("data-view") === view;
      b.classList.toggle("is-active", on);
      if (on) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    $$(".view").forEach(function (sec) {
      var on = sec.id === "view-" + view;
      sec.hidden = !on;
      sec.classList.toggle("is-active", on);
    });
    $("#view-title").textContent = TITLES[view] || view;
    renderView();
    // al cambiar de vista, mover foco al título para lectores de pantalla
    $("#view-title").setAttribute("tabindex", "-1");
    $("#view-title").focus({ preventScroll: true });
  }

  /* ============================================================ */
  /* Render                                                       */
  /* ============================================================ */

  function renderView() {
    var draws = getDraws();
    switch (state.view) {
      case "resumen": renderResumen(draws); break;
      case "frecuencias": renderFrecuencias(draws); break;
      case "heatmaps": renderHeatmaps(draws); break;
      case "tendencias": renderTendencias(draws); break;
      case "buscador": break; // se renderiza al buscar
      case "sugerencia": renderSugerencia(draws); break;
      case "mi-combinacion": refreshCartonSelect(); break; // el cartón se guarda
      case "probabilidades": renderProbabilidades(); break;
    }
  }

  function renderAll() {
    cache.key = "";
    renderSideMeta();
    var draws = getDraws();
    renderKPIs(draws);
    renderView();
  }

  /* ============================================================ */
  /* Arranque                                                     */
  /* ============================================================ */

  function init() {
    if (!DATA.length) {
      document.querySelector("main").innerHTML =
        '<div class="card"><h2>No se encontraron datos</h2>' +
        '<p>Ejecuta <code>python scripts/fetch_data.py</code> o <code>update.bat</code> para generar ' +
        '<code>data/draws.js</code> y vuelve a abrir la página.</p></div>';
      return;
    }

    bindTooltip();
    initFilters();
    initTrendPicker();
    initBuscador();
    initMine();
    bindFreqSort();

    $$(".nav-btn").forEach(function (b) {
      b.addEventListener("click", function () { setView(b.getAttribute("data-view")); });
    });

    $("#sug-regen").addEventListener("click", function () {
      state.sugSeed = Math.floor(Math.random() * 0xffffffff);
      renderSugerencia(getDraws());
    });

    $("#res-sug-link").addEventListener("click", function () { setView("sugerencia"); });

    // pie de página
    if (META.source) $("#foot-source").textContent = META.source.replace("https://", "");
    $("#foot-meta").textContent = META.total
      ? META.total + " sorteos · #" + META.first_draw + " (" + KinoStats.fmtDate(META.first_date) + ") – #" +
        META.last_draw + " (" + KinoStats.fmtDate(META.last_date) + ") · descargado " + (META.fetched_at || "—")
      : "—";

    // masthead: último sorteo de la edición
    if (META.last_draw && META.last_date) {
      $("#mast-last").textContent = "Nº " + META.last_draw + " · " + KinoStats.fmtDate(META.last_date);
    }

    // próximo sorteo según calendario habitual (mié/vie/dom 22:00)
    var nd = KinoStats.nextDraw(new Date());
    if (nd) {
      $("#mast-next").textContent = "Próximo: " + nd.weekday.toLowerCase() + " " + nd.label + " · calendario habitual";
    }

    renderAll();
  }

  /* ============================================================ */
  /* Refresco al abrir: incorpora sorteos nuevos vía /api/latest   */
  /* ============================================================ */

  var MAX_SYNC_PAGES = 5;

  function fetchPage(page, lastN, added) {
    return fetch("api/latest" + (page > 1 ? "?page=" + page : ""), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (payload) {
        if (!payload || !Array.isArray(payload.data)) return added;
        var fresh = payload.data.filter(function (d) { return d.draw_number > lastN; })
          .sort(function (a, b) { return a.draw_number - b.draw_number; });
        fresh.forEach(function (d) {
          var games = {};
          (d.games || []).forEach(function (g) {
            games[g.game_code || "?"] = { w: g.winners_count || 0, x: g.numbers || [] };
          });
          DATA.push({ n: d.draw_number, d: d.draw_date, g: games });
        });
        added += fresh.length;
        // Si la página entera era nueva, puede haber más atrás.
        if (fresh.length === 50 && added < MAX_SYNC_PAGES * 50 && page < MAX_SYNC_PAGES) {
          return fetchPage(page + 1, lastN, added);
        }
        return added;
      });
  }

  function fetchLatestDraws() {
    if (typeof fetch !== "function" || !DATA.length) return Promise.resolve();
    if (typeof location !== "undefined" && location.protocol === "file:") return Promise.resolve();
    var lastN = DATA[DATA.length - 1].n;
    return fetchPage(1, lastN, 0)
      .then(function (added) {
        if (!added) return;
        META.total = DATA.length;
        META.last_draw = DATA[DATA.length - 1].n;
        META.last_date = DATA[DATA.length - 1].d;
      })
      .catch(function () { /* sin red o sin proxy: se usa data/draws.js */ });
  }

  function boot() {
    fetchLatestDraws().then(init);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

})();
