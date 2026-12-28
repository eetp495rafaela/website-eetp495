const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "../..");
const js = fs.readFileSync(path.join(root, "assets/js/material-estudio.js"), "utf8");
const css = fs.readFileSync(path.join(root, "assets/css/portal-docente.css"), "utf8");
const html = fs.readFileSync(path.join(root, "docentes/index.html"), "utf8");
const classroomCss = fs.readFileSync(path.join(root, "assets/css/portales/classroom-documentacion.css"), "utf8");
// Usar exactamente las funciones de producción, no sustitutos que oculten regresiones.
const classroom = import("../../assets/js/classroom-documentacion.mjs");

async function render(documentos, filtro = "", mensaje) {
  const { TIPO_CLASSROOM, esAulaClassroom, enlaceAulaClassroom, detalleAulaClassroom } = await classroom;
  const cuerpo = { innerHTML: "" };
  const encabezado = { textContent: "" };
  const context = vm.createContext({
    cuerpoTablaDocumentosDocente: cuerpo,
    encabezadoTituloTemaDocumentosDocente: encabezado,
    filtroTipoDocumentosDocente: { value: filtro },
    documentos,
    mensaje,
    TIPO_CLASSROOM, esAulaClassroom, enlaceAulaClassroom, detalleAulaClassroom,
  });
  vm.runInContext(js.slice(js.indexOf("function obtenerEtiquetaTipoDocumento("), js.indexOf("function normalizarCursoFiltro(")), context);
  vm.runInContext(js.slice(js.indexOf("function mostrarDocumentosEnTabla("), js.indexOf("async function abrirDocumentoPrivadoDocente(")), context);
  vm.runInContext("mostrarDocumentosEnTabla(documentos, mensaje)", context);
  return { filas: cuerpo.innerHTML, encabezado: encabezado.textContent };
}

test("Documentación móvil: cada documento conserva datos, etiquetas y acción Ver", async () => {
  const { filas, encabezado } = await render([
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

test("Documentación móvil: conserva filtro y estados sin resultados", async () => {
  const { filas, encabezado } = await render([], "MATERIAL_ESTUDIO", "No hay documentos para este filtro.");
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
  assert.match(html, /portal-docente\.css\?v=[\w.-]+"/);
  assert.match(html, /<script\b[^>]*src="[^"]*material-estudio\.js\?v=[\w.-]+"[^>]*type="module"[^>]*>/);
  assert.match(html, /classroom-documentacion\.css\?v=[\w.-]+"/);
  assert.match(classroomCss, /\.btn-aula-classroom\s*\{[^}]*min-height: 44px/);
  assert.match(classroomCss, /@media \(max-width: 770px\)\s*\{\s*#panelDocumentacionAcademica \.btn-aula-classroom\s*\{[^}]*width: 100%/);
});


test("Documentación móvil: Classroom conserva ciclo, metadatos y enlace sin acciones PDF", async () => {
  const { TIPO_CLASSROOM } = await classroom;
  assert.match(js, /import\s*\{[^}]*TIPO_CLASSROOM[^}]*esAulaClassroom[^}]*enlaceAulaClassroom[^}]*detalleAulaClassroom[^}]*\}\s*from\s*"\.\/classroom-documentacion\.mjs\?v=[\w.-]+"/);
  const aula = {
    id: "aula-1", tipoDocumento: TIPO_CLASSROOM, espacioCurricular: "Taller",
    cicloLectivo: 2027, curso: "2° A", grupo: "G1", docenteNombre: "<Docente>",
    enlaceClassroom: "https://classroom.google.com/c/a?x=1&y=2", puedeEliminar: true,
  };
  const { filas, encabezado } = await render([aula], TIPO_CLASSROOM);
  assert.equal(encabezado, "Ciclo Lectivo");
  assert.match(filas, /Aula virtual de Classroom/);
  assert.match(filas, />Ciclo Lectivo<\/span>2027/);
  assert.match(filas, /2° A · G1 · &lt;Docente&gt;/);
  assert.match(filas, /class="btn-aula-classroom" href="https:\/\/classroom\.google\.com\/c\/a\?x=1&amp;y=2" target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(filas, /btn-ver-documento|btn-eliminar-material-docente|data-id-documento|<Docente>/);
  assert.equal((filas.match(/class="etiqueta-documento-movil"/g) || []).length, 4);
  const invalida = await render([{ ...aula, enlaceClassroom: "javascript:alert(1)" }], TIPO_CLASSROOM);
  assert.match(invalida.filas, /Enlace no disponible/);
  assert.doesNotMatch(invalida.filas, /href=|btn-ver-documento|btn-eliminar-material-docente/);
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

const recuadrosCss = fs.readFileSync(path.join(root, "assets/css/portales/documentacion-docente-recuadros.css"), "utf8");

test("Documentación Académica: carga y consulta son recuadros hermanos, con controles e IDs conservados", () => {
  const section = html.match(/<section\b[^>]*id="panelDocumentacionAcademica"[^>]*>[\s\S]*?<\/section>/)[0];
  assert.match(section, /<div class="panel-info documentacion-recuadro">\s*<div class="encabezado-listado">/);
  assert.match(section, /<\/form>\s*<\/div>\s*<div class="panel-info documentacion-recuadro documentos-cargados-docente">/);
  assert.match(section, /<\/table>\s*<\/div>\s*<\/div>\s*<a\b/);
  assert.equal((section.match(/class="panel-info documentacion-recuadro(?: documentos-cargados-docente)?"/g) || []).length, 2);
  for (const id of ["formDocumentacionAcademica", "btnSubirDocumentoAcademico", "mensajeDocumentacionAcademica", "btnVerDocumentosDocente", "filtroCursoDocumentosDocente", "filtroTipoDocumentosDocente", "mensajeAulasClassroom", "tablaDocumentosDocente", "cuerpoTablaDocumentosDocente"]) {
    assert.equal((section.match(new RegExp('id="'+id+'"', 'g')) || []).length, 1, id);
  }
});

test("Documentación Académica: la capa final elimina marcos internos, conserva ambos temas y el ancho útil móvil", () => {
  const latest = html.indexOf("documentacion-docente-recuadros.css?v=1");
  assert.ok(latest > html.indexOf("tema-portales-2027.css"));
  assert.ok(latest > html.indexOf("classroom-documentacion.css"));
  assert.ok(latest < html.indexOf("responsive-pwa-2027.css"));
  assert.match(recuadrosCss, /--doc-recuadro: #fff;/);
  assert.match(recuadrosCss, /html\[data-public-theme="dark"\][^{]*\{[^}]*--doc-recuadro: #192c46;/);
  assert.match(recuadrosCss, /> \.panel-info\.documentacion-recuadro\s*\{[^}]*width: 100%;[^}]*border: 1px solid var\(--doc-borde\) !important;[^}]*background: var\(--doc-recuadro\) !important;/);
  assert.match(recuadrosCss, /\.documentacion-recuadro \+ \.documentacion-recuadro\s*\{[^}]*margin-top: 18px/);
  assert.match(recuadrosCss, /:is\(\.barra-consulta-documentos-docente,\.filtros-documentos-docente,\.tabla-documentos-contenedor,\.tabla-documentos\)\s*\{[^}]*background: transparent !important;[^}]*border: 0 !important;[^}]*padding: 0;/);
  assert.match(recuadrosCss, /#btnVerDocumentosDocente\s*\{[^}]*width: 100% !important;[^}]*white-space: normal;/);
  assert.match(recuadrosCss, /@media \(max-width: 900px\)\s*\{[^}]*grid-template-columns: minmax\(0,1fr\) !important;/);
  const mobile = recuadrosCss.slice(recuadrosCss.indexOf("@media (max-width: 770px)"));
  assert.match(mobile, /\.tabla-documentos-contenedor\s*\{[^}]*overflow: visible !important;/);
  assert.match(mobile, /tbody tr\s*\{[^}]*border: 0 !important;[^}]*border-top: 1px solid var\(--doc-divisor\) !important;/);
  assert.match(mobile, /tr:has\(\.tabla-documentos-vacia\)\s*\{[^}]*border: 0 !important;/);
});
