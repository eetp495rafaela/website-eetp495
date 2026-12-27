import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hoySira,scopeKey,firma,baseAsistencia,sesionHabilitada,editarRegistros,nuevaOperacion,decisionSync,nominaFirma} from '../assets/js/sira-offline-core.mjs';
const now=Date.parse('2027-03-10T13:00:00Z'), fecha='2027-03-10';
const u={uid:'demo-1',email:'docente@example.test',metadata:{lastSignInTime:'inicio'}};
const lease={uid:u.uid,correo:u.email,inicio:'inicio',modo:'personal',fecha,en:now,fin:'2027-03-11'};
const sesion={estado:'vigente',modo:'personal'};
const alumnos=[{alumnoId:'A',alumnoCorreo:'a@example.test',grupoTaller:'G1',estado:'PRESENTE',observacion:''},{alumnoId:'B',alumnoCorreo:'b@example.test',grupoTaller:'G1',estado:'PRESENTE',observacion:'nota'}];
test('fecha argentina, sin adelantar día por UTC',()=>assert.equal(hoySira(Date.parse('2027-03-11T01:30:00Z')),fecha));
test('solo autorización previa, identidad y sesión vigentes',()=>{
 assert.ok(sesionHabilitada(lease,u,sesion,now+1000));
 for(const [l,v,s,t] of [[null,u,sesion,now],[lease,null,sesion,now],[lease,{...u,uid:'otro'},sesion,now],[lease,{...u,metadata:{lastSignInTime:'otra'}},sesion,now],[lease,{...u,email:'otro@example.test'},sesion,now],[lease,u,{estado:'vencida',modo:'personal'},now],[lease,u,{estado:'vigente',modo:'temporal'},now],[lease,u,sesion,now-1],[lease,u,sesion,now+86400000],[{...lease,fin:'2027-03-09'},u,sesion,now]])assert.equal(sesionHabilitada(l,v,s,t),false);
});
test('sesión temporal válida únicamente mientras gestor conserva su marca',()=>{
 assert.ok(sesionHabilitada({...lease,modo:'temporal'},u,{estado:'vigente',modo:'temporal'},now));
 assert.equal(sesionHabilitada({...lease,modo:'temporal'},u,{estado:'ausente'},now),false);
});
test('identidad, fecha y clase aíslan pendientes',()=>{
 assert.notEqual(scopeKey('a',fecha,'h'),scopeKey('b',fecha,'h'));
 assert.notEqual(scopeKey('a',fecha,'h'),scopeKey('a','2027-03-11','h'));
 assert.notEqual(scopeKey('a',fecha,'h'),scopeKey('a',fecha,'h2'));
});
test('orden de campos no modifica huella; cambios reales sí',async()=>{
 assert.equal(await baseAsistencia({b:4,a:[1]}),await baseAsistencia({a:[1],b:4}));
 assert.notEqual(await baseAsistencia({a:1}),await baseAsistencia({a:2}));
 assert.equal(await baseAsistencia(null),null);
});
test('modo lluvia preserva observación, estados P/A/T, no duplica leyenda',()=>{
 const cambios=[{estado:'AUSENTE',observacion:'Día de lluvia - nota'},{estado:'TARDE',observacion:'Día de lluvia - motivo'}];
 const r=editarRegistros(alumnos,cambios,true);
 assert.equal(r[0].observacion,'Día de lluvia - nota');assert.equal(r[1].observacion,'motivo');
 assert.equal(r[0].alumnoId,'A');assert.throws(()=>editarRegistros(alumnos,[],false));
 assert.throws(()=>editarRegistros(alumnos,[{estado:'OTRO'},cambios[1]],true));
});
test('cola mantiene fecha y hora original, y no admite doble guardado',()=>{
 const x={key:'k',base:null,datos:{fecha,registros:alumnos},borrador:{}};
 const p=nuevaOperacion(x,alumnos,false,now,'op-1');
 assert.equal(p.pendiente.en,now);assert.equal(p.pendiente.datos.fecha,fecha);assert.equal(p.borrador,null);
 assert.throws(()=>nuevaOperacion(p,alumnos,false,now,'op-2'));
});
test('sincronización idempotente tras respuesta perdida y conflicto entre docentes',()=>{
 const item={base:null,pendiente:{id:'op-1'}};
 assert.equal(decisionSync(item,null,null),'escribir');
 assert.equal(decisionSync(item,{siraOfflineOperacionId:'op-1'},'otro'),'confirmada');
 assert.equal(decisionSync(item,{siraOfflineOperacionId:'op-2'},'otro'),'conflicto');
 const edit={...item,base:'anterior'};
 assert.equal(decisionSync(edit,{},'anterior'),'escribir');
 assert.equal(decisionSync(edit,{},'nuevo'),'conflicto');
});
test('nomina se compara por identidad y grupo, no por orden o estado',()=>{
 assert.equal(nominaFirma(alumnos),nominaFirma([...alumnos].reverse().map(a=>({...a,estado:'AUSENTE'}))));
 assert.notEqual(nominaFirma(alumnos),nominaFirma([alumnos[0]]));
 assert.notEqual(nominaFirma(alumnos),nominaFirma(alumnos.map(a=>({...a,grupoTaller:'G2'}))));
});
test('shell aislado no incluye módulos del portal ni Firestore; solo docente',()=>{
 const html=readFileSync('sira-offline/index.html','utf8'), js=readFileSync('assets/js/sira-offline-ui.mjs','utf8');
 assert.match(html,/Si\.R\.A\. sin conexión/);assert.doesNotMatch(js,/getFirestore|setDoc|signInWith|contraseña/);
 assert.match(js,/onAuthStateChanged/);assert.match(js,/gestorSesionPortal\.consultar/);
 assert.match(js,/textContent/);assert.doesNotMatch(js,/innerHTML/);
 for(const p of ['admin','alumnos','gestion','docentes-apoyo'])assert.doesNotMatch(readFileSync(p+'/index.html','utf8'),/accesoSiraOffline|prepararSiraOffline/);
});
test('sincronización usa transacción, cotejo de nómina y autorización antes de eliminar de la cola',()=>{
 const js=readFileSync('assets/js/sira-docente.js','utf8');
 assert.match(js,/runTransaction\(db/);assert.match(js,/nominaFirma/);assert.match(js,/usuarioVerificadoSira/);
 assert.match(js,/siraOfflineOperacionId/);assert.match(js,/siraOfflineRegistradoEn/);
 assert.match(js,/if\(red\)break/);
});

import vm from 'node:vm';
import * as core from '../assets/js/sira-offline-core.mjs';
async function simularSync({actual=null,segundo=actual,permiso=true,fallo=null,nominaCambiada=false,claseCambiada=false,yaConfirmada=false}={}){
 const docente={uid:'doc',email:'doc@example.test',displayName:'Docente de prueba'};
 const clase={id:'h',tipoHorario:'TALLER',cursoAnio:1,cursoId:'1a',grupoTaller:'G1',espacioId:'e',cicloLectivo:2027,horaInicio:'10:00',horaFin:'11:00'};
 const estudiantes=[{id:'a',correo:'a@example.test',nombreCompleto:'Estudiante de prueba',grupoTaller:'G1'}];
 const registros=[{alumnoId:'a',alumnoCorreo:'a@example.test',alumnoNombre:'Estudiante de prueba',grupoTaller:'G1',estado:'AUSENTE',observacion:''}];
 const ctx={asistencia:null,fase:'NORMAL',estudiantes};
 let queue=[],writes=[],reads=0;
 const id='2027-03-10_taller_1a_g1_h';
 if(yaConfirmada)actual={siraOfflineOperacionId:'op'};
 const snapshot=v=>({id,exists:()=>v!==null,data:()=>v});
 const ids=new Map();
 const docu={body:{dataset:{}},getElementById(id){if(!ids.has(id))ids.set(id,{addEventListener(){},value:'',hidden:false});return ids.get(id);}};
 const window={portalUsuario:{rol:'DOCENTE',roles:['DOCENTE'],correo:docente.email},siraAutorizadoOffline:permiso,addEventListener(){}};
 const localSira={...core,listarClases:async uid=>queue.filter(x=>x.uid===uid),mutarClase:async(key,fn)=>{const i=queue.findIndex(x=>x.key===key),v=fn(queue[i]);if(v)queue[i]=v;else queue.splice(i,1);return v;}};
 const sandbox={window,document:docu,navigator:{onLine:true},localSira,
  gestorSesionPortal:{consultar:()=>({estado:'vigente',modo:'personal'})},
  initializeApp:()=>({}),getApp:()=>({}),getApps:()=>[],getAuth:()=>({currentUser:docente}),getFirestore:()=>({}),onAuthStateChanged(){},
  doc:(_,c,i)=>({c,i}),getDocFromServer:async()=>{reads++;if(fallo==='resource-exhausted')throw Object.assign(Error('quota'),{code:fallo});return snapshot(actual);},
  runTransaction:async(_,fn)=>{if(fallo)throw Object.assign(Error('red'),{code:fallo});let w;await fn({get:async()=>snapshot(segundo),set:(...args)=>{w=args}});if(w)writes.push(w);},
  serverTimestamp:()=>({server:true}),console,Date,setTimeout,clearTimeout,
 };
 let source=readFileSync('assets/js/sira-docente.js','utf8').replace(/^import\s[\s\S]*?\sfrom\s+"[^"]+";\s*/gm,'');
 const api=vm.runInNewContext(source+'\n({crearDatosSira,sincronizarSira,establecer:(a,b)=>{consultarClasesSira=a;consultarNominaSira=b;}})',sandbox);
 api.establecer(async()=>[claseCambiada?{...clase,espacioId:'otro'}:clase],async()=>nominaCambiada?{...ctx,estudiantes:[]}:ctx);
 const datos=api.crearDatosSira(clase,'2027-03-10',docente,registros,false);
 queue=[{uid:docente.uid,key:'k',id,fecha:'2027-03-10',base:null,fase:'NORMAL',datos,pendiente:{id:'op',en:now,datos}}];
 await api.sincronizarSira();
 return {queue,writes,reads};
}
test('recorrido real del sincronizador: confirmación del servidor elimina cola y conserva fecha',async()=>{
 const r=await simularSync();
 assert.equal(r.queue.length,0);assert.equal(r.writes.length,1);
 assert.equal(r.writes[0][1].fecha,'2027-03-10');assert.equal(r.writes[0][1].siraOfflineOperacionId,'op');
 assert.equal(r.writes[0][1].siraOfflineRegistradoEn,new Date(now).toISOString());
});
test('recorrido real: respuesta perdida ya confirmada no vuelve a escribir',async()=>{
 const r=await simularSync({yaConfirmada:true});assert.equal(r.queue.length,0);assert.equal(r.writes.length,0);
});
test('recorrido real: conflicto previo/concurrente, nómina/asignación cambiada conservan pendiente',async()=>{
 for(const cfg of [{actual:{registros:[]}},{segundo:{registros:[]}},{nominaCambiada:true},{claseCambiada:true}]){
  const r=await simularSync(cfg);assert.equal(r.writes.length,0);assert.equal(r.queue.length,1);assert.ok(r.queue[0].error);
 }
});
test('recorrido real: red, cuota y perfil no autorizado no eliminan cola ni escriben',async()=>{
 for(const cfg of [{fallo:'unavailable'},{fallo:'resource-exhausted'},{permiso:false}]){
  const r=await simularSync(cfg);assert.equal(r.writes.length,0);assert.equal(r.queue.length,1);assert.equal(r.queue[0].error,undefined);
  if(cfg.permiso===false)assert.equal(r.reads,0);
 }
});
