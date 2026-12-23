const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../..");
const js = fs.readFileSync(path.join(root, "assets/js/material-estudio.js"), "utf8");
const css = fs.readFileSync(path.join(root, "assets/css/portal-docente.css"), "utf8");
const html = fs.readFileSync(path.join(root, "docentes/index.html"), "utf8");

function render(documentos, filtro = "", mensaje) {
  const cuerpo = { innerHTML: "" };
  const encabezado = { textContent: "" };
  const context = vm.createContext({
    cuerpoTablaDocumentosDocente: cuerpo,
    encabezadoTituloTemaDocumentosDocente: encabezado,
    filtroTipoDocumentosDocente: { value: filtro },
    documentos,
    mensaje,
  });
  vm.runInContext(js.slice(js.indexOf("function obtenerEtiquetaTipoDocumento("), js.indexOf("function normalizarCursoFiltro(")), context);
  vm.runInContext(js.slice(js.indexOf("function mostrarDocumentosEnTabla("), js.indexOf("async function abrirDocumentoPrivadoDocente(")), context);
  vm.runInContext("mostrarDocumentosEnTabla(documentos, mensaje)", context);
  return { filas: cuerpo.innerHTML, encabezado: encabezado.textContent };
}

test("Documentación móvil: cada documento conserva datos, etiquetas y acción Ver", () => {
  const { filas, encabezado } = render([
    { id: "plan-1", tipoDocumento: "PLAN_ANUAL", espacioCurricular: "Taller", cicloLectivo: 2026 },
    { id: "programa-2", tipoDocumento: "PROGRAMA_EXAMEN", espacioCurricular: "Electrónica", cicloLectivo: 2027 },
    { id: "material-3", tipoDocumento: "MATERIAL_ESTUDIO", espacioCurricular: "Automatización & Control", tituloMaterial: "Guía <2027>", fechaCarga: "23/12/2026", puedeEliminar: true },
  ]);
  assert.equal(encabezado, "Ciclo Lectivo / Título / Tema");
  assert.equal((filas.match(/class="btn-ver-documento"/g) || []).length, 3);
  assert.equal((filas.match(/class="btn-eliminar-material-docente"/g) || []).length, 1);
  assert.equal((filas.match(/class="etiqueta-documento-movil"/g) || []).length, 12);
  assert.match(filas, />Ciclo Lectivo<\/span>2026/);
  assert.match(filas, />Ciclo Lectivo<\/span>2027/);
  assert.match(filas, />Título \/ Tema<\/span>Guía &lt;2027&gt;/);
  assert.match(filas, /Automatización &amp; Control/);
  assert.match(filas, /data-id-documento="material-3"/);
  assert.match(filas, /Fecha de carga<\/span>23\/12\/2026/);
});

test("Documentación móvil: conserva filtro y estados sin resultados", () => {
  const { filas, encabezado } = render([], "MATERIAL_ESTUDIO", "No hay documentos para este filtro.");
  assert.equal(encabezado, "Título / Tema");
  assert.match(filas, /colspan="5"/);
  assert.match(filas, /No hay documentos para este filtro/);
  assert.doesNotMatch(filas, /btn-ver-documento|btn-eliminar-material-docente|etiqueta-documento-movil/);
});

test("Documentación móvil: tarjetas acotadas a 770 px, sin ancho mínimo, acciones táctiles y tema oscuro", () => {
  assert.match(css, /#tablaDocumentosDocente \.etiqueta-documento-movil\s*\{\s*display: none;/);
  const movil = css.slice(css.lastIndexOf("@media (max-width: 770px)"));
  assert.match(movil, /#tablaDocumentosDocente\s*\{[^}]*min-width: 0 !important;/);
  assert.match(movil, /tbody tr\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(movil, /tbody td\s*\{[^}]*overflow-wrap: anywhere/);
  assert.match(movil, /\.acciones-documento-docente button\s*\{[^}]*min-height: 44px/);
  assert.match(movil, /html\[data-public-theme="dark"\][^{]*#tablaDocumentosDocente tbody tr/);
  assert.doesNotMatch(css, /#panelDocumentacionAcademica \.tabla-documentos\s*\{[^}]*min-width: 700px/);
  assert.match(html, /portal-docente\.css\?v=doc-movil-20261223/);
  assert.match(html, /material-estudio\.js\?v=doc-movil-20261223/);
});

test("Documentación móvil: se conserva la semántica de tabla y los eventos de las acciones", () => {
  assert.match(html, /id="tablaDocumentosDocente" role="table"/);
  assert.match(html, /<thead role="rowgroup">/);
  assert.match(html, /role="columnheader" scope="col"/);
  assert.match(js, /event\.target\.closest\("\.btn-ver-documento"\)/);
  assert.match(js, /await abrirDocumentoPrivadoDocente\(idDocumento, botonVer\)/);
  assert.match(js, /event\.target\.closest\("\.btn-eliminar-material-docente"\)/);
  assert.match(js, /await eliminarMaterialEstudioPropio\(idDocumento, botonEliminar\)/);
});
