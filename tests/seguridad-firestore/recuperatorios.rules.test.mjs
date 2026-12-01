import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initializeTestEnvironment, assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,deleteDoc,serverTimestamp,FieldPath} from 'firebase/firestore';
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8085','Ejecutar exclusivamente contra el emulador local en 8085.');
const assertFails=async promise=>{
  try{await promise;}catch(e){assert.equal(e.code,'permission-denied');assert.doesNotMatch(e.message,/maximum of 1000 expressions/i,'La regla agotó el presupuesto de evaluación');return;}
  assert.fail('Se permitió una escritura que debía rechazarse');
};
const env=await initializeTestEnvironment({projectId:'demo-eetp495-recuperatorios',firestore:{host:'127.0.0.1',port:8085,rules:readFileSync(new URL('../../firestore.rules',import.meta.url),'utf8')}});
const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Cordoba',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const d=n=>{const x=new Date(today+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const ciclo=Number(today.slice(0,4)), curso='curso-prueba-rec', rid=`${ciclo}__${curso}`;
const soporte='soporte@pruebas.invalid', correos=['ele@pruebas.invalid','org@pruebas.invalid','inf@pruebas.invalid'], ajeno='ajeno@pruebas.invalid';
const getdb=correo=>env.authenticatedContext(correo,{email:correo,email_verified:true}).firestore();
const admin=getdb(soporte), docente=getdb(correos[0]), otro=getdb(ajeno), ref=db=>doc(db,'calificaciones_taller',rid);
const p={cicloLectivo:ciclo,trimestre1Inicio:d(-100),trimestre1Fin:d(-70),trimestre2Inicio:d(-69),trimestre2Fin:d(-40),trimestre3Inicio:d(-39),trimestre3Fin:d(5),trimestre3CargaFin:d(10),recuperatoriosInicio:d(-1),recuperatoriosFin:d(5)};
const alumno={a:{grupoTaller:'G1',nombre:'Uno'},b:{grupoTaller:'G2',nombre:'Dos'},x:{grupoTaller:'EXCEPTUADO',nombre:'Exceptuado'}};
const r={cicloLectivo:ciclo,cicloLectivoDocId:String(ciclo),cursoId:curso,cursoNombre:'2° D',cursoAnio:2,cursoDivision:'D',alumnos:alumno,alumnosObligatorios:['a','b'],alumnosExceptuados:['x'],cierresTrimestres:{},ultimaOperacion:{},calificacionFinal:{},diciembre:{},febrero:{}};
for(const e of [1,2,3]){r[`espacio${e}Id`]=`esp${e}`;r[`espacio${e}Nombre`]=`Área ${e}`;r[`espacio${e}AsignacionId`]=`asig${e}`;r[`espacio${e}DocenteCorreo`]=correos[e-1];r[`reemplazosEspacio${e}`]={};}
for(const t of [1,2,3]){for(const e of [1,2,3])r[`trim${t}Espacio${e}`]={a:{valor:t===3&&e===1?4:7},b:{valor:8}};r[`trim${t}Resultado`]={a:{valor:t===3?4:7,modo:'AUTO'},b:{valor:8,modo:'AUTO'}};}
const baseRec={version:8,inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,por:soporte,en:serverTimestamp(),grupo1:['a'],grupo2:['b'],obligatorios1:['a'],obligatorios2:[],obligatorios3:[]};
const aud=correo=>({actualizadoPor:correo,actualizadoEn:serverTimestamp()});
const conv=(correo,ids,g1,g2)=>({inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,alumnos:ids,grupo1:g1,grupo2:g2,por:correo,en:serverTimestamp(),reemplazoId:''});
const confirm=(db,correo,area,ids,g1,g2)=>updateDoc(ref(db),{[`recuperatorios.${area}`]:conv(correo,ids,g1,g2),...aud(correo)});
const cierre=(db,correo=correos[0])=>updateDoc(ref(db),new FieldPath('cierresTrimestres','3'),{estado:'CERRADO',cerradoPor:correo,cerradoEn:serverTimestamp(),pendientesAlCerrar:0,reabiertoPor:'',reabiertoEn:null},'ultimaOperacion',{tipo:'CERRAR_TRIMESTRE',trimestre:3,reemplazoId:'',pendientes:0,por:correo,en:serverTimestamp()},'actualizadoPor',correo,'actualizadoEn',serverTimestamp());
const h={cicloLectivo:ciclo,estado:'ACTIVO',tipoHorario:'TALLER',docenteCorreo:correos[0],cursoId:curso,cursoAnio:2,cursoDivision:'D',cursoNombre:'2° D',espacioId:'esp1',dia:'LUNES',horaInicio:'08:00',horaFin:'10:00',grupoTaller:'G1'};
const asistencia=(ids,fecha=today)=>({...h,estado:'ACTIVA',fecha,horarioId:'horario-rec',registros:ids.map(id=>({alumnoId:id,estado:'PRESENTE',alumnoNombre:id,alumnoCorreo:id+'@pruebas.invalid',grupoTaller:'G1'}))});
let n=0;const ok=async(label,f)=>{await f;console.log(`OK ${++n} | ${label}`)};
try{
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore();for(const correo of [soporte,...correos,ajeno])await setDoc(doc(db,'usuarios',correo),{correo,rol:correo===soporte?'SOPORTE':'DOCENTE',roles:[correo===soporte?'SOPORTE':'DOCENTE'],estado:'ACTIVO'});
    await setDoc(doc(db,'configuracion_institucional','ciclo_lectivo'),{cicloVigente:ciclo});await setDoc(doc(db,'configuracion_periodos',String(ciclo)),p);
    for(const e of [1,2,3])await setDoc(doc(db,'asignaciones_docentes',`asig${e}`),{estado:'ACTIVA',cursoId:curso,espacioId:`esp${e}`,espacioTipo:'TALLER',cicloLectivo:ciclo,docenteCorreo:correos[e-1]});
    await setDoc(ref(db),r);await setDoc(doc(db,'horarios','horario-rec'),h);
  });
  // Inicialización realista: nuevo registro de 32 estudiantes sin notas, usando el ID canónico.
  const idsNuevo=Array.from({length:32},(_,i)=>`nuevo${i}`);
  const nuevo={...r,alumnos:Object.fromEntries(idsNuevo.map((id,i)=>[id,{grupoTaller:i<16?'G1':'G2'}])),alumnosObligatorios:idsNuevo,alumnosExceptuados:[],creadoPor:soporte,creadoEn:serverTimestamp(),...aud(soporte)};
  delete nuevo.diciembre;delete nuevo.febrero;
  for(const t of [1,2,3]){for(const a of [1,2,3])nuevo[`trim${t}Espacio${a}`]={};nuevo[`trim${t}Resultado`]={};}
  await env.withSecurityRulesDisabled(async ctx=>{await deleteDoc(ref(ctx.firestore()));});
  await ok('inicialización: Soporte puede crear sin notas con 32 alumnos',assertSucceeds(setDoc(ref(admin),nuevo)));
  await env.withSecurityRulesDisabled(async ctx=>{await deleteDoc(ref(ctx.firestore()));});
  await ok('inicialización: docente no puede crear un registro',assertFails(setDoc(ref(docente),nuevo)));
  await ok('inicialización: docente tampoco crea con su propio correo',assertFails(setDoc(ref(docente),{...nuevo,creadoPor:correos[0],...aud(correos[0])})));
  await ok('inicialización: rechaza certificación incompleta',assertFails(setDoc(ref(admin),{...nuevo,alumnosObligatorios:idsNuevo.slice(1)})));
  await ok('inicialización: rechaza notas precargadas',assertFails(setDoc(ref(admin),{...nuevo,trim1Espacio1:{[idsNuevo[0]]:{valor:7}}})));
  await ok('inicialización: rechaza ciclo no vigente',assertFails(setDoc(ref(admin),{...nuevo,cicloLectivo:ciclo+1,cicloLectivoDocId:String(ciclo+1)})));
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(ref(ctx.firestore()),r);});
  const ordinaria=(db,correo,t,area,id,valor)=>{
    const en=serverTimestamp();
    return updateDoc(ref(db),new FieldPath(`trim${t}Espacio${area}`,id),valor===null?null:{valor,por:correo,en},'ultimaOperacion',{tipo:'NOTA_ESPACIO',alumnoId:id,trimestre:t,espacioId:`esp${area}`,reemplazoId:'',por:correo,en},'actualizadoPor',correo,'actualizadoEn',en);
  };
  const cerrarT=(db,correo,t)=>updateDoc(ref(db),new FieldPath('cierresTrimestres',String(t)),{estado:'CERRADO',cerradoPor:correo,cerradoEn:serverTimestamp(),pendientesAlCerrar:0,reabiertoPor:'',reabiertoEn:null},'ultimaOperacion',{tipo:'CERRAR_TRIMESTRE',trimestre:t,reemplazoId:'',pendientes:0,por:correo,en:serverTimestamp()},'actualizadoPor',correo,'actualizadoEn',serverTimestamp());
  await ok('1° trimestre abierto admite carga aunque venció el período',assertSucceeds(ordinaria(docente,correos[0],1,1,'a',8)));
  await ok('2° trimestre abierto admite carga aunque venció el período',assertSucceeds(ordinaria(docente,correos[0],2,1,'a',9)));
  await ok('no carga notas de un área ajena',assertFails(ordinaria(docente,correos[0],1,2,'a',8)));
  await ok('no carga notas de exceptuados',assertFails(ordinaria(docente,correos[0],1,1,'x',8)));
  await ok('guardado parcial con nota pendiente',assertSucceeds(ordinaria(docente,correos[0],1,1,'a',null)));
  await ok('impide cerrar 1° trimestre con nota pendiente',assertFails(cerrarT(getdb(correos[1]),correos[1],1)));
  await ok('completa la nota pendiente',assertSucceeds(ordinaria(docente,correos[0],1,1,'a',7)));
  await ok('cualquiera de los titulares puede cerrar 1° trimestre fuera de plazo',assertSucceeds(cerrarT(getdb(correos[1]),correos[1],1)));
  await ok('1° trimestre cerrado queda bloqueado para todos',assertFails(ordinaria(docente,correos[0],1,1,'a',9)));
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(ref(ctx.firestore()),r);await updateDoc(ref(ctx.firestore()),new FieldPath('trim3Espacio1','b'),null);});
  await ok('una nota faltante de 3° trimestre se puede completar sin convocatoria',assertSucceeds(ordinaria(docente,correos[0],3,1,'b',8)));
  await ok('no altera una nota ya cargada de 3° trimestre fuera de convocatoria',assertFails(ordinaria(docente,correos[0],3,1,'b',9)));
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(ref(ctx.firestore()),r);});
  await ok('docente no puede preparar base',assertFails(updateDoc(ref(docente),{recuperatoriosBase:{...baseRec,por:correos[0]},...aud(correos[0])})));
  await ok('Soporte prepara base sin tocar notas',assertSucceeds(updateDoc(ref(admin),{recuperatoriosBase:baseRec,alumnosObligatorios:['a','b'],alumnosExceptuados:['x'],...aud(soporte)})));
  await ok('no omite convocación obligatoria',assertFails(confirm(docente,correos[0],1,[],[],[])));
  await ok('no cambia el grupo de un estudiante',assertFails(confirm(docente,correos[0],1,['a'],[],['a'])));
  await ok('no confirma un área ajena',assertFails(confirm(docente,correos[0],2,[],[],[])));
  await ok('no confirma un usuario ajeno',assertFails(confirm(otro,ajeno,1,['a'],['a'],[])));
  await ok('confirma la nómina propia',assertSucceeds(confirm(docente,correos[0],1,['a'],['a'],[])));
  await ok('nómina confirmada no puede quitar convocados',assertFails(confirm(docente,correos[0],1,[],[],[])));
  const certificar=(db,correo,ids,ex)=>updateDoc(ref(db),{alumnosObligatorios:ids,alumnosExceptuados:ex,...aud(correo)});
  await ok('Soporte valida matrícula con base activa si coincide con la nómina',assertSucceeds(certificar(admin,soporte,['a','b'],['x'])));
  await ok('Soporte no cambia la matrícula certificada de una convocatoria',assertFails(certificar(admin,soporte,['b'],['a','x'])));
  await ok('docente no certifica matrícula',assertFails(certificar(docente,correos[0],['a','b'],['x'])));
  await ok('Soporte confirma nómina vacía',assertSucceeds(confirm(admin,soporte,2,[],[],[])));
  // Mismo estudiante, dos áreas: las convocatorias y las clases son independientes.
  const docente3=getdb(correos[2]);
  await ok('el mismo estudiante puede ser convocado en otra área',assertSucceeds(confirm(docente3,correos[2],3,['a'],['a'],[])));
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(doc(ctx.firestore(),'horarios','horario-rec-3'),{...h,docenteCorreo:correos[2],espacioId:'esp3'});});
  const asistencia3=ids=>({...asistencia(ids),horarioId:'horario-rec-3',docenteCorreo:correos[2],espacioId:'esp3'});
  await ok('segunda área registra al mismo alumno una sola vez',assertSucceeds(setDoc(doc(docente3,'asistencias_clases','rec-esp3'),asistencia3(['a']))));
  await ok('segunda área rechaza duplicar al mismo alumno en una clase',assertFails(setDoc(doc(docente3,'asistencias_clases','rec-esp3-duplicado'),asistencia3(['a','a']))));

  const recuperar=(db,correo,id,valor,{t=3,area=1,rep=''}={})=>{
    const en=serverTimestamp();
    return updateDoc(ref(db),new FieldPath(`trim${t}Espacio${area}`,id),
      valor===null?null:{valor,por:correo,en},'ultimaOperacion',{
        tipo:'NOTA_RECUPERATORIO',alumnoId:id,trimestre:t,espacioId:`esp${area}`,reemplazoId:rep,por:correo,en
      },'actualizadoPor',correo,'actualizadoEn',en);
  };
  await ok('titular confirma nota desaprobada sin cambiar su valor',assertSucceeds(recuperar(docente,correos[0],'a',4)));
  await ok('permite rectificar una nota de recuperatorio inferior a seis',assertSucceeds(recuperar(docente,correos[0],'a',5)));
  await ok('no borra la nota de recuperación',assertFails(recuperar(docente,correos[0],'a',null)));
  await ok('no modifica el primer trimestre',assertFails(recuperar(docente,correos[0],'a',8,{t:1})));
  await ok('no modifica el segundo trimestre',assertFails(recuperar(docente,correos[0],'a',8,{t:2})));
  await ok('no edita un alumno que no figura en la convocatoria',assertFails(recuperar(docente,correos[0],'b',8)));
  await ok('no edita un alumno convocado de modo adicional en área aprobada',assertFails(recuperar(docente3,correos[2],'a',8,{area:3})));
  await ok('no edita el área ajena ni suplanta su titular',assertFails(recuperar(otro,ajeno,'a',8)));
  await ok('titular aprueba una nota convocada durante recuperación',assertSucceeds(recuperar(docente,correos[0],'a',7)));

  await ok('no cierra mientras hay recuperandos',assertFails(cierre(docente)));
  await ok('rechaza asistencia de estudiante no convocado',assertFails(setDoc(doc(docente,'asistencias_clases','rec-mala'),asistencia(['b']))));
  await ok('rechaza asistencia vacía',assertFails(setDoc(doc(docente,'asistencias_clases','rec-vacia'),asistencia([]))));
  await ok('registra sólo el convocado',assertSucceeds(setDoc(doc(docente,'asistencias_clases','rec-valida'),asistencia(['a']))));
  // REC-05.5: validar todas las ramas de autorización, no sólo la nómina.
  await ok('Soporte puede registrar una nómina válida',assertSucceeds(setDoc(doc(admin,'asistencias_clases','rec-soporte'),asistencia(['a']))));
  await ok('Soporte tampoco puede incluir un no convocado',assertFails(setDoc(doc(admin,'asistencias_clases','rec-soporte-ajeno'),asistencia(['b']))));
  await ok('docente ajeno no puede registrar una nómina válida',assertFails(setDoc(doc(otro,'asistencias_clases','rec-ajeno'),asistencia(['a']))));
  await ok('horario alterado no autoriza el registro',assertFails(setDoc(doc(docente,'asistencias_clases','rec-hora'),{...asistencia(['a']),horaInicio:'09:00'})));
  await ok('estado de asistencia inválido se rechaza',assertFails(setDoc(doc(docente,'asistencias_clases','rec-estado'),{...asistencia(['a']),registros:asistencia(['a']).registros.map(x=>({...x,estado:'EXENTO'}))})));
  await ok('conserva asistencia habitual anterior al recuperatorio',assertSucceeds(setDoc(doc(docente,'asistencias_clases','rec-normal'),asistencia(['a','b'],d(-2)))));
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore();
    await setDoc(doc(db,'reemplazos_docentes','rec-reemplazo'),{estado:'ACTIVO',titularCorreo:correos[0],reemplazanteCorreo:ajeno,tipoHorario:'TALLER',cursoId:curso,espacioId:'esp1',fechaDesde:d(-1),fechaHasta:d(2),cicloLectivo:ciclo});
  });
  const reemplazo={...asistencia(['a']),docenteCorreo:ajeno,docenteTitularCorreo:correos[0],reemplazoId:'rec-reemplazo'};
  await ok('reemplazante vigente registra su clase convocada',assertSucceeds(setDoc(doc(otro,'asistencias_clases','rec-reemplazo-valido'),reemplazo)));
  await ok('reemplazante no puede agregar estudiantes ajenos',assertFails(setDoc(doc(otro,'asistencias_clases','rec-reemplazo-malo'),{...reemplazo,registros:asistencia(['b']).registros})));
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore();
    await updateDoc(doc(db,'reemplazos_docentes','rec-reemplazo'),{asignacionTitularId:'asig1'});
    await updateDoc(ref(db),{reemplazosEspacio1:{[ajeno]:'rec-reemplazo'}});
  });
  await ok('reemplazante vigente edita solo una nota convocada de su área',assertSucceeds(recuperar(otro,ajeno,'a',8,{rep:'rec-reemplazo'})));
  await ok('reemplazante no puede modificar un convocado ajeno al área',assertFails(recuperar(otro,ajeno,'a',8,{area:3,rep:'rec-reemplazo'})));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'reemplazos_docentes','rec-reemplazo'),{fechaHasta:d(-1)});});
  await ok('reemplazo vencido no edita recuperatorios',assertFails(recuperar(otro,ajeno,'a',9,{rep:'rec-reemplazo'})));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'reemplazos_docentes','rec-reemplazo'),{fechaHasta:d(2)});});
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'usuarios',correos[0]),{estado:'INACTIVO'});});
  await ok('docente inactivo no registra asistencia',assertFails(setDoc(doc(docente,'asistencias_clases','rec-inactivo'),asistencia(['a']))));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'usuarios',correos[0]),{estado:'ACTIVO'});});
  await ok('sin sesión no se registra asistencia',assertFails(setDoc(doc(env.unauthenticatedContext().firestore(),'asistencias_clases','rec-sin-sesion'),asistencia(['a']))));

  await ok('no altera nómina histórica',assertFails(updateDoc(doc(docente,'asistencias_clases','rec-valida'),{registros:asistencia(['b']).registros})));
  await ok('admite corregir el estado de un convocado sin alterar la nómina',assertSucceeds(updateDoc(doc(docente,'asistencias_clases','rec-valida'),{registros:asistencia(['a']).registros.map(x=>({...x,estado:'TARDE'}))})));
  // Semillas exclusivamente ficticias para comprobar el límite declarado y no confundir
  // un rechazo por exceso de expresiones con una validación de seguridad exitosa.
  for(const cantidad of [5,15]) {
    const ids=Array.from({length:cantidad},(_,i)=>`alumno${String(i).padStart(2,'0')}`);
    await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(ref(ctx.firestore()),new FieldPath('recuperatorios','1'),{...conv(correos[0],ids,ids,[])});});
    await ok(`admite nómina válida de ${cantidad} convocados`,assertSucceeds(setDoc(doc(docente,'asistencias_clases',`rec-${cantidad}`),asistencia(ids))));
    const mala=[...ids];mala[mala.length-1]='ajeno';
    await ok(`rechaza reemplazar el último de ${cantidad} convocados`,assertFails(setDoc(doc(docente,'asistencias_clases',`rec-mala-${cantidad}`),asistencia(mala))));
    await ok(`admite corregir asistencia histórica de ${cantidad} convocados`,assertSucceeds(updateDoc(doc(docente,'asistencias_clases',`rec-${cantidad}`),{registros:asistencia(ids).registros.map(x=>({...x,estado:'TARDE'}))})));
    if(cantidad===15){
      const duplicados=[...ids];duplicados[14]=ids[0];
      await ok('15: rechaza duplicar un estudiante',assertFails(setDoc(doc(docente,'asistencias_clases','rec-duplicado-15'),asistencia(duplicados))));
      const estadoMalo=asistencia(ids).registros.map((x,i)=>i===14?{...x,estado:'EXENTO'}:x);
      await ok('15: rechaza estado inválido al final de la nómina',assertFails(setDoc(doc(docente,'asistencias_clases','rec-estado-15'),{...asistencia(ids),registros:estadoMalo})));
      await ok('15: rechaza estado inválido en corrección histórica',assertFails(updateDoc(doc(docente,'asistencias_clases','rec-15'),{registros:estadoMalo})));
      await ok('15: rechaza modificar último ID histórico',assertFails(updateDoc(doc(docente,'asistencias_clases','rec-15'),{registros:asistencia(mala).registros})));
      await ok('15: Soporte registra nómina completa',assertSucceeds(setDoc(doc(admin,'asistencias_clases','rec-soporte-15'),asistencia(ids))));
      await ok('15: reemplazante vigente registra nómina completa',assertSucceeds(setDoc(doc(otro,'asistencias_clases','rec-reemplazo-15'),{...asistencia(ids),docenteCorreo:ajeno,docenteTitularCorreo:correos[0],reemplazoId:'rec-reemplazo'})));
    }

  }

  // REC-05.8: validar explícitamente el límite sin truncar alumnos y sin limitar clases normales.
  const ids16=Array.from({length:16},(_,i)=>`limite${String(i).padStart(2,'0')}`);
  const idsG2=Array.from({length:15},(_,i)=>`otrogrupo${String(i).padStart(2,'0')}`);
  let respaldo;
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore(); respaldo=(await getDoc(ref(db))).data();
    const todos=[...ids16,...idsG2].sort();
    await setDoc(ref(db),{...respaldo,alumnos:Object.fromEntries(todos.map(id=>[id,{grupoTaller:ids16.includes(id)?'G1':'G2'}])),alumnosObligatorios:todos,alumnosExceptuados:[],recuperatorios:{},recuperatoriosBase:{...baseRec,grupo1:ids16,grupo2:idsG2,obligatorios1:[]}});
  });
  await ok('16: no permite confirmar una nómina superior al alcance',assertFails(confirm(docente,correos[0],1,ids16,ids16,[])));
  const quince=ids16.slice(0,15);
  await ok('15 por grupo: confirma ambos grupos de un área',assertSucceeds(confirm(docente,correos[0],1,[...quince,...idsG2].sort(),quince,idsG2)));
  await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();await updateDoc(ref(db),new FieldPath('recuperatorios','1'),conv(correos[0],ids16,ids16,[]));});
  await ok('16: rechaza asistencia sin guardar una nómina parcial',assertFails(setDoc(doc(docente,'asistencias_clases','rec-fuera-alcance'),asistencia(ids16))));
  await ok('el límite no restringe una clase habitual de 30 estudiantes',assertSucceeds(setDoc(doc(docente,'asistencias_clases','normal-30'),asistencia([...quince,...idsG2],d(-2)))));
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(ref(ctx.firestore()),respaldo);});
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(ref(ctx.firestore()),new FieldPath('recuperatorios','1'),conv(correos[0],['a'],['a'],[]));});
  await env.withSecurityRulesDisabled(async ctx=>{
    const legado={...baseRec};delete legado.version;
    await updateDoc(ref(ctx.firestore()),{recuperatoriosBase:legado});
  });
  await ok('Soporte adapta una base anterior aun con convocatoria confirmada',assertSucceeds(updateDoc(ref(admin),{
    recuperatoriosBase:baseRec,alumnosObligatorios:['a','b'],alumnosExceptuados:['x'],...aud(soporte),
  })));
  await ok('autor permite ampliar la convocatoria de un área',assertSucceeds(confirm(docente,correos[0],1,['a','b'],['a'],['b'])));
  await ok('la ampliación preserva una asistencia registrada',assertSucceeds(updateDoc(doc(docente,'asistencias_clases','rec-valida'),{registros:asistencia(['a']).registros})));
  await ok('la ampliación no permite reescribir la matrícula histórica',assertFails(updateDoc(doc(docente,'asistencias_clases','rec-valida'),{registros:asistencia(['a','b']).registros})));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(ref(ctx.firestore()),new FieldPath('trim1Resultado','b'),{valor:4});});
  await ok('docente asigna área para un TRIM sin nota individual desaprobada',assertSucceeds(updateDoc(ref(docente),{
    'recuperatorios.1':{...conv(correos[0],['a','b'],['a'],['b']),resoluciones:{b:1}},...aud(correos[0]),
  })));
  await ok('la resolución validada habilita la nota del tercer trimestre',assertSucceeds(recuperar(docente,correos[0],'b',8)));
  await ok('no admite asistencia posterior al fin',assertFails(setDoc(doc(docente,'asistencias_clases','rec-futura'),asistencia(['a'],d(6)))));
  await env.withSecurityRulesDisabled(async ctx=>{const db=ctx.firestore();await updateDoc(doc(db,'configuracion_periodos',String(ciclo)),{trimestre3Fin:d(-1),recuperatoriosInicio:d(-10),recuperatoriosFin:d(-1),trimestre3CargaFin:d(5)});await updateDoc(ref(db),new FieldPath('trim3Espacio2','a'),null);
    await updateDoc(ref(db),{recuperatorios:Object.fromEntries([1,2,3].map(area=>[area,{...conv(correos[0],area===1?['a']:[],area===1?['a']:[],[]),inicio:d(-10),fin:d(-1)}]))});});
  await ok('no cierra después del fin con nota faltante',assertFails(cierre(docente)));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(ref(ctx.firestore()),new FieldPath('trim3Espacio2','a'),{valor:7});});

  await ok('cierre: docente ajeno o reemplazante sin asignación directa no puede cerrar',assertFails(cierre(otro,ajeno)));
  await ok('cierre: Soporte sin rol docente no puede cerrar',assertFails(cierre(admin,soporte)));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'usuarios',correos[0]),{roles:['DOCENTE','DOCENTE_APOYO']});});
  await ok('cierre: perfil con rol de apoyo incompatible no puede cerrar',assertFails(cierre(docente)));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'usuarios',correos[0]),{roles:['DOCENTE']});});
  let registroCierre;
  await env.withSecurityRulesDisabled(async ctx=>{registroCierre=(await getDoc(ref(ctx.firestore()))).data();});
  await ok('cierre: tercer titular puede cerrar con todas las notas',assertSucceeds(cierre(docente3,correos[2])));
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.firestore(), ids=Array.from({length:25},(_,i)=>`cierre${i}`), notas=Object.fromEntries(ids.map(id=>[id,{valor:7}]));
    await setDoc(ref(db),{...registroCierre,alumnos:Object.fromEntries(ids.map((id,i)=>[id,{grupoTaller:i<13?'G1':'G2'}])),alumnosObligatorios:ids,alumnosExceptuados:[],trim3Espacio1:notas,trim3Espacio2:notas,trim3Espacio3:notas,trim3Resultado:notas});
  });
  await ok('cierre: curso completo de 25 estudiantes con notas consolidadas',assertSucceeds(cierre(docente)));
  await env.withSecurityRulesDisabled(async ctx=>{await setDoc(ref(ctx.firestore()),registroCierre);});
  await ok('cierra después del fin con todas las notas incluso desaprobadas',assertSucceeds(cierre(docente)));
  await ok('no registra una clase nueva tras el fin aunque se seleccione fecha anterior',assertFails(setDoc(doc(docente,'asistencias_clases','rec-retro'),asistencia(['a'],d(-2)))));
  const final=(db,correo,alumnoId,valor)=>{
    const en=serverTimestamp();
    return updateDoc(ref(db),new FieldPath('calificacionFinal',alumnoId),{valor,por:correo,en},
      'ultimaOperacion',{tipo:'FINAL',alumnoId,trimestre:0,espacioId:'',reemplazoId:'',por:correo,en},
      'actualizadoPor',correo,'actualizadoEn',en);
  };
  const cerrarFinal=(db,correo)=>{
    const en=serverTimestamp();
    return updateDoc(ref(db),{cierreFinal:{estado:'CERRADO',por:correo,en},
      ultimaOperacion:{tipo:'CERRAR_FINAL',por:correo,en},actualizadoPor:correo,actualizadoEn:en});
  };
  await ok('Final exige los tres cierres trimestrales',assertFails(final(docente,correos[0],'a',7)));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(ref(ctx.firestore()),{
    'cierresTrimestres.1':{estado:'CERRADO'},'cierresTrimestres.2':{estado:'CERRADO'},
    diciembre:{a:{valor:4}},febrero:{b:{valor:8}},
  });});
  await ok('Final excluye exceptuados',assertFails(final(docente,correos[0],'x',7)));
  await ok('Final excluye actores ajenos',assertFails(final(otro,ajeno,'a',7)));
  await env.withSecurityRulesDisabled(async ctx=>{await updateDoc(doc(ctx.firestore(),'configuracion_periodos',String(ciclo)),{trimestre3CargaFin:d(-1)});});
  await ok('Final admite nota digitada por el titular',assertSucceeds(final(docente,correos[0],'a',7)));
  await ok('Final no cierra con una nota pendiente',assertFails(cerrarFinal(docente,correos[0])));
  await ok('Final admite una nota inferior a seis',assertSucceeds(final(docente,correos[0],'b',5)));
  await ok('Final completo puede cerrarse',assertSucceeds(cerrarFinal(docente,correos[0])));
  await ok('Final cerrado no se cambia',assertFails(final(docente,correos[0],'a',8)));
  await ok('Final cerrado bloquea las notas de Taller',assertFails(ordinaria(docente,correos[0],1,1,'a',9)));
  for (const [campo, valor] of [['diciembre',4],['febrero',8]]) {
    await ok(campo+' legado no admite actualización',assertFails(updateDoc(ref(admin),{[campo]:{}})));
    assert.equal((await getDoc(ref(docente))).data()[campo][campo==='diciembre'?'a':'b'].valor,valor);
  }
  console.log(`${n} comprobaciones de seguridad REC superadas.`);
}finally{await env.cleanup();}
