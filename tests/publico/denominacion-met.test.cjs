const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const label = "M.E.T. en día de Mantenimiento";

test("M.E.T.: denominación uniforme en Soporte, Gestión, reporte y manual", () => {
  for (const [p, count] of [
    ["admin/index.html", 3],
    ["gestion/index.html", 1],
    ["assets/js/docentes-libres-taller-admin.js", 4],
    ["assets/js/gestion.js", 7],
    ["assets/js/docentes-libres-taller-pdf.js", 4],
    ["docs/MANUAL_USUARIO_PORTAL_2027.md", 2]
  ]) {
    const content = read(p);
    assert.doesNotMatch(content, /docentes libres de taller/i, p);
    assert.equal(content.split(label).length - 1, count, p);
  }
});

test("M.E.T.: se conservan los anclajes, botones y destino de consulta", () => {
  const admin = read("admin/index.html");
  const gestion = read("gestion/index.html");
  assert.equal((admin.match(/href="#docentes-libres-taller-admin"/g) || []).length, 2);
  assert.match(admin, /id="docentes-libres-taller-admin"/);
  assert.match(admin, /id="btnActualizarDocentesLibresTallerAdmin"/);
  assert.match(admin, /id="btnGenerarPdfDocentesLibresTallerAdmin"/);
  assert.match(gestion, /id="btnDocentesLibresTallerGestion"/);
  assert.match(gestion, /id="vistaDocentesLibresTallerGestion"/);
  assert.match(read("assets/js/gestion.js"), /Ocultar M\.E\.T\. en día de Mantenimiento/);
});

test("M.E.T.: scripts modificados y manual común versionados", () => {
  assert.match(read("admin/index.html"), /docentes-libres-taller-admin\.js\?v=20261224-met/);
  assert.match(read("gestion/index.html"), /gestion\.js\?v=20261224-met/);
  for (const p of ["admin/index.html", "gestion/index.html"]) {
    assert.match(read(p), /docentes-libres-taller-pdf\.js\?v=20261224-met/);
  }
  for (const p of ["login.html","admin/index.html","gestion/index.html","docentes/index.html","docentes-apoyo/index.html","alumnos/index.html"]) {
    assert.match(read(p), /Manual_Usuario_Completo_Portal_EETP495_2027\.pdf\?v=20261227-sira-offline/);
  }
});
