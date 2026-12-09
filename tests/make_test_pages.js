/*
 * tests/make_test_pages.js — Regenera las páginas de prueba a partir de index.html
 * Uso:  node tests/make_test_pages.js
 *   - _test.html    → index.html + inyecta tests/browser_test.js (prueba integral)
 *   - _gallery.html → index.html + script que renderiza todas las vistas (capturas)
 */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");

if (!index.includes("</body>")) {
  console.error("ERROR: no se encontro </body> en index.html");
  process.exit(1);
}

function inject(html, snippet) {
  return html.replace("</body>", snippet + "\n</body>");
}

const testHtml = inject(index,
  '<div id="test-results" style="font-family:monospace">PENDING</div>\n' +
  '<script src="tests/browser_test.js"></scr' + "ipt>");

const galleryScript = `
<script>
window.addEventListener("load", function () {
  setTimeout(function () {
    var views = ["resumen","frecuencias","heatmaps","tendencias","buscador","sugerencia","mi-combinacion","probabilidades"];
    function nav(v){ document.querySelector('.nav-btn[data-view="'+v+'"]').click(); }
    nav("buscador");
    document.getElementById("q-draw").value = "3315";
    document.getElementById("search-form").dispatchEvent(new Event("submit",{cancelable:true}));
    views.forEach(function(v){ nav(v); });
    views.forEach(function(v){ document.getElementById("view-"+v).hidden = false; });
    document.getElementById("test-results").textContent = "GALLERY_READY";
    document.title = "GALLERY_READY";
  }, 600);
});
</script>`;

const galleryHtml = inject(index, galleryScript);

fs.writeFileSync(path.join(root, "_test.html"), testHtml, "utf8");
fs.writeFileSync(path.join(root, "_gallery.html"), galleryHtml, "utf8");
console.log("OK: _test.html y _gallery.html regenerados desde index.html");
