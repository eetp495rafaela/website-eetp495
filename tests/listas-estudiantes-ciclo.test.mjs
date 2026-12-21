import test from "node:test";
import assert from "node:assert/strict";
import { alumnosListaPorCiclo, hayMatriculaSiguienteAsignada, cicloMatriculaLista, claveCursoLista } from "../assets/js/listas-estudiantes-ciclo-core.mjs";
const c=(cursoId)=>({cursoId});
const a=(cursoId,cicloLectivo,extra={})=>({rol:"ALUMNO",estado:"ACTIVO",tipoVinculo:"CURSANDO",cursoId,cicloLectivo,...extra});

test("matrícula vigente y siguiente quedan separadas aunque compartan curso",()=>{
 const alumnos=[a("1a",2026),a("1a",2027),a("2c",2027),a("4b",2026)];
 assert.deepEqual(alumnosListaPorCiclo(alumnos,2027,2026),[alumnos[1],alumnos[2]]);
 assert.deepEqual(alumnosListaPorCiclo(alumnos,2026,2026),[alumnos[0],alumnos[3]]);
 assert.equal(hayMatriculaSiguienteAsignada(alumnos,[c("1a"),c("2c"),c("4b")],2026),true);
});
test("si hay matrícula siguiente solo en cursos ajenos sigue vigente",()=>{
 assert.equal(hayMatriculaSiguienteAsignada([a("5b",2027)],[c("1a"),c("2c")],2026),false);
 assert.equal(hayMatriculaSiguienteAsignada([a("1a",2026)],[c("1a")],2026),false);
 assert.equal(hayMatriculaSiguienteAsignada([a("1a",2027)],[],2026),false);
});
test("heredados sin ciclo cuentan exclusivamente en el vigente; valores inválidos no se infieren",()=>{
 for(const valor of [undefined,null,""]) assert.equal(cicloMatriculaLista(a("1a",valor),2026),2026);
 assert.equal(cicloMatriculaLista(a("1a","2027"),2026),2027);
 for(const valor of ["error",2027.5,1900])assert.equal(cicloMatriculaLista(a("1a",valor),2026),null);
 assert.equal(hayMatriculaSiguienteAsignada([a("1a",undefined)],[c("1a")],2026),false);
});
test("excluye egresados, cursada completa, bajas y otros roles; admite revista heredada",()=>{
 const alumnos=[a("1a",2027,{tipoVinculo:"CURSADA_COMPLETA",situacionRevista:"CURSANDO"}),a("1a",2027,{estado:"INACTIVO"}),a("1a",2027,{rol:"DOCENTE"}),a("1a",2027,{tipoVinculo:"BAJA"}),a("1a",2027,{tipoVinculo:undefined,situacionRevista:"CURSANDO"})];
 assert.deepEqual(alumnosListaPorCiclo(alumnos,2027,2026),[alumnos[4]]);
});
test("funciona para 2028 y años siguientes sin fecha fija",()=>{
 assert.equal(hayMatriculaSiguienteAsignada([a("2d",2028)],[c("2d")],2027),true);
 assert.equal(hayMatriculaSiguienteAsignada([a("2d",2029)],[c("2d")],2027),false);
 assert.equal(hayMatriculaSiguienteAsignada([],[],2100),false);
});
test("clave heredada coincide por año y división cuando ambos carecen de ID",()=>{
 const registro={cursoAnio:2,cursoDivision:" c "};
 assert.equal(claveCursoLista(registro),"2_C");
 assert.equal(hayMatriculaSiguienteAsignada([a("",2027,registro)],[registro],2026),true);
});

import fs from "node:fs";
import vm from "node:vm";
const source=fs.readFileSync(new URL("../assets/js/listas-estudiantes-docente.js",import.meta.url),"utf8");
const bloque=source.slice(source.indexOf("async function cargarListasEstudiantesDocente()"),source.indexOf("if (vistaListasEstudiantesDocente) {",source.indexOf("async function cargarListasEstudiantesDocente()")));
async function simular({alumnos,asignaciones,vigente=2026,cambio=false}){
 const consultas=[],renders=[],mensajes=[];
 let lecturas=0;
 const ctx=vm.createContext({
  usuarioListasDocenteActual:{email:"docente@example.test"},normalizarCorreoListas:s=>s,
  listasEstudiantesDocenteActuales:new Map([["anterior",{}]]),db:{},
  mostrarMensajeListasEstudiantes:(...args)=>mensajes.push(args),
  obtenerCicloVigente:async()=>vigente+(cambio && lecturas++>0 ? 1 : 0),
  obtenerAlumnosCursando:async()=>alumnos,
  obtenerCursosAsignadosDocente:async(_,ciclo)=>{consultas.push(ciclo);return asignaciones[ciclo]||[];},
  obtenerPreceptorasActivas:async()=>new Map(),
  renderizarListasEstudiantes:(...args)=>renders.push(args),
  alumnosListaPorCiclo,hayMatriculaSiguienteAsignada,
  console:{error:()=>{}}
 });
 vm.runInContext(bloque,ctx);
 await ctx.cargarListasEstudiantesDocente();
 assert.equal(ctx.listasEstudiantesDocenteActuales.size,0);
 return {consultas,renders,mensajes};
}
test("flujo real consulta asignaciones 2027 y muestra solamente sus matrículas; cursos vacíos quedan disponibles",async()=>{
 const futuro=[a("1a",2027),a("2c",2027),a("5b",2027)];
 const r=await simular({alumnos:[a("1a",2026),a("4b",2026),...futuro],asignaciones:{2026:[c("1a"),c("4b")],2027:[c("1a"),c("2c"),c("4b")]}});
 assert.deepEqual(r.consultas,[2027]);
 assert.equal(r.renders[0][3],2027);
 assert.deepEqual(r.renders[0][0],[c("1a"),c("2c"),c("4b")]);
 // El renderizador existente cruza por las claves de sus cursos.
 assert.ok(r.renders[0][1].every(x=>x.cicloLectivo===2027));
});
test("si no tiene alumnos siguientes en sus propios cursos, mantiene sus asignaciones y matrícula del vigente",async()=>{
 const vigente=a("4b",2026);
 const r=await simular({alumnos:[vigente,a("5b",2027)],asignaciones:{2026:[c("4b")],2027:[c("1a")]}});
 assert.deepEqual(r.consultas,[2027,2026]);assert.equal(r.renders[0][3],2026);
 assert.deepEqual(r.renders[0][1],[vigente]);
});
test("ciclo activo cambiado durante consulta: evita mostrar resultado obsoleto",async()=>{
 const r=await simular({alumnos:[a("1a",2027)],asignaciones:{2027:[c("1a")]},cambio:true});
 assert.equal(r.renders.length,0);
 assert.match(r.mensajes.at(-1)[0],/cambió durante/);
});
