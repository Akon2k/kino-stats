// Pruebas del motor estadístico con datos reales (node tests\run_tests.js)
"use strict";
const assert = require("assert");
global.window = {};
require("../data/draws.js");
const S = require("../js/stats.js");

const DATA = window.KINO_DATA;
const N = DATA.length;
const LAST = DATA[DATA.length - 1];
let passed = 0;
function ok(name, fn) {
  fn();
  passed++;
  console.log("  ok - " + name);
}

console.log("== Datos ==");
ok("serie completa ascendente (>= 2000 sorteos)", () => {
  assert.ok(DATA.length >= 2000, "sorteos=" + DATA.length);
  assert.strictEqual(DATA[0].n, 799);
  assert.strictEqual(LAST.n, window.KINO_META.last_draw);
  // ascendente
  for (let i = 1; i < DATA.length; i++) assert.ok(DATA[i].n > DATA[i - 1].n);
});
ok("cada sorteo KINO tiene 14 numeros 1..25 sin repetir", () => {
  for (const d of DATA) {
    const x = d.g.KINO.x;
    assert.strictEqual(x.length, 14, "sorteo " + d.n);
    assert.strictEqual(new Set(x).size, 14, "sorteo " + d.n + " repetidos");
    for (const v of x) assert.ok(v >= 1 && v <= 25, "sorteo " + d.n + " valor " + v);
  }
});

console.log("== Filtro y lista de juegos ==");
const games = S.listGames(DATA);
ok("juegos detectados (>= 20), KINO primero", () => {
  assert.ok(games.length >= 20, "juegos=" + games.length);
  assert.strictEqual(games[0].code, "KINO");
  assert.strictEqual(games[0].draws, N);
});
const all = S.filterDraws(DATA, { game: "KINO" });
ok("filterDraws todo = N", () => assert.strictEqual(all.length, N));
ok("filterDraws por fecha", () => {
  const r = S.filterDraws(DATA, { game: "KINO", from: "2026-01-01", to: "2026-12-31" });
  assert.ok(r.length > 40 && r.length < 200, "got " + r.length);
  for (const d of r) assert.ok(d.d >= "2026-01-01" && d.d <= "2026-12-31");
});
ok("REKINO existe en la mayoría de los sorteos", () => {
  const rek = S.filterDraws(DATA, { game: "REKINO" }).length;
  assert.ok(rek > N * 0.8, "REKINO=" + rek + " de " + N);
});

console.log("== Frecuencias ==");
const f = S.frequencies(all, "KINO");
ok("esperado = N*14/25", () => {
  assert.ok(Math.abs(f.expected - (N * 14) / 25) < 1e-9);
});
ok("la suma de conteos = N*14", () => {
  const sum = f.numbers.reduce((a, r) => a + r.count, 0);
  assert.strictEqual(sum, N * 14);
});
ok("conteos en rango plausible (1300-1550)", () => {
  for (const r of f.numbers) {
    assert.ok(r.count > 1250 && r.count < 1600, "n=" + r.number + " count=" + r.count);
  }
});
ok("desviaciones max < 10%", () => {
  const maxDev = Math.max(...f.numbers.map((r) => Math.abs(r.deviation)));
  assert.ok(maxDev < 10, "maxDev=" + maxDev.toFixed(2));
});
ok("cada numero tiene ultimo sorteo y atraso", () => {
  for (const r of f.numbers) {
    assert.ok(r.lastDraw !== null && r.gapDraws !== null && r.gapDraws >= 0);
  }
});

console.log("== Atrasos y rachas ==");
const lag = S.laggards(all, "KINO");
ok("ordenado por atraso descendente", () => {
  for (let i = 1; i < lag.length; i++) assert.ok(lag[i - 1].gapDraws >= lag[i].gapDraws);
});
const streaks = S.currentStreaks(all, "KINO");
ok("25 numeros, rachas >= 1", () => {
  assert.strictEqual(streaks.length, 25);
  for (const s of streaks) assert.ok(s.streak >= 1);
});

console.log("== Paridad y sumas ==");
const par = S.parity(all, "KINO");
ok("promedio de impares ~7 (esperado 14*13/25=7.28)", () => {
  assert.ok(Math.abs(par.meanOdd - 7.28) < 0.3, "mean=" + par.meanOdd);
});
const sum = S.sums(all, "KINO");
ok("suma media ~182 (14 * media 1..25=13)", () => {
  assert.ok(Math.abs(sum.stats.mean - 182) < 4, "mean=" + sum.stats.mean);
});
ok("min>=105 (1+..+14) max<=315 (12+..+25)", () => {
  assert.ok(sum.stats.min >= 105 && sum.stats.max <= 315, sum.stats.min + ".." + sum.stats.max);
});

console.log("== Heatmaps ==");
const hm = S.heatmap(all, "KINO", "month");
ok("matriz 25x12, suma = N*14", () => {
  let t = 0;
  for (let n = 1; n <= 25; n++) for (const v of hm.matrix[n]) t += v;
  assert.strictEqual(t, N * 14);
});
const hd = S.heatmap(all, "KINO", "weekday");
ok("matriz 25x7, suma = N*14", () => {
  let t = 0;
  for (let n = 1; n <= 25; n++) for (const v of hd.matrix[n]) t += v;
  assert.strictEqual(t, N * 14);
});

console.log("== Tendencias ==");
const roll = S.rollingFrequencies(all, "KINO", 100, 25);
ok("ventanas móviles: ~N/25 ventanas, rates definidos", () => {
  assert.strictEqual(roll.windows.length, Math.floor((N - 100) / 25) + 1);
  const w = roll.windows[0];
  for (let n = 1; n <= 25; n++) assert.ok(isFinite(w.rates[n]));
});
const td = S.trendDelta(all, "KINO", 100);
ok("delta: 25 filas ordenadas por delta desc", () => {
  assert.strictEqual(td.rows.length, 25);
  for (let i = 1; i < td.rows.length; i++) assert.ok(td.rows[i - 1].delta >= td.rows[i].delta);
});

console.log("== Sugerencia ==");
const sug = S.suggest(all, "KINO", { seed: 42 });
ok("14 numeros unicos 1..25", () => {
  assert.strictEqual(sug.numbers.length, 14);
  assert.strictEqual(new Set(sug.numbers).size, 14);
  for (const n of sug.numbers) assert.ok(n >= 1 && n <= 25);
});
ok("balance: paridad 5..9 impares, suma 164..200, 3 rangos cubiertos", () => {
  const odd = sug.numbers.filter((n) => n % 2 === 1).length;
  const sumv = sug.numbers.reduce((a, b) => a + b, 0);
  const r1 = sug.numbers.filter((n) => n <= 8).length;
  const r2 = sug.numbers.filter((n) => n >= 9 && n <= 17).length;
  const r3 = sug.numbers.filter((n) => n >= 18).length;
  assert.ok(odd >= 5 && odd <= 9, "odd=" + odd);
  assert.ok(sumv >= 164 && sumv <= 200, "sum=" + sumv);
  assert.ok(r1 >= 3 && r2 >= 3 && r3 >= 3, "rangos " + r1 + "/" + r2 + "/" + r3);
});
ok("misma semilla => misma combinación", () => {
  const a = S.suggest(all, "KINO", { seed: 7 }).numbers.join(",");
  const b = S.suggest(all, "KINO", { seed: 7 }).numbers.join(",");
  assert.strictEqual(a, b);
});
ok("semillas distintas => combinaciones distintas", () => {
  const a = S.suggest(all, "KINO", { seed: 7 }).numbers.join(",");
  const b = S.suggest(all, "KINO", { seed: 8 }).numbers.join(",");
  assert.notStrictEqual(a, b);
});
ok("detail tiene tags explicativos", () => {
  for (const d of sug.detail) assert.ok(d.tags.length >= 1);
});

console.log("== Buscador ==");
ok("por número de sorteo (último)", () => {
  const r = S.search(DATA, "KINO", { drawNumber: LAST.n });
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].n, LAST.n);
});
ok("por fecha (último)", () => {
  const r = S.search(DATA, "KINO", { date: LAST.d });
  assert.strictEqual(r.length, 1);
});
ok("contiene todos los números", () => {
  const r = S.search(DATA, "KINO", { contains: [1, 25], mode: "all" });
  assert.ok(r.length > 0);
  for (const d of r) assert.ok(d.g.KINO.x.includes(1) && d.g.KINO.x.includes(25));
});
ok("contiene al menos uno", () => {
  const r = S.search(DATA, "KINO", { contains: [1, 2, 3], mode: "any" });
  assert.ok(r.length > 1000);
  for (const d of r) assert.ok([1, 2, 3].some((n) => d.g.KINO.x.includes(n)));
});
ok("número inexistente => 0 resultados", () => {
  assert.strictEqual(S.search(DATA, "KINO", { drawNumber: 999999 }).length, 0);
});

console.log("== Rango pequeño (últimos 100) ==");
const last100 = all.slice(-100);
ok("suggest funciona con 100 sorteos", () => {
  const s = S.suggest(last100, "KINO", { seed: 1 });
  assert.strictEqual(s.numbers.length, 14);
});
ok("heatmap con 100 sorteos no vacío", () => {
  const h = S.heatmap(last100, "KINO", "month");
  let t = 0;
  for (let n = 1; n <= 25; n++) for (const v of h.matrix[n]) t += v;
  assert.strictEqual(t, 1400);
});

console.log("== Probabilidades de premio ==");
const odds = S.prizeOdds();
ok("C(25,14) = 4.457.400 combinaciones", () => {
  assert.strictEqual(odds.total, 4457400);
});
ok("casos favorables por categoría (14→10)", () => {
  assert.deepStrictEqual(odds.rows.map((r) => r.hits), [14, 13, 12, 11, 10]);
  assert.deepStrictEqual(odds.rows.map((r) => r.ways), [1, 154, 5005, 60060, 330330]);
});
ok("algún premio (10+) = 395.550 casos ≈ 8,87% (1 en 11,3)", () => {
  assert.strictEqual(odds.anyWays, 395550);
  assert.strictEqual(Number((odds.anyProb * 100).toFixed(2)), 8.87);
  assert.ok(Math.abs(odds.anyOneIn - 11.269) < 0.01, "anyOneIn=" + odds.anyOneIn);
});
ok("pozo mayor = 1 en 4.457.400", () => {
  assert.strictEqual(odds.rows[0].ways, 1);
  assert.strictEqual(odds.rows[0].oneIn, 4457400);
});
ok("probabilidades crecientes al pedir menos aciertos, entre 0 y 1", () => {
  for (let i = 1; i < odds.rows.length; i++) assert.ok(odds.rows[i - 1].prob < odds.rows[i].prob);
  for (const r of odds.rows) assert.ok(r.prob > 0 && r.prob < 1);
});

console.log("== Mi combinación y próximo sorteo ==");
const lastPicks = LAST.g.KINO.x.slice();
const mine = S.analyzeCombination(all, "KINO", lastPicks);
ok("la jugada del último sorteo logra 14 y aparece como mejor coincidencia", () => {
  assert.strictEqual(mine.picks.length, 14);
  assert.strictEqual(mine.maxHits, 14);
  assert.ok(mine.exact >= 1);
  assert.strictEqual(mine.best[0].draw, LAST.n);
  assert.strictEqual(mine.best[0].matched.length, 14);
});
ok("distribución cubre los 15 valores y suma el total de sorteos", () => {
  assert.strictEqual(mine.distribution.length, 15);
  assert.strictEqual(mine.distribution.reduce((a, r) => a + r.count, 0), N);
});
ok("detalle: 14 números y apariciones coherentes", () => {
  assert.strictEqual(mine.detail.length, 14);
  assert.strictEqual(mine.detail.reduce((a, r) => a + r.count, 0), mine.totalHitCount);
  assert.ok(Math.abs(mine.expectedHitCount - (N * 14 / 25) * 14) < 1);
});
ok("próximo sorteo: martes 08/12 12:00 → miércoles 09/12 22:00", () => {
  const nd = S.nextDraw(new Date(2026, 11, 8, 12, 0));
  assert.strictEqual(nd.iso, "2026-12-09");
  assert.strictEqual(nd.weekday, "Mié");
  assert.strictEqual(nd.label, "09/12 · 22:00");
});
ok("próximo sorteo: miércoles 23:00 → viernes", () => {
  const nd = S.nextDraw(new Date(2026, 11, 9, 23, 0));
  assert.strictEqual(nd.iso, "2026-12-11");
  assert.strictEqual(nd.weekday, "Vie");
});
ok("próximo sorteo: domingo 21:00 → hoy mismo", () => {
  const nd = S.nextDraw(new Date(2026, 11, 6, 21, 0));
  assert.strictEqual(nd.iso, "2026-12-06");
});
ok("comprobar cartón: la jugada del último sorteo acierta 14", () => {
  const chk = S.checkAgainst(all, "KINO", lastPicks, LAST.n);
  assert.strictEqual(chk.hits, 14);
  assert.strictEqual(chk.draw, LAST.n);
  assert.strictEqual(chk.matched.length, 14);
  assert.strictEqual(chk.numbers.length, 14);
});
ok("comprobar cartón: números distintos bajan los aciertos", () => {
  const chk = S.checkAgainst(all, "KINO", [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], LAST.n);
  assert.ok(chk.hits < 14 && chk.hits >= 0);
});
ok("comprobar cartón: sorteo inexistente → null", () => {
  assert.strictEqual(S.checkAgainst(all, "KINO", lastPicks, 999999), null);
});

console.log("\n" + passed + " pruebas pasaron. ✓");
