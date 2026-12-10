// ALTA-02. No se escriben documentos en Firebase ni se incluyen datos personales en correos.
export const DESTINO = "soportetecnico.tec495@gmail.com";
export const REMITENTE = "notificaciones@eetp495rafaela.edu.ar";
export const PROJECT = "portal-institucional-eet-fa5c7";
export const CRON = "0 11 * * *";
export const TEST_ID = "test-alta-01-v1";
const COLLECTION = "solicitudes_alta_alumnos";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const ENCODER = new TextEncoder();
const RETRY_CODES = new Set([
  "E_RATE_LIMIT_EXCEEDED","E_DAILY_LIMIT_EXCEEDED","E_EMAIL_SENDING_NOT_READY",
  "E_SENDER_DOMAIN_NOT_AVAILABLE","E_SENDER_DOMAIN_NOT_CONFIGURED","E_SENDER_NOT_VERIFIED",
  "E_RECIPIENT_NOT_ALLOWED","E_RECIPIENT_PLAN_RESTRICTED","E_RECIPIENT_SUPPRESSED",
  "E_ACCOUNT_SUSPENDED","E_VALIDATION_ERROR","E_DELIVERY_FAILED"
]);
function base64url(bytes) {
  return btoa(String.fromCharCode(...bytes)).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
}
export async function obtenerToken(secret, fetcher = fetch, cryptoApi = crypto, ahora = Date.now()) {
  let sa;
  try { sa = JSON.parse(secret); } catch { throw Error("Secreto Google inválido"); }
  if (sa.type !== "service_account" || sa.project_id !== PROJECT ||
      sa.client_email !== "alta-01-notificador@" + PROJECT + ".iam.gserviceaccount.com" ||
      typeof sa.private_key !== "string") throw Error("Cuenta de servicio ALTA-01 requerida");
  const pem = sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"");
  const key = await cryptoApi.subtle.importKey("pkcs8", Uint8Array.from(atob(pem), c=>c.charCodeAt(0)),
    {name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const iat = Math.floor(ahora/1000);
  const unsigned = base64url(ENCODER.encode(JSON.stringify({alg:"RS256",typ:"JWT",...(sa.private_key_id?{kid:sa.private_key_id}:{})}))) + "." +
    base64url(ENCODER.encode(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/datastore",aud:TOKEN_URL,iat,exp:iat+300})));
  const firma = await cryptoApi.subtle.sign("RSASSA-PKCS1-v1_5",key,ENCODER.encode(unsigned));
  const response = await fetcher(TOKEN_URL,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:unsigned+"."+base64url(new Uint8Array(firma))})});
  if (!response.ok) throw Error("Google OAuth HTTP "+response.status);
  const body = await response.json();
  if (typeof body.access_token !== "string" || !body.access_token) throw Error("Google OAuth sin token");
  return body.access_token;
}

export function crearConsulta(){
  return {structuredAggregationQuery:{structuredQuery:{from:[{collectionId:COLLECTION}],where:{fieldFilter:{field:{fieldPath:"estado"},op:"EQUAL",value:{stringValue:"PENDIENTE"}}}},aggregations:[{alias:"pendientes",count:{}}]}};
}
export async function contarPendientes(token,{fetcher=fetch}={}){
  const url="https://firestore.googleapis.com/v1/projects/"+PROJECT+"/databases/(default)/documents:runAggregationQuery";
  const response=await fetcher(url,{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(crearConsulta())});
  if(!response.ok)throw Error("Firestore HTTP "+response.status);
  const filas=await response.json();
  if(!Array.isArray(filas)||filas.some(f=>!f||f.error))throw Error("Respuesta Firestore inválida");
  const resultados=filas.filter(f=>f.result);
  const raw=resultados[0]?.result?.aggregateFields?.pendientes?.integerValue;
  if(resultados.length!==1||typeof raw!=="string"||!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw Error("Conteo Firestore inválido");
  return Number(raw);
}
export function claveDiaria(ahora){
  const fecha=new Date(ahora);
  if(!Number.isFinite(fecha.getTime()))throw Error("Fecha inválida");
  return "diario:"+new Date(fecha.getTime()-3*3600000).toISOString().slice(0,10);
}
export function mensaje(cantidad,prueba=false){
  if(!Number.isSafeInteger(cantidad)||cantidad<0||(!prueba&&cantidad===0))throw Error("Cantidad inválida");
  return {from:{email:REMITENTE,name:"Portal Institucional E.E.T.P. N° 495"},to:DESTINO,
    subject:prueba?"[PRUEBA ALTA-01] Notificaciones del Portal Institucional":"Solicitudes de alta pendientes de revisión",
    text:prueba?"Prueba técnica de ALTA-02. Consulta y envío ejecutados. No corresponde a una solicitud real.":
      (cantidad===1?"Actualmente existe 1 solicitud de alta de estudiante pendiente de revisión.":"Actualmente existen "+cantidad+" solicitudes de alta de estudiantes pendientes de revisión.")+
      "\n\nIngresá al Portal Soporte para gestionar las solicitudes:\nhttps://eetp495rafaela.edu.ar/admin/\n\nCantidad al momento de la consulta. Notificación automática institucional. No respondas a este mensaje."
  };
}
export async function ejecutarRevision({store,email,contar,ahora=new Date().toISOString(),modo="produccion"}){
  if(!["prueba","produccion"].includes(modo))throw Error("Modo ALTA inválido");
  const prueba=modo==="prueba",clave=prueba?TEST_ID:claveDiaria(ahora);
  const estado=await store.estado(clave);
  if(estado&&estado!=="PENDIENTE")return {clave,estado,omitidos:1};
  const cantidad=await contar();
  if(!Number.isSafeInteger(cantidad)||cantidad<0)throw Error("Conteo inválido");
  if(!prueba&&cantidad===0)return {clave,pendientes:0,aceptados:0};
  await store.encolar({clave,fecha:new Date(ahora).toISOString()});
  if(!await store.reservar(clave))return {clave,pendientes:cantidad,omitidos:1};
  let respuesta;
  try{respuesta=await email.send(mensaje(cantidad,prueba));}
  catch(error){
    const code=typeof error?.code==="string"&&/^E_[A-Z_]+$/.test(error.code)?error.code:"DESCONOCIDO";
    const recuperable=RETRY_CODES.has(code);
    await store.fallar(clave,recuperable?"PENDIENTE":"INCIERTO",code);
    return {clave,pendientes:cantidad,aceptados:0,reintentos:recuperable?1:0,inciertos:recuperable?0:1};
  }
  if(typeof respuesta?.messageId!=="string"||!respuesta.messageId){
    await store.fallar(clave,"INCIERTO","SIN_MESSAGE_ID");return {clave,pendientes:cantidad,aceptados:0,inciertos:1};
  }
  await store.confirmar(clave,respuesta.messageId);
  return {clave,pendientes:cantidad,aceptados:1,prueba};
}
