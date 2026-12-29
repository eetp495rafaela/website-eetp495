const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname,"../..");
const html = fs.readFileSync(path.join(root,"gestion/index.html"),"utf8");
const css = fs.readFileSync(path.join(root,"assets/css/portales/gestion-2027.css"),"utf8");

test("Reemplazos Gestión: tres paneles conservados, separación exclusiva adaptable y sin cambiar visibilidad", () => {
  const section = html.match(/<section\b[^>]*id="reemplazos-docentes-gestion"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(section);
  assert.equal((section.match(/class="panel-info panel-gestion-listado"/g)||[]).length,3);
  for (const id of ["formReemplazoDocenteGestion","formReemplazoPreceptoria","btnVerReemplazosGestion"]) assert.ok(section.includes('id="'+id+'"'));
  const selector = /body\.portal-gestion-2027 #reemplazos-docentes-gestion\s*> \.panel-gestion-listado:not\(\[hidden\]\)\s*~ \.panel-gestion-listado:not\(\[hidden\]\)\s*\{/;
  assert.match(css, new RegExp(selector.source+"\\s*margin-block-start: 24px;\\s*\\}"));
  assert.match(css, new RegExp("@media \\(max-width: 770px\\) \\{\\s*"+selector.source+"\\s*margin-block-start: 16px;\\s*\\}"));
  assert.match(html,/gestion-2027\.css\?v=reemplazos-20261229/);
});
