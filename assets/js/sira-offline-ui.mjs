import {initializeApp,getApps,getApp} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";
import {gestorSesionPortal,CLAVE_PERSONAL} from "./sesion-portal.mjs?v=1";
import * as local from "./sira-offline-core.mjs?v=1";
const app=getApps().length?getApp():initializeApp({
  apiKey:"AIzaSyAARktrOpu-Rz683q4RxTK2h1nmkUaUbuA",
  authDomain:"portal-institucional-eet-fa5c7.firebaseapp.com",
  projectId:"portal-institucional-eet-fa5c7",
  storageBucket:"portal-institucional-eet-fa5c7.firebasestorage.app",
  messagingSenderId:"658183549494",appId:"1:658183549494:web:84fe7da91b1ea8990f1e97"
});
const auth=getAuth(app), $=id=>document.getElementById(id);
let lease, items=[], item, user, timer, guardando=false, editando=false, generacion=0, resolverConfirmacion=null;
const revision=new URLSearchParams(location.search).has("review");
function vigente(){return local.sesionHabilitada(lease,auth.currentUser,gestorSesionPortal.consultar(auth.currentUser));}
function bloquear(mensaje){++generacion;cerrarConfirmacion(false);clearInterval(timer);$("contenido").hidden=true;$("nomina").replaceChildren();$("clases").replaceChildren();items=[];item=null;lease=null;$("estado").textContent=mensaje;}
// Confirmación institucional local, disponible incluso con el dispositivo sin red.
function cerrarConfirmacion(aceptada){
 const resolver=resolverConfirmacion;
 if(!resolver)return;
 resolverConfirmacion=null;
 const dialogo=$("confirmacionSira");
 if(dialogo.open)dialogo.close();
 resolver(aceptada);
}
function confirmarLocal({titulo,texto,accion,riesgo=false}){
 const dialogo=$("confirmacionSira");
 if(resolverConfirmacion)return Promise.resolve(false);
 if(typeof dialogo?.showModal!=="function"){
  $("avisoClase").textContent="No se pudo abrir la confirmación institucional. Actualizá la aplicación.";
  return Promise.resolve(false);
 }
 $("tituloConfirmacionSira").textContent=titulo;
 $("textoConfirmacionSira").textContent=texto;
 $("aceptarConfirmacionSira").textContent=accion;
 dialogo.dataset.riesgo=riesgo?"si":"no";
 return new Promise(resolve=>{
  resolverConfirmacion=resolve;
  try{dialogo.showModal();}
  catch{resolverConfirmacion=null;resolve(false);$("avisoClase").textContent="No se pudo abrir la confirmación. Reintentá.";}
 });
}
$("cancelarConfirmacionSira").addEventListener("click",()=>cerrarConfirmacion(false));
$("aceptarConfirmacionSira").addEventListener("click",()=>cerrarConfirmacion(true));
$("confirmacionSira").addEventListener("cancel",e=>{e.preventDefault();cerrarConfirmacion(false);});
function estado(){ $("estado").textContent=navigator.onLine===false?"Sin conexión · Registro local":"Conexión disponible · Volvé al portal para verificar y sincronizar."; }
function crear(tag,text){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;}
async function mostrarLista(){
 if(!vigente()){bloquear("Sesión no disponible o vencida. Volvé a conectarte e ingresá con tu cuenta institucional.");return;}
 const generacionLista=generacion, uid=user.uid;
 const datos=await local.listarClases(uid);
 if(generacionLista!==generacion||auth.currentUser?.uid!==uid)return;
 if(!vigente())return bloquear("La sesión finalizó.");
 items=datos.filter(x=>x.uid===uid&&(x.pendiente||(x.fecha===lease.fecha&&x.inicio===lease.inicio&&x.modo===lease.modo)));
 const anteriores=$("clases").value;$("clases").replaceChildren(new Option("Seleccionar clase",""));
 for(const x of items){const d=x.datos;$("clases").add(new Option([x.fecha,d.cursoNombre||d.cursoId,d.espacioCurricular,d.grupoTaller,d.horaInicio,x.pendiente?"· Pendiente":""].filter(Boolean).join(" · "),x.key));}
 $("resumen").textContent=items.filter(x=>x.pendiente).length+" pendiente(s) · "+items.filter(x=>!x.pendiente).length+" preparada(s).";
 $("contenido").hidden=false;$("clases").value=anteriores;render();
}
function render(){
 editando=false;
 item=items.find(x=>x.key===$("clases").value);$("detalle").hidden=!item;$("nomina").replaceChildren();if(!item)return;
 const d=item.pendiente?.datos||item.datos;
 $("tituloClase").textContent=[d.fecha,d.cursoNombre||d.cursoId,d.espacioCurricular,d.grupoTaller,d.horaInicio].filter(Boolean).join(" · ");
 $("avisoClase").textContent=item.error|| (item.pendiente?"Guardada localmente. Esperando confirmación del servidor.":"Nómina preparada previamente. Verificá los estudiantes antes de guardar.");
 $("guardar").hidden=!!item.pendiente;$("descartar").hidden=!item.pendiente||(navigator.onLine!==false&&!item.error);
 $("lluvia").checked=item.borrador?.modo??d.modoLluvia;$("lluvia").disabled=!!item.pendiente;
 d.registros.forEach((r,i)=>{
  const cambio=item.borrador?.cambios?.[i]||r, fila=crear("div");fila.className="fila";fila.append(crear("strong",r.alumnoNombre));
  const select=crear("select");select.id="estado-"+i;select.setAttribute("aria-label","Asistencia de "+r.alumnoNombre);
  for(const [v,t] of [["PRESENTE","P"],["AUSENTE","A"],["TARDE","T"]])select.add(new Option(t,v));
  select.value=cambio.estado;select.disabled=!!item.pendiente;
  const input=crear("input");input.id="obs-"+i;input.placeholder="Observación";input.setAttribute("aria-label","Observación de "+r.alumnoNombre);input.value=cambio.observacion||"";input.disabled=!!item.pendiente;
  fila.append(select,input);$("nomina").append(fila);
 });
}
$("clases").addEventListener("change",async()=>{
 if(guardando||resolverConfirmacion){$("clases").value=item?.key||"";return;}
 if(editando){
  const seleccionado=item, destino=$("clases").value, g=generacion, uid=user?.uid;
  $("clases").value=seleccionado?.key||"";
  const aceptada=await confirmarLocal({titulo:"Cambiar de clase",texto:"Hay cambios sin guardar como asistencia. ¿Querés cambiar de clase?",accion:"Cambiar clase"});
  if(!aceptada||g!==generacion||auth.currentUser?.uid!==uid||!vigente()||item!==seleccionado)return;
  $("clases").value=destino;
 }
 render();
});
$("detalle").addEventListener("input",()=>{
 if(!item||item.pendiente||!vigente())return;
 editando=true;
 const seleccionado=item;
 const cambios=item.datos.registros.map((_,i)=>({estado:$("estado-"+i).value,observacion:$("obs-"+i).value}));
 const modo=$("lluvia").checked;
 local.mutarClase(item.key,x=>local.mismaPreparacion(x,seleccionado)&&!x.pendiente?{...x,borrador:{cambios,modo}}:x)
 .catch(()=>{$("avisoClase").textContent="No se pudo conservar el borrador. Verificá el guardado antes de cerrar.";});
});
window.addEventListener("beforeunload",e=>{if(editando||guardando){e.preventDefault();e.returnValue="";}});
$("actualizar").addEventListener("click",()=>{if(!guardando&&!resolverConfirmacion)mostrarLista().catch(()=>bloquear("No se pudo leer el almacenamiento local."));});
$("guardar").addEventListener("click",async()=>{
 if(guardando||resolverConfirmacion||!item||!vigente())return;
 guardando=true;$("guardar").disabled=true;$("clases").disabled=true;$("actualizar").disabled=true;
 const seleccionado=item, g=generacion, uid=user.uid;
 try{
  const modo=$("lluvia").checked, cambios=item.datos.registros.map((_,i)=>({estado:$("estado-"+i).value,observacion:$("obs-"+i).value}));
  const registros=local.editarRegistros(item.datos.registros,cambios,modo);
  const k=seleccionado.key;
  await local.mutarClase(k,x=>{if(g!==generacion||auth.currentUser?.uid!==uid||!vigente()||!local.mismaPreparacion(x,seleccionado))throw Error("La preparación cambió.");return local.nuevaOperacion(x,registros,modo);});
  if(g!==generacion||auth.currentUser?.uid!==uid)return;
  await mostrarLista();$("avisoClase").textContent="Asistencia guardada localmente. Pendiente de sincronización.";
  if(navigator.onLine!==false)location.replace($("volver").href);
 }catch{$("avisoClase").textContent="No se pudo confirmar el guardado local. No cierres sin verificar la lista.";}
 finally{guardando=false;$("guardar").disabled=false;$("clases").disabled=false;$("actualizar").disabled=false;}
});
$("descartar").addEventListener("click",async()=>{
 if(guardando||resolverConfirmacion||!item?.pendiente||!vigente()||(navigator.onLine!==false&&!item.error))return;
 const seleccionado=item, {key,pendiente}=item, g=generacion, uid=user.uid;
 const aceptada=await confirmarLocal({titulo:"Descartar asistencia pendiente",texto:"Esta acción elimina definitivamente el registro local. Solo hacelo si verificaste el registro oficial o Soporte te lo indicó.",accion:"Descartar",riesgo:true});
 if(!aceptada||g!==generacion||auth.currentUser?.uid!==uid||!vigente()||item!==seleccionado||(navigator.onLine!==false&&!item.error))return;
 guardando=true;$("descartar").disabled=true;$("clases").disabled=true;$("actualizar").disabled=true;
 try{
  await local.mutarClase(key,x=>{
   if(g!==generacion||auth.currentUser?.uid!==uid||!vigente()||(navigator.onLine!==false&&!x?.error))throw Error("La sesión o el registro cambió.");
   return x?.pendiente?.id===pendiente.id?null:x;
  });
  if(g===generacion&&auth.currentUser?.uid===uid)await mostrarLista();
 }
 catch{if(g===generacion)$("avisoClase").textContent="No se pudo descartar.";}
 finally{guardando=false;$("descartar").disabled=false;$("clases").disabled=false;$("actualizar").disabled=false;}
});
onAuthStateChanged(auth,async u=>{
 bloquear("Verificando sesión local.");
 const g=generacion;
 try{
  if(!u)return bloquear("No hay sesión iniciada. Conectate e ingresá con tu cuenta institucional.");
  const autorizacion=await local.leerSesion(u.uid);
  if(g!==generacion||auth.currentUser?.uid!==u.uid)return;
  user=u;lease=autorizacion;
  if(!vigente())return bloquear("Sesión no disponible o vencida. Conectate e ingresá nuevamente.");
  estado();await mostrarLista();
  if(g!==generacion||auth.currentUser?.uid!==u.uid)return;
  if(!revision&&navigator.onLine!==false&&items.some(x=>x.pendiente&&!x.error)&&!items.some(x=>x.borrador)){location.replace($("volver").href);return;}
  clearInterval(timer);timer=setInterval(()=>{if(!vigente())bloquear("La sesión finalizó. Los registros pendientes se conservan.");},1000);
 }catch{if(g===generacion)bloquear("No se pudo verificar el almacenamiento local. Conectate para continuar.");}
});
window.addEventListener("storage",e=>{if(e.key===CLAVE_PERSONAL||e.key===null){if(!vigente())bloquear("La sesión cambió.");}});
window.addEventListener("online",()=>{
 estado();
 if(!editando&&!guardando&&!resolverConfirmacion&&vigente()&&items.some(x=>x.pendiente))location.replace($("volver").href);
 else $("descartar").hidden=true;
});
window.addEventListener("offline",estado);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!vigente())bloquear("La sesión finalizó.");});
for(const nombre of ["pointerdown","keydown","input"])window.addEventListener(nombre,e=>{if(e.isTrusted&&vigente())gestorSesionPortal.actividad(auth.currentUser);},{passive:true});
