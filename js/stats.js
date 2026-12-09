/*
 * stats.js — Motor estadístico del Kino
 * Trabaja sobre window.KINO_DATA (formato: {n: sorteo, d: 'AAAA-MM-DD', g: {CODIGO: {w, x:[]}}})
 * Sin dependencias externas. Todas las funciones son puras.
 */
"use strict";

var KinoStats = (function () {

  var NUMBERS = [];
  for (var i = 1; i <= 25; i++) NUMBERS.push(i);

  var MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  var DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

  var GAME_NAMES = {
    KINO: "Kino",
    REKINO: "ReKino",
    REQUETEKINO: "RequeteKino",
    CHANCHITO: "Chanchito Regalón",
    GANA_MAS: "Gana Más",
    SUPER_COMBO: "Súper Combo Marraqueta",
    COMBO_S1: "Combo Marraqueta Sorteo 1",
    COMBO_S2: "Combo Marraqueta Sorteo 2",
    COMBO_S3: "Combo Marraqueta Sorteo 3",
    COMBO_S4: "Combo Marraqueta Sorteo 4",
    COMBO_S5: "Combo Marraqueta Sorteo 5",
    CJR_S1: "Chao Jefe Recargado Sorteo 1",
    CJR_S2: "Chao Jefe Recargado Sorteo 2",
    CJR_S3: "Chao Jefe Recargado Sorteo 3",
    CJR_S4: "Chao Jefe Recargado Sorteo 4",
    CJPV500K_S1: "Chao Jefe De Por Vida $500 Mil Sorteo 1",
    CJPV500K_S2: "Chao Jefe De Por Vida $500 Mil Sorteo 2",
    CJPV1M_S1: "Chao Jefe De Por Vida $1 Millón Sorteo 1",
    CJPV1M_S2: "Chao Jefe De Por Vida $1 Millón Sorteo 2",
    CJ1M50: "Chao Jefe $1 Millón por 50 años",
    CJ2M50: "Chao Jefe $2 Millones por 50 años",
    CJ3M30: "Chao Jefe $3 Millones por 30 años"
  };

  /* ------------------------------------------------------------------ */
  /* Utilidades                                                          */
  /* ------------------------------------------------------------------ */

  function gameName(code) {
    return GAME_NAMES[code] || code;
  }

  /** Devuelve los códigos de juego presentes en los datos, con conteo de sorteos. */
  function listGames(data) {
    var map = {};
    for (var i = 0; i < data.length; i++) {
      var g = data[i].g;
      for (var k in g) {
        if (!Object.prototype.hasOwnProperty.call(g, k)) continue;
        if (!map[k]) map[k] = { code: k, name: gameName(k), draws: 0 };
        map[k].draws++;
      }
    }
    return Object.keys(map)
      .map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.draws - a.draws; });
  }

  /**
   * Filtra sorteos por juego y rango de fechas (inclusive).
   * opts: { game, from: 'AAAA-MM-DD', to: 'AAAA-MM-DD' }
   */
  function filterDraws(data, opts) {
    opts = opts || {};
    var game = opts.game || "KINO";
    var from = opts.from || null;
    var to = opts.to || null;
    var out = [];
    for (var i = 0; i < data.length; i++) {
      var d = data[i];
      if (!d.g[game]) continue;
      if (from && d.d < from) continue;
      if (to && d.d > to) continue;
      out.push(d);
    }
    return out;
  }

  /** Fecha 'AAAA-MM-DD' -> objeto Date (local, sin problemas de zona horaria). */
  function parseDate(s) {
    var p = s.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  /** Estadística descriptiva básica de una lista numérica. */
  function describe(values) {
    if (!values.length) return { n: 0, min: 0, max: 0, mean: 0, median: 0, std: 0 };
    var sorted = values.slice().sort(function (a, b) { return a - b; });
    var sum = 0;
    for (var i = 0; i < sorted.length; i++) sum += sorted[i];
    var mean = sum / sorted.length;
    var mid = sorted.length % 2
      ? sorted[(sorted.length - 1) / 2]
      : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    var varSum = 0;
    for (var j = 0; j < sorted.length; j++) varSum += (sorted[j] - mean) * (sorted[j] - mean);
    return {
      n: sorted.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
      mean: mean,
      median: mid,
      std: Math.sqrt(varSum / sorted.length)
    };
  }

  /* ------------------------------------------------------------------ */
  /* Frecuencias                                                         */
  /* ------------------------------------------------------------------ */

  /**
   * Frecuencia global de cada número (1..25) en los sorteos filtrados.
   * Devuelve: { totalDraws, totalNumbers, expected, numbers: [{number, count, pct, expected, deviation, lastDraw, lastDate, gapDraws, gapDays}] }
   * gapDraws = sorteos desde la última aparición (atraso); null = nunca salió.
   */
  function frequencies(draws, game) {
    var counts = {};
    var lastIdx = {};
    var lastDraw = {};
    var lastDate = {};
    var totalNumbers = 0;

    for (var n = 1; n <= 25; n++) { counts[n] = 0; lastIdx[n] = -1; }

    for (var i = 0; i < draws.length; i++) {
      var nums = draws[i].g[game].x;
      for (var j = 0; j < nums.length; j++) {
        var v = nums[j];
        counts[v]++;
        lastIdx[v] = i;
        lastDraw[v] = draws[i].n;
        lastDate[v] = draws[i].d;
        totalNumbers++;
      }
    }

    var expected = draws.length ? totalNumbers / 25 : 0;
    var numbers = [];
    for (var k = 1; k <= 25; k++) {
      var gapDraws = lastIdx[k] >= 0 ? (draws.length - 1 - lastIdx[k]) : null;
      var gapDays = null;
      if (lastIdx[k] >= 0 && draws.length) {
        var d1 = parseDate(draws[draws.length - 1].d);
        var d0 = parseDate(draws[lastIdx[k]].d);
        gapDays = Math.round((d1 - d0) / 86400000);
      }
      numbers.push({
        number: k,
        count: counts[k],
        pct: draws.length ? (counts[k] / draws.length) * 100 : 0, // % de sorteos en que salió
        expected: expected,
        deviation: expected ? ((counts[k] - expected) / expected) * 100 : 0,
        lastDraw: lastDraw[k] !== undefined ? lastDraw[k] : null,
        lastDate: lastDate[k] || null,
        gapDraws: gapDraws,
        gapDays: gapDays
      });
    }

    return {
      totalDraws: draws.length,
      totalNumbers: totalNumbers,
      expected: expected,
      numbers: numbers
    };
  }

  /**
   * Frecuencia por ventanas móviles para la pestaña de tendencias.
   * windowSize sorteos por ventana, step sorteos de salto.
   * Devuelve: { windows: [{label, from, to, counts:{1..25}, rates:{1..25}}], expectedRate }
   * rate = apariciones / esperado-en-ventana (1 = exactamente lo esperado).
   */
  function rollingFrequencies(draws, game, windowSize, step) {
    windowSize = windowSize || 100;
    step = step || 25;
    var windows = [];
    if (draws.length < windowSize) windowSize = Math.max(10, draws.length);
    var expectedInWindow = (windowSize * 14) / 25;

    for (var start = 0; start + windowSize <= draws.length; start += step) {
      var counts = {};
      for (var n = 1; n <= 25; n++) counts[n] = 0;
      for (var i = start; i < start + windowSize; i++) {
        var nums = draws[i].g[game].x;
        for (var j = 0; j < nums.length; j++) counts[nums[j]]++;
      }
      var rates = {};
      for (var k = 1; k <= 25; k++) rates[k] = counts[k] / expectedInWindow;
      windows.push({
        label: "#" + draws[start].n + "–#" + draws[start + windowSize - 1].n,
        from: draws[start].d,
        to: draws[start + windowSize - 1].d,
        counts: counts,
        rates: rates
      });
    }
    return { windows: windows, windowSize: windowSize, expectedRate: 1 };
  }

  /**
   * Compara los últimos `recent` sorteos contra el resto de la historia.
   * Devuelve números ordenados por variación (subidas/bajadas).
   */
  function trendDelta(draws, game, recent) {
    recent = recent || 100;
    if (draws.length < recent * 2) recent = Math.max(20, Math.floor(draws.length / 2));
    var oldPart = draws.slice(0, draws.length - recent);
    var newPart = draws.slice(draws.length - recent);

    var fNew = frequencies(newPart, game);
    var fOld = oldPart.length ? frequencies(oldPart, game) : fNew;

    var rows = [];
    for (var i = 0; i < fNew.numbers.length; i++) {
      var a = fNew.numbers[i];
      var b = fOld.numbers[i];
      rows.push({
        number: a.number,
        recentPct: a.pct,
        oldPct: b.pct,
        delta: a.pct - b.pct,
        recentCount: a.count,
        oldCount: b.count
      });
    }
    rows.sort(function (x, y) { return y.delta - x.delta; });
    return { rows: rows, recent: recent, recentDraws: newPart.length, oldDraws: oldPart.length };
  }

  /* ------------------------------------------------------------------ */
  /* Atrasos y rachas                                                    */
  /* ------------------------------------------------------------------ */

  /** Sorteo más reciente en que salió cada número + atraso en sorteos y días. */
  function laggards(draws, game) {
    var f = frequencies(draws, game);
    return f.numbers.slice().sort(function (a, b) {
      if (a.gapDraws === null) return -1;
      if (b.gapDraws === null) return 1;
      return b.gapDraws - a.gapDraws;
    });
  }

  /**
   * Racha actual: cuántos sorteos consecutivos lleva cada número
   * saliendo (streak=true) o sin salir (streak=false) hasta el último sorteo.
   */
  function currentStreaks(draws, game) {
    var res = {};
    for (var n = 1; n <= 25; n++) res[n] = { number: n, on: null, streak: 0 };
    for (var i = draws.length - 1; i >= 0; i--) {
      var present = {};
      var nums = draws[i].g[game].x;
      for (var j = 0; j < nums.length; j++) present[nums[j]] = true;
      for (var k = 1; k <= 25; k++) {
        var r = res[k];
        if (r.on === null) {
          r.on = !!present[k];
          r.streak = 1;
        } else if (r.on === !!present[k]) {
          r.streak++;
        }
      }
    }
    var out = [];
    for (var m = 1; m <= 25; m++) out.push(res[m]);
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Patrones: paridad, sumas, rangos                                    */
  /* ------------------------------------------------------------------ */

  /** Distribución de pares/impares por sorteo + resumen. */
  function parity(draws, game) {
    var dist = {}; // impares por sorteo -> cantidad
    var oddTotal = 0;
    var samples = [];
    for (var i = 0; i < draws.length; i++) {
      var nums = draws[i].g[game].x;
      var odd = 0;
      for (var j = 0; j < nums.length; j++) if (nums[j] % 2 === 1) odd++;
      dist[odd] = (dist[odd] || 0) + 1;
      oddTotal += odd;
      samples.push(odd);
    }
    var rows = [];
    for (var o = 0; o <= 14; o++) {
      rows.push({ odd: o, even: 14 - o, count: dist[o] || 0 });
    }
    return { rows: rows, meanOdd: draws.length ? oddTotal / draws.length : 0, samples: samples };
  }

  /** Suma de los 14 números por sorteo + histograma. */
  function sums(draws, game) {
    var values = [];
    for (var i = 0; i < draws.length; i++) {
      var nums = draws[i].g[game].x;
      var s = 0;
      for (var j = 0; j < nums.length; j++) s += nums[j];
      values.push(s);
    }
    var stats = describe(values);
    // Histograma en bins de 10 (100..240 aprox)
    var binSize = 10;
    var bins = {};
    for (var v = 0; v < values.length; v++) {
      var b = Math.floor(values[v] / binSize) * binSize;
      bins[b] = (bins[b] || 0) + 1;
    }
    var hist = Object.keys(bins).map(function (k) { return { from: +k, to: +k + binSize - 1, count: bins[k] }; });
    hist.sort(function (a, b) { return a.from - b.from; });
    return { values: values, stats: stats, hist: hist };
  }

  /**
   * Matriz número × columna (mes o día de la semana del sorteo).
   * colType: 'month' (0-11) | 'weekday' (0-6, 0=domingo)
   * Devuelve { rows: [número], cols: [índices], matrix: {número: [conteos]}, totals }
   */
  function heatmap(draws, game, colType) {
    var nCols = colType === "month" ? 12 : 7;
    var matrix = {};
    var colTotals = [];
    for (var c = 0; c < nCols; c++) colTotals.push(0);
    for (var n = 1; n <= 25; n++) {
      matrix[n] = [];
      for (var i = 0; i < nCols; i++) matrix[n].push(0);
    }
    for (var d = 0; d < draws.length; d++) {
      var date = parseDate(draws[d].d);
      var col = colType === "month" ? date.getMonth() : date.getDay();
      var nums = draws[d].g[game].x;
      for (var j = 0; j < nums.length; j++) {
        matrix[nums[j]][col]++;
        colTotals[col]++;
      }
    }
    return { rows: NUMBERS.slice(), cols: nCols, matrix: matrix, colTotals: colTotals, colType: colType };
  }

  /* ------------------------------------------------------------------ */
  /* Sugerencia de combinación                                           */
  /* ------------------------------------------------------------------ */

  /**
   * Genera una combinación de 14 números basada en tendencias:
   *  - frecuencia reciente (últimos 100 sorteos)
   *  - frecuencia histórica
   *  - atraso (sorteos desde la última aparición)
   * Respeta restricciones de balance: paridad cercana a 7/7, suma cercana
   * al promedio histórico y presencia de los tres rangos (1-8, 9-17, 18-25).
   *
   * opts: { seed: number|null } — misma semilla => misma combinación.
   * Devuelve { numbers:[14], detail:[{number, score, recentPct, allPct, gapDraws, tags:[]}] }
   */
  function suggest(draws, game, opts) {
    opts = opts || {};
    if (draws.length < 30) return null;

    var recentN = Math.min(100, Math.floor(draws.length / 2));
    var fAll = frequencies(draws, game);
    var fRecent = frequencies(draws.slice(draws.length - recentN), game);

    var sumStats = sums(draws, game);
    var targetSum = sumStats.stats.mean;
    var targetOdd = parity(draws, game).meanOdd;

    // Puntaje base por número
    var scores = {};
    for (var n = 1; n <= 25; n++) {
      var a = fAll.numbers[n - 1];
      var r = fRecent.numbers[n - 1];
      var recentRate = fRecent.expected ? r.count / fRecent.expected : 1;
      var allRate = fAll.expected ? a.count / fAll.expected : 1;
      var expectedGap = draws.length / 25;
      var overdue = a.gapDraws === null ? 2 : Math.min(2.5, a.gapDraws / expectedGap);
      scores[n] = {
        number: n,
        score: 0.45 * recentRate + 0.30 * allRate + 0.25 * overdue,
        recentPct: r.pct,
        allPct: a.pct,
        gapDraws: a.gapDraws,
        recentRate: recentRate,
        allRate: allRate
      };
    }

    // PRNG con semilla (mulberry32) para poder regenerar con variación
    var seed = opts.seed !== undefined && opts.seed !== null
      ? opts.seed
      : Math.floor(Math.random() * 0xffffffff);
    var rnd = mulberry32(seed >>> 0);

    function tryPick(jitter) {
      var pool = [];
      for (var i = 1; i <= 25; i++) {
        pool.push({ n: i, w: Math.pow(scores[i].score * (1 + jitter * (rnd() * 2 - 1)), 3) });
      }
      // muestreo ponderado sin reemplazo
      var picked = [];
      var sum = 0;
      for (var p = 0; p < pool.length; p++) sum += pool[p].w;
      while (picked.length < 14 && pool.length) {
        var t = rnd() * sum;
        var acc = 0, idx = 0;
        for (idx = 0; idx < pool.length; idx++) {
          acc += pool[idx].w;
          if (acc >= t) break;
        }
        if (idx >= pool.length) idx = pool.length - 1;
        picked.push(pool[idx].n);
        sum -= pool[idx].w;
        pool.splice(idx, 1);
      }
      return picked.sort(function (a, b) { return a - b; });
    }

    function fits(picked) {
      var odd = 0, sum = 0, r1 = 0, r2 = 0, r3 = 0;
      for (var i = 0; i < picked.length; i++) {
        var v = picked[i];
        if (v % 2 === 1) odd++;
        sum += v;
        if (v <= 8) r1++;
        else if (v <= 17) r2++;
        else r3++;
      }
      if (Math.abs(odd - targetOdd) > 2) return false;        // paridad 5..9 impares
      if (Math.abs(sum - targetSum) > 18) return false;       // suma cercana al promedio
      if (r1 < 3 || r2 < 3 || r3 < 3) return false;           // cobertura de rangos
      return true;
    }

    var picked = null;
    for (var attempt = 0; attempt < 300; attempt++) {
      var cand = tryPick(0.12);
      if (fits(cand)) { picked = cand; break; }
      if (attempt === 299) picked = cand; // último intento sin restricción dura
    }

    var detail = picked.map(function (n) {
      var s = scores[n];
      var tags = [];
      if (s.recentRate >= 1.1) tags.push("en racha");
      if (s.allRate >= 1.05) tags.push("histórico frecuente");
      if (s.gapDraws !== null && s.gapDraws >= draws.length / 25 * 1.8) tags.push("atrasado");
      if (!tags.length) tags.push("equilibrado");
      return {
        number: n,
        score: s.score,
        recentPct: s.recentPct,
        allPct: s.allPct,
        gapDraws: s.gapDraws,
        tags: tags
      };
    });

    return { numbers: picked, detail: detail, seed: seed, recentN: recentN };
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Buscador                                                            */
  /* ------------------------------------------------------------------ */

  /**
   * Busca sorteos por número de sorteo, fecha o números contenidos.
   * query: {
   *   drawNumber?: number,
   *   date?: 'AAAA-MM-DD',
   *   contains?: [números],   // sorteos que contienen TODOS esos números
   *   mode?: 'all' | 'any'   // por defecto 'all'
   * }
   */
  function search(data, game, query) {
    var out = [];
    for (var i = data.length - 1; i >= 0; i--) {
      var d = data[i];
      if (!d.g[game]) continue;
      if (query.drawNumber !== undefined && query.drawNumber !== null) {
        if (d.n === query.drawNumber) out.push(d);
        continue;
      }
      if (query.date) {
        if (d.d === query.date) out.push(d);
        continue;
      }
      if (query.contains && query.contains.length) {
        var nums = d.g[game].x;
        var set = {};
        for (var j = 0; j < nums.length; j++) set[nums[j]] = true;
        var mode = query.mode || "all";
        var ok = mode === "all";
        for (var k = 0; k < query.contains.length; k++) {
          var has = !!set[query.contains[k]];
          if (mode === "all" && !has) { ok = false; break; }
          if (mode === "any" && has) { ok = true; break; }
        }
        if (mode === "any") {
          ok = false;
          for (var m = 0; m < query.contains.length; m++) if (set[query.contains[m]]) { ok = true; break; }
        }
        if (ok) out.push(d);
      }
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* Probabilidades de premio (hipergeométrica 14 de 25)                 */
  /* ------------------------------------------------------------------ */

  function comb(n, k) {
    if (k < 0 || k > n) return 0;
    var r = 1;
    for (var i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return Math.round(r);
  }

  /**
   * P(acertar k de los 14 números sorteados) eligiendo 14 entre 25, sin
   * reemplazo. Categorías premiadas del Kino: 14, 13, 12, 11 y 10 aciertos.
   * Es combinatoria exacta: no depende del historial ni de los filtros.
   */
  function prizeOdds() {
    var total = comb(25, 14);
    var tiers = [14, 13, 12, 11, 10];
    var rows = [];
    var anyWays = 0;
    for (var i = 0; i < tiers.length; i++) {
      var k = tiers[i];
      var ways = comb(14, k) * comb(11, 14 - k);
      anyWays += ways;
      rows.push({ hits: k, ways: ways, prob: ways / total, oneIn: total / ways });
    }
    return {
      total: total,
      rows: rows,
      anyWays: anyWays,
      anyProb: anyWays / total,
      anyOneIn: total / anyWays
    };
  }

  /* ------------------------------------------------------------------ */
  /* Mi combinación: rendimiento de una jugada propia                    */
  /* ------------------------------------------------------------------ */

  /**
   * Compara una combinación (14 números) contra todo el historial:
   * mejores coincidencias, distribución de aciertos vs. esperado
   * hipergeométrico y el desempeño de cada número elegido.
   */
  function analyzeCombination(draws, game, picks) {
    var set = {};
    for (var p = 0; p < picks.length; p++) set[picks[p]] = true;

    var dist = {};
    for (var k = 0; k <= 14; k++) dist[k] = 0;

    var best = [];
    for (var i = 0; i < draws.length; i++) {
      var nums = draws[i].g[game].x;
      var hits = 0;
      var matched = [];
      for (var j = 0; j < nums.length; j++) {
        if (set[nums[j]]) { hits++; matched.push(nums[j]); }
      }
      dist[hits]++;
      best.push({ draw: draws[i].n, date: draws[i].d, hits: hits, matched: matched });
    }
    best.sort(function (a, b) { return b.hits - a.hits || b.draw - a.draw; });

    var total = comb(25, 14);
    var rows = [];
    for (var kk = 14; kk >= 0; kk--) {
      var p = comb(14, kk) * comb(11, 14 - kk) / total;
      rows.push({ hits: kk, count: dist[kk], expected: p * draws.length, prob: p });
    }

    var f = frequencies(draws, game);
    var byNum = {};
    for (var n = 0; n < f.numbers.length; n++) byNum[f.numbers[n].number] = f.numbers[n];

    var sortedPicks = picks.slice().sort(function (a, b) { return a - b; });
    var detail = sortedPicks.map(function (v) { return byNum[v]; });
    var totalHitCount = detail.reduce(function (a, r) { return a + r.count; }, 0);

    return {
      picks: sortedPicks,
      best: best.slice(0, 8),
      maxHits: best.length ? best[0].hits : 0,
      distribution: rows,
      exact: dist[14],
      ge10: dist[14] + dist[13] + dist[12] + dist[11] + dist[10],
      detail: detail,
      totalHitCount: totalHitCount,
      expectedHitCount: f.expected * 14,
      draws: draws.length
    };
  }

  /* ------------------------------------------------------------------ */
  /* Próximo sorteo (calendario habitual: mié/vie/dom 22:00)             */
  /* ------------------------------------------------------------------ */

  function toIsoDate(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  /**
   * Próximo sorteo según el calendario habitual del Kino (domingo,
   * miércoles y viernes a las 22:00, hora local). Si hoy es día de
   * sorteo y todavía no son las 22:00, devuelve hoy.
   */
  function nextDraw(now) {
    now = now instanceof Date ? now : new Date();
    for (var d = 0; d <= 8; d++) {
      var cand = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, 22, 0, 0, 0);
      var dow = cand.getDay();
      if ((dow === 0 || dow === 3 || dow === 5) && cand.getTime() > now.getTime()) {
        var iso = toIsoDate(cand);
        return {
          date: cand,
          iso: iso,
          weekday: DIAS[dow],
          label: iso.slice(8) + "/" + iso.slice(5, 7) + " · 22:00"
        };
      }
    }
    return null;
  }

  /**
   * Comprueba una combinación contra el resultado de un sorteo concreto.
   * Devuelve los números sorteados, los acertados y el total de aciertos.
   */
  function checkAgainst(draws, game, picks, drawNumber) {
    var d = null;
    for (var i = 0; i < draws.length; i++) {
      if (draws[i].n === drawNumber) { d = draws[i]; break; }
    }
    if (!d) return null;
    var set = {};
    for (var p = 0; p < picks.length; p++) set[picks[p]] = true;
    var nums = d.g[game].x;
    var matched = [];
    for (var j = 0; j < nums.length; j++) if (set[nums[j]]) matched.push(nums[j]);
    return {
      draw: d.n,
      date: d.d,
      numbers: nums,
      matched: matched,
      hits: matched.length
    };
  }

  /* ------------------------------------------------------------------ */
  /* Utilidades de formato                                               */
  /* ------------------------------------------------------------------ */

  function fmtDate(iso) {
    if (!iso) return "—";
    var p = iso.split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  }

  function fmtPct(v, digits) {
    if (v === null || v === undefined || isNaN(v)) return "—";
    return v.toFixed(digits === undefined ? 1 : digits) + "%";
  }

  return {
    NUMBERS: NUMBERS,
    MESES: MESES,
    DIAS: DIAS,
    GAME_NAMES: GAME_NAMES,
    gameName: gameName,
    listGames: listGames,
    filterDraws: filterDraws,
    parseDate: parseDate,
    describe: describe,
    frequencies: frequencies,
    rollingFrequencies: rollingFrequencies,
    trendDelta: trendDelta,
    laggards: laggards,
    currentStreaks: currentStreaks,
    parity: parity,
    sums: sums,
    heatmap: heatmap,
    suggest: suggest,
    search: search,
    prizeOdds: prizeOdds,
    analyzeCombination: analyzeCombination,
    checkAgainst: checkAgainst,
    nextDraw: nextDraw,
    fmtDate: fmtDate,
    fmtPct: fmtPct
  };
})();

if (typeof module !== "undefined" && module.exports) module.exports = KinoStats;
