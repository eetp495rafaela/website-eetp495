// REC-07: regresión de validadores parametrizados. Datos exclusivamente ficticios.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, setDoc, updateDoc, getDoc, serverTimestamp, FieldPath } from 'firebase/firestore';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8085', 'Solo emulador local.');
const projectId='demo-eetp495-calificaciones';
const env=await initializeTestEnvironment({projectId,firestore:{host:'127.0.0.1',port:8085,rules:readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8')}});
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Cordoba',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const d=n=>{const x=new Date(today+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10);};
const ciclo=Number(today.slice(0,4)), curso='curso-prueba-notas', rid=`${ciclo}__${curso}`;
const es=[1,2,3], titular=e=>`titular${e}@pruebas.invalid`, suplente=e=>`suplente${e}@pruebas.invalid`, soporte='soporte@pruebas.invalid', ajeno='ajeno@pruebas.invalid';
const db=c=>env.authenticatedContext(c,{email:c,email_verified:true}).firestore();
const ref=db=>doc(db,'calificaciones_taller',rid);
const registro=()=>{
  const r={cicloLectivo:ciclo,cicloLectivoDocId:String(ciclo),cursoId:curso,cursoNombre:'2° D',cursoAnio:2,cursoDivision:'D',alumnos:{a:{grupoTaller:'G1'},b:{grupoTaller:'G2'}},alumnosObligatorios:['a','b'],alumnosExceptuados:[],cierresTrimestres:{},ultimaOperacion:{},calificacionFinal:{},diciembre:{},febrero:{}};
  for(const e of es){r[`espacio${e}Id`]=`esp${e}`;r[`espacio${e}Nombre`]=`Área ${e}`;r[`espacio${e}AsignacionId`]=`asig${e}`;r[`espacio${e}DocenteCorreo`]=titular(e);r[`reemplazosEspacio${e}`]={[suplente(e)]:`rep${e}`};}
  for(const t of es){for(const e of es)r[`trim${t}Espacio${e}`]={a:{valor:7},b:{valor:8}};r[`trim${t}Resultado`]={a:{valor:7,modo:'AUTO'},b:{valor:8,modo:'AUTO'}};}
  return r;
};
const p=t=>{
  const a={cicloLectivo:ciclo};
  for(const n of es){const offset=(n-t)*30;a[`trimestre${n}Inicio`]=d(offset-15);a[`trimestre${n}Fin`]=d(offset+10);a[`trimestre${n}CargaFin`]=d(offset+12);}
  // T3: recuperatorios ya finalizados, plazo administrativo todavía vigente.
  if(t===3)Object.assign(a,{trimestre3Fin:d(-1),trimestre3CargaFin:d(10),recuperatoriosInicio:d(-10),recuperatoriosFin:d(-1)});
  return a;
};
const operacion=(c,t,e,rep='',tipo='NOTA_ESPACIO')=>({tipo,alumnoId:'a',trimestre:t,espacioId:e?`esp${e}`:'',reemplazoId:rep,por:c,en:serverTimestamp()});
const nota=(c,t,e,v,rep='',extra={})=>updateDoc(ref(db(c)),{[`trim${t}Espacio${e}.a`]:v===null?null:{valor:v,por:c,en:serverTimestamp()},ultimaOperacion:operacion(c,t,e,rep),actualizadoPor:c,actualizadoEn:serverTimestamp(),...extra});
const trim=(c,t,v,modo='AUTO',rep='' )=>updateDoc(ref(db(c)),{[`trim${t}Resultado.a`]:{valor:v,modo,por:c,en:serverTimestamp()},ultimaOperacion:operacion(c,t,0,rep,'TRIM'),actualizadoPor:c,actualizadoEn:serverTimestamp()});
let n=0;
const ok=async(label,promise)=>{try{await promise;console.log(`OK ${++n} | ${label}`);}catch(err){console.error(`FALLÓ | ${label}`);throw err;}};
const seed=async(fn)=>env.withSecurityRulesDisabled(async ctx=>fn(ctx.firestore()));
try{
  await env.clearFirestore();
  await seed(async db=>{
    for(const c of [soporte,ajeno,...es.map(titular),...es.map(suplente)])await setDoc(doc(db,'usuarios',c),{correo:c,estado:'ACTIVO',rol:c===soporte?'SOPORTE':'DOCENTE',roles:[c===soporte?'SOPORTE':'DOCENTE']});
    await setDoc(doc(db,'configuracion_institucional','ciclo_lectivo'),{cicloVigente:ciclo});
    for(const e of es){await setDoc(doc(db,'asignaciones_docentes',`asig${e}`),{estado:'ACTIVA',docenteCorreo:titular(e),cursoId:curso,espacioId:`esp${e}`,espacioTipo:'TALLER',cicloLectivo:ciclo});await setDoc(doc(db,'reemplazos_docentes',`rep${e}`),{estado:'ACTIVO',tipoHorario:'TALLER',reemplazanteCorreo:suplente(e),titularCorreo:titular(e),asignacionTitularId:`asig${e}`,cursoId:curso,espacioId:`esp${e}`,cicloLectivo:ciclo,fechaDesde:d(-5),fechaHasta:d(5)});}
  });
  // Prioridad: reproducir exactamente el caso fallido, sin repetir las pruebas de carga de áreas.
  for(const t of [3,1,2]){
    const prep=async(vals)=>seed(async db=>{
      await setDoc(doc(db,'configuracion_periodos',String(ciclo)),p(t));
      const r=registro();
      if(t===3)r.recuperatoriosBase={inicio:d(-10),fin:d(-1)};
      for(const e of es)r[`trim${t}Espacio${e}`].a={valor:vals[e-1],por:titular(e),en:serverTimestamp()};
      await setDoc(ref(db),r);
    });
    await prep([8,8,8]);
    if(t===3){
      await ok('T3: suplente carga nota después de recuperatorios',assertSucceeds(nota(suplente(3),3,3,8,'rep3')));
      await prep([8,8,8]);
    }
    await ok(`T${t}: AUTO suplente 3`,assertSucceeds(trim(suplente(3),t,8,'AUTO','rep3')));
    await ok(`T${t}: TRIM AUTO titular 3`,assertSucceeds(trim(titular(3),t,8)));
    if(t===3){
      await ok('T3: titular carga nota después de recuperatorios',assertSucceeds(nota(titular(3),3,3,8)));
      await seed(async db=>updateDoc(doc(db,'configuracion_periodos',String(ciclo)),{trimestre3Fin:d(2),recuperatoriosFin:d(2)}));
      await ok('T3: TRIM bloqueado durante recuperatorios',assertFails(trim(titular(3),3,8)));
      await ok('T3: nota bloqueada durante recuperatorios',assertFails(nota(titular(3),3,3,9)));
      await seed(async db=>updateDoc(doc(db,'configuracion_periodos',String(ciclo)),{trimestre3Fin:d(-1),recuperatoriosFin:d(-1),trimestre3CargaFin:d(-1)}));
      await ok('T3: TRIM bloqueado fuera de plazo',assertFails(trim(titular(3),3,8)));
      await ok('T3: nota bloqueada fuera de plazo',assertFails(nota(titular(3),3,3,9)));
      await prep([8,8,8]);
    }
    await seed(async db=>updateDoc(doc(db,'reemplazos_docentes','rep3'),{fechaHasta:d(-1)}));
    await ok(`T${t}: suplente vencido rechazado`,assertFails(trim(suplente(3),t,7,'MANUAL','rep3')));
    await seed(async db=>updateDoc(doc(db,'reemplazos_docentes','rep3'),{fechaHasta:d(5)}));
    await ok(`T${t}: vínculo ajeno rechazado`,assertFails(trim(suplente(3),t,7,'MANUAL','rep2')));
    await seed(async db=>updateDoc(ref(db),{espacio3DocenteCorreo:ajeno}));
    await ok(`T${t}: titular con metadato desactualizado requiere sincronización`,assertFails(trim(titular(3),t,8)));
    await ok(`T${t}: metadato incorrecto no autoriza al docente ajeno`,assertFails(trim(ajeno,t,8)));
    await ok(`T${t}: Soporte sincroniza titular vigente sin tocar notas`,assertSucceeds(updateDoc(ref(db(soporte)),{espacio3DocenteCorreo:titular(3),actualizadoPor:soporte,actualizadoEn:serverTimestamp()})));
    if(t===1){
      const antes=(await getDoc(ref(db(soporte)))).data();
      const cambios={cursoNombre:'2° D actualizado',alumnos:antes.alumnos,alumnosObligatorios:antes.alumnosObligatorios,alumnosExceptuados:antes.alumnosExceptuados,actualizadoPor:soporte,actualizadoEn:serverTimestamp()};
      for(const e of es){for(const suf of ['Nombre','DocenteCorreo','AsignacionId'])cambios[`espacio${e}${suf}`]=antes[`espacio${e}${suf}`];cambios[`reemplazosEspacio${e}`]=antes[`reemplazosEspacio${e}`];}
      await ok('Soporte sincroniza estructura completa',assertSucceeds(updateDoc(ref(db(soporte)),cambios)));
      const despues=(await getDoc(ref(db(soporte)))).data();
      for(const k of Object.keys(antes).filter(k=>/^trim|^calificacionFinal$|^diciembre$|^febrero$|^cierresTrimestres$|^ultimaOperacion$/.test(k)))assert.deepEqual(despues[k],antes[k]);
      await ok('Soporte no cambia titular por un correo ajeno',assertFails(updateDoc(ref(db(soporte)),{espacio3DocenteCorreo:ajeno,actualizadoPor:soporte,actualizadoEn:serverTimestamp()})));
      await ok('Docente no sincroniza estructura',assertFails(updateDoc(ref(db(titular(3))),{cursoNombre:'Alterado',actualizadoPor:titular(3),actualizadoEn:serverTimestamp()})));
      await ok('Soporte no guarda metadato de tipo inválido',assertFails(updateDoc(ref(db(soporte)),{espacio3Nombre:123,actualizadoPor:soporte,actualizadoEn:serverTimestamp()})));
    }
    await ok(`T${t}: titular recupera acceso tras sincronización`,assertSucceeds(trim(titular(3),t,8)));
    await ok(`T${t}: AUTO incorrecto rechazado`,assertFails(trim(titular(3),t,10)));
    await ok(`T${t}: MANUAL titular 2`,assertSucceeds(trim(titular(2),t,6,'MANUAL')));
    await ok(`T${t}: docente ajeno rechazado`,assertFails(trim(ajeno,t,7,'MANUAL')));
    await ok(`T${t}: Soporte rechazado`,assertFails(trim(soporte,t,7,'MANUAL')));
    await seed(async db=>updateDoc(ref(db),new FieldPath('cierresTrimestres',String(t)),{estado:'CERRADO'}));
    await ok(`T${t}: cerrado rechaza TRIM`,assertFails(trim(titular(1),t,7,'MANUAL')));
    await prep([4,8,9]);
    await ok(`T${t}: AUTO desaprobado usa mínimo`,assertSucceeds(trim(titular(1),t,4)));
    await prep([6,7,7]);
    await ok(`T${t}: AUTO redondea hacia arriba`,assertSucceeds(trim(titular(1),t,7)));
    await prep([6,6,7]);
    await ok(`T${t}: AUTO redondea hacia abajo`,assertSucceeds(trim(titular(1),t,6)));
  }
  assert.equal(n,58);
  console.log(`${n}/58 comprobaciones TRIM y sincronización superadas.`);
  // Una sola regresión final de las nueve combinaciones de trimestre y área.
  for(const t of [3,1,2]){
    await seed(async db=>{await setDoc(doc(db,'configuracion_periodos',String(ciclo)),p(t));const r=registro();if(t===3)r.recuperatoriosBase={inicio:d(-10),fin:d(-1)};await setDoc(ref(db),r);});
    for(const e of es){
      const l=`T${t} E${e}`;
      await ok(`${l}: titular carga nota`,assertSucceeds(nota(titular(e),t,e,8)));
      await ok(`${l}: área ajena rechazada`,assertFails(nota(titular(e%3+1),t,e,9)));
      await ok(`${l}: nota inválida rechazada`,assertFails(nota(titular(e),t,e,11)));
      await ok(`${l}: dos alumnos rechazados`,assertFails(nota(titular(e),t,e,9,'',{[`trim${t}Espacio${e}.b`]:{valor:9,por:titular(e),en:serverTimestamp()}})));
      await ok(`${l}: reemplazante vigente`,assertSucceeds(nota(suplente(e),t,e,9,`rep${e}`)));
      await seed(async db=>updateDoc(doc(db,'reemplazos_docentes',`rep${e}`),{fechaHasta:d(-1)}));
      await ok(`${l}: reemplazante vencido rechazado`,assertFails(nota(suplente(e),t,e,8,`rep${e}`)));
      await seed(async db=>updateDoc(doc(db,'reemplazos_docentes',`rep${e}`),{fechaHasta:d(5)}));
      await ok(`${l}: titular corrige nota`,assertSucceeds(nota(titular(e),t,e,8)));
    }
    await ok(`T${t}: Soporte no modifica notas`,assertFails(nota(soporte,t,1,9)));
    await seed(async db=>updateDoc(ref(db),new FieldPath('cierresTrimestres',String(t)),{estado:'CERRADO'}));
    await ok(`T${t}: cierre impide editar nota`,assertFails(nota(titular(1),t,1,9)));
  }
  assert.equal(n,127);
  console.log(`${n}/127 comprobaciones de calificaciones superadas.`);
}finally{await env.cleanup();}
