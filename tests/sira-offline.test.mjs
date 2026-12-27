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

test('una preparación local renovada, distinta identidad u otro día no se puede usar para guardar',()=>{
 const k={key:'k',uid:u.uid,fecha,id:'h',inicio:'inicio',modo:'personal',en:now,base:'x'};
 assert.equal(core.mismaPreparacion({...k},k),true);
 for(const cambio of [{uid:'otra'},{fecha:'2027-03-11'},{inicio:'otro'},{en:now+1},{base:'y'},{id:'h2'},{modo:'temporal'}]){
  assert.equal(core.mismaPreparacion({...k,...cambio},k),false);
 }
 assert.equal(core.mismaPreparacion(null,k),false);
});

function simuladorPantalla(){
 const els=new Map(), listeners=new Map(), redireccion=[], clases=[];
 let cbAuth, pausa=null, sess='vigente', auth={currentUser:null}, momento=Date.now();
 const crear=(tag,id)=>({
  id,tag,value:'',hidden:false,disabled:false,checked:false,textContent:'',children:[],events:new Map(),dataset:{},open:false,
  showModal(){this.open=true;},close(){this.open=false;},
  addEventListener(ev,fn){this.events.set(ev,fn);},setAttribute(){},
  append(...xs){this.children.push(...xs);for(const e of xs)if(e.id)els.set(e.id,e);},
  replaceChildren(...xs){this.children=xs;}, add(op){this.children.push(op);}
 });
 const el=id=>{if(!els.has(id))els.set(id,crear('element',id));return els.get(id);};
 const session={uid:'A',email:'a@example.test',metadata:{lastSignInTime:'uno'}}, otra={uid:'B',email:'b@example.test',metadata:{lastSignInTime:'dos'}};
 const hoy=core.hoySira(momento);
 const autorizacion=user=>({uid:user.uid,correo:user.email,inicio:user.metadata.lastSignInTime,modo:'personal',en:momento-1,fecha:hoy,fin:''});
 const datos=user=>({uid:user.uid,key:'key-'+user.uid,id:'h',fecha:hoy,inicio:user.metadata.lastSignInTime,modo:'personal',en:momento,base:null,datos:{fecha:hoy,cursoNombre:'CURSO-'+user.uid,registros:[{alumnoId:user.uid,alumnoNombre:'ALUMNO-'+user.uid,estado:'PRESENTE',observacion:''}]}});
 clases.push(datos(session),datos(otra));
 const copia=x=>structuredClone(x);
 const local={...core,leerSesion:async uid=>autorizacion(uid==='A'?session:otra),
   listarClases:async uid=>{const resultado=copia(clases.filter(x=>x.uid===uid));if(pausa&&uid==='A')await pausa;return resultado;},
   mutarClase:async (key,f)=>{const i=clases.findIndex(x=>x.key===key);const r=f(copia(clases[i]));if(r)clases[i]=r;else clases.splice(i,1);return copia(r);}
 };
 const window={addEventListener:(ev,fn)=>listeners.set(ev,fn)};
 const navigator={onLine:false};
 const document={getElementById:el,createElement:tag=>crear(tag),addEventListener(){}};
 el('volver').href='https://example.test/docentes/#sira-docente';
 const sandbox={getApps:()=>[],initializeApp:()=>({}),getAuth:()=>auth,onAuthStateChanged:(_,f)=>{cbAuth=f;},
  local,gestorSesionPortal:{consultar:()=>({estado:sess,modo:'personal'}),actividad(){}},CLAVE_PERSONAL:'personal',
  document,window,navigator,location:{search:'',replace:u=>redireccion.push(u)},URLSearchParams,Option:class{constructor(text,value){this.text=text;this.value=value;}},
  setInterval:()=>1,clearInterval(){}
 };
 vm.runInNewContext(readFileSync('assets/js/sira-offline-ui.mjs','utf8').replace(/^import\s[\s\S]*?\sfrom\s+"[^"]+";\s*/gm,''),sandbox);
 return {el,clases,session,otra,navigator,redireccion,listeners,
   entrar(user){auth.currentUser=user;return cbAuth(user);},
   pausar(p){pausa=p;},vencer(){sess='vencida';},evento(id,event,e){return el(id).events.get(event)(e);}
 };
}
test('pantalla offline simulada: apertura, borrador, registro pendiente y regreso por reconexión',async()=>{
 const h=simuladorPantalla();await h.entrar(h.session);
 assert.equal(h.el('contenido').hidden,false);assert.match(h.el('resumen').textContent,/1 preparada/);
 h.el('clases').value='key-A';h.evento('clases','change');
 h.el('estado-0').value='AUSENTE';h.el('obs-0').value='Observación de prueba';
 h.evento('detalle','input');await new Promise(r=>setImmediate(r));
 assert.equal(h.clases[0].borrador.cambios[0].estado,'AUSENTE');
 await h.evento('guardar','click');
 assert.equal(h.clases[0].pendiente.datos.registros[0].estado,'AUSENTE');
 assert.match(h.el('resumen').textContent,/1 pendiente/);
 assert.equal(h.redireccion.length,0);
 h.navigator.onLine=true;h.listeners.get('online')();
 assert.equal(h.redireccion.length,1);
});
test('pantalla offline simulada: cambiar de cuenta oculta la nómina anterior incluso con una lectura demorada',async()=>{
 const h=simuladorPantalla();let liberar;h.pausar(new Promise(r=>{liberar=r;}));
 const antes=h.entrar(h.session);await new Promise(r=>setImmediate(r));
 const despues=h.entrar(h.otra);await despues;liberar();await antes;
 assert.deepEqual(h.el('clases').children.map(x=>x.value),['','key-B']);
 h.el('clases').value='key-B';h.evento('clases','change');
 assert.match(h.el('tituloClase').textContent,/CURSO-B/);
 h.vencer();await h.evento('actualizar','click');
 assert.equal(h.el('contenido').hidden,true);assert.equal(h.el('nomina').children.length,0);
});

test('confirmación local de cambio: cancelar mantiene clase y aceptar conserva borrador de origen',async()=>{
 const h=simuladorPantalla();await h.entrar(h.session);
 h.clases.push({...structuredClone(h.clases[0]),key:'key-A2',id:'h2'});await h.evento('actualizar','click');
 h.el('clases').value='key-A';await h.evento('clases','change');
 h.el('estado-0').value='TARDE';h.evento('detalle','input');await new Promise(r=>setImmediate(r));
 h.el('clases').value='key-A2';let cambio=h.evento('clases','change');
 assert.equal(h.el('confirmacionSira').open,true);assert.equal(h.el('clases').value,'key-A');
 h.evento('cancelarConfirmacionSira','click');await cambio;
 assert.equal(h.el('clases').value,'key-A');assert.equal(h.el('estado-0').value,'TARDE');
 h.el('clases').value='key-A2';cambio=h.evento('clases','change');
 h.evento('aceptarConfirmacionSira','click');await cambio;
 assert.equal(h.el('clases').value,'key-A2');assert.equal(h.clases[0].borrador.cambios[0].estado,'TARDE');
 assert.equal(h.el('confirmacionSira').open,false);
});
test('confirmación de descarte: cancelar y escape conservan cola; solo aceptar elimina',async()=>{
 const h=simuladorPantalla();await h.entrar(h.session);
 h.el('clases').value='key-A';await h.evento('clases','change');await h.evento('guardar','click');
 const id=h.clases[0].pendiente.id;
 let descarte=h.evento('descartar','click');
 assert.equal(h.el('confirmacionSira').open,true);assert.equal(h.el('confirmacionSira').dataset.riesgo,'si');
 h.evento('cancelarConfirmacionSira','click');await descarte;
 assert.equal(h.clases[0].pendiente.id,id);
 descarte=h.evento('descartar','click');
 let escape=false;h.evento('confirmacionSira','cancel',{preventDefault(){escape=true;}});await descarte;
 assert.equal(escape,true);assert.equal(h.clases[0].pendiente.id,id);
 descarte=h.evento('descartar','click');h.evento('aceptarConfirmacionSira','click');await descarte;
 assert.equal(h.clases.some(x=>x.key==='key-A'),false);assert.equal(h.clases.some(x=>x.key==='key-B'),true);
});
test('confirmación de descarte se cancela al cambiar identidad o recuperar red',async()=>{
 const h=simuladorPantalla();await h.entrar(h.session);
 h.el('clases').value='key-A';await h.evento('clases','change');await h.evento('guardar','click');
 const id=h.clases[0].pendiente.id;
 let descarte=h.evento('descartar','click');h.navigator.onLine=true;h.listeners.get('online')();
 h.evento('aceptarConfirmacionSira','click');await descarte;
 assert.equal(h.clases[0].pendiente.id,id);assert.equal(h.redireccion.length,0);
 h.navigator.onLine=false;
 descarte=h.evento('descartar','click');await h.entrar(h.otra);await descarte;
 assert.equal(h.el('confirmacionSira').open,false);assert.equal(h.clases[0].pendiente.id,id);
 assert.deepEqual(h.el('clases').children.map(x=>x.value),['','key-B']);
});
test('preparación online usa SweetAlert2 y no autoriza sin confirmación o con identidad/red cambiada',async()=>{
 const src=readFileSync('assets/js/sira-docente.js','utf8');
 const code=src.slice(src.indexOf('async function prepararDiaSira()'),src.indexOf('async function sincronizarSira('));
 for(const caso of ['cancelar','aceptar','cuenta','red','sin modal']){
  const docente={uid:'a',metadata:{lastSignInTime:'inicio'}}, otro={uid:'b',metadata:{lastSignInTime:'otro'}};
  let u=docente, opciones, escrituras=0, consultas=0, mensajes=[];
  const navegador={onLine:true,storage:{persist:async()=>true}};
  const ventana={Swal:caso==='sin modal'?undefined:{fire:async o=>{
   opciones=o;if(caso==='cuenta')u=otro;if(caso==='red')navegador.onLine=false;
   return {isConfirmed:caso!=='cancelar'};
  }}};
  const context={preparando:false,prepararOffline:{disabled:false},usuarioVerificadoSira:()=>u,navigator:navegador,window:ventana,
   verificarShellSira:async()=>{},sessionStorage:{setItem(){escrituras++;}},
   renovarAutorizacionOffline:async()=>({fecha:'2027-03-10',correo:'a@example.test'}),consultarClasesSira:async()=>{consultas++;return [];},
   obtenerCicloVigenteRec:async()=>2027,db:{},doc:()=>({}),getDocFromServer:async()=>({data:()=>({})}),auth:{currentUser:docente},
   estadoLocalSira:async s=>mensajes.push(s)};
  await vm.runInNewContext(code+'\nprepararDiaSira()',context);
  if(caso!=='sin modal'){assert.equal(opciones.showCancelButton,true);assert.equal(opciones.focusCancel,true);assert.equal(opciones.confirmButtonText,'Preparar clases');}
  assert.equal(escrituras,caso==='aceptar'?1:0);assert.equal(consultas,caso==='aceptar'?1:0);
  assert.equal(context.preparando,false);assert.equal(context.prepararOffline.disabled,false);
  if(['cuenta','red','sin modal'].includes(caso))assert.ok(mensajes.length);
 }
});
test('Si.R.A. conserva controles de igual tamaño, modal institucional y recursos offline versionados',()=>{
 const html=readFileSync('docentes/index.html','utf8'), css=readFileSync('assets/css/portales/sira-offline-docente.css','utf8');
 const shell=readFileSync('sira-offline/index.html','utf8'), localcss=readFileSync('assets/css/sira-offline.css','utf8');
 const js=readFileSync('assets/js/sira-docente.js','utf8'), ui=readFileSync('assets/js/sira-offline-ui.mjs','utf8'),sw=readFileSync('sw.js','utf8');
 const bloque=html.match(/<div class="acciones-sira-offline">([\s\S]*?)<\/div>/)?.[1]||'';
 assert.equal((bloque.match(/class="btn-accion"/g)||[]).length,3);
 assert.match(css,/acciones-sira-offline\s*\{[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\)/);
 assert.match(css,/acciones-sira-offline > \.btn-accion\s*\{[^}]*width: 100%;[^}]*min-width: 0;[^}]*min-height: 48px/);
 assert.match(css,/@media \(max-width: 640px\)\s*\{\s*#panelPrepararSiraOffline \.acciones-sira-offline\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
 assert.match(html,/sira-offline-docente\.css\?v=1/);assert.match(html,/sira-docente\.js\?v=sira-offline-2/);
 assert.match(shell,/<dialog id="confirmacionSira" aria-labelledby="tituloConfirmacionSira" aria-describedby="textoConfirmacionSira">/);
 assert.match(shell,/id="cancelarConfirmacionSira" type="button" autofocus/);
 assert.match(localcss,/#confirmacionSira\s*\{[^}]*background: var\(--surface\);[^}]*color: var\(--text\)/);
 assert.match(localcss,/#confirmacionSira::backdrop/);
 assert.doesNotMatch(js,/\b(?:confirm|alert|prompt)\s*\(/);assert.doesNotMatch(ui,/\b(?:confirm|alert|prompt)\s*\(/);
 for(const recurso of ['sira-offline-ui.mjs?v=2','sira-offline.css?v=2'])for(const archivo of [shell,js,sw])assert.ok(archivo.includes(recurso));
 assert.match(sw,/CACHE_PREFIX \+ "v20"/);
});
