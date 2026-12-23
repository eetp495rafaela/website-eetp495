import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { nominaDocenteAsistenciaVigente, filtrarHistorialAsistencia } from "../../assets/js/historial-asistencia-core.mjs";
const perfil = (id, cicloLectivo, extra={}) => ({ id, nombreCompleto:id, cicloLectivo, cursoId:"2-C", rol:"ALUMNO", estado:"ACTIVO", tipoVinculo:"CURSANDO", ...extra });
const alumnos = [perfil("vigente",2026),perfil("vigente-texto","2026"),perfil("anticipado",2027),perfil("legado",null),perfil("invalido","2026x"),perfil("baja",2026,{estado:"INACTIVO"}),perfil("otro",2026,{cursoId:"2-B"}),perfil("completa",2026,{tipoVinculo:"CURSADA_COMPLETA"})];
test("situación docente incluye solo ciclo vigente o matrícula legada sin ciclo", () => {
  assert.deepEqual(nominaDocenteAsistenciaVigente(alumnos,2026,"2-C").map(a=>a.id),["vigente","vigente-texto","legado"]);
  assert.deepEqual(nominaDocenteAsistenciaVigente(alumnos,2027,"2-C").map(a=>a.id),["anticipado","legado"]);
  assert.deepEqual(nominaDocenteAsistenciaVigente(alumnos,2026,"1-A"),[]);
});
test("historial por identidad sigue incluyendo origen de otra división, sin alumnos de 2027", () => {
  const historial = [{id:"clase",fecha:"2026-06-01",estado:"ACTIVA",tipoHorario:"TALLER",cursoId:"2-B",registros:[{alumnoId:"vigente",estado:"PRESENTE"},{alumnoId:"anticipado",estado:"AUSENTE"}]}];
  const resultado = filtrarHistorialAsistencia(historial,nominaDocenteAsistenciaVigente(alumnos,2026,"2-C"),{cicloLectivo:2026,tipo:"TALLER",desde:"2026-01-01",hasta:"2026-12-31"});
  assert.deepEqual(resultado[0].registros.map(a=>a.alumnoId),["vigente"]);
  assert.equal(historial[0].registros.length,2);
});
const fuente = fs.readFileSync(new URL("../../assets/js/situacion-asistencia-docente.js",import.meta.url),"utf8");
const fragmento = fuente.slice(fuente.indexOf("async function verificarCicloSituacionAsistenciaDocente"),fuente.indexOf("function formatearFechaDetalleAsistenciaDocente"));
test("selector de detalle aplica el ciclo y bloquea tras cambiar la configuración", async () => {
  let ciclo = 2026;
  const sel = {}, vista = {};
  let lecturas = 0;
  const ctx = { cicloCursosSituacionAsistenciaDocente:2026,cargaEstudiantesDetalle:0,estudiantesDetalleAsistenciaDocente:[],registrosDetalleAsistenciaDocente:[],
    filtroEstadoDetalleAsistenciaDocente:"", estudianteDetalleAsistenciaDocente:sel,tipoDetalleAsistenciaDocente:{},vistaDetalleAsistenciaDocente:vista,
    obtenerCursoDetalleAsistenciaDocenteSeleccionado:()=>({cursoId:"2-C"}),renderizarTiposDetalleAsistenciaDocente(){},mostrarMensajeDetalleAsistenciaDocente(){},
    db:{},collection(){},query(){},where(){},obtenerCicloVigente:async()=>ciclo,nominaDocenteAsistenciaVigente,escaparHtml:String,
    getDocsFromServer:async()=>{lecturas++; return {docs:alumnos.map(a=>({id:a.id,data:()=>a}))}},console:{error(){}}
  };
  vm.createContext(ctx); vm.runInContext(fragmento,ctx);
  await ctx.cargarEstudiantesDetalleAsistenciaDocente();
  assert.match(sel.innerHTML,/vigente/); assert.doesNotMatch(sel.innerHTML,/anticipado/); assert.equal(sel.disabled,false);
  ciclo=2027; await ctx.cargarEstudiantesDetalleAsistenciaDocente(); assert.equal(sel.disabled,true); assert.equal(lecturas,1);
});
