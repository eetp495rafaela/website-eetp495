"use strict";
import {getAuth,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";
const BACKEND = "https://script.google.com/macros/s/AKfycbyDA4pgwbuu9VrXrK9ZdrF7sOcNXR4nZdr2Xqa5py_KUw_SaVBfPzsdsp7htj6mQRrX/exec";
let DEP=[],ELIGIBLE=[],eligibleAt=0,db=null,role="",busy=false,needsRefresh=false,started=false;
const portalLabels={SOPORTE:"Portal Soporte",DOCENTE:"Portal Docente",DOCENTE_APOYO:"Portal Docente de Apoyo",DIRECCION:"Portal Gestión",SECRETARIA:"Portal Gestión",PRECEPTORIA:"Portal Gestión",ASISTENTE_ADMINISTRATIVO:"Portal Gestión"};
const portalPaths={SOPORTE:"admin",DOCENTE:"docentes",DOCENTE_APOYO:"docentes-apoyo",DIRECCION:"gestion",SECRETARIA:"gestion",PRECEPTORIA:"gestion",ASISTENTE_ADMINISTRATIVO:"gestion"};

const TECH=["Marca / modelo","Gabinete","Motherboard","Monitor","Disco rígido","Memoria RAM","Microprocesador","Tipo de sistema","Sistema operativo","Teclado","Mouse","Parlantes"];
const DEFAULT_STATES=["Excelente","Muy Bueno","Bueno","Regular","Malo","No Corresponde","Sin especificar"];
let STATES=[...DEFAULT_STATES];
const today=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/Argentina/Buenos_Aires",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()), month=()=>today().slice(0,7);
const nameDep=d=>DEP.find(x=>x[0]===d)?.[1]||d, code=b=>b.dep+" - "+String(b.n).padStart(4,"0");
const roleName=r=>ELIGIBLE.find(x=>x.id===r)?.name||DEP.flatMap(([d])=>responsibles(d)).find(x=>x.id===r)?.name||r;
const esc=v=>String(v??"").replace(/[&<>"']/g,k=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[k]));
const fmt=v=>v?String(v).slice(0,10).split("-").reverse().join("/"):"—";
const fmtMonth=v=>v?v.split("-").reverse().join("/"):"—";
const normalized=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
let tab="inventory",filters={q:"",dep:"",condition:"",status:"Activo"},page=1,ownerFilter="";const PAGE=10;
const THEME_KEY="eetp495-public-theme";
let theme="light";try{theme=(localStorage.getItem(THEME_KEY))==="dark"?"dark":"light"}catch{}
let focusBefore=null,toastTimer;const $=id=>document.getElementById(id);
function notify(message,bad=false){const t=$("toast");t.textContent=message;t.className="toast"+(bad?" error-toast":"");t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3600)}
function setTheme(){document.documentElement.dataset.theme=theme;document.documentElement.dataset.publicTheme=theme;let dark=theme==="dark";$("themeBtn").setAttribute("aria-pressed",String(dark));$("themeBtn").setAttribute("aria-label",dark?"Cambiar a modo claro":"Cambiar a modo oscuro");$("themeBtn").title=dark?"Modo claro":"Modo oscuro";try{localStorage.setItem(THEME_KEY,theme)}catch{}}

const isSupport=()=>db?.access?.support===true,canEdit=d=>isSupport()||db?.access?.deps?.includes(d)===true,canAny=()=>isSupport()||!!db?.access?.deps?.length;
function responsibles(dep){const list=db?.ownerLists?.[dep];return Array.isArray(list)?list:db?.owners?.[dep]?[db.owners[dep]]:[]}
function responsible(dep){return responsibles(dep)[0]?.id||""}
function setSheetLink(){const link=$("sheetLink"),url=isSupport()?db.sheetUrl:"";if(/^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]+(?:\/|$)/.test(url||"")){link.href=url;link.hidden=false;}else{link.removeAttribute?.("href");link.hidden=true;}}
function setData(data){
 if(!data||!Array.isArray(data.bienes)||!Array.isArray(data.dep)||!Array.isArray(data.traslados)||!data.access||!Number.isInteger(data.revision))throw Error("La respuesta del inventario no es válida.");
 db=data;DEP=data.dep;role=data.role;STATES=Array.isArray(data.catalog?.conservacion)?data.catalog.conservacion:[...DEFAULT_STATES];
 setSheetLink();
 if(filters.dep&&!DEP.some(([code])=>code===filters.dep))filters.dep="";if(filters.condition&&!STATES.includes(filters.condition))filters.condition="";
}
async function api(action,payload={},op,revision){
 const profile=window.portalUsuario,user=getAuth().currentUser;
 if(!profile||!user||document.body.hasAttribute("data-sesion-bloqueada")||!portalLabels[profile.rol])throw Error("La sesión institucional no está disponible.");
 if(!BACKEND.startsWith("https://script.google.com/"))throw Error("El servicio de inventario aún no fue habilitado.");
 const [idToken,appCheckToken]=await Promise.all([user.getIdToken(),window.obtenerTokenAppCheckPortal()]);
 const resp=await fetch(BACKEND,{method:"POST",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:JSON.stringify({action,role:profile.rol,idToken,appCheckToken,payload,op,revision}),cache:"no-store",credentials:"omit",redirect:"follow"});
 if(!resp.ok)throw Error("No se pudo conectar al inventario.");
 const result=await resp.json();
 if(getAuth().currentUser?.uid!==user.uid||window.portalUsuario?.rol!==profile.rol||document.body.hasAttribute("data-sesion-bloqueada"))throw Error("La sesión institucional cambió. Volvé a ingresar.");
 if(!result.ok)throw Error(result.error||"No se pudo completar la operación.");
 return result;
}
function setBusy(value){
 busy=value;$("refreshBtn").disabled=value;
 for(const el of $("overlay").querySelectorAll("button,input,select,textarea")){if(value){if(!el.disabled){el.disabled=true;el.dataset.invDisabled="1"}}else if(el.dataset.invDisabled){el.disabled=false;delete el.dataset.invDisabled}}
 $("content").setAttribute("aria-busy",String(value));
}
async function refresh(){
 if(busy)return;setBusy(true);$("loadStatus").textContent="Consultando inventario…";
 try{const res=await api("listar");setData(res.data);needsRefresh=false;render();$("loadStatus").textContent=db.name+" · Inventario actualizado";}
 catch(e){db=null;DEP=[];setSheetLink();$("tabs").innerHTML="";$("content").innerHTML='<section class="panel"><p class="error" role="alert">'+esc(e.message)+'</p><p>Verificá la conexión e intentá actualizar el inventario.</p></section>';$("scopeText").textContent="Inventario no disponible";$("loadStatus").textContent="Consulta no disponible";}
 finally{setBusy(false)}
}
async function mutate(action,payload,message,after){
 if(busy)return;
 if(needsRefresh)return formError("Actualizá el inventario antes de volver a realizar cambios.");
 setBusy(true);
 try{const res=await api(action,payload,crypto.randomUUID(),db.revision);setData(res.data);if(after)after();setBusy(false);closeModal();render();notify(message);$("loadStatus").textContent=db.name+" · Inventario actualizado";}
 catch(e){needsRefresh=true;formError(e.message+" Cerrá este formulario y actualizá el inventario antes de intentar otra vez.");}
 finally{setBusy(false)}
}

const pending=b=>db.traslados.find(t=>t.origin===b.id&&t.status==="Pendiente"), getB=id=>db.bienes.find(b=>b.id===id);
function nextNumber(dep){return Math.max(0,...db.bienes.filter(x=>x.dep===dep).map(x=>x.n))+1}
function opt(v,l,selected){return '<option value="'+esc(v)+'"'+(v===selected?' selected':'')+'>'+esc(l)+'</option>'}
const sortedDeps=deps=>[...deps].sort(([,a],[,b])=>a.localeCompare(b,"es",{numeric:true,sensitivity:"base"}));
function selectDeps(selected,allowed=DEP,blank="Todas las dependencias"){return (blank===null?"":opt("",blank,selected))+allowed.map(([id,label])=>opt(id,label,selected)).join("")}
function badge(status){const c={"Activo":"good","Trasladado":"blue","Baja":"bad","Pendiente":"warn","Aceptado":"good","Rechazado":"bad","Cancelado":"muted","Excelente":"good","Muy Bueno":"good","Bueno":"blue","Regular":"warn","Malo":"bad","No Corresponde":"muted"}[status]||"muted";return '<span class="badge '+c+'">'+esc(status)+'</span>'}
function btn(label,action,id="",cls=""){return '<button type="button" class="btn '+cls+'" data-act="'+esc(action)+'" data-id="'+esc(id)+'">'+esc(label)+'</button>'}
function refreshNav(){
 $("portalName").textContent=portalLabels[role]||"Portal Institucional";
 $("backPortal").href="../"+(portalPaths[role]||"login.html")+"/";

 $("scopeText").textContent=isSupport()?"Acceso total a todas las dependencias":canAny()?"Edición: "+(db.access.deps||[]).map(nameDep).join(", ")+" · Consulta global":"Consulta global · Solo lectura · Traslados por correo a Soporte";
 let tabs=[["inventory","Inventario"],["transfers","Traslados"+(db.traslados.some(t=>t.status==="Pendiente")?" ("+db.traslados.filter(t=>t.status==="Pendiente").length+")":"")],...(isSupport()?[["permissions","Permisos"],["catalogs","Catálogos"]]:[])];
 if(!tabs.some(t=>t[0]===tab))tab="inventory";
 $("tabs").innerHTML=tabs.map(([id,label])=>'<button class="tab '+(id===tab?"active":"")+'" data-act="tab" data-id="'+id+'" type="button">'+esc(label)+'</button>').join("");
}
function render(){refreshNav(); if(tab==="inventory")renderInventory(); else if(tab==="transfers")renderTransfers();else if(tab==="permissions")renderPermissions();else renderCatalogs()}
function inventoryRows(){return db.bienes.filter(b=>(!filters.dep||b.dep===filters.dep)&&(!filters.condition||b.condition===filters.condition)&&(!filters.status||b.state===filters.status)&&(!filters.q||normalized([code(b),b.desc,nameDep(b.dep),b.observations,b.procedencia,...Object.values(b.spec)].join(" ")).includes(normalized(filters.q)))).sort((a,b)=>nameDep(a.dep).localeCompare(nameDep(b.dep),"es",{numeric:true})||a.n-b.n)}
function renderInventory(){
 const active=db.bienes.filter(b=>b.state==="Activo").length,transferred=db.bienes.filter(b=>b.state==="Trasladado").length,closed=db.bienes.filter(b=>b.state==="Baja").length,requests=db.traslados.filter(t=>t.status==="Pendiente").length;
 $("content").innerHTML='<div class="stats">'+[[active,"Bienes activos","Inventario vigente","▪"],[requests,"Traslados pendientes","A la espera de recepción","↔"],[transferred,"Registros trasladados","Historial conservado","✓"],[closed,"Bajas definitivas","Historial conservado","−"]].map(([v,l,n,i])=>'<div class="stat"><div class="stat-label">'+l+'<span class="stat-icon">'+i+'</span></div><strong>'+v+'</strong><small>'+n+'</small></div>').join("")+'</div><section class="panel"><div class="toolbar"><div><h3>Bienes registrados</h3><p class="subtle">Consulta por dependencia, código o descripción.</p></div><div class="buttons">'+(canAny()?btn("+ Alta de bien","new","","primary"):"")+btn("Exportar CSV","export")+btn("Exportar PDF","export-pdf")+'</div></div><div class="filters"><div class="field"><label for="q">Buscar</label><input id="q" value="'+esc(filters.q)+'" placeholder="Número, descripción, marca…"></div><div class="field"><label for="dep">Dependencia</label><select id="dep">'+selectDeps(filters.dep,sortedDeps(DEP))+'</select></div><div class="field"><label for="condition">Conservación</label><select id="condition">'+opt("","Todos",filters.condition)+STATES.map(s=>opt(s,s,filters.condition)).join("")+'</select></div><div class="field"><label for="status">Situación</label><select id="status">'+["Activo","Trasladado","Baja",""].map(s=>opt(s,s||"Todas",filters.status)).join("")+'</select></div></div><div id="tableResult"></div></section>';
 for(const k of ["dep","condition","status"])$(k).addEventListener("change",e=>{filters[k]=e.target.value;page=1;renderTable()});
 $("q").addEventListener("input",e=>{filters.q=e.target.value;page=1;renderTable()});renderTable();
}
function renderTable(){
 const rows=inventoryRows(),pages=Math.max(1,Math.ceil(rows.length/PAGE));page=Math.min(page,pages);
 const data=rows.slice((page-1)*PAGE,page*PAGE);
 $("tableResult").innerHTML=(data.length?'<div class="table-wrap"><table class="table"><thead><tr><th>Número de pieza</th><th>Descripción</th><th>Ubicación</th><th>Conservación</th><th>Situación</th><th>Etiq.</th><th>Acciones</th></tr></thead><tbody>'+data.map(b=>'<tr><td data-label="Número de pieza"><span class="code">'+esc(code(b))+'</span></td><td data-label="Descripción"><span class="desc">'+esc(b.desc)+'</span><span class="secondary">'+esc((b.observations||"").slice(0,84))+(b.observations.length>84?"…":"")+'</span></td><td data-label="Ubicación">'+esc(nameDep(b.dep))+'</td><td data-label="Conservación">'+badge(b.condition)+'</td><td data-label="Situación">'+badge(b.state)+(pending(b)?'<span class="secondary">Traslado pendiente</span>':"")+'</td><td data-label="Etiquetado">'+(b.verified?'<span class="badge good">✓ Sí</span>':'<span class="badge muted">No</span>')+'</td><td data-label="Acciones"><div class="row-actions">'+btn("Ver","view",b.id,"small")+(canEdit(b.dep)&&b.state==="Activo"&&!pending(b)?btn("Editar","edit",b.id,"small")+btn("Trasladar","transfer",b.id,"small"): "")+'</div></td></tr>').join("")+'</tbody></table></div>':'<div class="empty">No se encontraron registros para los filtros seleccionados.</div>')+'<div class="foot"><span>'+rows.length+' registro'+(rows.length===1?"":"s")+' · Página '+page+' de '+pages+'</span><div class="buttons">'+(pages>1?'<button class="btn small" data-act="prev" '+(page===1?"disabled":"")+'>Anterior</button><button class="btn small" data-act="next" '+(page===pages?"disabled":"")+'>Siguiente</button>':"")+'</div></div>';
}
function renderTransfers(){
 const items=[...db.traslados].sort((a,b)=>b.created.localeCompare(a.created));
 $("content").innerHTML='<section class="panel"><div class="toolbar"><div><h3>Solicitudes de traslado</h3><p class="subtle">El registro de origen se conserva. El nuevo número se asigna al aceptar.</p></div></div>'+(items.length?items.map(t=>{let b=getB(t.origin),dest=getB(t.destination);return '<div class="transfer-card"><div><div class="buttons">'+badge(t.status)+'<strong>'+esc(b?.desc||"Bien")+'</strong></div><div class="route"><span><span class="code">'+esc(b?code(b):"")+'</span> · '+esc(nameDep(t.from))+'</span><span class="arrow">→</span><span><strong>'+esc(nameDep(t.to))+'</strong>'+(dest?' · <span class="code">'+esc(code(dest))+'</span>':"")+'</span></div><p class="subtle">'+esc(t.reason)+' · Solicitado por '+esc(roleName(t.by))+' · '+fmt(t.created)+'</p>'+(t.completed?'<p class="subtle">Resuelto por '+esc(roleName(t.completedBy))+' · '+fmt(t.completed)+'</p>':"")+'</div><div class="buttons">'+(t.status==="Pendiente"&&canEdit(t.to)?btn("Aceptar","accept",t.id,"green")+btn("Rechazar","reject",t.id,"danger"):"")+(t.status==="Pendiente"&&canEdit(t.from)?btn("Cancelar solicitud","cancel-transfer",t.id,"small"):"")+(b?btn("Ver origen","view",b.id,"small"):"")+(dest?btn("Ver destino","view",dest.id,"small"):"")+'</div></div>'}).join(""):'<div class="empty">No hay solicitudes de traslado. Seleccioná un bien activo para iniciar una.</div>')+'</section>';
}
function renderPermissions(){
 if(!isSupport())return;
 $("content").innerHTML='<section class="panel"><div class="toolbar"><div><h3>Responsable de inventario por dependencia</h3><p class="subtle">Cada dependencia puede tener uno o varios responsables. Una misma persona puede tener varias dependencias.</p></div></div><div class="field" style="max-width:420px;margin-bottom:14px"><label for="ownerFilter">Buscar dependencia o responsable</label><input id="ownerFilter" value="'+esc(ownerFilter)+'" placeholder="Ej. AIC, Informática, Ana López"></div><div id="ownersResult"></div><div class="notice" style="margin:14px 0 0">Soporte mantiene acceso total. El personal sin designación puede consultar los bienes y exportar PDF; para solicitar un traslado sin permiso debe escribir a Soporte.</div></section>';
 $("ownerFilter").addEventListener("input",e=>{ownerFilter=e.target.value;renderOwners()});renderOwners();
}
function renderOwners(){
 let rows=DEP.filter(([dep,label])=>normalized([dep,label,...responsibles(dep).flatMap(o=>[roleName(o.id),o.id])].join(" ")).includes(normalized(ownerFilter)));
 $("ownersResult").innerHTML=rows.length?'<div class="table-wrap"><table class="table"><thead><tr><th>Dependencia</th><th>Responsables asignados</th><th>Acciones</th></tr></thead><tbody>'+rows.map(([d,n])=>{let owners=responsibles(d);return '<tr><td data-label="Dependencia"><strong>'+esc(n)+'</strong><span class="secondary">'+esc(d)+'</span></td><td data-label="Responsables">'+(owners.length?'<div class="cataloglist">'+owners.map(o=>'<span class="badge blue">'+esc(roleName(o.id))+'</span>').join("")+'</div>':'<span class="badge muted">Sin responsable</span>')+'</td><td>'+btn(owners.length?"Cambiar responsables":"Asignar responsables","permission",d,"small")+'</td></tr>'}).join("")+'</tbody></table></div>':'<div class="empty">No se encontraron dependencias.</div>';
}
const CATALOGS=[["descripcion","Descripciones","descripción"],["procedencia","Procedencias","procedencia"],["dependencia","Dependencias","dependencia"],["conservacion","Estados de conservación","estado de conservación"]];
const catalogOptions=key=>key==="dependencia"?DEP:key==="conservacion"?STATES:db.catalog[key];
const catalogKey=value=>normalized(value).trim().replace(/\s+/g," ");
function catalogRows(key){
 return catalogOptions(key).map(x=>Array.isArray(x)?{id:x[0],name:x[1]}:{id:x,name:x});
}
function renderCatalogs(){
 if(!isSupport())return;
 $("content").innerHTML='<div class="columns catalog-grid">'+CATALOGS.map(([key,title])=>'<section class="panel catalog-panel"><div class="toolbar"><h3>'+title+'</h3>'+btn("+ Agregar","catalog",key,"small primary")+'</div><div class="catalog-items">'+catalogRows(key).map(row=>'<div class="catalog-row"><span class="catalog-name">'+esc(row.name)+(key==="dependencia"?' <span class="subtle">· '+esc(row.id)+'</span>':'')+'</span><div class="catalog-actions">'+btn("Editar","catalog-edit",JSON.stringify([key,row.id]),"small")+btn("Eliminar","catalog-delete",JSON.stringify([key,row.id]),"small")+'</div></div>').join("")+'</div></section>').join("")+'</div>';
}
function openModal(title,body,footer){focusBefore=document.activeElement;$("modalTitle").textContent=title;$("modalBody").innerHTML=body;$("modalFooter").innerHTML=footer;$("overlay").hidden=false;document.body.style.overflow="hidden";$("overlay").querySelector(".modal").focus()}
function closeModal(){if(busy||$("overlay").hidden)return;$("overlay").hidden=true;document.body.style.overflow="";if(focusBefore?.isConnected)focusBefore.focus()}
function field(label,name,val="",type="text",full=false,required=false){return '<div class="field '+(full?"full":"")+'"><label for="f_'+name+'">'+esc(label)+'</label><input id="f_'+name+'" name="'+name+'" type="'+type+'" value="'+esc(val)+'" '+(required?"required":"")+'></div>'}
function dropdown(label,name,options,selected,blank="Seleccionar",required=false){return '<div class="field"><label for="f_'+name+'">'+esc(label)+'</label><select id="f_'+name+'" name="'+name+'" '+(required?"required":"")+'>'+(blank===null?"":opt("",blank,selected))+options.map(x=>Array.isArray(x)?opt(x[0],x[1],selected):opt(x,x,selected)).join("")+'</select></div>'}
function isPC(desc){return /pc de escritorio|notebook|netbook|computadora/i.test(desc)}
function showForm(id){
 let b=id?getB(id):null;if(b&&(!canEdit(b.dep)||b.state!=="Activo"||pending(b)))return notify("No tenés permiso para editar este bien.",true);if(!b&&!canAny())return notify("Acceso de solo lectura.",true);
 const bulk=!b&&db.altaMultiple===true;
 let allowed=DEP.filter(([d])=>canEdit(d)),def=b?.dep||(filters.dep&&canEdit(filters.dep)?filters.dep:allowed[0]?.[0]);let descOptions=[...new Set([...db.catalog.descripcion,...(b?[b.desc]:[])])].sort((a,b)=>a.localeCompare(b,"es"));let procOptions=[...new Set([...db.catalog.procedencia,...(b?.procedencia?[b.procedencia]:[])])].sort();
 openModal(b?"Editar "+code(b):"Alta de bien",'<form id="assetForm"><div class="form-grid">'+(b?'<div class="field"><label>Número de pieza</label><input value="'+esc(code(b))+'" readonly></div>':dropdown("Dependencia","dep",sortedDeps(allowed),def,null,true))+(bulk?dropdown("Cantidad","cantidad",Array.from({length:10},(_,i)=>String(i+1)),"1",null,true):"")+(!b?'<div class="field"><label for="nextCode">Número(s) de pieza (automático)</label><input id="nextCode" readonly></div>':field("Ubicación","fixed",nameDep(def)))+dropdown("Descripción","desc",descOptions,b?.desc||"","Seleccionar",true)+dropdown("Estado de conservación","condition",STATES,b?.condition||"","Seleccionar",true)+field("Fecha de alta","alta",b?b.alta:month(),"month")+dropdown("Procedencia","procedencia",procOptions,b?.procedencia||"","Sin especificar")+field("Libro oficial · Tomo","tomo",b?.tomo||"")+field("Libro oficial · Folio","folio",b?.folio||"")+'<div class="full" id="tech-fields"></div><div class="field full"><label for="f_observations">Observaciones / aclaraciones</label><textarea id="f_observations" name="observations">'+esc(b?.observations||"")+'</textarea></div><label class="checkrow full"><input type="checkbox" name="verified" '+(b?.verified?"checked":"")+'> Verificado y etiquetado</label><div id="formError" class="error full" role="alert"></div></div></form>',btn("Cancelar","close")+ '<button class="btn primary" type="submit" id="assetSubmit" form="assetForm">'+(b?"Guardar cambios":"Registrar bien")+'</button>');
 if(b)$("f_fixed").readOnly=true;
 let draft={...(b?.spec||{})}, capture=()=>{TECH.forEach((k,i)=>{let f=$("tech_"+i);if(f)draft[k]=f.value})};
 function dynamic(){capture();let desc=$("f_desc").value;$("tech-fields").innerHTML=(isPC(desc)||Object.values(draft).some(Boolean))?'<div class="form-grid"><div class="form-section">Características técnicas</div>'+TECH.map((k,i)=>'<div class="field"><label for="tech_'+i+'">'+esc(k)+'</label><input id="tech_'+i+'" value="'+esc(draft[k]||"")+'"></div>').join("")+'</div>':''}
 function quantity(){return bulk?Number($("f_cantidad").value):1}
 function updateCode(){if(!b){const d=$("f_dep").value,n=nextNumber(d),count=quantity();$("nextCode").value=code({dep:d,n})+(count>1?" a "+String(n+count-1).padStart(4,"0"):"");$("assetSubmit").textContent=count>1?"Registrar "+count+" bienes":"Registrar bien";}}
 $("f_desc").addEventListener("change",dynamic);if(!b)$("f_dep").addEventListener("change",updateCode);if(bulk)$("f_cantidad").addEventListener("change",updateCode);dynamic();updateCode();
 $("assetForm").addEventListener("submit",e=>{e.preventDefault();let f=new FormData(e.currentTarget),dep=b?b.dep:f.get("dep");if(!canEdit(dep)||b&&(b.state!=="Activo"||pending(b)))return formError("No tenés permiso para esta operación.");let desc=f.get("desc"),condition=f.get("condition");if(!desc||!condition)return formError("Completá descripción y conservación.");capture();let values={desc,condition,alta:f.get("alta"),procedencia:f.get("procedencia"),tomo:f.get("tomo").trim(),folio:f.get("folio").trim(),observations:f.get("observations").trim(),verified:f.has("verified"),spec:Object.fromEntries(Object.entries(draft).filter(([,v])=>String(v).trim()))};
 const count=quantity();if(!Number.isInteger(count)||count<1||count>10)return formError("Seleccioná una cantidad entre 1 y 10.");
 mutate(b?"editar":count>1?"alta-multiple":"alta",b?{id:b.id,values}:count>1?{dep,values,cantidad:count}:{dep,values},b?"Cambios guardados.":count>1?count+" bienes registrados correctamente.":"Bien registrado correctamente.",()=>{if(!b){filters={q:"",dep,condition:"",status:"Activo"};page=1}});});
}
function formError(s){const el=$("formError");if(el)el.textContent=s;else if(!$("overlay").hidden){$("modalBody").insertAdjacentHTML("beforeend",'<p class="error" role="alert">'+esc(s)+'</p>')}else notify(s,true)}
function detailItem(label,value){return '<div><dt>'+esc(label)+'</dt><dd>'+esc(value||"—")+'</dd></div>'}
function showDetail(id){
 let b=getB(id);if(!b)return;let linked=db.bienes.filter(x=>x.assetId===b.assetId&&x.id!==b.id);let editing=canEdit(b.dep)&&b.state==="Activo"&&!pending(b);
 openModal(code(b)+' · '+b.desc,'<div class="buttons" style="margin-bottom:14px">'+badge(b.state)+badge(b.condition)+(pending(b)?badge("Pendiente"):"")+'</div><dl class="detail-grid">'+detailItem("Ubicación",nameDep(b.dep))+detailItem("Fecha de alta",(b.alta?fmtMonth(b.alta):b.altaOriginal||"—"))+detailItem("Procedencia",b.procedencia)+detailItem("Libro oficial",b.tomo||b.folio?"Tomo "+(b.tomo||"—")+" · Folio "+(b.folio||"—"):"—")+detailItem("Verificado y etiquetado",b.verified?"Sí":"No")+detailItem("Fecha de baja",(b.baja?fmt(b.baja):b.bajaOriginal||"—"))+Object.entries(b.spec).map(([k,v])=>detailItem(k,v)).join("")+'<div class="full"><dt>Observaciones / aclaraciones</dt><dd>'+esc(b.observations||"—")+'</dd></div></dl>'+(linked.length?'<h4>Registros vinculados</h4><div class="buttons">'+linked.map(x=>btn(code(x)+" · "+x.state,"view",x.id,"small")).join("")+'</div>':"")+'<h4>Historial</h4><div class="history">'+[...b.history].reverse().map(h=>'<p><strong>'+esc(fmt(h.at))+' · '+esc(roleName(h.by))+'</strong><br>'+esc(h.text)+'</p>').join("")+'</div>',btn("Cerrar","close")+(editing?btn("Registrar baja","retire",b.id,"danger")+btn("Trasladar","transfer",b.id)+btn("Editar","edit",b.id,"primary"):""));
 if(!canEdit(b.dep)&&b.state==="Activo")$("modalBody").insertAdjacentHTML("beforeend",'<div class="notice" style="margin:14px 0 0">Para solicitar el traslado de este bien, escribí por correo a <a href="mailto:soportetecnico.tec495@gmail.com">Soporte</a>.</div>');
}
function transferModal(id){
 let b=getB(id);if(!b||!canEdit(b.dep)||b.state!=="Activo"||pending(b))return notify("No está autorizado el traslado.",true);
 openModal("Trasladar "+code(b),'<div class="notice">Origen: '+esc(nameDep(b.dep))+' · '+esc(b.desc)+'. El registro original se conservará.</div><form id="transferForm"><div class="form-grid"><div class="field full"><label for="destination">Dependencia de destino</label><select id="destination" required>'+selectDeps("",DEP.filter(([d])=>d!==b.dep),"Seleccionar destino")+'</select></div><div class="field full"><label for="reason">Motivo / observaciones</label><textarea id="reason" required placeholder="Motivo del traslado"></textarea></div>'+(isSupport()?'<label class="checkrow full"><input id="direct" type="checkbox"> Confirmar recepción directamente como Soporte</label>':"")+'<div id="formError" class="error full"></div></div></form>',btn("Cancelar","close")+'<button class="btn primary" type="submit" form="transferForm">Registrar traslado</button>');
 $("transferForm").addEventListener("submit",e=>{e.preventDefault();let to=$("destination").value,reason=$("reason").value.trim();if(!DEP.some(([d])=>d===to)||to===b.dep||!reason||!canEdit(b.dep)||pending(b)||b.state!=="Activo")return formError("Verificá el destino, el motivo y la autorización.");let direct=!!(isSupport()&&$("direct")?.checked);mutate("solicitar",{id:b.id,to,reason,direct},direct?"Traslado completado.":"Solicitud registrada. Pendiente de aceptación.",()=>{tab="transfers"});});
}
function resolveTransfer(id,action){
 let t=db.traslados.find(x=>x.id===id);if(!t||t.status!=="Pendiente")return notify("La solicitud ya no está pendiente.",true);
 let allowed=action==="cancel-transfer"?canEdit(t.from):canEdit(t.to);if(!allowed)return notify("Acción no autorizada.",true);
 let label=action==="accept"?"Aceptar recepción":action==="reject"?"Rechazar traslado":"Cancelar solicitud";
 openModal(label,'<p>'+esc(getB(t.origin)?.desc||"Bien")+' · '+esc(nameDep(t.from))+' → '+esc(nameDep(t.to))+'</p><p class="subtle">'+(action==="accept"?"Se conservará el registro de origen y se generará "+esc(code({dep:t.to,n:nextNumber(t.to)}))+".":"El bien permanecerá activo en la dependencia de origen.")+'</p>',btn("Volver","close")+btn(label,"resolve",id+"|"+action,action==="accept"?"primary":"danger"));
}
function retireModal(id){
 let b=getB(id);if(!b||!canEdit(b.dep)||b.state!=="Activo"||pending(b))return notify("No está autorizada la baja.",true);
 openModal("Registrar baja · "+code(b),'<div class="notice">Esta acción conserva el registro y no reutiliza su número.</div><form id="retireForm"><div class="form-grid">'+field("Fecha de baja","date",today(),"date",true,true)+'<div class="field full"><label for="retireReason">Motivo de baja</label><textarea id="retireReason" required></textarea></div><div id="formError" class="error full"></div></div></form>',btn("Cancelar","close")+'<button class="btn danger" type="submit" form="retireForm">Confirmar baja</button>');
 $("retireForm").addEventListener("submit",e=>{e.preventDefault();let reason=$("retireReason").value.trim(),date=$("f_date").value;if(!reason||!date||!canEdit(b.dep)||b.state!=="Activo"||pending(b))return formError("Completá el motivo y verificá la autorización.");mutate("baja",{id:b.id,reason,date},"Baja conservada en el historial.");});
}
const ELIGIBLE_TTL=10*60*1000;
async function loadEligible(force=false){
 if(force||!eligibleAt||Date.now()-eligibleAt>=ELIGIBLE_TTL){
  const res=await api("docentes");ELIGIBLE=res.teachers||[];eligibleAt=Date.now();
 }
 return ELIGIBLE;
}
function ownerChoices(current,eligible){
 const map=new Map(eligible.map(r=>[r.id,r]));
 for(const r of current)if(!map.has(r.id))map.set(r.id,{...r,unavailable:true});
 return [...map.values()].sort((x,y)=>x.name.localeCompare(y.name,"es"));
}
const staffRoleLabels={SOPORTE:"Soporte",DOCENTE:"Docente",DOCENTE_APOYO:"Docente de Apoyo",DIRECCION:"Dirección",SECRETARIA:"Secretaría",PRECEPTORIA:"Preceptoría",ASISTENTE_ADMINISTRATIVO:"Asistente Administrativo"};
const staffRoles=r=>(r.roles||[]).map(role=>staffRoleLabels[role]||role).join(" · ");
function ownerChoiceHTML(choices,selected,query){
 const q=normalized(query);
 return choices.filter(r=>normalized(r.name+" "+r.id+" "+staffRoles(r)).includes(q)).map(r=>'<label class="owner-choice"><input type="checkbox" value="'+esc(r.id)+'"'+(selected.has(r.id)?' checked':'')+(r.unavailable&&!selected.has(r.id)?' disabled':'')+'><span><strong>'+esc(r.name)+'</strong><span class="secondary">'+esc(r.id)+(staffRoles(r)?" · "+esc(staffRoles(r)):"")+(r.unavailable?' · Designación anterior':'')+'</span></span></label>').join("")||'<div class="empty">No se encontraron responsables.</div>';
}
async function permissionModal(dep){
 if(!isSupport()||!DEP.some(([d])=>d===dep)||busy)return;
 if(!db.ownerLists)return notify("Actualizá el inventario antes de designar varios responsables.",true);
 const current=responsibles(dep),selected=new Set(current.map(r=>r.id));setBusy(true);
 try{
 await loadEligible();let choices=ownerChoices(current,ELIGIBLE);setBusy(false);
 openModal("Responsables de "+nameDep(dep),'<p class="subtle">Seleccioná las personas autorizadas del personal institucional activo. Cada persona seleccionada podrá editar esta dependencia; desmarcá para retirar el permiso.</p><form id="permForm"><div class="field"><label for="teacherFilter">Buscar responsable</label><input id="teacherFilter" placeholder="Nombre, correo o rol"><div class="owner-choice-toolbar"><span id="ownerCount" class="subtle" aria-live="polite"></span><button type="button" id="reloadTeachers" class="btn small">Actualizar listado</button></div><div id="teacherChoices" class="owner-choice-list" role="group" aria-label="Personas responsables"></div></div><div id="formError" class="error"></div></form>',btn("Cancelar","close")+'<button class="btn primary" type="submit" form="permForm">Guardar responsables</button>');
 function draw(){ $("teacherChoices").innerHTML=ownerChoiceHTML(choices,selected,$("teacherFilter").value);$("ownerCount").textContent=selected.size+" seleccionado"+(selected.size===1?"":"s"); }
 $("teacherFilter").addEventListener("input",draw);
 $("teacherChoices").addEventListener("change",e=>{const t=e.target;if(t.type!=="checkbox")return;if(t.checked)selected.add(t.value);else selected.delete(t.value);$("ownerCount").textContent=selected.size+" seleccionado"+(selected.size===1?"":"s");if(!t.checked&&choices.find(r=>r.id===t.value)?.unavailable)t.disabled=true;});
 $("reloadTeachers").addEventListener("click",async()=>{if(busy)return;setBusy(true);try{await loadEligible(true);choices=ownerChoices(current,ELIGIBLE);const available=new Set(choices.map(r=>r.id));for(const id of selected)if(!available.has(id))selected.delete(id);draw();}catch(e){formError(e.message)}finally{setBusy(false)}});
 $("permForm").addEventListener("submit",e=>{e.preventDefault();mutate("permiso",{dep,teachers:[...selected]},"Responsables actualizados.");});draw();
 }catch(e){notify(e.message,true)}finally{setBusy(false)}
}
function catalogModal(key,mode="add",old=""){
 const entry=CATALOGS.find(x=>x[0]===key);if(!isSupport()||!entry)return;
 const row=catalogRows(key).find(x=>x.id===old);if(mode!=="add"&&!row)return;
 const dependency=key==="dependencia",fields={descripcion:"desc",procedencia:"procedencia",conservacion:"condition"},label=entry[2];
 const used=mode!=="add"&&(dependency?db.bienes.some(b=>b.dep===old)||db.traslados.some(t=>t.from===old||t.to===old)||responsibles(old).length>0:db.bienes.some(b=>b[fields[key]]===old));
 const count=dependency?db.bienes.filter(b=>b.dep===old).length:db.bienes.filter(b=>b[fields[key]]===old).length;
 const deleting=mode==="delete",blocked=deleting&&dependency&&used;
 let body=deleting?'<p>Eliminar <strong>'+esc(row.name)+'</strong> del catálogo.</p>':(dependency?(mode==="add"?field("Código fijo de dependencia","code","","text",true,true):'<p>Código de dependencia: <strong>'+esc(old)+'</strong> (no se modifica).</p>'):'')+field("Nombre","value",row?.name||"","text",true,true);
 if(deleting&&used){body+='<p class="subtle">'+(dependency?'No se puede eliminar una dependencia con bienes, traslados o responsables asociados.':'Hay '+count+' registro(s) que utilizan esta opción, incluidos los históricos. Elegí un reemplazo para conservar sus datos.')+'</p>';if(!dependency)body+=dropdown("Reemplazar por","replacement",catalogRows(key).filter(x=>x.id!==old).map(x=>[x.id,x.name]),"","Seleccionar",true);}
 if(mode==="edit")body+='<p class="subtle">El cambio se reflejará en los registros que utilizan esta opción y quedará en el historial.</p>';
 const verb=mode==="add"?"Agregar":deleting?"Eliminar":"Guardar cambios";
 openModal((mode==="add"?"Agregar ":deleting?"Eliminar ":"Editar ")+label,'<form id="catalogForm">'+body+'<div id="formError" class="error" role="alert"></div></form>',btn(blocked?"Cerrar":"Cancelar","close")+(blocked?'':'<button class="btn '+(deleting?'danger':'primary')+'" type="submit" form="catalogForm">'+verb+'</button>'));
 $("catalogForm").addEventListener("submit",e=>{
  e.preventDefault();if(!isSupport()||blocked)return;
  const value=$("f_value")?.value?.trim()||"",replacement=deleting&&used&&!dependency?$("f_replacement").value:"",depCode=dependency&&mode==="add"?$("f_code").value.trim().toUpperCase():"";
  if(!deleting){if(!value)return formError("Ingresá un nombre.");if(catalogRows(key).some(x=>(mode==="add"||x.id!==old)&&catalogKey(x.name)===catalogKey(value)))return formError("El valor ya existe.");if(dependency&&mode==="add"&&(!/^[A-Z0-9]{1,20}$/.test(depCode)||DEP.some(([c])=>catalogKey(c)===catalogKey(depCode))))return formError("Ingresá un código único (solo letras y números).");if(mode==="edit"&&value===row.name)return formError("No hay cambios para guardar.");}
  if(deleting&&used&&!replacement)return formError("Seleccioná un reemplazo.");
  mutate("catalogo-gestionar",{key,mode,old,value,code:depCode,replacement},"Catálogo actualizado.");
 });
}
function printReportHTML(rows=inventoryRows()){
 let filtersText=[filters.dep?"Dependencia: "+nameDep(filters.dep):"Todas las dependencias",filters.condition?"Conservación: "+filters.condition:"Toda conservación",filters.status?"Situación: "+filters.status:"Todas las situaciones",filters.q?"Búsqueda: "+filters.q:""].filter(Boolean).join(" · ");
 let logo=document.querySelector(".brand img")?.getAttribute("src")||"";
 const headers=["Número de pieza","Descripción","Ubicación","Conservación / situación","Alta / baja","Procedencia","Libro oficial","Verif. / etiq.","Observaciones y características"];
 const widths=[10,12,12,11,10,9,8,7,21];
 const rowHTML=b=>{let specs=Object.entries(b.spec||{}).filter(([,v])=>v).map(([k,v])=>k+": "+v).join("\n"), data=[code(b),b.desc,nameDep(b.dep),b.condition+" / "+b.state,(b.alta?fmtMonth(b.alta):b.altaOriginal||"—")+((b.baja||b.bajaOriginal)?" / "+(b.baja?fmt(b.baja):b.bajaOriginal):""),b.procedencia,b.tomo||b.folio?"Tomo "+(b.tomo||"—")+" · Folio "+(b.folio||"—"):"",b.verified?"Sí":"No",[b.observations,specs].filter(Boolean).join("\n")];return "<tr>"+data.map(v=>"<td>"+esc(v||"—").replace(/\n/g,"<br>")+"</td>").join("")+"</tr>"};
 const byDep=new Map();for(const b of rows){if(!byDep.has(b.dep))byDep.set(b.dep,[]);byDep.get(b.dep).push(b);}
 const tables=[...byDep.entries()].sort((a,b)=>nameDep(a[0]).localeCompare(nameDep(b[0]),"es",{numeric:true})).map(([dep,items])=>'<table class="print-dependency"><colgroup>'+widths.map(w=>'<col style="width:'+w+'%">').join("")+'</colgroup><thead><tr class="print-dependency-title"><th colspan="9">'+esc(nameDep(dep))+" · "+esc(dep)+" · "+items.length+" registro"+(items.length===1?"":"s")+'</th></tr><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join("")+'</tr></thead><tbody>'+[...items].sort((a,b)=>a.n-b.n).map(rowHTML).join("")+'</tbody></table>').join("");
 let date=new Intl.DateTimeFormat("es-AR",{dateStyle:"medium",timeStyle:"short",timeZone:"America/Argentina/Buenos_Aires"}).format(new Date());
 return '<div class="print-header">'+(logo?'<img src="'+esc(logo)+'" alt="Escudo institucional">':"")+'<div><h1>E.E.T.P. N° 495 «Malvinas Argentinas»</h1><p>Inventario institucional</p></div></div><p class="print-meta">'+esc(filtersText)+'</p><p class="print-meta"><strong>'+rows.length+' registro'+(rows.length===1?"":"s")+'</strong> · Emitido: '+esc(date)+'</p>'+(tables||'<p>No se encontraron bienes para los filtros seleccionados.</p>')+'<p class="print-foot">Inventario institucional · Registro oficial</p>';
}
function endPrinting(){document.body.classList.remove("printing-inventory");$("printReport").innerHTML=""}
function exportPDF(){
 $("printReport").innerHTML=printReportHTML();document.body.classList.add("printing-inventory");
 try{window.print()}catch{endPrinting();notify("No se pudo abrir la impresión. Intentá nuevamente.",true)}
}
window.addEventListener("afterprint",endPrinting);
function exportCSV(){const rows=inventoryRows(),csvcell=v=>{let s=String(v??"");if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};let data=[["Número de pieza","Descripción","Ubicación","Estado","Situación","Fecha alta","Procedencia","Tomo","Folio","Observaciones","Fecha baja","Verif/Etiq",...TECH],...rows.map(b=>[code(b),b.desc,nameDep(b.dep),b.condition,b.state,b.alta||b.altaOriginal,b.procedencia,b.tomo,b.folio,b.observations,b.baja||b.bajaOriginal,b.verified?"Sí":"No",...TECH.map(k=>b.spec[k]||"")])].map(r=>r.map(csvcell).join(";")).join("\r\n");let url=URL.createObjectURL(new Blob(["\ufeff"+data],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=url;a.download="Inventario-EETP495.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify("Archivo CSV generado.");}
$("themeBtn").addEventListener("click",()=>{theme=theme==="dark"?"light":"dark";setTheme()});
$("refreshBtn").addEventListener("click",refresh);
document.addEventListener("click",e=>{let el=e.target.closest("[data-act]");if(!el||el.disabled||busy)return;if(el.dataset.act==="close"){closeModal();return}if(!db)return;let a=el.dataset.act,id=el.dataset.id||"";

 switch(a){case"tab":tab=id;render();break;case"prev":page--;renderTable();break;case"next":page++;renderTable();break;case"new":showForm();break;case"edit":showForm(id);break;case"view":showDetail(id);break;case"transfer":transferModal(id);break;case"retire":retireModal(id);break;case"accept":case"reject":case"cancel-transfer":resolveTransfer(id,a);break;case"resolve":{let [tid,act]=id.split("|");if(!["accept","reject","cancel-transfer"].includes(act))break;mutate(act,{id:tid},"Solicitud actualizada.",()=>{tab="transfers"});break}case"permission":permissionModal(id);break;case"catalog":catalogModal(id);break;case"catalog-edit":case"catalog-delete":{let [key,old]=JSON.parse(id);catalogModal(key,a==="catalog-edit"?"edit":"delete",old);break;}case"export":exportCSV();break;case"export-pdf":exportPDF();break;case"close":closeModal();break;}
});
document.addEventListener("keydown",e=>{if($("overlay").hidden)return;if(e.key==="Escape"){closeModal();return}if(e.key==="Tab"){const list=[...$("overlay").querySelectorAll("button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex='0']")].filter(x=>x.offsetParent!==null);if(!list.length)return;let first=list[0],last=list.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===$("overlay").querySelector(".modal"))){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});

setTheme();
function start(){
 if(started)return;started=true;
 const profile=window.portalUsuario;role=profile?.rol||"";
 $("portalName").textContent=portalLabels[role]||"Portal Institucional";
 $("backPortal").href="../"+(portalPaths[role]||"gestion")+"/";
 onAuthStateChanged(getAuth(),user=>{if(!user){db=null;DEP=[];setSheetLink();ELIGIBLE=[];eligibleAt=0;$("content").innerHTML="";$("tabs").innerHTML="";$("loadStatus").textContent="Sesión finalizada";closeModal();}});
 if(document.body.hasAttribute("data-sesion-bloqueada")){const observer=new MutationObserver(()=>{if(!document.body.hasAttribute("data-sesion-bloqueada")){observer.disconnect();refresh()}});observer.observe(document.body,{attributes:true,attributeFilter:["data-sesion-bloqueada"]});}else refresh();
}
window.addEventListener("portalUsuarioListo",start);
if(window.portalUsuario&&!document.body.hasAttribute("data-sesion-bloqueada"))start();
