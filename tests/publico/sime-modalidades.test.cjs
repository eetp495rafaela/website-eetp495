const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"), path=require("node:path");
const read=p=>fs.readFileSync(path.resolve(__dirname,"../..",p),"utf8");
test("Soporte: selector inicialmente bloqueado; guardar requiere configuración y confirmación",()=>{
 const h=read("admin/index.html"), js=read("assets/js/sime-admin.js");
 assert.match(h,/id="simeModalidadInscripcion" disabled/); assert.match(h,/value="ONLINE"/); assert.match(h,/value="PRESENCIAL"/);
 assert.match(js,/if \(!modalidadConfiguradaSime\)/); assert.match(js,/modalidadInscripcion: modalidad/); assert.match(js,/Confirmás guardar la configuración/);
});
test("Alumno: modo presencial bloquea el formulario y mantiene Mis inscripciones",()=>{
 const h=read("alumnos/index.html"), js=read("assets/js/sime-alumno.js");
 assert.match(h,/hidden="" id="formInscripcionSime"/); assert.match(h,/<h3>Mis inscripciones<\/h3>/);
 assert.match(js,/modalidadInscripcion === "PRESENCIAL"/); assert.match(js,/turno tarde/); assert.match(js,/const online = abierto && !presencial/); assert.match(js,/obtener_permiso_inscripcion/);
});
test("Gestión: panel oculto inicialmente y solo Dirección o Secretaría con sesión",()=>{
 const h=read("gestion/index.html"), js=read("assets/js/sime-presencial-gestion.js");
 assert.match(h,/id="panelSimePresencialGestion" hidden/); assert.match(js,/\["DIRECCION", "SECRETARIA"\]\.includes\(rol\(\)\)/);
 for (const a of ["obtener_configuracion_presencial","buscar_alumno_presencial","obtener_materias_presencial","registrar_inscripcion_presencial","obtener_permiso_inscripcion_admin"]) assert.ok(js.includes(a));
 assert.match(js,/periodoEsperado: \{ cicloLectivo:/); assert.match(js,/alumnoCorreo:/); assert.match(js,/alumnoDni:/);
});
test("Manual vigente en los seis accesos y nueva revisión PWA",()=>{
 for (const p of ["login.html","admin/index.html","gestion/index.html","alumnos/index.html","docentes/index.html","docentes-apoyo/index.html"]) assert.match(read(p),/Manual_Usuario_Completo_Portal_EETP495_2027\.pdf\?v=20261227-sira-offline/);
 assert.match(read("sw.js"),/CACHE_PREFIX \+ "v19"/);
});

test("Soporte: ambas opciones de modalidad se distribuyen en dos columnas iguales y de ancho completo",()=>{
 const css=read("assets/css/sime-modalidad.css");
 const grupo=css.match(/\.sime-modalidad-opciones\s*\{([^}]+)\}/)?.[1]||"";
 const opcion=css.match(/\.sime-modalidad-opciones label\s*\{([^}]+)\}/)?.[1]||"";
 assert.match(grupo,/display:\s*grid/);
 assert.match(grupo,/grid-template-columns:\s*repeat\(2, minmax\(0, 1fr\)\)/);
 assert.match(grupo,/width:\s*100%/);
 assert.match(opcion,/justify-content:\s*center/);
 assert.match(opcion,/min-width:\s*0/);
 assert.match(opcion,/min-height:\s*44px/);
 assert.match(opcion,/overflow-wrap:\s*anywhere/);
 for(const p of ["admin/index.html","gestion/index.html"]) assert.match(read(p),/sime-modalidad\.css\?v=20261225-3/);
});

test("Gestión: separación de 20 px entre los paneles SIME solo si el presencial es visible",()=>{
 const css=read("assets/css/sime-modalidad.css"), html=read("gestion/index.html");
 assert.match(css,/#sime > #panelSimePresencialGestion:not\(\[hidden\]\) \+ \.panel-gestion-listado\s*\{\s*margin-top:\s*20px;\s*\}/);
 assert.match(html,/id="panelSimePresencialGestion" hidden/);
 const seccion=html.match(/<section[^>]*id="sime">([\s\S]*?)<\/section>/)?.[1]||"";
 assert.match(seccion,/id="panelSimePresencialGestion" hidden>[\s\S]*<\/div>\s*<div class="panel-info panel-gestion-listado">/);
});
