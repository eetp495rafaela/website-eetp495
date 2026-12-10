// ALTA-01. No se escriben documentos en Firebase ni se incluyen datos personales en correos.
export const DESTINO = "soportetecnico.tec495@gmail.com";
export const REMITENTE = "notificaciones@eetp495rafaela.edu.ar";
export const PROJECT = "portal-institucional-eet-fa5c7";
export const CRON = "0 11 * * *";
export const TEST_ID = "test-alta-01-v1";
export const MAX_ENVIOS = 15;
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
function timestamp(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value) ||
      !Number.isFinite(Date.parse(value))) throw Error("Fecha no válida");
  return value;
}
export function crearConsulta(desde,hasta,limit) {
  timestamp(desde); timestamp(hasta);
  return { structuredQuery: {
    from: [{ collectionId: COLLECTION }],
    select: { fields: [{ fieldPath: "fechaSolicitud" }] },
    where: { compositeFilter: { op: "AND", filters: [
      { fieldFilter: { field: { fieldPath: "fechaSolicitud" }, op: "GREATER_THAN_OR_EQUAL", value: { timestampValue: desde } } },
      { fieldFilter: { field: { fieldPath: "fechaSolicitud" }, op: "LESS_THAN", value: { timestampValue: hasta } } }
    ] } },
    orderBy: [{ field: { fieldPath: "fechaSolicitud" }, direction: "ASCENDING" }],
    ...(limit ? { limit } : {})
  } };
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
export async function consultarSolicitudes(token,desde,hasta,{fetcher=fetch,cryptoApi=crypto,limit}={}) {
  const url = "https://firestore.googleapis.com/v1/projects/"+PROJECT+"/databases/(default)/documents:runQuery";
  const response = await fetcher(url,{method:"POST",headers:{"Authorization":"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify(crearConsulta(desde,hasta,limit))});
  if (!response.ok) throw Error("Firestore HTTP "+response.status);
  const filas = await response.json();
  if (!Array.isArray(filas) || filas.some(fila=>fila.error)) throw Error("Respuesta Firestore inválida");
  const prefix = "projects/"+PROJECT+"/databases/(default)/documents/"+COLLECTION+"/";
  const eventos = await Promise.all(filas.filter(fila=>fila.document).map(async ({document})=>{
    const fecha = timestamp(document.fields?.fechaSolicitud?.timestampValue);
    if (typeof document.name !== "string" || !document.name.startsWith(prefix) ||
        !document.name.slice(prefix.length) || document.name.slice(prefix.length).includes("/")) throw Error("Documento inesperado");
    const fechaClave = fecha.replace(/(?:\.(\d{1,9}))?Z$/,(_,decimales)=>"."+String(decimales||"").padEnd(9,"0")+"Z");
    const clave = Array.from(new Uint8Array(await cryptoApi.subtle.digest("SHA-256",ENCODER.encode(document.name+"\n"+fechaClave))),
      b=>b.toString(16).padStart(2,"0")).join("");
    return {clave,fecha};
  }));
  return [...new Map(eventos.map(evento=>[evento.clave,evento])).values()];
}
export function mensaje(evento, prueba=false) {
  const referencia = prueba ? "PRUEBA" : evento.clave.slice(0,12).toUpperCase();
  return {
    from: {email:REMITENTE,name:"Portal Institucional E.E.T.P. N° 495"}, to:DESTINO,
    subject: prueba ? "[PRUEBA ALTA-01] Notificaciones del Portal Institucional" : "Nueva solicitud de alta de estudiante · "+referencia,
    text: prueba
      ? "Prueba técnica de ALTA-01. La consulta a Firestore y el envío por Cloudflare se han ejecutado. No corresponde a una solicitud real."
      : "Se ha registrado una nueva solicitud de alta de estudiante en el Portal Institucional de la E.E.T.P. N° 495.\n\nReferencia: "+referencia+"\nFecha de registro (UTC): "+evento.fecha+"\n\nConsultá su estado actual y los datos del estudiante en el Portal Soporte:\nhttps://eetp495rafaela.edu.ar/admin/\n\nNotificación automática. No respondas a este mensaje."
  };
}
// Al reservar antes de enviar, una ejecución simultánea no puede duplicar el correo.
// Sin confirmación inequívoca del proveedor, NO reintentamos automáticamente.
export async function procesarAvisos(store, email, eventos, prueba=false) {
  const resumen={aceptados:0,reintentos:0,inciertos:0,omitidos:0};
  for (const evento of eventos) {
    if (!await store.reservar(evento.clave)) {resumen.omitidos++;continue;}
    let respuesta;
    try {
      respuesta = await email.send(mensaje(evento,prueba));
    } catch(error) {
      const code = typeof error?.code === "string" && /^E_[A-Z_]+$/.test(error.code) ? error.code : "DESCONOCIDO";
      const recuperable = RETRY_CODES.has(code);
      await store.fallar(evento.clave,recuperable?"PENDIENTE":"INCIERTO",code);
      resumen[recuperable?"reintentos":"inciertos"]++;
      // Todos los mensajes van al mismo destinatario: ante error no insistir durante esta ejecución.
      break;
    }
    if (typeof respuesta?.messageId !== "string" || !respuesta.messageId) {
      await store.fallar(evento.clave,"INCIERTO","SIN_MESSAGE_ID");
      resumen.inciertos++;
      break;
    }
    // Si el envío fue aceptado pero D1 no confirma esta escritura, queda ENVIANDO.
    // La próxima ejecución no lo reenvía sin reconciliación manual.
    await store.confirmar(evento.clave,respuesta.messageId);
    resumen.aceptados++;
  }
  return resumen;
}
export async function ejecutarRevision({store,email,consultar,desde,hasta,modo="produccion"}) {
  timestamp(desde); timestamp(hasta);
  if (modo === "prueba") {
    const estadoPrueba = await store.estado(TEST_ID);
    if (estadoPrueba && estadoPrueba !== "PENDIENTE") return {prueba:"ya registrada",estado:estadoPrueba};
    await consultar(desde,hasta,1);
    await store.encolarPrueba({clave:TEST_ID,fecha:hasta});
    return {prueba:true,...await procesarAvisos(store,email,[{clave:TEST_ID,fecha:hasta}],true)};
  }
  if (modo !== "produccion") throw Error("Modo ALTA-01 inválido");
  const marca = await store.marca() || desde;
  if (Date.parse(marca) < Date.parse(hasta)) {
    // Solapar 5 minutos para cubrir solicitudes concurrentes cerca del corte; la clave evita duplicados.
    const inicio = new Date(Math.max(Date.parse(desde), Date.parse(marca)-300000)).toISOString();
    const eventos = await consultar(inicio,hasta);
    // Cola y marca avanzan juntas. Si la consulta falla no perdemos el intervalo.
    await store.encolarYAvanzar(eventos,hasta);
  }
  const avisos = await store.pendientes(MAX_ENVIOS);
  const resultado = await procesarAvisos(store,email,avisos);
  return {...resultado,...await store.resumen()};
}
