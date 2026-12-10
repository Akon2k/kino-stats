/*
 * functions/api/latest.js — Pages Function.
 * Proxy de solo lectura hacia la API pública: el sitio la consulta al abrirse
 * para incorporar sorteos nuevos aunque el workflow nocturno no haya corrido.
 * Si la API falla, responde 502 y la página sigue con data/draws.js.
 */
export async function onRequestGet({ request }) {
  let page = 1;
  try {
    const url = new URL(request.url);
    page = Math.min(5, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  } catch (e) { /* usa 1 */ }

  const upstream = "https://api.kinohistorico.cl/draws?page=" + page + "&limit=50";
  try {
    const res = await fetch(upstream, {
      headers: { "User-Agent": "kino-stats/1.0 (kamus.site)" },
      cf: { cacheTtl: 120, cacheEverything: true },
    });
    if (!res.ok) return fail(res.status);
    const body = await res.text();
    return new Response(body, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=120",
        "x-kino-proxy": "1",
      },
    });
  } catch (e) {
    return fail(502);
  }
}

function fail(status) {
  return new Response(JSON.stringify({ error: "upstream", status }), {
    status: 502,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
