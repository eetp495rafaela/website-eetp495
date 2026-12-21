import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { puedeMarcarIngresante, tipoIngresoDisponible, asignarIngresante, editarIngresoAnticipado } from '../assets/js/ingreso-estudiante-admin.mjs';
import { claveAuditoriaMovimiento, COLECCION_MOVIMIENTOS, revertirMovimientoCambioCiclo, revertirMovimientosCambioCiclo } from '../assets/js/cambio-ciclo-movimientos-firestore.mjs';
import { COLECCION_RESUMEN_MOVIMIENTOS, tipoMovimientoVisible, etiquetaMovimiento } from '../assets/js/resumen-movimientos-gestion-core.mjs';
import { identificarReversion } from '../assets/js/cambio-ciclo-movimientos-core.mjs';
const nuevo={rol:'ALUMNO',estado:'ACTIVO',tipoVinculo:'CURSANDO',correo:'ficticio@example.test',nombreCompleto:'Caso de prueba',datoAjeno:'intacto'};
const curso=(id,anio,division)=>({id,anio,division,estado:'ACTIVO',nombre:`${anio}° ${division}`});
const a=curso('1a',1,'A'),b=curso('1b',1,'B'),c=curso('2a',2,'A');
const id=nuevo.correo;
const perfilRef='usuarios/'+id,configRef='configuracion_institucional/ciclo_lectivo';
const ref=async (ciclo=2027)=>COLECCION_RESUMEN_MOVIMIENTOS+'/'+await claveAuditoriaMovimiento(id,ciclo-1);
function emular(){
 const docs=new Map([[perfilRef,{...nuevo}],[configRef,{cicloVigente:2026}],...([a,b,c].map(c=>['cursos/'+c.id,c]))]),writes=[];
 const sdk={doc:(_,col,id)=>col+'/'+id,serverTimestamp:()=>123,runTransaction:async(_,fn)=>{
   const pending=[];const result=await fn({get:async ref=>({exists:()=>docs.has(ref),data:()=>docs.get(ref)}),update:(ref,data)=>pending.push([ref,data,true]),set:(ref,data)=>pending.push([ref,data,false])});
   for(const [ref,data,merge] of pending){docs.set(ref,merge?{...docs.get(ref),...data}:data);writes.push(ref)}
   return result;
 }};
 const asignar=(extra={})=>asignarIngresante({db:{},estudianteId:id,cursoId:a.id,division:'A',grupoTaller:'G1',cicloDestino:2027,sdk,...extra});
 return {docs,writes,sdk,asignar};
}
test('opción: solamente primera asignación activa CURSANDO de 1° del ciclo vigente o siguiente',()=>{
 assert.equal(puedeMarcarIngresante(nuevo,1,2027,2026),true);
 assert.equal(puedeMarcarIngresante(nuevo,1,2026,2026),true);
 for(const perfil of [{...nuevo,cursoId:'1a'},{...nuevo,cursoAnio:1},{...nuevo,estado:'INACTIVO'},{...nuevo,rol:'DOCENTE'},{...nuevo,tipoVinculo:'CURSADA_COMPLETA'}]) assert.equal(puedeMarcarIngresante(perfil,1,2027,2026),false);
 assert.equal(puedeMarcarIngresante(nuevo,2,2027,2026),false);
 assert.equal(puedeMarcarIngresante(nuevo,1,2028,2026),false);
});
test('primera matrícula 2027 y resumen se guardan juntos, sin origen inventado ni datos privados',async()=>{
 const e=emular();await e.asignar();
 const p=e.docs.get(perfilRef),r=e.docs.get(await ref());
 assert.deepEqual(e.writes,[perfilRef,await ref()]);
 assert.equal(p.cicloLectivo,2027);assert.equal(p.cursoId,'1a');assert.equal(p.grupoTaller,'G1');assert.equal(p.datoAjeno,'intacto');
 assert.deepEqual(r,{cicloDestino:2027,estado:'APLICADO',tipo:'INGRESANTE',cursoId:'1a'});
 assert.equal(tipoMovimientoVisible(p,2027,r),'INGRESANTE');
 assert.equal(tipoMovimientoVisible(p,2026,r),'SIN REGISTRO');
 assert.equal(tipoMovimientoVisible({...p,cursoAnio:2},2027,r),'SIN REGISTRO');
 assert.equal(tipoMovimientoVisible({...p,estado:'INACTIVO'},2027,r),'SIN REGISTRO');
});
test('permite ingreso en ciclo vigente y transición dinámica a años siguientes',async()=>{
 const e=emular();await e.asignar({cicloDestino:2026,grupoTaller:''});assert.equal(e.docs.get(perfilRef).grupoTaller,null);
 assert.equal(e.docs.get(await ref(2026)).tipo,'INGRESANTE');
 const f=emular();f.docs.set(configRef,{cicloVigente:2027});await f.asignar({cicloDestino:2028});assert.equal(f.docs.get(await ref(2028)).tipo,'INGRESANTE');
});
test('si el curso, matrícula, ciclo, resumen o auditoría cambian, no deja escrituras parciales',async()=>{
 for(const modificar of [
  e=>e.docs.set(perfilRef,{...nuevo,cursoId:'1b'}),
  e=>e.docs.set(configRef,{cicloVigente:2028}),
  e=>e.docs.set('cursos/1a',{...a,estado:'INACTIVO'}),
  async e=>e.docs.set(await ref(),{tipo:'REPITENCIA'}),
  async e=>e.docs.set(COLECCION_MOVIMIENTOS+'/'+await claveAuditoriaMovimiento(id,2026),{historialMovimientosCiclo:{}})
 ]){const e=emular();await modificar(e);await assert.rejects(()=>e.asignar());assert.deepEqual(e.writes,[])}
 const e=emular();await assert.rejects(()=>e.asignar({cursoId:'2a'}));assert.deepEqual(e.writes,[]);
 await assert.rejects(()=>e.asignar({grupoTaller:'G3'}));assert.deepEqual(e.writes,[]);
});
test('corrección anticipada de división y grupo mantiene INGRESANTE y no escribe calificaciones ni auditoría',async()=>{
 const e=emular();await e.asignar();
 const args={db:{},estudiante:e.docs.get(perfilRef),curso:b,anio:1,division:'B',grupoTaller:'G2',cicloDestino:2027,sdk:e.sdk};
 assert.deepEqual(await editarIngresoAnticipado(args),{esIngreso:true,actualizado:true});
 assert.equal(e.docs.get(perfilRef).cursoId,'1b');assert.equal(e.docs.get(perfilRef).grupoTaller,'G2');
 assert.equal(tipoMovimientoVisible(e.docs.get(perfilRef),2027,e.docs.get(await ref())),'INGRESANTE');
 assert.deepEqual(e.writes,[perfilRef,await ref(),perfilRef]);
 await assert.rejects(()=>editarIngresoAnticipado({...args,estudiante:e.docs.get(perfilRef),cicloDestino:2026}),/ciclo seleccionados originalmente/);
 assert.equal(e.writes.length,3);
});
test('una vez vigente el ciclo, se conserva movilidad habitual; matrículas no ingresantes no se modifican',async()=>{
 const e=emular();await e.asignar();e.docs.set(configRef,{cicloVigente:2027});
 const args={db:{},estudiante:e.docs.get(perfilRef),curso:b,anio:1,division:'B',grupoTaller:'G2',cicloDestino:2027,sdk:e.sdk};
 assert.deepEqual(await editarIngresoAnticipado(args),{esIngreso:true,actualizado:false});assert.equal(e.writes.length,2);
 e.docs.delete(await ref());assert.deepEqual(await editarIngresoAnticipado(args),{esIngreso:false,actualizado:false});
});
test('reversión individual y masiva incluso desde una selección obsoleta rechazan ingresantes',async()=>{
 const e=emular();await e.asignar();
 const p=e.docs.get(perfilRef);const esperado=identificarReversion(p,2026);assert.equal(esperado.modo,'MANUAL');
 const args={db:{},estudianteId:id,esperado,cursoOrigenId:'1a',grupoManual:'G1',confirmadoManual:true,id:'reversion-prueba-001',ciclo:2026,actor:'soporte@example.test',sdk:e.sdk};
 await assert.rejects(()=>revertirMovimientoCambioCiclo(args),/primera matrícula/i);
 const otro='otro@example.test';e.docs.set('usuarios/'+otro,{...p,correo:otro});const previo=e.writes.length;
 await assert.rejects(()=>revertirMovimientosCambioCiclo({db:{},movimientos:[{estudianteId:id,esperado,id:'reversion-prueba-001'},{estudianteId:otro,esperado,id:'reversion-prueba-002'}],cursoOrigenId:'1a',grupoOrigen:'G1',confirmadoManual:true,ciclo:2026,actor:'soporte@example.test',sdk:e.sdk}),/primera matrícula/i);
 assert.equal(e.writes.length,previo);assert.equal(e.docs.get(perfilRef).cicloLectivo,2027);
});
test('modal: cambia el movimiento permitido por año y limpia una selección incompatible',()=>{
 const source=fs.readFileSync(new URL('../assets/js/admin.js',import.meta.url),'utf8');
 const fn=source.slice(source.indexOf('function actualizarOpcionMovimientoIngreso()'),source.indexOf('asignarCursoEstudianteAnio.addEventListener("change",actualizarOpcionMovimientoIngreso)'));
 const ctx=vm.createContext({tipoIngresoDisponible,estudianteEnAsignacion:nuevo,cicloVigenteAsignacion:2026,campoMovimientoIngreso:{style:{}},asignarMovimientoIngreso:{value:'',options:[{value:''},{value:'INGRESANTE'},{value:'DE_OTRA_ESCUELA'}]},asignarCursoEstudianteAnio:{value:'1'},asignarCursoEstudianteCiclo:{value:'2027',disabled:false}});
 vm.runInContext(fn,ctx);ctx.actualizarOpcionMovimientoIngreso();assert.equal(ctx.campoMovimientoIngreso.hidden,false);assert.equal(ctx.asignarMovimientoIngreso.disabled,false);
 assert.equal(ctx.asignarMovimientoIngreso.options[1].disabled,false);assert.equal(ctx.asignarMovimientoIngreso.options[2].disabled,true);
 ctx.asignarMovimientoIngreso.value='INGRESANTE';ctx.asignarCursoEstudianteAnio.value='2';ctx.actualizarOpcionMovimientoIngreso();assert.equal(ctx.campoMovimientoIngreso.hidden,false);assert.equal(ctx.asignarMovimientoIngreso.value,'');
 assert.equal(ctx.asignarMovimientoIngreso.options[1].disabled,true);assert.equal(ctx.asignarMovimientoIngreso.options[2].disabled,false);
 ctx.asignarMovimientoIngreso.value='DE_OTRA_ESCUELA';ctx.asignarCursoEstudianteAnio.value='1';ctx.actualizarOpcionMovimientoIngreso();assert.equal(ctx.asignarMovimientoIngreso.value,'');
 ctx.asignarCursoEstudianteAnio.value='1';ctx.estudianteEnAsignacion={...nuevo,cursoId:'1a'};ctx.actualizarOpcionMovimientoIngreso();assert.equal(ctx.asignarMovimientoIngreso.disabled,true);
});

test("DE OTRA ESCUELA: disponible únicamente de 2° a 6°, incluso en ciclos futuros",()=>{
 for(let anio=2;anio<=6;anio++) {
   assert.equal(tipoIngresoDisponible(nuevo,anio,2027,2026),"DE_OTRA_ESCUELA");
   assert.equal(tipoIngresoDisponible(nuevo,anio,2028,2027),"DE_OTRA_ESCUELA");
 }
 assert.equal(tipoIngresoDisponible(nuevo,1,2027,2026),"INGRESANTE");
 for(const anio of [0,7,2.5]) assert.equal(tipoIngresoDisponible(nuevo,anio,2027,2026),null);
 assert.equal(tipoIngresoDisponible({...nuevo,cursoId:"2a"},2,2027,2026),null);
});
test("matrícula llegada de otra escuela: curso real y resumen de año registrados atómicamente, sin origen ficticio",async()=>{
 const e=emular();
 await e.asignar({cursoId:'2a',tipo:'DE_OTRA_ESCUELA',anio:2});
 const p=e.docs.get(perfilRef),r=e.docs.get(await ref());
 assert.equal(p.cursoAnio,2);assert.equal(p.cursoId,'2a');assert.equal(p.cicloLectivo,2027);
 assert.deepEqual(r,{cicloDestino:2027,estado:'APLICADO',tipo:'DE_OTRA_ESCUELA',cursoId:'2a',cursoAnio:2});
 assert.deepEqual(e.writes,[perfilRef,await ref()]);
 assert.equal(etiquetaMovimiento(tipoMovimientoVisible(p,2027,r)),'DE OTRA ESCUELA');
 assert.equal(tipoMovimientoVisible({...p,cursoAnio:3},2027,r),'SIN REGISTRO');
 assert.equal(tipoMovimientoVisible(p,2026,r),'SIN REGISTRO');
});
test("rechaza combinaciones de movimiento y año que no correspondan, sin escrituras",async()=>{
 for(const extra of [{tipo:'DE_OTRA_ESCUELA',anio:1},{tipo:'INGRESANTE',anio:2,cursoId:'2a'},{tipo:'DE_OTRA_ESCUELA',anio:2,cursoId:'1a'},{tipo:'DE_OTRA_ESCUELA',anio:2,cursoId:'2a',cicloDestino:2028}]) {
   const e=emular();await assert.rejects(()=>e.asignar(extra));assert.equal(e.writes.length,0);
 }
});
test("corrige división y grupo del ingreso externo sin perder clasificación ni tocar otras matrículas o calificaciones",async()=>{
 const e=emular();await e.asignar({cursoId:'2a',tipo:'DE_OTRA_ESCUELA',anio:2});
 const otro=curso('2b',2,'B');e.docs.set('cursos/2b',otro);
 const args={db:{},estudiante:e.docs.get(perfilRef),curso:otro,anio:2,division:'B',grupoTaller:'G2',cicloDestino:2027,sdk:e.sdk};
 assert.deepEqual(await editarIngresoAnticipado(args),{esIngreso:true,actualizado:true});
 assert.equal(tipoMovimientoVisible(e.docs.get(perfilRef),2027,e.docs.get(await ref())),'DE_OTRA_ESCUELA');
 assert.deepEqual(e.writes,[perfilRef,await ref(),perfilRef]);
 await assert.rejects(()=>editarIngresoAnticipado({...args,estudiante:e.docs.get(perfilRef),anio:1,curso:a,division:'A'}),/año y ciclo/);
});
test("DE OTRA ESCUELA no puede revertirse como promoción o repitencia aunque una selección antigua lo permita",async()=>{
 const e=emular();await e.asignar({cursoId:'2a',tipo:'DE_OTRA_ESCUELA',anio:2});
 const p=e.docs.get(perfilRef),esperado=identificarReversion(p,2026);
 const args={db:{},estudianteId:id,esperado,cursoOrigenId:'1a',grupoManual:'G1',confirmadoManual:true,id:'reversion-prueba-001',ciclo:2026,actor:'soporte@example.test',sdk:e.sdk};
 await assert.rejects(()=>revertirMovimientoCambioCiclo(args),/primera matrícula/i);assert.equal(e.writes.length,2);
 const otro='otro@example.test';e.docs.set('usuarios/'+otro,{...p,correo:otro});
 await assert.rejects(()=>revertirMovimientosCambioCiclo({db:{},movimientos:[{estudianteId:id,esperado,id:'reversion-prueba-001'},{estudianteId:otro,esperado,id:'reversion-prueba-002'}],cursoOrigenId:'1a',grupoOrigen:'G1',confirmadoManual:true,ciclo:2026,actor:'soporte@example.test',sdk:e.sdk}),/primera matrícula/i);
 assert.equal(e.writes.length,2);
});

test("6° año en una transición futura admite procedencia de otra escuela sin tocar el ciclo anterior",async()=>{
 const e=emular();e.docs.set(configRef,{cicloVigente:2027});e.docs.set('cursos/6a',curso('6a',6,'A'));
 await e.asignar({cursoId:'6a',tipo:'DE_OTRA_ESCUELA',anio:6,cicloDestino:2028});
 assert.equal(e.docs.get(perfilRef).cursoAnio,6);assert.equal(e.docs.get(perfilRef).cicloLectivo,2028);
 assert.equal(tipoMovimientoVisible(e.docs.get(perfilRef),2028,e.docs.get(await ref(2028))),'DE_OTRA_ESCUELA');
 assert.deepEqual(e.writes,[perfilRef,await ref(2028)]);
});
