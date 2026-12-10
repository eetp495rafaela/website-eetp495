import { test } from "node:test";
import assert from "node:assert/strict";
import { webcrypto, generateKeyPairSync } from "node:crypto";
import { crearConsulta, consultarSolicitudes, obtenerToken, ejecutarRevision, procesarAvisos, mensaje, TEST_ID, DESTINO, REMITENTE, PROJECT, CRON, MAX_ENVIOS } from "./core.mjs";
const desde="2026-12-10T03:00:00.000Z", hasta="2026-12-11T11:00:00.000Z", despues="2026-12-12T11:00:00.000Z";
const evento=(clave,fecha=desde)=>({clave,fecha});
function memoria() {
  const mapa=new Map();let marca;
  const encolar=eventos=>{for(const e of eventos)if(!mapa.has(e.clave))mapa.set(e.clave,{...e,estado:"PENDIENTE"});};
  return { mapa,marca:async()=>marca,estado:async k=>mapa.get(k)?.estado,
    encolarPrueba:async e=>encolar([e]),encolarYAvanzar:async(e,h)=>{encolar(e);marca=h;},
    pendientes:async n=>[...mapa.values()].filter(e=>e.estado==="PENDIENTE"&&e.clave!==TEST_ID).slice(0,n),
    reservar:async k=>{const e=mapa.get(k);if(e?.estado!=="PENDIENTE")return false;e.estado="ENVIANDO";return true;},
    confirmar:async(k,id)=>{Object.assign(mapa.get(k),{estado:"ACEPTADO",id});},
    fallar:async(k,estado,error)=>{Object.assign(mapa.get(k),{estado,error});},
    resumen:async()=>({cola:{}})
  };
}
const correo=()=>{const enviados=[];return {enviados,send:async m=>{enviados.push(m);return {messageId:"id-"+enviados.length};}};};
test("Cron diario a las 08:00 Argentina y destinatario único",()=>{
  assert.equal(CRON,"0 11 * * *");assert.equal(DESTINO,"soportetecnico.tec495@gmail.com");
  assert.equal(REMITENTE,"notificaciones@eetp495rafaela.edu.ar");
});
test("Consulta solo fecha, intervalo inclusivo/exclusivo, sin filtrar estado",()=>{
  const q=crearConsulta(desde,hasta).structuredQuery;
  assert.equal(q.from[0].collectionId,"solicitudes_alta_alumnos");
  assert.deepEqual(q.select.fields,[{fieldPath:"fechaSolicitud"}]);
  assert.deepEqual(q.where.compositeFilter.filters.map(x=>x.fieldFilter.op),["GREATER_THAN_OR_EQUAL","LESS_THAN"]);
  assert.equal(crearConsulta(desde,hasta,1).structuredQuery.limit,1);
  assert.throws(()=>crearConsulta("invalid",hasta));
});
test("Firestore: clave estable ante fracción equivalente, UID reutilizado genera evento distinto",async()=>{
  const nombre="projects/"+PROJECT+"/databases/(default)/documents/solicitudes_alta_alumnos/uid-ficticio";
  const doc=fecha=>({document:{name:nombre,fields:{fechaSolicitud:{timestampValue:fecha},dni:{stringValue:"NO MOSTRAR"}}}});
  const fetcher=async()=>({ok:true,json:async()=>[doc("2026-12-10T03:00:00Z"),doc(desde),doc("2026-12-10T03:00:00.001Z"),{readTime:hasta}]});
  const eventos=await consultarSolicitudes("token",desde,hasta,{fetcher,cryptoApi:webcrypto});
  assert.equal(eventos.length,2);assert.notEqual(eventos[0].clave,eventos[1].clave);
  assert.ok(eventos.every(e=>Object.keys(e).sort().join(",")==="clave,fecha"&&/^[0-9a-f]{64}$/.test(e.clave)));
  assert.ok(!JSON.stringify(eventos).includes("uid-ficticio"));
});
test("Firestore HTTP fallido no se interpreta como lista vacía",async()=>{
  await assert.rejects(consultarSolicitudes("x",desde,hasta,{fetcher:async()=>({ok:false,status:403}),cryptoApi:webcrypto}),/Firestore HTTP 403/);
});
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
  assert.equal(await obtenerToken(secret,fetcher,webcrypto,Date.parse(desde)),"token-ficticio");
  await assert.rejects(obtenerToken('{"type":"service_account"}',fetcher,webcrypto),/Cuenta de servicio/);
});
test("Sin nuevas solicitudes no envía correo",async()=>{
  const store=memoria(),email=correo();
  const r=await ejecutarRevision({store,email,desde,hasta,consultar:async()=>[]});
  assert.equal(r.aceptados,0);assert.equal(email.enviados.length,0);assert.equal(await store.marca(),hasta);
});
test("Un correo por solicitud; solapamiento no duplica",async()=>{
  const store=memoria(),email=correo(),eventos=[evento("a".repeat(64)),evento("b".repeat(64))];
  const r=await ejecutarRevision({store,email,desde,hasta,consultar:async()=>eventos});
  assert.equal(r.aceptados,2);
  await ejecutarRevision({store,email,desde,hasta:despues,consultar:async(inicio)=>{assert.equal(inicio,"2026-12-11T10:55:00.000Z");return eventos;}});
  assert.equal(email.enviados.length,2);
  assert.ok(email.enviados.every(e=>e.to===DESTINO&&e.text.includes("/admin/")&&!e.text.includes("DNI")));
});
test("Falla de consulta no avanza marca ni envía",async()=>{
  const store=memoria(),email=correo();
  await assert.rejects(ejecutarRevision({store,email,desde,hasta,consultar:async()=>{throw Error("fallo");}}));
  assert.equal(await store.marca(),undefined);assert.equal(email.enviados.length,0);
});
test("Falla de cuota conocida: reintenta en siguiente ejecución",async()=>{
  const store=memoria(),email=correo(),e=evento("a");
  await ejecutarRevision({store,email:{send:async()=>{throw Object.assign(Error("cuota"),{code:"E_RATE_LIMIT_EXCEEDED"});}},desde,hasta,consultar:async()=>[e]});
  assert.equal(await store.estado("a"),"PENDIENTE");
  await ejecutarRevision({store,email,desde,hasta:despues,consultar:async()=>[]});
  assert.equal(email.enviados.length,1);assert.equal(await store.estado("a"),"ACEPTADO");
});
test("Resultado ambiguo no reenvía automáticamente",async()=>{
  const store=memoria(),email=correo();
  await ejecutarRevision({store,email:{send:async()=>{throw Error("timeout");}},desde,hasta,consultar:async()=>[evento("a")]});
  assert.equal(await store.estado("a"),"INCIERTO");
  await ejecutarRevision({store,email,desde,hasta:despues,consultar:async()=>[evento("a")]});
  assert.equal(email.enviados.length,0);
});
test("Caída después de enviar: reserva persistente impide duplicado",async()=>{
  const store=memoria(),email=correo(),e=evento("a");
  await store.encolarYAvanzar([e],hasta);store.confirmar=async()=>{throw Error("D1");};
  await assert.rejects(procesarAvisos(store,email,[e]));
  assert.equal(await store.estado("a"),"ENVIANDO");
  await procesarAvisos(store,email,[e]);assert.equal(email.enviados.length,1);
});
test("Dos ejecuciones simultáneas no duplican envío",async()=>{
  const store=memoria(),email=correo(),e=evento("a");
  await store.encolarYAvanzar([e],hasta);
  await Promise.all([procesarAvisos(store,email,[e]),procesarAvisos(store,email,[e])]);assert.equal(email.enviados.length,1);
});
test("Límite por ejecución conserva exceso para siguiente día",async()=>{
  const store=memoria(),email=correo(),eventos=Array.from({length:MAX_ENVIOS+2},(_,i)=>evento("a"+i));
  await ejecutarRevision({store,email,desde,hasta,consultar:async()=>eventos});
  assert.equal(email.enviados.length,MAX_ENVIOS);
  await ejecutarRevision({store,email,desde,hasta:despues,consultar:async()=>[]});
  assert.equal(email.enviados.length,MAX_ENVIOS+2);
});
test("Prueba técnica única sin incorporar solicitudes reales",async()=>{
  const store=memoria(),email=correo();
  const args={store,email,desde,hasta,modo:"prueba",consultar:async(d,h,n)=>{assert.equal(n,1);return [evento("real")];}};
  await ejecutarRevision(args);await ejecutarRevision(args);
  assert.equal(email.enviados.length,1);assert.ok(email.enviados[0].subject.startsWith("[PRUEBA ALTA-01]"));
  assert.equal(store.mapa.size,1);assert.equal(await store.marca(),undefined);assert.equal(await store.estado(TEST_ID),"ACEPTADO");
  await ejecutarRevision({...args,modo:"produccion",consultar:async()=>[]});
  assert.equal(email.enviados.length,1);
});
test("Mensaje sin datos personales, no presupone que solicitud siga pendiente",()=>{
  const m=mensaje(evento("a".repeat(64)));
  assert.ok(m.text.includes("Consultá su estado actual"));assert.ok(!m.text.includes("PENDIENTE"));
});
