import {test} from "node:test";
import assert from "node:assert/strict";
import {webcrypto,generateKeyPairSync} from "node:crypto";
import {crearConsulta,contarPendientes,obtenerToken,ejecutarRevision,mensaje,claveDiaria,TEST_ID,DESTINO,REMITENTE,PROJECT,CRON} from "./core.mjs";
const ahora="2026-12-11T11:00:00.000Z",manana="2026-12-12T11:00:00.000Z";
function caso(n){
 const mapa=new Map(),enviados=[];
 const store={mapa,estado:async k=>mapa.get(k)?.estado,encolar:async e=>{if(!mapa.has(e.clave))mapa.set(e.clave,{...e,estado:"PENDIENTE"});},reservar:async k=>{const e=mapa.get(k);if(e?.estado!=="PENDIENTE")return false;e.estado="ENVIANDO";return true;},confirmar:async(k,id)=>Object.assign(mapa.get(k),{estado:"ACEPTADO",id}),fallar:async(k,estado,error)=>Object.assign(mapa.get(k),{estado,error})};
 return {store,email:{enviados,send:async m=>{enviados.push(m);return {messageId:"id-"+enviados.length};}},ahora,contar:async()=>n};
}
test("Horario, destinatario y fecha Argentina",()=>{assert.equal(CRON,"0 11 * * *");assert.equal(DESTINO,"soportetecnico.tec495@gmail.com");assert.equal(REMITENTE,"notificaciones@eetp495rafaela.edu.ar");assert.equal(claveDiaria("2026-12-12T02:59:59Z"),"diario:2026-12-11");assert.equal(claveDiaria("2026-12-12T03:00:00Z"),"diario:2026-12-12");});
test("COUNT exclusivo PENDIENTE sin fecha ni documentos",async()=>{const q=crearConsulta();assert.deepEqual(q,{structuredAggregationQuery:{structuredQuery:{from:[{collectionId:"solicitudes_alta_alumnos"}],where:{fieldFilter:{field:{fieldPath:"estado"},op:"EQUAL",value:{stringValue:"PENDIENTE"}}}},aggregations:[{alias:"pendientes",count:{}}]}});assert.equal(await contarPendientes("token",{fetcher:async(url,opt)=>{assert.ok(url.endsWith("/documents:runAggregationQuery"));assert.deepEqual(JSON.parse(opt.body),q);return {ok:true,json:async()=>[{result:{aggregateFields:{pendientes:{integerValue:"3"}}}}]};}}),3);});
test("Conteo cero válido; errores no se silencian",async()=>{const fn=filas=>contarPendientes("x",{fetcher:async()=>({ok:true,json:async()=>filas})});assert.equal(await fn([{result:{aggregateFields:{pendientes:{integerValue:"0"}}}}]),0);for(const filas of [[],[{readTime:ahora}],[{error:{}}],[{result:{aggregateFields:{pendientes:{integerValue:"-1"}}}}]])await assert.rejects(fn(filas));await assert.rejects(contarPendientes("x",{fetcher:async()=>({ok:false,status:403})}),/Firestore HTTP 403/);});
test("OAuth real: JWT RS256, cuenta exclusiva y alcance datastore",async()=>{
  const {privateKey}=generateKeyPairSync("rsa",{modulusLength:2048});
  const secret=JSON.stringify({type:"service_account",project_id:PROJECT,client_email:"alta-01-notificador@"+PROJECT+".iam.gserviceaccount.com",private_key:privateKey.export({type:"pkcs8",format:"pem"})});
  const fetcher=async(url,opt)=>{
    assert.equal(url,"https://oauth2.googleapis.com/token");
    const parts=opt.body.get("assertion").split(".");
    assert.equal(parts.length,3);assert.equal(opt.body.get("grant_type"),"urn:ietf:params:oauth:grant-type:jwt-bearer");
    const payload=JSON.parse(Buffer.from(parts[1],"base64url").toString());
    assert.equal(payload.scope,"https://www.googleapis.com/auth/datastore");assert.equal(payload.exp-payload.iat,300);
    return {ok:true,json:async()=>({access_token:"token-ficticio"})};
  };
  assert.equal(await obtenerToken(secret,fetcher,webcrypto,Date.parse(ahora)),"token-ficticio");
  await assert.rejects(obtenerToken('{"type":"service_account"}',fetcher,webcrypto),/Cuenta de servicio/);
});

test("Cero pendientes: no envía ni reserva",async()=>{const a=caso(0);assert.equal((await ejecutarRevision(a)).aceptados,0);assert.equal(a.email.enviados.length,0);assert.equal(a.store.mapa.size,0);});
test("Una pendiente: singular",async()=>{const a=caso(1);await ejecutarRevision(a);assert.equal(a.email.enviados.length,1);assert.match(a.email.enviados[0].text,/1 solicitud de alta de estudiante pendiente/);});
test("Cuatro, tres o 150 pendientes: un correo",async()=>{for(const n of [4,3,150]){const a=caso(n);await ejecutarRevision(a);assert.equal(a.email.enviados.length,1);assert.match(a.email.enviados[0].text,new RegExp(n+" solicitudes"));}});
test("Una aprobada entre cuatro; todas resueltas al día siguiente",async()=>{const a=caso(4);let estados=["PENDIENTE","PENDIENTE","PENDIENTE","APROBADA"];a.contar=async()=>estados.filter(x=>x==="PENDIENTE").length;await ejecutarRevision(a);assert.match(a.email.enviados[0].text,/3 solicitudes/);estados=["APROBADA","RECHAZADA","APROBADA","RECHAZADA"];await ejecutarRevision({...a,ahora:manana});assert.equal(a.email.enviados.length,1);});
test("Recordatorio diario si siguen pendientes",async()=>{const a=caso(3);await ejecutarRevision(a);await ejecutarRevision(a);await ejecutarRevision({...a,ahora:manana});assert.equal(a.email.enviados.length,2);});
test("Concurrencia: máximo un correo",async()=>{const a=caso(2);await Promise.all([ejecutarRevision(a),ejecutarRevision(a)]);assert.equal(a.email.enviados.length,1);});
test("Falla de consulta no envía ni reserva",async()=>{const a=caso(2);await assert.rejects(ejecutarRevision({...a,contar:async()=>{throw Error("Firestore");}}));assert.equal(a.store.mapa.size,0);assert.equal(a.email.enviados.length,0);});
test("Rechazo conocido: recalcula antes de reintentar",async()=>{const a=caso(4);await ejecutarRevision({...a,email:{send:async()=>{throw Object.assign(Error(),{code:"E_RATE_LIMIT_EXCEEDED"});}}});assert.equal(await a.store.estado(claveDiaria(ahora)),"PENDIENTE");await ejecutarRevision({...a,contar:async()=>0});assert.equal(a.email.enviados.length,0);await ejecutarRevision({...a,ahora:manana,contar:async()=>2});assert.match(a.email.enviados[0].text,/2 solicitudes/);});
test("Resultado incierto no reenvía el mismo día",async()=>{const a=caso(2);await ejecutarRevision({...a,email:{send:async()=>{throw Error("timeout");}}});assert.equal(await a.store.estado(claveDiaria(ahora)),"INCIERTO");await ejecutarRevision(a);assert.equal(a.email.enviados.length,0);await ejecutarRevision({...a,ahora:manana});assert.equal(a.email.enviados.length,1);});
test("Sin messageId o caída después de aceptar no duplica",async()=>{const a=caso(2);await ejecutarRevision({...a,email:{send:async()=>({})}});assert.equal(await a.store.estado(claveDiaria(ahora)),"INCIERTO");const b=caso(2);b.store.confirmar=async()=>{throw Error("D1");};await assert.rejects(ejecutarRevision(b));assert.equal(await b.store.estado(claveDiaria(ahora)),"ENVIANDO");await ejecutarRevision(b);assert.equal(b.email.enviados.length,1);});
test("Prueba e histórico no se mezclan",async()=>{const a=caso(0);await ejecutarRevision({...a,modo:"prueba"});await ejecutarRevision({...a,modo:"prueba"});assert.equal(a.email.enviados.length,1);assert.equal(await a.store.estado(TEST_ID),"ACEPTADO");await a.store.encolar({clave:"historica",fecha:ahora});await ejecutarRevision({...a,contar:async()=>2});assert.equal(a.email.enviados.length,2);assert.equal(await a.store.estado("historica"),"PENDIENTE");});
test("Correo solo cantidad y enlace",()=>{const m=mensaje(3);assert.equal(m.to,DESTINO);assert.equal(m.from.email,REMITENTE);assert.ok(m.text.includes("/admin/"));assert.ok(!m.text.includes("DNI"));assert.throws(()=>mensaje(0));});
