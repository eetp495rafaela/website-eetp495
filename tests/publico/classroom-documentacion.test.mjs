import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { enlaceClassroomValido, enlaceAulaClassroom, detalleAulaClassroom, consultarAulasClassroom, esAulaClassroom } from "../../assets/js/classroom-documentacion.mjs";
const read = path => fs.readFileSync(new URL("../../" + path, import.meta.url), "utf8");
test("solo acepta enlaces HTTPS del host oficial, con ruta y sin credenciales", () => {
  for (const url of ["javascript:alert(1)", "http://classroom.google.com/c/a", "https://classroom.google.com.evil.test/c/a", "https://classroom.google.com@evil.test/c/a", "https://classroom.google.com/","https://classroom.google.com/c/a\\evil","https://classroom.google.com/c/a\n", "https://classroom.google.com:443/c/a"]) {
    if (url.endsWith("\n")) continue; // espacios exteriores se recortan, no internos.
    assert.equal(enlaceClassroomValido(url), "", url);
  }
  assert.ok(enlaceClassroomValido("https://classroom.google.com/c/abc?cjc=xyz"));
  assert.equal(enlaceClassroomValido("https://classroom.google.com/c/a\nx"), "");
});
test("la acción Classroom no usa manejadores de PDF y escapa URL y metadatos", () => {
  const aula = { tipoDocumento: "AULA_CLASSROOM", enlaceClassroom:"https://classroom.google.com/c/a?x=1&y=2", curso:"<img>", grupo:"G1", docenteNombre:"<script>" };
  assert.ok(esAulaClassroom(aula));
  assert.match(enlaceAulaClassroom(aula), /target="_blank" rel="noopener noreferrer"/);
  assert.match(enlaceAulaClassroom(aula), /x=1&amp;y=2/);
  assert.doesNotMatch(enlaceAulaClassroom(aula), /data-id-documento|btn-ver-documento/);
  assert.doesNotMatch(detalleAulaClassroom(aula), /<img>|<script>/);
  assert.doesNotMatch(enlaceAulaClassroom({ enlaceClassroom:"javascript:alert(1)" }), /href=/);
});
test("una falla de Classroom no impide consultar los PDF", async () => {
  const mensaje = { textContent:"" };
  assert.deepEqual(await consultarAulasClassroom(async () => { throw Error("offline"); }, "alumno", "x", mensaje), []);
  assert.match(mensaje.textContent, /Actualizar|Actualizá/);
  const aula={tipoDocumento:"AULA_CLASSROOM"};
  assert.deepEqual(await consultarAulasClassroom(async req => {
    assert.equal(req.accion,"obtener_aulas_classroom_docente");
    return {ok:true,aulas:[aula,{tipoDocumento:"PLAN_ANUAL"}]};
  },"docente","x",mensaje),[aula]);
  assert.equal(mensaje.textContent,"");
});
test("solo Docente tiene Classroom como opción de publicación", () => {
  const docente = read("docentes/index.html"), admin=read("admin/index.html"), alumno=read("alumnos/index.html");
  const select=(html,id)=>html.match(new RegExp('<select[^>]*id="'+id+'"[^>]*>[\\s\\S]*?<\\/select>'))?.[0];
  assert.match(select(docente,"tipoDocumentoAcademico"),/AULA_CLASSROOM/);
  assert.match(select(docente,"filtroTipoDocumentosDocente"),/AULA_CLASSROOM/);
  assert.match(select(admin,"filtroTipoDocumentacion"),/AULA_CLASSROOM/);
  assert.doesNotMatch(select(admin,"tipoDocumentoCargaAdmin"),/AULA_CLASSROOM/);
  assert.match(select(alumno,"filtroTipoDocumentacionAlumno"),/AULA_CLASSROOM/);
  assert.match(docente,/id="enlaceClassroom"[^>]*disabled/);
});
test("las nuevas acciones de mutación se mantienen separadas de los archivos PDF", () => {
  const docente=read("assets/js/material-estudio.js"), soporte=read("assets/js/documentacion-admin.js"), alumno=read("assets/js/documentacion-alumno.js");
  assert.match(docente,/accion: "publicar_aula_classroom"/);
  assert.doesNotMatch(docente,/accion: "eliminar_aula_classroom_soporte"/);
  assert.match(soporte,/accion: "eliminar_aula_classroom_soporte"/);
  assert.doesNotMatch(soporte,/accion: "publicar_aula_classroom"/);
  assert.doesNotMatch(alumno,/publicar_aula_classroom|eliminar_aula_classroom_soporte/);
  assert.match(alumno,/if \(!esCursadaCompletaAlumno\) \{\s*documentosAlumno.push\(\.\.\.await consultarAulasClassroom/);
  assert.match(docente,/!esAulaClassroom\(documento\) && documento.puedeEliminar/);
});
