/* Datos de Si.R.A. exclusivamente. No contiene credenciales ni altera reglas. */
export const DB_NAME = 'eetp495-sira-local-v1';
export const DIA_MS = 86400000;
export const hoySira = (now = Date.now()) => new Intl.DateTimeFormat('sv-SE', {
  timeZone:'America/Argentina/Cordoba',year:'numeric',month:'2-digit',day:'2-digit'
}).format(now);
export const scopeKey = (uid, fecha, id) => JSON.stringify([uid,fecha,id]);
export function firma(v) {
  if (v == null) return 'null';
  if (Array.isArray(v)) return '['+v.map(firma).join(',')+']';
  if (typeof v === 'object') {
    if (typeof v.toJSON === 'function') return firma(v.toJSON());
    return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+firma(v[k])).join(',')+'}';
  }
  return JSON.stringify(v);
}
export function baseAsistencia(a) {
  // Solo conservar una huella, no un duplicado de los datos personales.
  return a ? crypto.subtle.digest('SHA-256',new TextEncoder().encode(firma(a))).then(b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')) : Promise.resolve(null);
}
export function sesionHabilitada(lease,user,sesion,ahora=Date.now()) {
  return !!(lease && user?.uid && user.uid===lease.uid &&
    String(user.metadata?.lastSignInTime||'')===lease.inicio &&
    String(user.email||'').toLowerCase()===lease.correo &&
    sesion.estado==='vigente' && sesion.modo===lease.modo &&
    Number.isFinite(lease.en) && ahora>=lease.en && ahora-lease.en<DIA_MS &&
    lease.fecha===hoySira(ahora) && (!lease.fin || hoySira(ahora)<=lease.fin));
}
export function nominaFirma(registros) {
  return firma(registros.map(x=>[x.alumnoId,x.alumnoCorreo,x.grupoTaller]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))));
}
export function lluvia(observacion, estado, modo) {
  let resto=String(observacion||'').trim().split(/\s+[-–—]\s+/).filter(x=>!/^d[ií]a de lluvia$/i.test(x.trim())).join(' - ').trim();
  resto=resto.replace(/^(?:d[ií]a de lluvia\s*[-–—:;]\s*)+/i,'').replace(/(?:\s*[-–—:;]\s*d[ií]a de lluvia)+$/i,'').trim();
  if (/^d[ií]a de lluvia$/i.test(resto)) resto='';
  return modo && estado==='AUSENTE'?'Día de lluvia'+(resto?' - '+resto:''):resto;
}
export function editarRegistros(base, cambios, modo) {
  if (!base.length || base.length!==cambios.length) throw Error('Nómina incompleta.');
  return base.map((r,i)=>{
    const estado=cambios[i].estado;
    if (!['PRESENTE','AUSENTE','TARDE'].includes(estado)) throw Error('Estado inválido.');
    return {...r,estado,observacion:lluvia(cambios[i].observacion,estado,modo)};
  });
}
export function mismaPreparacion(actual, esperada) {
  return !!(actual && esperada && actual.key===esperada.key && actual.uid===esperada.uid &&
    actual.fecha===esperada.fecha && actual.id===esperada.id && actual.inicio===esperada.inicio &&
    actual.modo===esperada.modo && actual.en===esperada.en && actual.base===esperada.base);
}
export function nuevaOperacion(item, registros, modo, ahora=Date.now(), id=crypto.randomUUID()) {
  if (item.pendiente) throw Error('Esta clase ya tiene una asistencia pendiente.');
  return {...item, borrador:null, pendiente:{id,en:ahora, datos:{...item.datos,registros,modoLluvia:modo}}};
}
export function decisionSync(item, actual, baseActual) {
  if (actual?.siraOfflineOperacionId===item.pendiente.id) return 'confirmada';
  return item.base===baseActual ? 'escribir' : 'conflicto';
}
let apertura;
function abrir() {
  if (!apertura) apertura=new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>{req.result.createObjectStore('clases',{keyPath:'key'});req.result.createObjectStore('sesiones',{keyPath:'uid'});};
    req.onerror=()=>reject(req.error);
    req.onblocked=()=>reject(Error('Almacenamiento ocupado.'));
    req.onsuccess=()=>{req.result.onversionchange=()=>{req.result.close();apertura=null;};resolve(req.result);};
  }).catch(e=>{apertura=null;throw e;});
  return apertura;
}
async function operar(store,mode,action) {
  const db=await abrir();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(store,mode), s=tx.objectStore(store);
    let result;
    tx.oncomplete=()=>resolve(result);
    tx.onerror=tx.onabort=()=>reject(tx.error||Error('No se pudo guardar localmente.'));
    action(s,v=>{result=v;},tx);
  });
}
export const leerSesion=uid=>operar('sesiones','readonly',(s,ok)=>{s.get(uid).onsuccess=e=>ok(e.target.result);});
export const guardarSesion=lease=>operar('sesiones','readwrite',s=>s.put(lease));
export const listarClases=uid=>operar('clases','readonly',(s,ok)=>{s.getAll().onsuccess=e=>ok(e.target.result.filter(x=>x.uid===uid));});
export const leerClase=key=>operar('clases','readonly',(s,ok)=>{s.get(key).onsuccess=e=>ok(e.target.result);});
export function mutarClase(key, fn) {
  return operar('clases','readwrite',(s,ok,tx)=>{
    s.get(key).onsuccess=e=>{
      try {const v=fn(e.target.result); if(v)s.put(v);else s.delete(key);ok(v);}
      catch(err){tx.abort();}
    };
  });
}
export async function limpiarVencidas(uid, fecha, inicio, modo) {
  for(const item of await listarClases(uid)) if((item.fecha!==fecha||item.inicio!==inicio||item.modo!==modo)&&!item.pendiente)
    await mutarClase(item.key, x=>x?.pendiente?x:null);
}
