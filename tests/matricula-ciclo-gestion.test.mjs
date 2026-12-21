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
