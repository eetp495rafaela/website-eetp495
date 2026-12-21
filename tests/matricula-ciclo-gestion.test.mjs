import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cicloMatriculaGestion, opcionesCicloMatriculaGestion, coincideCicloMatriculaGestion, SIN_CICLO_GESTION } from '../assets/js/matricula-ciclo-gestion-core.mjs';
const perfiles=[{id:'a',cicloLectivo:2026},{id:'b',cicloLectivo:2027},{id:'c',cicloLectivo:'2027'}, {id:'d'},{id:'e',cicloLectivo:'erróneo'}];
test('separa matrículas de transición, incluidos documentos legados',()=>{
 assert.deepEqual(perfiles.filter(p=>coincideCicloMatriculaGestion(p,'2026',2026)).map(p=>p.id),['a','d']);
 assert.deepEqual(perfiles.filter(p=>coincideCicloMatriculaGestion(p,'2027',2026)).map(p=>p.id),['b','c']);
 assert.deepEqual(perfiles.filter(p=>coincideCicloMatriculaGestion(p,SIN_CICLO_GESTION,2026)).map(p=>p.id),['e']);
});
test('opciones dinámicas para cada ciclo y registros históricos',()=>{
 assert.deepEqual(opcionesCicloMatriculaGestion(perfiles,2026),['2026','2027',SIN_CICLO_GESTION]);
 assert.deepEqual(opcionesCicloMatriculaGestion([{cicloLectivo:2026}],2027),['2026','2027','2028']);
 assert.equal(cicloMatriculaGestion({},2028),2028);
});

import fs from 'node:fs';
import vm from 'node:vm';
import { claveAuditoriaMovimiento } from '../assets/js/cambio-ciclo-movimientos-firestore.mjs';
import { COLECCION_RESUMEN_MOVIMIENTOS, tipoMovimientoVisible, etiquetaMovimiento, ultimoCambioVisible } from '../assets/js/resumen-movimientos-gestion-core.mjs';
test('Gestión: respuesta tardía de otro ciclo no mezcla movimientos; error no simula ausencia',async()=>{
  const source=fs.readFileSync(new URL('../assets/js/gestion.js',import.meta.url),'utf8');
  const codigo=source.slice(source.indexOf('async function cargarResumenesEstudiantesGestion()'),source.indexOf('function cargarCursosFiltroEstudiantesGestion('));
  let ciclo='2026'; const peticiones=[];
  const c=vm.createContext({
    cicloSeleccionadoEstudiantesGestion:()=>ciclo,
    estudiantesDelCicloGestion:()=>[{id:'a',estado:'ACTIVO',tipoVinculo:'CURSANDO',cursoId:'3a',cursoAnio:3,cicloLectivo:Number(ciclo)}],
    aplicarFiltrosEstudiantesGestion:()=>{}, getDocsFromServer:()=>new Promise((resolve,reject)=>peticiones.push({resolve,reject})),
    query:()=>{},collection:()=>{},where:()=>{},db:{},console:{error:()=>{}},
    claveAuditoriaMovimiento,COLECCION_RESUMEN_MOVIMIENTOS,tipoMovimientoVisible,etiquetaMovimiento,ultimoCambioVisible,SIN_CICLO_GESTION,
    generacionResumenesEstudiantesGestion:0,resumenesEstudiantesGestion:new Map(),estadoResumenesEstudiantesGestion:'LISTO'
  });
  vm.runInContext(codigo,c);
  const vieja=c.cargarResumenesEstudiantesGestion();
  ciclo='2027';const nueva=c.cargarResumenesEstudiantesGestion();
  const perfil=c.estudiantesDelCicloGestion()[0];
  const clave=await claveAuditoriaMovimiento('a',2026);
  peticiones[1].resolve({docs:[{id:clave,data:()=>({estado:'APLICADO',cicloDestino:2027,tipo:'PROMOCION',cursoId:'3a'})}]});
  await nueva; peticiones[0].resolve({docs:[]}); await vieja;
  assert.equal(c.movimientoEstudianteGestion(perfil),'PROMOCIÓN');
  const externo=c.cargarResumenesEstudiantesGestion();
  peticiones[2].resolve({docs:[{id:clave,data:()=>({estado:'APLICADO',cicloDestino:2027,tipo:'DE_OTRA_ESCUELA',cursoId:'3a',cursoAnio:3})}]});
  await externo;
  assert.equal(c.movimientoEstudianteGestion(perfil),'DE OTRA ESCUELA');
  const falla=c.cargarResumenesEstudiantesGestion();peticiones[3].reject(new Error('sin permiso'));await falla;
  assert.equal(c.movimientoEstudianteGestion(perfil),'No disponible');
});
