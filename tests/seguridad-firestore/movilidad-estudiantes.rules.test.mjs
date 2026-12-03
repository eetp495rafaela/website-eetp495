// EST-01: prueba exclusiva en emulador local. Nunca producción.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,setDoc,getDoc,runTransaction,serverTimestamp,updateDoc,deleteDoc} from 'firebase/firestore';
import {camposAcademicos,camposTraslado} from '../../assets/js/movilidad-estudiantes-core.mjs';
import {trasladarEstudianteEnCiclo} from '../../assets/js/movilidad-estudiantes-admin.mjs';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8085');
const env=await initializeTestEnvironment({projectId:'demo-eetp495-movilidad',firestore:{host:'127.0.0.1',port:8085,rules:readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8')}});
const hoy=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Cordoba',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const fechaRelativa=n=>{const d=new Date(hoy+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
const ciclo=Number(hoy.slice(0,4)), id='alumno@pruebas.invalid',otro='otro@pruebas.invalid',soporte='soporte@pruebas.invalid',docente='docente@pruebas.invalid';
const db=c=>env.authenticatedContext(c,{email:c,email_verified:true}).firestore();
const ref=(d,c)=>doc(d,'calificaciones_taller',`${ciclo}__${c}`);
const perfil=d=>doc(d,'usuarios',id);
const registro=(curso,alumno,grupo,orden)=>{
 const r={cicloLectivo:ciclo,cicloLectivoDocId:String(ciclo),cursoId:curso,cursoAnio:1,cursoDivision:curso.slice(-1),cursoNombre:curso,alumnos:{[alumno]:{id:alumno,correo:alumno,grupoTaller:grupo,nombre:'Prueba'}},alumnosObligatorios:[alumno],alumnosExceptuados:[],cierresTrimestres:{'1':{estado:'CERRADO'}},ultimaOperacion:{}};
 orden.forEach((x,i)=>{r[`espacio${i+1}Id`]=x;r[`espacio${i+1}Nombre`]=x;r[`espacio${i+1}DocenteCorreo`]=docente;r[`espacio${i+1}AsignacionId`]=`${curso}-${x}`;r[`reemplazosEspacio${i+1}`]={};});
 for(const k of camposAcademicos)r[k]={};
 for(const [i,k] of ['trim1Espacio1','trim1Espacio2','trim1Espacio3','trim1Resultado'].entries())r[k][alumno]={valor:6+i,por:docente};
 return r;
};
let o,d,pass=0;
async function seed(){
 o=registro('1A',id,'G1',['E','I','M']);d=registro('1B',otro,'G2',['M','E','I']);
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async c=>{const x=c.firestore();for(const [correo,rol] of [[soporte,'SOPORTE'],[docente,'DOCENTE'],[id,'ALUMNO']])await setDoc(doc(x,'usuarios',correo),{correo,rol,roles:[rol],estado:'ACTIVO',...(rol==='ALUMNO'?{cursoId:'1A',cursoAnio:1,cursoDivision:'A',cursoNombre:'1A',grupoTaller:'G1',tipoVinculo:'CURSANDO'}:{})});await setDoc(doc(x,'configuracion_institucional','ciclo_lectivo'),{cicloVigente:ciclo});await setDoc(doc(x,'configuracion_periodos',String(ciclo)),{trimestre1Inicio:fechaRelativa(-10),trimestre1Fin:fechaRelativa(10)});for(const [curso,anio,division] of [['1A',1,'A'],['1B',1,'B'],['2A',2,'A'],['3A',3,'A'],['3B',3,'B']])await setDoc(doc(x,'cursos',curso),{anio,division,nombre:curso,estado:'ACTIVO'});await setDoc(ref(x,'1A'),o);await setDoc(ref(x,'1B'),d);await setDoc(doc(x,'asistencias_clases','historia'),{cursoId:'1A',grupoTaller:'G1',registros:[{alumnoId:id,estado:'PRESENTE'}]});});
}
const sdk={doc,runTransaction,serverTimestamp};
const mover=({actor=soporte,origen='1A',destino='1B',anio=1,grupo='G2',anterior='G1'}={})=>trasladarEstudianteEnCiclo({db:db(actor),estudiante:{correo:id,cursoId:origen,grupoTaller:anterior},curso:{id:destino},anio,division:destino.slice(-1),grupoTaller:grupo,actor,sdk});
// withSecurityRulesDisabled devuelve Promise<void>, no el valor del callback.
const leer=async()=>{
 let datos;
 await env.withSecurityRulesDisabled(async c=>{
  const x=c.firestore();
  datos={origen:(await getDoc(ref(x,'1A'))).data(),destino:(await getDoc(ref(x,'1B'))).data(),perfil:(await getDoc(perfil(x))).data(),asistencia:(await getDoc(doc(x,'asistencias_clases','historia'))).data()};
 });
 assert.ok(datos && datos.perfil && datos.asistencia,'No se pudo recuperar la instantánea de prueba.');
 return datos;
};
const cambiar=fn=>env.withSecurityRulesDisabled(c=>fn(c.firestore()));
const marca=actor=>({ultimoTraslado:{alumnoId:id,origen:'1A',destino:'1B',grupo:'G2',por:actor,en:serverTimestamp()},actualizadoPor:actor,actualizadoEn:serverTimestamp()});
async function caso(label,fn){await seed();await fn();console.log(`OK ${++pass} | ${label}`);}
try{
 await caso('transacción real: traslado completo por ID de área',async()=>{const antes=await leer();const r=await assertSucceeds(mover());assert.equal(r.trasladado,true);const a=await leer();assert.deepEqual(a.destino.trim1Espacio1[id],antes.origen.trim1Espacio3[id]);assert.deepEqual(a.destino.trim1Espacio2[id],antes.origen.trim1Espacio1[id]);assert.deepEqual(a.destino.trim1Espacio3[id],antes.origen.trim1Espacio2[id]);assert.deepEqual(a.destino.trim1Resultado[id],antes.origen.trim1Resultado[id]);for(const k of camposTraslado){assert.ok(!(id in a.origen[k]));assert.deepEqual(a.destino[k][otro],antes.destino[k][otro]);}assert.ok(!(id in a.origen.alumnos));assert.deepEqual(a.origen.alumnosObligatorios,[]);assert.equal(a.destino.alumnos[id].grupoTaller,'G2');assert.ok(a.destino.alumnosObligatorios.includes(id));assert.equal(a.perfil.cursoId,'1B');assert.equal(a.perfil.grupoTaller,'G2');assert.deepEqual(a.asistencia,antes.asistencia);assert.deepEqual(a.origen.cierresTrimestres,antes.origen.cierresTrimestres);assert.deepEqual(a.destino.cierresTrimestres,antes.destino.cierresTrimestres);for(const k of camposAcademicos.slice(4)){assert.deepEqual(a.origen[k],antes.origen[k]);assert.deepEqual(a.destino[k],antes.destino[k]);}});
 await caso('transacción real: cambio de grupo sin alterar notas',async()=>{const antes=await leer();await assertSucceeds(mover({destino:'1A'}));const a=await leer();assert.equal(a.origen.alumnos[id].grupoTaller,'G2');assert.equal(a.perfil.grupoTaller,'G2');for(const k of camposAcademicos)assert.deepEqual(a.origen[k],antes.origen[k]);assert.deepEqual(a.destino,antes.destino);assert.deepEqual(a.asistencia,antes.asistencia);});
 await caso('transacción real: notas parciales y null',async()=>{o.cierresTrimestres={};d.cierresTrimestres={};o.trim1Espacio1[id]=null;delete o.trim1Espacio2[id];await cambiar(async x=>{await setDoc(ref(x,'1A'),o);await setDoc(ref(x,'1B'),d);});await assertSucceeds(mover());const a=await leer();assert.equal(a.destino.trim1Espacio2[id],null);assert.ok(!(id in a.destino.trim1Espacio3));});
 await caso('sin registros inicializados: sólo ficha',async()=>{await cambiar(async x=>{await deleteDoc(ref(x,'1A'));await deleteDoc(ref(x,'1B'));});await assertSucceeds(mover());const a=await leer();assert.equal(a.perfil.cursoId,'1B');assert.equal(a.origen,undefined);assert.equal(a.destino,undefined);});
 await caso('3° año: sólo ficha, asistencia histórica intacta',async()=>{await cambiar(x=>updateDoc(perfil(x),{cursoId:'3A',cursoAnio:3,cursoDivision:'A',cursoNombre:'3A'}));const antes=await leer();await assertSucceeds(mover({origen:'3A',destino:'3B',anio:3}));const a=await leer();assert.equal(a.perfil.cursoId,'3B');assert.deepEqual(a.origen,antes.origen);assert.deepEqual(a.destino,antes.destino);assert.deepEqual(a.asistencia,antes.asistencia);});
 await caso('cambio de año rechazado sin escrituras',async()=>{const antes=await leer();await assert.rejects(mover({destino:'2A',anio:2}),/mismo año/);assert.deepEqual(await leer(),antes);});
 await caso('conflicto de notas rechazado sin escrituras',async()=>{await cambiar(x=>updateDoc(ref(x,'1B'),{trim1Resultado:{...d.trim1Resultado,[id]:{valor:4}}}));const antes=await leer();await assert.rejects(mover(),/destino ya contiene/);assert.deepEqual(await leer(),antes);});
 await caso('destino no inicializado: no se modifica ficha',async()=>{await cambiar(x=>deleteDoc(ref(x,'1B')));const antes=await leer();await assert.rejects(mover(),/Inicializá/);assert.deepEqual(await leer(),antes);});
 await caso('fecha fuera de T1: aplicación rechaza traslado',async()=>{await cambiar(x=>updateDoc(doc(x,'configuracion_periodos',String(ciclo)),{trimestre1Fin:fechaRelativa(-1)}));const antes=await leer();await assert.rejects(mover(),/primer trimestre/);assert.deepEqual(await leer(),antes);});
 await caso('regla: docente no puede usar ruta de Soporte',()=>assertFails(updateDoc(ref(db(docente),'1A'),{...marca(docente),trim1Resultado:{[id]:{valor:10}}})));
 await caso('regla: alumno no puede usar ruta de Soporte',()=>assertFails(updateDoc(ref(db(id),'1A'),{...marca(id),trim1Resultado:{[id]:{valor:10}}})));
 await caso('regla: Soporte no modifica notas sin ruta de traslado',()=>assertFails(updateDoc(ref(db(soporte),'1A'),{trim1Resultado:{[id]:{valor:10}},actualizadoPor:soporte,actualizadoEn:serverTimestamp()})));
 await caso('regla: ruta no modifica T2',()=>assertFails(updateDoc(ref(db(soporte),'1A'),{...marca(soporte),trim2Resultado:{[id]:{valor:10}}})));
 await caso('regla: ruta no modifica cierres',()=>assertFails(updateDoc(ref(db(soporte),'1A'),{...marca(soporte),cierresTrimestres:{}})));
 await caso('regla: ruta no modifica recuperatorios',()=>assertFails(updateDoc(ref(db(soporte),'1A'),{...marca(soporte),recuperatoriosBase:{version:8}})));
 await caso('regla: fuera de T1 rechaza escritura directa',async()=>{await cambiar(x=>updateDoc(doc(x,'configuracion_periodos',String(ciclo)),{trimestre1Fin:fechaRelativa(-1)}));await assertFails(updateDoc(ref(db(soporte),'1A'),{...marca(soporte),trim1Resultado:{[id]:{valor:10}}}));});
 await caso('regla: ciclo no vigente rechaza escritura directa',async()=>{await cambiar(x=>updateDoc(doc(x,'configuracion_institucional','ciclo_lectivo'),{cicloVigente:ciclo+1}));await assertFails(updateDoc(ref(db(soporte),'1A'),{...marca(soporte),trim1Resultado:{[id]:{valor:10}}}));});
 assert.equal(pass,17);console.log(`${pass}/17 comprobaciones de movilidad aprobadas.`);
}finally{await env.cleanup();}
