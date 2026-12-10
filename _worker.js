/*
 * _worker.js — Worker del sitio.
 * Sirve los assets estáticos y expone /api/latest como proxy de solo lectura
 * hacia la API pública, para que el sitio incorpore sorteos nuevos al abrirse
 * aunque el cron de GitHub se demore.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    // El sitio vive solo en kino.kamus.site: la raíz redirige.
    if (host === "kamus.site" || host === "www.kamus.site") {
      return Response.redirect("https://kino.kamus.site" + url.pathname + url.search, 301);
    }

    if (url.pathname === "/api/latest") {
      return proxyLatest(url);
    }

    return env.ASSETS.fetch(request);
  },
};

async function proxyLatest(url) {
  let page = 1;
  const p = parseInt(url.searchParams.get("page") || "1", 10);
  if (p >= 1 && p <= 5) page = p;

  try {
    const res = await fetch("https://api.kinohistorico.cl/draws?page=" + page + "&limit=50", {
      headers: { "User-Agent": "kino-stats/1.0 (kamus.site)" },
      cf: { cacheTtl: 120, cacheEverything: true },
    });
    if (!res.ok) return json({ error: "upstream", status: res.status }, 502);
    return new Response(await res.text(), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=120",
        "x-kino-proxy": "1",
      },
    });
  } catch (e) {
    return json({ error: "upstream" }, 502);
  }
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
