/*
 * tests/browser_test.js — Prueba de integración en navegador real.
 * Se inyecta en una copia de index.html (generada como _test.html) y
 * ejercita vistas, filtros, buscador, tendencias y sugerencia.
 */
"use strict";

(function () {
  var log = [];
  var errors = [];
  window.addEventListener("error", function (e) {
    errors.push((e.message || "error") + " @" + (e.filename || "").split("/").pop() + ":" + e.lineno);
  });

  function step(name, fn) {
    try { fn(); log.push("OK   " + name); }
    catch (e) { log.push("FAIL " + name + " :: " + e.message); }
  }
  function $(id) { return document.getElementById(id); }
  function nav(v) { document.querySelector('.nav-btn[data-view="' + v + '"]').click(); }
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true, cancelable: true })); }
  function assert(cond, msg) { if (!cond) throw new Error(msg || "assertion failed"); }

  window.addEventListener("load", function () {
    setTimeout(function () {

      step("datos cargados", function () {
        assert(window.KINO_DATA && window.KINO_DATA.length >= 2000, "KINO_DATA=" + (window.KINO_DATA || []).length);
      });

      step("vista resumen: KPIs", function () {
        nav("resumen");
        assert($("kpi-draws").textContent === String(window.KINO_DATA.length), "kpi-draws=" + $("kpi-draws").textContent);
        assert($("kpi-last").textContent.indexOf("#" + window.KINO_META.last_draw) === 0, "kpi-last=" + $("kpi-last").textContent);
        assert($("kpi-hot").textContent.trim().length > 0, "kpi-hot vacío");
        assert($("kpi-cold").textContent.trim().length > 0, "kpi-cold vacío");
        assert(/Próximo: (mié|vie|dom)/i.test($("mast-next").textContent), "mast-next=" + $("mast-next").textContent);
      });

      step("vista resumen: gráfico de barras", function () {
        var svg = document.querySelector("#res-freq-chart svg");
        assert(svg, "no hay svg");
        var bars = svg.querySelectorAll("rect.bar");
        assert(bars.length === 25, "barras=" + bars.length);
        assert(svg.textContent.indexOf("esperado") >= 0, "falta línea esperado");
      });

      step("vista resumen: tablas", function () {
        assert(document.querySelectorAll("#res-recent tbody tr").length === 5, "recent rows");
        assert(document.querySelectorAll("#res-laggards tbody tr").length === 5, "laggard rows");
        assert(document.querySelector("#res-recent tbody tr td").textContent.indexOf("#") === 0, "formato sorteo");
      });

      step("vista frecuencias: gráfico + tabla", function () {
        nav("frecuencias");
        var rows = document.querySelectorAll("#freq-table tbody tr");
        assert(rows.length === 25, "rows=" + rows.length);
        assert(document.querySelectorAll("#freq-chart svg rect.bar").length === 25, "bars");
        assert(document.querySelector("#freq-table tbody tr td").textContent === "1", "primera fila nº1");
      });

      step("frecuencias: ordenar por apariciones", function () {
        document.querySelector('#freq-table th[data-sort="count"]').click();
        var first = document.querySelectorAll("#freq-table tbody tr")[0];
        var count = parseInt(first.children[1].textContent, 10);
        var all = Array.prototype.map.call(document.querySelectorAll("#freq-table tbody tr"), function (r) {
          return parseInt(r.children[1].textContent, 10);
        });
        assert(count === Math.max.apply(null, all), "no ordena desc: " + count + " vs " + Math.max.apply(null, all));
        assert(document.querySelector('#freq-table th[data-sort="count"]').classList.contains("desc"), "clase desc");
      });

      step("vista heatmaps: 25x12 y 25x7 celdas", function () {
        nav("heatmaps");
        var m = document.querySelectorAll("#heat-month svg rect.cell");
        var d = document.querySelectorAll("#heat-dow svg rect.cell");
        assert(m.length === 25 * 12, "mes cells=" + m.length);
        assert(d.length === 25 * 7, "dia cells=" + d.length);
      });

      step("vista tendencias: líneas + chips + deltas", function () {
        nav("tendencias");
        assert(document.querySelectorAll("#trend-line svg path[stroke]").length >= 3, "series");
        assert(document.querySelectorAll("#trend-picker .chip").length === 25, "chips");
        assert(document.querySelectorAll("#trend-delta svg rect.bar").length === 16,
          "delta bars=" + document.querySelectorAll("#trend-delta svg rect.bar").length);
        var on = document.querySelectorAll("#trend-picker .chip.is-on").length;
        assert(on === 3, "chips activos=" + on);
        var inactive = null;
        Array.prototype.forEach.call(document.querySelectorAll("#trend-picker .chip"), function (c) {
          if (!inactive && !c.classList.contains("is-on")) inactive = c;
        });
        assert(inactive, "no hay chip inactivo");
        inactive.click();
        assert(document.querySelectorAll("#trend-picker .chip.is-on").length === 4, "tras agregar");
        inactive.click();
        assert(document.querySelectorAll("#trend-picker .chip.is-on").length === 3, "tras quitar");
      });

      step("buscador: por número de sorteo", function () {
        nav("buscador");
        var lastN = window.KINO_DATA[window.KINO_DATA.length - 1].n;
        $("q-draw").value = String(lastN);
        fire($("search-form"), "submit");
        var rows = document.querySelectorAll("#search-results tbody tr");
        assert(rows.length === 1, "rows=" + rows.length);
        assert(rows[0].children[0].textContent === "#" + lastN, "sorteo=" + rows[0].children[0].textContent);
      });

      step("buscador: por fecha", function () {
        var prev = window.KINO_DATA[window.KINO_DATA.length - 2];
        var r = document.querySelector('input[name="mode"][value="date"]');
        r.checked = true;
        fire(r, "change");
        $("q-date").value = prev.d;
        fire($("search-form"), "submit");
        var rows = document.querySelectorAll("#search-results tbody tr");
        assert(rows.length === 1 && rows[0].children[0].textContent === "#" + prev.n, "rows=" + rows.length);
      });

      step("buscador: números contenidos (todos)", function () {
        var r = document.querySelector('input[name="mode"][value="numbers"]');
        r.checked = true;
        fire(r, "change");
        document.querySelector('#num-picker .chip[data-n="1"]').click();
        document.querySelector('#num-picker .chip[data-n="25"]').click();
        fire($("search-form"), "submit");
        var rows = document.querySelectorAll("#search-results tbody tr");
        assert(rows.length > 0, "sin resultados");
        var first = rows[0].children[2].textContent.split(/\s+/).map(Number);
        assert(first.indexOf(1) >= 0 && first.indexOf(25) >= 0, "faltan números: " + first.join(","));
        assert(rows[0].children[3].textContent === "2/2", "coincidencias=" + rows[0].children[3].textContent);
      });

      step("sugerencia: 14 bochas + detalle + regenerar", function () {
        nav("sugerencia");
        var balls = document.querySelectorAll("#sug-balls .ball");
        assert(balls.length === 14, "balls=" + balls.length);
        var nums = Array.prototype.map.call(balls, function (b) { return parseInt(b.textContent, 10); });
        assert(new Set(nums).size === 14, "números repetidos");
        assert(document.querySelectorAll("#sug-detail tbody tr").length === 14, "detalle rows");
        assert(document.querySelector(".disclaimer"), "falta aviso juego responsable");
        var before = nums.join(",");
        $("sug-regen").click();
        var after = Array.prototype.map.call(document.querySelectorAll("#sug-balls .ball"),
          function (b) { return b.textContent; }).join(",");
        assert(after.split(",").length === 14, "tras regenerar");
        assert(before !== after, "regenerar no cambió la combinación");
      });

      step("vista probabilidades: tabla y totales", function () {
        nav("probabilidades");
        var rows = document.querySelectorAll("#prob-table tbody tr");
        assert(rows.length === 6, "rows=" + rows.length);
        assert(rows[0].children[0].textContent === "14 aciertos", "fila 14: " + rows[0].children[0].textContent);
        assert(rows[0].children[3].textContent === "1 en 4.457.400", "jackpot=" + rows[0].children[3].textContent);
        assert(rows[5].children[0].textContent === "10 o más", "fila total=" + rows[5].children[0].textContent);
        assert($("prob-total").textContent === "8,87%", "prob-total=" + $("prob-total").textContent);
        assert($("prob-total-in").textContent === "1 en 11,3", "prob-total-in=" + $("prob-total-in").textContent);
        assert($("prob-jackpot").textContent === "1 en 4.457.400", "jackpot kpi=" + $("prob-jackpot").textContent);
        assert($("prob-comb").textContent === "4.457.400", "comb=" + $("prob-comb").textContent);
      });

      step("cartón: marcar 14, analizar y comprobar contra el último sorteo", function () {
        nav("mi-combinacion");
        for (var i = 1; i <= 14; i++) {
          document.querySelector('#mine-picker .carton-cell[data-n="' + i + '"]').click();
        }
        assert(document.querySelectorAll("#mine-picker .carton-cell.is-on").length === 14, "casillas activas");
        $("mine-analyze").click();
        assert(document.querySelector("#mine-results").hidden === false, "resultados ocultos");
        assert(document.querySelectorAll("#mine-numbers tbody tr").length === 14, "filas números");
        assert(document.querySelectorAll("#mine-dist tbody tr").length === 10, "filas distribución");
        assert(document.querySelectorAll("#mine-best-table tbody tr").length === 6, "filas mejores");
        assert(/de 14/.test($("mine-best").textContent), "mejor=" + $("mine-best").textContent);

        var lastN = String(window.KINO_DATA[window.KINO_DATA.length - 1].n);
        $("carton-draw").value = lastN;
        $("carton-check").click();
        assert(document.querySelector("#carton-result").hidden === false, "resultado oculto");
        assert($("carton-result-draw").textContent.indexOf("#" + lastN) === 0, "draw=" + $("carton-result-draw").textContent);
        assert(/\d+ de 14/.test($("carton-hits").textContent), "hits=" + $("carton-hits").textContent);
        assert(document.querySelectorAll("#carton-winner .wchip").length === 14, "wchips=" + document.querySelectorAll("#carton-winner .wchip").length);
        var hits = parseInt($("carton-hits").textContent, 10);
        assert(document.querySelectorAll("#mine-picker .carton-cell.is-match").length === hits,
          "marcas=" + document.querySelectorAll("#mine-picker .carton-cell.is-match").length + " vs " + hits);
      });

      step("resumen: tira de combinación sugerida", function () {
        nav("resumen");
        var chips = document.querySelectorAll("#res-sug .chip");
        assert(chips.length === 14, "chips=" + chips.length);
        $("res-sug-link").click();
        assert(document.querySelector("#view-sugerencia").hidden === false, "no navegó a sugerencia");
        nav("resumen");
      });

      step("filtro rango: últimos 100 sorteos", function () {
        nav("resumen");
        var s = $("f-range");
        s.value = "100";
        fire(s, "change");
        assert($("kpi-draws").textContent === "100", "kpi=" + $("kpi-draws").textContent);
      });

      step("filtro rango: último año", function () {
        var s = $("f-range");
        s.value = "1y";
        fire(s, "change");
        var n = parseInt($("kpi-draws").textContent, 10);
        assert(n > 100 && n < 200, "año sorteos=" + n);
      });

      step("filtro juego: ReKino", function () {
        var s = $("f-range");
        s.value = "all";
        fire(s, "change");
        var g = $("f-game");
        g.value = "REKINO";
        fire(g, "change");
        var rek = window.KINO_DATA.filter(function (d) { return d.g.REKINO; }).length;
        assert($("kpi-draws").textContent === String(rek), "kpi=" + $("kpi-draws").textContent + " vs " + rek);
        assert(document.querySelectorAll("#side-meta .side-meta-row").length >= 4, "side meta");
        g.value = "KINO";
        fire(g, "change");
      });

      step("filtro juego: Súper Combo", function () {
        var g = $("f-game");
        g.value = "SUPER_COMBO";
        fire(g, "change");
        var sc = window.KINO_DATA.filter(function (d) { return d.g.SUPER_COMBO; }).length;
        assert($("kpi-draws").textContent === String(sc), "kpi=" + $("kpi-draws").textContent + " vs " + sc);
        g.value = "KINO";
        fire(g, "change");
      });

      step("rango personalizado", function () {
        var s = $("f-range");
        s.value = "custom";
        fire(s, "change");
        $("f-from").value = "2026-01-01";
        fire($("f-from"), "change");
        $("f-to").value = "2026-12-31";
        fire($("f-to"), "change");
        var n = parseInt($("kpi-draws").textContent, 10);
        assert(n > 40 && n < 200, "custom=" + n);
        s.value = "all";
        fire(s, "change");
      });

      var failed = log.filter(function (l) { return l.indexOf("FAIL") === 0; });
      var out = (errors.length ? "JS_ERRORS(" + errors.length + "): " + errors.join(" | ") + "\n" : "NO_JS_ERRORS\n") +
                log.join("\n") + "\n" +
                (failed.length === 0 && errors.length === 0
                  ? "RESULT=ALL_PASS (" + log.length + " steps)"
                  : "RESULT=FAILED (" + failed.length + "/" + log.length + " steps)");
      document.getElementById("test-results").textContent = out;
    }, 400);
  });
})();
