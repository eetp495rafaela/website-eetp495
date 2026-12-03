import test from 'node:test';
import assert from 'node:assert/strict';
import {planificarMovilidad,camposAcademicos,camposTraslado,validarPrimerTrimestre} from '../assets/js/movilidad-estudiantes-core.mjs';
const id='a@pruebas.invalid',otro='b@pruebas.invalid',tercero='c@pruebas.invalid';
const registro=(curso,alumno,grupo,orden=['E','I','M'])=>{
 const r={cicloLectivo:2026,cursoId:curso,cursoAnio:1,alumnos:{[alumno]:{id:alumno,grupoTaller:grupo,nombre:'Prueba'}},alumnosObligatorios:[alumno],alumnosExceptuados:[],cierresTrimestres:{'1':{estado:'CERRADO'}}};
 orden.forEach((x,i)=>r[`espacio${i+1}Id`]=x);
 for(const k of camposAcademicos)r[k]={};
 for(const k of ['trim1Espacio1','trim1Espacio2','trim1Espacio3','trim1Resultado'])r[k][alumno]={valor:7,por:'docente@pruebas.invalid'};
 return r;
};
const caso=()=>({id,ciclo:2026,cursoOrigen:'1A',cursoDestino:'1B',anio:1,grupoAnterior:'G1',grupoNuevo:'G2',origen:registro('1A',id,'G1'),destino:registro('1B',otro,'G2',['M','E','I'])});
test('traslado conserva notas completas y metadatos, por ID de área',()=>{const p=caso();p.origen.trim1Espacio1[id].valor=9;p.origen.trim1Espacio2[id].valor=8;p.origen.trim1Espacio3[id].valor=6;const r=planificarMovilidad(p);assert.equal(r.destino.trim1Espacio1[id].valor,6);assert.equal(r.destino.trim1Espacio2[id].valor,9);assert.equal(r.destino.trim1Espacio3[id].valor,8);assert.deepEqual(r.destino.trim1Resultado[id],p.origen.trim1Resultado[id]);assert.deepEqual(r.destino.trim1Espacio2[otro],p.destino.trim1Espacio2[otro]);assert.equal(r.destino.alumnos[id].grupoTaller,'G2');assert.ok(!(id in r.origen.alumnos));assert.ok(!(id in r.origen.trim1Resultado));assert.deepEqual(r.origen.alumnosObligatorios,[]);assert.equal(p.origen.trim1Espacio1[id].valor,9);});
test('traslada notas parciales y null del T1 exactamente',()=>{const p=caso();p.origen.cierresTrimestres={};p.destino.cierresTrimestres={};p.origen.trim1Espacio1[id]=null;delete p.origen.trim1Espacio2[id];const r=planificarMovilidad(p);assert.equal(r.destino.trim1Espacio2[id],null);assert.ok(!('trim1Espacio3' in r.destino));assert.deepEqual(r.destino.trim1Resultado[id],p.origen.trim1Resultado[id]);});
test('cambio de grupo no toca notas ni cierres',()=>{const p=caso();p.cursoDestino=p.cursoOrigen;p.destino=p.origen;const r=planificarMovilidad(p);assert.deepEqual(Object.keys(r.origen),['alumnos']);assert.equal(r.origen.alumnos[id].grupoTaller,'G2');assert.equal(r.destino,null);});
test('sin registros inicializados no hay notas que mover',()=>{const p=caso();delete p.origen;delete p.destino;assert.deepEqual(planificarMovilidad(p),{origen:null,destino:null});});
for(const [nombre,modificar] of [
 ['falta destino',p=>delete p.destino],['falta origen',p=>delete p.origen],['ciclo incorrecto',p=>p.origen.cicloLectivo=2025],['año diferente',p=>p.destino.cursoAnio=2],['cierre diferente',p=>p.destino.cierresTrimestres={}],['nota faltante en cerrado',p=>delete p.origen.trim1Espacio1[id]],['convocatoria origen',p=>p.origen.recuperatoriosBase={version:8}],['convocatoria destino',p=>p.destino.recuperatorios={'1':{}}],['conflicto notas',p=>p.destino.trim1Espacio2[id]={valor:8}],['conflicto matrícula',p=>{p.destino.alumnos[id]={grupoTaller:'G2'};p.destino.alumnosObligatorios.push(id)}],['matrícula desactualizada',p=>p.origen.alumnosObligatorios.push(tercero)],['áreas incompatibles',p=>p.destino.espacio1Id='otro'],['grupo exceptuado',p=>p.grupoNuevo=''],['grupo anterior incorrecto',p=>p.grupoAnterior='G2']])test(`bloquea ${nombre}`,()=>{const p=caso();modificar(p);assert.throws(()=>planificarMovilidad(p));});

for(const k of camposAcademicos.filter(k=>!camposTraslado.includes(k)))for(const lado of ['origen','destino'])test(`bloquea nota posterior ${lado} ${k}`,()=>{const p=caso();p[lado][k][id]=null;assert.throws(()=>planificarMovilidad(p),/posteriores/);});
test('bloquea cambio de grupo con nota posterior',()=>{const p=caso();p.cursoDestino=p.cursoOrigen;p.destino=p.origen;p.origen.trim2Resultado[id]={valor:7};assert.throws(()=>planificarMovilidad(p),/posteriores/);});
test('no altera notas posteriores de otros estudiantes',()=>{const p=caso();p.destino.trim2Resultado[otro]={valor:7};const r=planificarMovilidad(p);assert.ok(!('trim2Resultado' in r.destino));});
const periodo={trimestre1Inicio:'2026-03-02',trimestre1Fin:'2026-05-29'};
test('primer trimestre: inicio y fin incluidos',()=>{for(const f of ['2026-03-02','2026-04-01','2026-05-29'])assert.doesNotThrow(()=>validarPrimerTrimestre(periodo,f));});
test('fuera del primer trimestre y configuración incompleta rechazados',()=>{for(const f of ['2026-03-01','2026-05-30','2027-03-02'])assert.throws(()=>validarPrimerTrimestre(periodo,f));assert.throws(()=>validarPrimerTrimestre({},'2026-03-02'));});
