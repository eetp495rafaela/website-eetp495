/** Inventario institucional E.E.T.P. N° 495. Apps Script privado, v8.
 * Ejecutar inicializarInventario únicamente desde la cuenta de Soporte.
 * Almacenamiento privado en Sheets: base inmutable + eventos de una fila,
 * no se escriben datos de inventario en Firestore ni se modifica el origen.
 */
const INV_VERSION = "2026-12-29-INVENTARIO-8";
const INV_ORIGEN = "CONFIGURAR_ID_PLANILLA_ORIGEN";
const INV_PROJECT = "portal-institucional-eet-fa5c7";
function invApiKey_(){
  const key=invText_(PropertiesService.getScriptProperties().getProperty("FIREBASE_API_KEY"));
  invAssert_(key,"Falta configurar la autenticación del inventario.");return key;
}
const INV_TZ = "America/Argentina/Buenos_Aires";
const INV_STATES = ["Excelente","Muy Bueno","Bueno","Regular","Malo","No Corresponde","Sin especificar"];
const INV_TECH = ["Marca / modelo","Gabinete","Motherboard","Monitor","Disco rígido","Memoria RAM","Microprocesador","Tipo de sistema","Sistema operativo","Teclado","Mouse","Parlantes"];
const INV_ROLES = ["SOPORTE","DOCENTE","DOCENTE_APOYO","DIRECCION","SECRETARIA","PRECEPTORIA","ASISTENTE_ADMINISTRATIVO"];
const invText_ = v => String(v == null ? "" : v).trim();
const invNorm_ = v => invText_(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const invCode_ = b => b.dep+" - "+String(b.n).padStart(4,"0");
const invNow_ = () => new Date().toISOString();
const invToday_ = () => Utilities.formatDate(new Date(), INV_TZ, "yyyy-MM-dd");
function invAssert_(ok,message){ if(!ok) throw new Error(message); }
function invJson_(v){return ContentService.createTextOutput(JSON.stringify(v)).setMimeType(ContentService.MimeType.JSON);}
function doGet(){return invJson_({ok:true,version:INV_VERSION});}
function invDate_(raw,v,month){
  if(raw instanceof Date&&!isNaN(raw.getTime())) return Utilities.formatDate(raw,INV_TZ,month?"yyyy-MM":"yyyy-MM-dd");
  let s=invText_(v), m=s.match(/^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?$/);
  if(!m){let n=s.match(/^(\d{1,2})[-/](\d{4})$/);if(n)m=[s,n[2],n[1],undefined];}
  if(!m){let n=s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);if(n)m=[s,n[3],n[2],n[1]];}
  if(!m||+m[2]<1||+m[2]>12||(!month&&!m[3]))return "";
  const result=m[1]+"-"+String(m[2]).padStart(2,"0");
  const date=result+"-"+String(m[3]||1).padStart(2,"0");
  return invValidDate_(date)?(month?result:date):"";
}
function invValidDate_(s){return /^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(new Date(s+"T00:00:00Z").getTime())&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;}
function invSource_(){
  const source=SpreadsheetApp.openById(INV_ORIGEN), rub=source.getSheetByName("RÚBRICAS");
  invAssert_(rub,"No se encontró RÚBRICAS.");
  const rr=rub.getRange(1,1,Math.max(2,rub.getLastRow()),6).getDisplayValues().slice(1);
  const dep=[],catalog={descripcion:[],procedencia:[]};
  const unique=(a,v)=>{if(v&&!a.includes(v))a.push(v);};
  for(const r of rr){let m=invText_(r[1]).match(/^(.*)\s-\s([^\s]+)$/);if(m&&!dep.some(d=>d[0]===m[2]))dep.push([m[2],m[1].trim()]);unique(catalog.descripcion,invText_(r[0]));unique(catalog.procedencia,invText_(r[5]));}
  const records=[], codes=new Set(), stamp=invNow_(), originals=[];
  for(const sh of source.getSheets()){
    if(sh.getName()==="RÚBRICAS"||sh.isSheetHidden())continue;
    if(sh.getLastRow()<3)continue;
    const range=sh.getRange(1,1,sh.getLastRow(),sh.getLastColumn()), vals=range.getDisplayValues(), raw=range.getValues();
    if(invNorm_(vals[0][0])!=="numero de pieza"||invNorm_(vals[0][2])!=="descripcion")continue;
    const h=vals[0].map(invNorm_), obs=h.findIndex(x=>x.startsWith("observaciones")), baja=h.findIndex(x=>x.startsWith("fecha de baja")), ver=h.findIndex(x=>x.startsWith("verif"));
    const specKeys={"marca":"Marca / modelo","marca/modelo":"Marca / modelo","gabinete":"Gabinete","motherboard":"Motherboard","monitor":"Monitor","disco rigido":"Disco rígido","memoria ram":"Memoria RAM","microprocesador":"Microprocesador","tipo de sistema":"Tipo de sistema","sistema operativo":"Sistema operativo","teclado":"Teclado","mouse":"Mouse","parlantes":"Parlantes"};
    for(let i=2;i<vals.length;i++){
      const r=vals[i], desc=invText_(r[2]);if(!desc)continue;
      let m=invText_(r[0]).match(/^([\w]+)\s*-\s*(\d+)$/), loc=invText_(r[5]).match(/\s-\s([^\s]+)$/);
      const where=sh.getName()+" fila "+(i+1);
      invAssert_(m&&loc&&m[1]===loc[1]&&dep.some(d=>d[0]===loc[1])&&/^\d+$/.test(invText_(r[1]))&&+m[2]===+r[1]&&+m[2]>0,"Numeración inválida: "+where);
      const key=m[1].toUpperCase()+"-"+Number(m[2]);invAssert_(!codes.has(key),"Número duplicado: "+key);codes.add(key);
      const id=Utilities.getUuid(), spec={};
      for(let j=9;j<h.length;j++)if(specKeys[h[j]]&&invText_(r[j]))spec[specKeys[h[j]]]=invText_(r[j]);
      const altaOriginal=invText_(r[3]), bajaOriginal=baja>=0?invText_(r[baja]):"";
      const alta=invDate_(raw[i][3],altaOriginal,true), fechaBaja=baja>=0?invDate_(raw[i][baja],bajaOriginal,false):"";
      const condition=invText_(r[6])||"Sin especificar";
      invAssert_(INV_STATES.includes(condition),"Estado no reconocido en "+where);
      const b={id,assetId:id,dep:m[1],n:+m[2],desc,condition,alta,altaOriginal,procedencia:invText_(r[4]),tomo:invText_(r[7]),folio:invText_(r[8]),observations:obs>=0?invText_(r[obs]):"",baja:fechaBaja,bajaOriginal,state:bajaOriginal?"Baja":"Activo",verified:ver>=0&&raw[i][ver]===true,spec,history:[{at:stamp,by:"Importación institucional",text:"Importado desde "+where+"; número original "+invText_(r[0])+"."}]};
      records.push(b);originals.push([id,JSON.stringify({hoja:sh.getName(),fila:i+1,headers:vals[0],subheaders:vals[1],values:r})]);
      unique(catalog.descripcion,desc);unique(catalog.procedencia,b.procedencia);
    }
  }
  const summary={total:records.length,bajas:records.filter(b=>b.state==="Baja").length,sinEstado:records.filter(b=>b.condition==="Sin especificar").length,dependencias:dep.length};
  invAssert_(summary.total===1060&&summary.bajas===58&&summary.sinEstado===42,"Origen cambiado respecto de la validación: "+JSON.stringify(summary));
  return {records,originals,config:{dep,catalog},summary};
}
function diagnosticarInventario(){const s=invSource_();console.log(JSON.stringify(s.summary));return s.summary;}
function invWrite_(sheet, rows){
  if(sheet.getMaxRows()<rows.length)sheet.insertRowsAfter(sheet.getMaxRows(),rows.length-sheet.getMaxRows());
  sheet.getRange(1,1,rows.length,rows[0].length).setNumberFormat("@").setValues(rows);
  sheet.setFrozenRows(1);
}
function inicializarInventario(){
  const lock=LockService.getScriptLock();lock.waitLock(30000);
  try{
    const props=PropertiesService.getScriptProperties();
    if(props.getProperty("INV_STORE_ID")){const d=invRead_();console.log(JSON.stringify({yaInicializado:true,bienes:d.bienes.length,revision:d.revision}));return;}
    invAssert_(!props.getProperty("INV_STORE_PENDIENTE"),"Existe una creación previa incompleta; revisar antes de repetir.");
    const s=invSource_(), ss=SpreadsheetApp.create("Inventario Institucional E.E.T.P. N° 495 — Base privada");
    props.setProperty("INV_STORE_PENDIENTE",ss.getId());
    const cfg=ss.getSheets()[0];cfg.setName("CONFIG");
    invWrite_(cfg,[["config_json"],[JSON.stringify(s.config)]]);
    invWrite_(ss.insertSheet("BIENES_BASE"),[["registro_id","bien_json"],...s.records.map(b=>[b.id,JSON.stringify(b)])]);
    invWrite_(ss.insertSheet("ORIGEN"),[["registro_id","snapshot_original_json"],...s.originals]);
    invWrite_(ss.insertSheet("EVENTOS"),[["operacion_id","evento_json"]]);
    SpreadsheetApp.flush();
    invAssert_(ss.getSheetByName("BIENES_BASE").getLastRow()===1061,"Cantidad de registros persistidos inesperada.");
    invAssert_(ss.getSheetByName("ORIGEN").getLastRow()===1061,"Cantidad de respaldos de origen inesperada.");
    props.setProperty("INV_STORE_ID",ss.getId());props.deleteProperty("INV_STORE_PENDIENTE");
    console.log(JSON.stringify({ok:true,...s.summary,id:ss.getId(),url:ss.getUrl()}));
  }finally{lock.releaseLock();}
}
function invHttp_(url,options,stage){
  let res;try{res=UrlFetchApp.fetch(url,{...options,muteHttpExceptions:true});}catch{throw Error("No se pudo validar la autorización institucional ("+stage+").");}
  const status=res.getResponseCode();
  if(status<200||status>=300){
    console.warn(JSON.stringify({service:"inventario",stage,http:status}));
    throw Error("No se pudo validar la autorización institucional ("+stage+", HTTP "+status+").");
  }
  try{return JSON.parse(res.getContentText());}catch{throw Error("Respuesta de autorización institucional inválida ("+stage+").");}
}
function invUnwrap_(val){
  if(!val)return null;
  if("stringValue" in val)return val.stringValue;if("integerValue" in val)return Number(val.integerValue);
  if("booleanValue" in val)return val.booleanValue;if("timestampValue" in val)return val.timestampValue;
  if("arrayValue" in val)return (val.arrayValue.values||[]).map(invUnwrap_);
  return null;
}
function invFields_(doc){return Object.fromEntries(Object.entries(doc.fields||{}).map(([k,v])=>[k,invUnwrap_(v)]));}
function invFirestore_(a,path,body){
  return invHttp_("https://firestore.googleapis.com/v1/projects/"+INV_PROJECT+"/databases/(default)/documents"+path,
  {method:body?"post":"get",contentType:"application/json",headers:{Authorization:"Bearer "+a.token,"X-Firebase-AppCheck":a.appCheck},...(body?{payload:JSON.stringify(body)}:{})},path.startsWith("/usuarios/")?"perfil":"consulta");
}
function invRoles_(profile){return [...new Set([profile.rol,...(Array.isArray(profile.roles)?profile.roles:[])].map(v=>invText_(v).toUpperCase()).filter(Boolean))];}
function invProfileActive_(p){
  if(p.estado!=="ACTIVO")return false;
  return !p.fechaFinAcceso||(invValidDate_(p.fechaFinAcceso)&&p.fechaFinAcceso>=invToday_());
}
// Únicamente cuentas institucionales activas que pueden acceder al inventario.
function invStaffProfile_(p){
  const roles=invRoles_(p);
  return invProfileActive_(p)&&!roles.includes("ALUMNO")&&
    (!roles.includes("DOCENTE_APOYO")||roles.every(r=>r==="DOCENTE_APOYO"))&&
    roles.some(r=>INV_ROLES.includes(r));
}
function invAuth_(req){
  const token=invText_(req.idToken), appCheck=invText_(req.appCheckToken),role=invText_(req.role).toUpperCase();
  invAssert_(token.length>100&&token.length<10000&&appCheck.length>50&&appCheck.length<10000&&INV_ROLES.includes(role),"Acceso no autorizado.");
  const identity=invHttp_("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key="+encodeURIComponent(invApiKey_()),{method:"post",contentType:"application/json",headers:{"X-Firebase-AppCheck":appCheck},payload:JSON.stringify({idToken:token})},"identidad");
  const u=identity.users&&identity.users[0];
  invAssert_(u&&u.localId&&u.email&&u.emailVerified===true&&!u.disabled,"Cuenta no autorizada.");
  // accounts:lookup valida el token; verificar además proyecto, identidad y revocación.
  let claims;try{claims=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(token.split(".")[1])).getDataAsString("UTF-8"));}catch{throw Error("Token inválido.");}
  invAssert_(claims.aud===INV_PROJECT&&claims.iss==="https://securetoken.google.com/"+INV_PROJECT&&claims.sub===u.localId&&Number(claims.exp)>Date.now()/1000&&Number(claims.auth_time)>=Number(u.validSince||0),"Sesión inválida o revocada.");
  const email=u.email.trim().toLowerCase(),a={uid:u.localId,email,token,appCheck,role};
  const p=invFields_(invFirestore_(a,"/usuarios/"+encodeURIComponent(email)));
  const roles=invRoles_(p);
  invAssert_(invStaffProfile_(p),"Cuenta institucional no activa.");
  invAssert_(roles.includes(role)||(role==="PRECEPTORIA"&&roles.includes("DOCENTE")),"Rol no autorizado."); // preceptoría temporal: la designación de Inventario se vincula a la cuenta, no al rol de ingreso
  a.name=p.nombreCompleto||email;return a;
}
function invFilter_(field,op,value){return {fieldFilter:{field:{fieldPath:field},op,value}};}
function invTeachers_(a){
  invAssert_(a.role==="SOPORTE","Acción reservada a Soporte.");
  // Consulta solo perfiles de personal, sin recorrer los alumnos ni las asignaciones.
  // Una OR permite contemplar rol principal y roles múltiples/legados sin duplicar documentos.
  const values={arrayValue:{values:INV_ROLES.map(stringValue=>({stringValue}))}};
  const q={from:[{collectionId:"usuarios"}],
    select:{fields:["rol","roles","estado","fechaFinAcceso","nombreCompleto"].map(fieldPath=>({fieldPath}))},
    where:{compositeFilter:{op:"OR",filters:[invFilter_("rol","IN",values),invFilter_("roles","ARRAY_CONTAINS_ANY",values)]}}};
  const rows=invFirestore_(a,":runQuery",{structuredQuery:q}),map=new Map();
  for(const r of rows){
    if(!r.document)continue;
    const p=invFields_(r.document),email=invText_(r.document.name?.split("/").pop()).toLowerCase();
    if(email&&invStaffProfile_(p))map.set(email,{id:email,name:invText_(p.nombreCompleto)||email,roles:invRoles_(p).filter(r=>INV_ROLES.includes(r))});
  }
  return [...map.values()].sort((x,y)=>x.name.localeCompare(y.name,"es")||x.id.localeCompare(y.id));
}
function invStore_(){
  const id=PropertiesService.getScriptProperties().getProperty("INV_STORE_ID");
  invAssert_(id,"Inventario pendiente de inicialización.");return SpreadsheetApp.openById(id);
}
function invRows_(sheet,n){const end=sheet.getLastRow();return end<2?[]:sheet.getRange(2,1,end-1,n).getValues();}
function invRead_(){
  const ss=invStore_(), config=JSON.parse(ss.getSheetByName("CONFIG").getRange("A2").getValue()), eventSheet=ss.getSheetByName("EVENTOS");
  const d={dep:config.dep,catalog:config.catalog,bienes:invRows_(ss.getSheetByName("BIENES_BASE"),2).map(r=>JSON.parse(r[1])),traslados:[],owners:{},revision:0,events:{},sheet:eventSheet};
  for(const r of invRows_(eventSheet,2)){const event=JSON.parse(r[1]);invAssert_(r[0]===event.op&&!Object.prototype.hasOwnProperty.call(d.events,event.op),"Historial inconsistente.");invApply_(d,event);d.events[event.op]={uid:event.uid,request:event.request};d.revision++;}
  return d;
}
function invFind_(d,id){return d.bienes.find(b=>b.id===id);}
function invPending_(d,b){return d.traslados.find(t=>t.origin===b.id&&t.status==="Pendiente");}
function invDep_(d,code){return d.dep.find(x=>x[0]===code);}
function invName_(d,code){return invDep_(d,code)?.[1]||code;}
// Eventos v1/v2 contenían un objeto; v3 guarda una lista sin reescribir el historial.
function invOwners_(d,dep){const v=d.owners[dep];return Array.isArray(v)?v:(v?[v]:[]);}
function invOwnerIds_(d,p){
  const multiple=Object.prototype.hasOwnProperty.call(p,"teachers");
  if(!multiple)invAssert_(invOwners_(d,p.dep).length<=1,"Actualizá la aplicación antes de editar varios responsables.");
  invAssert_(!multiple||Array.isArray(p.teachers),"Selección de responsables inválida.");
  const requested=multiple?p.teachers:(p.teacher?[p.teacher]:[]);
  invAssert_(requested.length<=50,"Demasiados responsables en una sola dependencia.");
  return [...new Set(requested.map(v=>{
    invAssert_(typeof v==="string","Responsable no válido.");
    return invLimit_(v,250,true).toLowerCase();
  }))];
}
function invChooseOwners_(d,a,p){
  invAssert_(a.role==="SOPORTE"&&invDep_(d,p.dep),"Acción reservada a Soporte.");
  const ids=invOwnerIds_(d,p),previous=new Map(invOwners_(d,p.dep).map(v=>[v.id,v]));
  return ids.map(email=>{
    // Las designaciones existentes no conceden permisos nuevos. Cada operación
    // autentica de nuevo la cuenta y comprueba que su perfil siga activo y autorizado.
    if(previous.has(email))return previous.get(email);
    const profile=invFields_(invFirestore_(a,"/usuarios/"+encodeURIComponent(email)));
    invAssert_(invStaffProfile_(profile),"La persona no tiene una cuenta institucional activa autorizada.");
    return {id:email,name:invText_(profile.nombreCompleto)||email};
  });
}
function invAccess_(d,a){
  // invAuth_ verifica identidad, cuenta activa y rol en cada llamada. Los
  // permisos de edición se asignan a la persona y se limitan a sus dependencias.
  const deps=INV_ROLES.includes(a.role)&&a.role!=="SOPORTE"?Object.keys(d.owners).filter(k=>invOwners_(d,k).some(owner=>owner.id===a.email)): [];
  return {support:a.role==="SOPORTE",deps};
}
function invPublic_(d,a,access){
  const ownerLists=a.role==="SOPORTE"?Object.fromEntries(Object.keys(d.owners).map(k=>[k,invOwners_(d,k)])):{};
  // API anterior: conservar el primer nombre para clientes v25; el servidor
  // rechaza una edición antigua de una dependencia con varios responsables.
  const owners=Object.fromEntries(Object.entries(ownerLists).filter(([,v])=>v.length).map(([k,v])=>[k,v[0]]));
  return {revision:d.revision,altaMultiple:true,dep:d.dep,catalog:{...d.catalog,conservacion:invCatalogList_(d,"conservacion")},bienes:d.bienes,traslados:d.traslados,owners,ownerLists,access,name:a.name,role:a.role,...(a.role==="SOPORTE"&&d.viewUrl?{sheetUrl:d.viewUrl}:{})};
}
function invApply_(d,e){
  for(const ch of e.changes){
    if(ch.kind==="bien"){
      const prev=invFind_(d,ch.id), item={...ch.data,history:[...(prev?.history||[]),...(ch.text?[{at:e.at,by:e.by,text:ch.text}]:[])]};
      if(prev)d.bienes[d.bienes.indexOf(prev)]=item;else d.bienes.push(item);
    }else if(ch.kind==="alta-multiple"){
      // Un único evento compacto, con datos comunes e identidades individuales.
      for(const entry of ch.items){
        const b={...ch.data,spec:{...ch.data.spec},id:entry.id,assetId:entry.id,n:entry.n};
        d.bienes.push({...b,history:[{at:e.at,by:e.by,text:"Alta de bien con número "+invCode_(b)+"."}]});
      }
    }else if(ch.kind==="traslado"){
      const i=d.traslados.findIndex(t=>t.id===ch.data.id);if(i<0)d.traslados.push(ch.data);else d.traslados[i]=ch.data;
    }else if(ch.kind==="owner"){const list=Array.isArray(ch.data)?ch.data:(ch.data?[ch.data]:[]);if(list.length)d.owners[ch.id]=list;else delete d.owners[ch.id];}
    else if(ch.kind==="catalog")d.catalog[ch.id].push(ch.data);
    else if(ch.kind==="catalog-admin")invApplyCatalog_(d,e,ch);
    else throw Error("Evento de historial inválido.");
  }
}
function invNext_(d,dep){return 1+Math.max(0,...d.bienes.filter(b=>b.dep===dep).map(b=>b.n));}
function invLimit_(v,max,required){const s=invText_(v);invAssert_(s.length<=max&&(!required||s),"Campo vacío o demasiado extenso.");return s;}
function invValues_(d,p){
  const desc=invLimit_(p.desc,200,true), condition=invLimit_(p.condition,60,true),procedencia=invLimit_(p.procedencia,200,false),alta=invText_(p.alta);
  invAssert_(d.catalog.descripcion.includes(desc)&&invCatalogList_(d,"conservacion").includes(condition)&&(!procedencia||d.catalog.procedencia.includes(procedencia)),"Valor fuera de catálogo.");
  invAssert_(!alta||(/^\d{4}-\d{2}$/.test(alta)&&invValidDate_(alta+"-01")),"Fecha de alta inválida.");
  const spec={};for(const key of INV_TECH){const v=invLimit_(p.spec?.[key],500,false);if(v)spec[key]=v;}
  return {desc,condition,procedencia,alta,tomo:invLimit_(p.tomo,100,false),folio:invLimit_(p.folio,100,false),observations:invLimit_(p.observations,5000,false),verified:p.verified===true,spec};
}
function invPlan_(d,a,access,action,p,chosen){
  const changes=[],at=invNow_(),can=dep=>access.support||access.deps.includes(dep),copy=b=>{const {history,...x}=b;return x;},
    change=(b,text)=>changes.push({kind:"bien",id:b.id,data:copy(b),text}),transfer=t=>changes.push({kind:"traslado",data:t}),
    find=id=>{const b=invFind_(d,id);invAssert_(b,"Bien no encontrado.");return b;},
    active=b=>invAssert_(b.state==="Activo"&&can(b.dep)&&!invPending_(d,b),"Bien no editable o traslado pendiente.");
  function finish(t,b){
    invAssert_(t.status==="Pendiente"&&b.state==="Activo"&&can(t.to),"Recepción no autorizada.");
    const dest={...copy(b),id:Utilities.getUuid(),dep:t.to,n:invNext_(d,t.to),state:"Activo",verified:false,baja:"",bajaOriginal:"",observations:[b.observations,"Procedente de "+invName_(d,b.dep)+". Número anterior "+invCode_(b)+". Motivo: "+t.reason].filter(Boolean).join("\n")};
    change({...b,state:"Trasladado",observations:[b.observations,"Trasladado a "+invName_(d,dest.dep)+" con número "+invCode_(dest)+"."].filter(Boolean).join("\n")},"Traslado aceptado. Nuevo registro: "+invCode_(dest)+".");
    change(dest,"Recepción de "+invCode_(b)+" desde "+invName_(d,b.dep)+".");
    transfer({...t,status:"Aceptado",destination:dest.id,completed:at,completedBy:a.name});
  }
  if(action==="alta"){
    invAssert_(invDep_(d,p.dep)&&can(p.dep),"Dependencia no autorizada.");const id=Utilities.getUuid(),b={id,assetId:id,dep:p.dep,n:invNext_(d,p.dep),state:"Activo",baja:"",bajaOriginal:"",altaOriginal:"",...invValues_(d,p.values||{})};change(b,"Alta de bien con número "+invCode_(b)+".");
  }else if(action==="alta-multiple"){
    invAssert_(invDep_(d,p.dep)&&can(p.dep),"Dependencia no autorizada.");
    invAssert_(Number.isInteger(p.cantidad)&&p.cantidad>=2&&p.cantidad<=10,"Seleccioná una cantidad entre 2 y 10.");
    const values=invValues_(d,p.values||{}),start=invNext_(d,p.dep);
    invAssert_(Number.isSafeInteger(start+p.cantidad-1),"Numeración fuera de rango.");
    const items=Array.from({length:p.cantidad},(_,i)=>({id:Utilities.getUuid(),n:start+i}));
    changes.push({kind:"alta-multiple",data:{dep:p.dep,state:"Activo",baja:"",bajaOriginal:"",altaOriginal:"",...values},items});
  }else if(action==="editar"){
    const b=find(p.id);active(b);const val=invValues_(d,p.values||{});change({...b,...val,altaOriginal:val.alta===b.alta?b.altaOriginal:val.alta},"Datos del bien modificados.");
  }else if(action==="baja"){
    const b=find(p.id);active(b);const reason=invLimit_(p.reason,1000,true),date=invText_(p.date);invAssert_(invValidDate_(date)&&date<=invToday_(),"Fecha de baja inválida.");
    change({...b,state:"Baja",baja:date,bajaOriginal:date,observations:[b.observations,"Baja: "+reason].filter(Boolean).join("\n")},"Baja definitiva: "+reason);
  }else if(action==="solicitar"){
    const b=find(p.id);active(b);invAssert_(invDep_(d,p.to)&&p.to!==b.dep,"Destino inválido.");
    const reason=invLimit_(p.reason,1000,true),t={id:Utilities.getUuid(),origin:b.id,from:b.dep,to:p.to,reason,by:a.name,created:at,status:"Pendiente"};
    if(p.direct===true){invAssert_(access.support,"Confirmación directa exclusiva de Soporte.");finish(t,b);}
    else{transfer(t);change(b,"Solicitud de traslado a "+invName_(d,p.to)+": "+reason);}
  }else if(["accept","reject","cancel-transfer"].includes(action)){
    const t=d.traslados.find(x=>x.id===p.id);invAssert_(t&&t.status==="Pendiente","Solicitud no pendiente.");const b=find(t.origin);
    invAssert_(b.state==="Activo"&&can(action==="cancel-transfer"?t.from:t.to),"Acción no autorizada.");
    if(action==="accept")finish(t,b);
    else{const status=action==="reject"?"Rechazado":"Cancelado";transfer({...t,status,completed:at,completedBy:a.name});change(b,"Solicitud de traslado "+status.toLowerCase()+".");}
  }else if(action==="permiso"){
    invAssert_(access.support&&invDep_(d,p.dep),"Acción reservada a Soporte.");
    const ids=invOwnerIds_(d,p);
    invAssert_(Array.isArray(chosen)&&chosen.length===ids.length&&chosen.every((v,i)=>v.id===ids[i]),"Responsable no autorizado.");
    changes.push({kind:"owner",id:p.dep,data:chosen});
  }else if(action==="catalogo"||action==="catalogo-gestionar"){
    invAssert_(access.support,"Acción reservada a Soporte.");
    changes.push(invPlanCatalog_(d,action==="catalogo"?{...p,mode:"add"}:p));
  }else throw Error("Acción no reconocida.");
  return {at,by:a.name,uid:a.uid,changes};
}
function doPost(e){
  let lock;
  try{
    const req=JSON.parse(e?.postData?.contents||"{}");const a=invAuth_(req),action=invText_(req.action),p=req.payload||{};
    if(action==="docentes")return invJson_({ok:true,teachers:invTeachers_(a)});
    // Todas las comprobaciones de numeración, permisos y cambio de estado usan
    // el mismo bloqueo. La operación completa se confirma en una sola fila.
    lock=LockService.getScriptLock();lock.waitLock(25000);
    const d=invRead_(),access=invAccess_(d,a);
    if(action==="listar"){if(access.support)invTryView_(d);return invJson_({ok:true,data:invPublic_(d,a,access)});}
    const op=invText_(req.op),request=JSON.stringify([action,p]);
    invAssert_(/^[a-f0-9-]{36}$/i.test(op),"Identificador de operación inválido.");
    if(Object.prototype.hasOwnProperty.call(d.events,op)){
      const prev=d.events[op];invAssert_(prev.uid===a.uid&&prev.request===request,"Identificador de operación ya utilizado.");
      if(access.support)invTryView_(d);return invJson_({ok:true,data:invPublic_(d,a,access),replayed:true});
    }
    invAssert_(Number(req.revision)===d.revision,"El inventario cambió. Actualizá la consulta antes de confirmar.");
    const chosen=action==="permiso"?invChooseOwners_(d,a,p):null;
    const event={...invPlan_(d,a,access,action,p,chosen),op,request};const json=JSON.stringify(event);
    invAssert_(json.length<48000,"La operación excede el tamaño permitido.");
    d.sheet.appendRow([op,json]);SpreadsheetApp.flush();
    invApply_(d,event);d.revision++;
    invTryView_(d);
    return invJson_({ok:true,data:invPublic_(d,a,access)});
  }catch(err){const msg=invText_(err?.message);return invJson_({ok:false,error:msg&&msg.length<=300?msg:"No se pudo confirmar la operación. Actualizá la consulta antes de repetir."});}
  finally{if(lock&&lock.hasLock())lock.releaseLock();}
}

// Administración de catálogos: las operaciones se registran como eventos compactos.
// Los datos de importación permanecen intactos; cada cambio se reproduce en orden.
const INV_CATALOG_FIELDS={descripcion:"desc",procedencia:"procedencia",conservacion:"condition"};
const INV_CATALOG_LABELS={descripcion:"Descripción",procedencia:"Procedencia",conservacion:"Estado de conservación",dependencia:"Dependencia"};
const invCatalogNorm_=v=>invNorm_(v).replace(/\s+/g," ");
function invCatalogList_(d,key){
  return key==="conservacion"?(d.catalog?.conservacion||INV_STATES):d.catalog[key];
}
function invCatalogUsed_(d,key,value){
  if(key==="dependencia")return d.bienes.some(b=>b.dep===value)||d.traslados.some(t=>t.from===value||t.to===value)||invOwners_(d,value).length>0;
  return d.bienes.some(b=>b[INV_CATALOG_FIELDS[key]]===value);
}
function invPlanCatalog_(d,p){
  const key=p.key,mode=p.mode;
  invAssert_(Object.prototype.hasOwnProperty.call(INV_CATALOG_LABELS,key)&&["add","edit","delete"].includes(mode),"Catálogo u operación inválidos.");
  if(key==="dependencia"){
    const code=mode==="add"?invLimit_(p.code,20,true).toUpperCase():invText_(p.old);
    invAssert_(/^[A-Za-z0-9]{1,20}$/.test(code),"Código de dependencia inválido (solo letras y números).");
    const old=invDep_(d,code);
    if(mode==="add")invAssert_(!d.dep.some(([c])=>invCatalogNorm_(c)===invCatalogNorm_(code)),"El código ya existe.");
    else invAssert_(old,"Dependencia no encontrada.");
    if(mode==="delete"){
      invAssert_(!invCatalogUsed_(d,key,code),"No se puede eliminar: tiene bienes, traslados o responsables asociados.");
      return {kind:"catalog-admin",id:key,mode,old:code};
    }
    const value=invLimit_(p.value,200,true);
    invAssert_(!d.dep.some(([c,n])=>c!==code&&invCatalogNorm_(n)===invCatalogNorm_(value)),"El nombre de dependencia ya existe.");
    invAssert_(mode==="add"||old[1]!==value,"No hay cambios para guardar.");
    return {kind:"catalog-admin",id:key,mode,old:code,value};
  }
  const list=invCatalogList_(d,key),old=invText_(p.old);
  if(mode!=="add")invAssert_(list.includes(old),"La opción ya no existe.");
  if(mode==="delete"){
    const replacement=invText_(p.replacement);
    if(replacement)invAssert_(replacement!==old&&list.includes(replacement),"Seleccioná otra opción existente.");
    if(invCatalogUsed_(d,key,old))invAssert_(replacement,"La opción está en uso. Seleccioná un valor de reemplazo.");
    return {kind:"catalog-admin",id:key,mode,old,replacement};
  }
  const value=invLimit_(p.value,key==="conservacion"?60:200,true);
  invAssert_(!list.some(x=>!(mode==="edit"&&x===old)&&invCatalogNorm_(x)===invCatalogNorm_(value)),"El valor ya existe.");
  invAssert_(mode==="add"||value!==old,"No hay cambios para guardar.");
  return {kind:"catalog-admin",id:key,mode,old,value};
}
function invApplyCatalog_(d,e,ch){
  const key=ch.id,mode=ch.mode,old=ch.old;
  if(key==="dependencia"){
    if(mode==="add")d.dep.push([old,ch.value]);
    else if(mode==="delete")d.dep=d.dep.filter(x=>x[0]!==old);
    else{
      const dep=invDep_(d,old),before=dep[1];dep[1]=ch.value;
      for(const b of d.bienes)if(b.dep===old)b.history.push({at:e.at,by:e.by,text:"Catálogo de dependencias: "+before+" → "+ch.value+". Código conservado."});
    }
    return;
  }
  const list=invCatalogList_(d,key);
  if(mode==="add"){d.catalog[key]=[...list,ch.value];return;}
  const value=mode==="edit"?ch.value:ch.replacement;
  d.catalog[key]=mode==="edit"?list.map(x=>x===old?value:x):list.filter(x=>x!==old);
  if(value)for(const b of d.bienes)if(b[INV_CATALOG_FIELDS[key]]===old){
    b[INV_CATALOG_FIELDS[key]]=value;
    b.history.push({at:e.at,by:e.by,text:"Catálogo · "+INV_CATALOG_LABELS[key]+": "+old+" → "+value+"."});
  }
}
// Ejecución exclusiva desde el editor Apps Script, no expuesta por doPost.
// Corrige cualquier variante de mayúsculas/minúsculas de Programa 39 en la base
// operativa. No toca la planilla original, Firestore ni los números de pieza.
function normalizarPrograma39(){
  const lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    const d=invRead_(),key="procedencia",target="Programa 39";
    const list=invCatalogList_(d,key),variants=list.filter(v=>v!==target&&invCatalogNorm_(v)===invCatalogNorm_(target));
    const affected=d.bienes.filter(b=>variants.includes(b.procedencia)).length;
    if(!variants.length){console.log(JSON.stringify({ok:true,modificados:0,variantes:0,revision:d.revision}));return;}
    const changes=[];
    if(!list.includes(target))changes.push({kind:"catalog-admin",id:key,mode:"add",old:"",value:target});
    for(const v of variants)changes.push({kind:"catalog-admin",id:key,mode:"delete",old:v,replacement:target});
    const op=Utilities.getUuid(),event={op,request:JSON.stringify(["normalizarPrograma39"]),uid:"mantenimiento-inventario",at:invNow_(),by:"Soporte · mantenimiento de catálogos",changes};
    d.sheet.appendRow([op,JSON.stringify(event)]);SpreadsheetApp.flush();
    invApply_(d,event);
    console.log(JSON.stringify({ok:true,modificados:affected,variantes:variants.length,revision:d.revision+1,registros:d.bienes.length,canonicos:d.bienes.filter(b=>b.procedencia===target).length}));
  }finally{lock.releaseLock();}
}

// Mantenimiento puntual exclusivo del editor: cambia el código solo si nunca
// hubo bienes ni traslados. Las designaciones existentes se trasladan intactas.
function actualizarAulaNorteBis(){
  const lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    const d=invRead_(),old="AINb",code="AUB",value="Aula Norte Bis";
    if(!invDep_(d,old)&&invDep_(d,code)?.[1]===value){console.log(JSON.stringify({ok:true,yaActualizado:true,revision:d.revision}));return;}
    invAssert_(invDep_(d,old)?.[1]==="Aula Informática Norte Bis","Dependencia original no reconocida.");
    invAssert_(!d.bienes.some(b=>b.dep===old)&&!d.traslados.some(t=>t.from===old||t.to===old),"La dependencia tiene registros o traslados; no se modificó nada.");
    const changes=[invPlanCatalog_(d,{key:"dependencia",mode:"add",code,value})];
    const owners=invOwners_(d,old);
    if(owners.length)changes.push({kind:"owner",id:code,data:owners},{kind:"owner",id:old,data:[]});
    changes.push({kind:"catalog-admin",id:"dependencia",mode:"delete",old});
    const op=Utilities.getUuid(),event={op,request:JSON.stringify(["actualizarAulaNorteBis"]),uid:"mantenimiento-inventario",at:invNow_(),by:"Soporte · mantenimiento de catálogos",changes};
    d.sheet.appendRow([op,JSON.stringify(event)]);SpreadsheetApp.flush();
    const result=invRead_();
    invAssert_(!invDep_(result,old)&&invDep_(result,code)?.[1]===value&&result.bienes.length===d.bienes.length&&invOwners_(result,code).length===owners.length,"Se requiere revisar el evento registrado.");
    console.log(JSON.stringify({ok:true,nombre:value,codigo:code,registros:result.bienes.length,responsables:owners.length,revision:result.revision}));
  }finally{lock.releaseLock();}
}

// Vista de consulta para Soporte. Es una proyección del estado reconstruido,
// no una segunda fuente de datos. No se modifica ninguna hoja técnica.
const INV_VIEW_NAME="INVENTARIO ACTUAL";
const INV_VIEW_TECH=["CONFIG","BIENES_BASE","ORIGEN","EVENTOS"];
const INV_VIEW_HEADERS=["Número de pieza","Descripción","Dependencia","Estado de conservación","Situación","Fecha de alta","Procedencia","Tomo","Folio","Observaciones / aclaraciones","Fecha de baja","Verificado y etiquetado",...INV_TECH];
const INV_VIEW_WIDTHS=[142,220,200,150,112,110,160,75,75,340,110,140,200,150,150,150,140,120,230,140,180,150,150,150];
function invViewCell_(value){
  const s=String(value??"");
  // setValues interpreta '=' como fórmula. Conservar texto literal incluso
  // cuando contenga caracteres que una hoja de cálculo pueda interpretar.
  return /^\s*[=+\-@']/.test(s)?"'"+s:s;
}
function invViewDate_(value,original){
  const s=String(value||"");
  if(/^\d{4}-\d{2}$/.test(s))return s.slice(5)+"/"+s.slice(0,4);
  if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s.slice(8)+"/"+s.slice(5,7)+"/"+s.slice(0,4);
  return original||s;
}
function invViewRows_(d){
  return [...d.bienes].sort((a,b)=>invName_(d,a.dep).localeCompare(invName_(d,b.dep),"es",{numeric:true})||a.n-b.n).map(b=>[
    invCode_(b),b.desc,invName_(d,b.dep),b.condition,b.state,invViewDate_(b.alta,b.altaOriginal),
    b.procedencia,b.tomo,b.folio,b.observations,invViewDate_(b.baja,b.bajaOriginal),b.verified?"Sí":"No",
    ...INV_TECH.map(k=>b.spec?.[k]||"")
  ].map(invViewCell_));
}
function invViewRefresh_(d,force=false){
  const ss=d.sheet.getParent(),cols=INV_VIEW_HEADERS.length,marker="Revisión "+d.revision;
  let sh=ss.getSheetByName(INV_VIEW_NAME);
  const created=!sh;
  if(created)sh=ss.insertSheet(INV_VIEW_NAME);
  const stale=created||force||sh.getRange("A2").getValue()!==marker;
  if(stale){
    const rows=invViewRows_(d),last=rows.length+3,previous=Math.max(3,sh.getLastRow());
    if(sh.getMaxColumns()<cols)sh.insertColumnsAfter(sh.getMaxColumns(),cols-sh.getMaxColumns());
    if(sh.getMaxRows()<last)sh.insertRowsAfter(sh.getMaxRows(),last-sh.getMaxRows());
    // Marcador pendiente antes de escribir. El marcador definitivo se escribe
    // únicamente después de completar y validar la proyección.
    sh.getRange("A2").setValue("Actualización pendiente");
    if(created||force){
      sh.getRange(1,1,3,cols).breakApart();
      sh.getRange(1,2,1,cols-1).merge();sh.getRange(2,2,1,cols-1).merge();
      sh.getRange("A1").setValue("INVENTARIO ACTUAL");
      sh.getRange("B1").setValue("E.E.T.P. N° 495 · Consulta. Editá los bienes desde el Portal Institucional.");
      sh.getRange(1,1,1,cols).setBackground("#e2eaf4").setFontColor("#102b49").setFontWeight("bold");
      sh.getRange(2,1,1,cols).setBackground("#f3f6fa").setFontColor("#26384b");
      sh.getRange(3,1,1,cols).setBackground("#e7ebf0").setFontColor("#102b49").setFontWeight("bold").setWrap(true).setVerticalAlignment("middle");
      sh.setRowHeight(1,30);sh.setRowHeight(2,28);sh.setRowHeight(3,44);
      INV_VIEW_WIDTHS.forEach((w,i)=>sh.setColumnWidth(i+1,w));
      sh.setFrozenRows(3);sh.setFrozenColumns(1);sh.setTabColor("#2166a1");
    }
    sh.getRange("B2").setValue("Preparando la vista de consulta. No edites esta hoja.");
    sh.getRange(3,1,1,cols).setValues([INV_VIEW_HEADERS]);
    if(rows.length){
      const formatFrom=created||force?4:Math.max(4,previous+1);
      if(formatFrom<=last)sh.getRange(formatFrom,1,last-formatFrom+1,cols).setNumberFormat("@").setFontColor("#18293a").setBackground("#ffffff").setVerticalAlignment("middle").setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
      sh.getRange(4,1,rows.length,cols).setValues(rows);
    }
    if(previous>last)sh.getRange(last+1,1,previous-last,cols).clearContent();
    // Conservar filtros existentes si su rango no cambia; si crece, ampliar
    // el filtro sin perder los criterios de las columnas.
    const existing=sh.getFilter(),height=Math.max(2,rows.length+1);
    if(!existing||existing.getRange().getNumRows()!==height||existing.getRange().getNumColumns()!==cols){
      const criteria=existing?INV_VIEW_HEADERS.map((_,i)=>existing.getColumnFilterCriteria(i+1)):[];
      if(existing)existing.remove();
      const filter=sh.getRange(3,1,height,cols).createFilter();
      criteria.forEach((c,i)=>{if(c)filter.setColumnFilterCriteria(i+1,c);});
    }
    if(!sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).some(p=>p.getDescription()==="Vista de consulta del inventario"))sh.protect().setDescription("Vista de consulta del inventario").setWarningOnly(true);
    SpreadsheetApp.flush();
    invAssert_(sh.getLastRow()===last,"La cantidad de filas de la vista no coincide con el inventario.");
    if(rows.length)invAssert_(sh.getRange(4,1).getDisplayValue()===rows[0][0]&&sh.getRange(last,1).getDisplayValue()===rows[rows.length-1][0],"La vista no pasó el control de numeración.");
    const stamp=Utilities.formatDate(new Date(),INV_TZ,"dd/MM/yyyy HH:mm:ss");
    sh.getRange("B2").setValue("Actualizado: "+stamp+" · "+rows.length+" registros · Solo consulta");
    sh.getRange("A2").setValue(marker);SpreadsheetApp.flush();
  }
  return {sheet:sh,url:ss.getUrl()+"#gid="+sh.getSheetId(),updated:stale};
}
function invTryView_(d){
  try{d.viewUrl=invViewRefresh_(d).url;}
  catch(err){
    // La proyección es auxiliar: no convertir un evento patrimonial ya
    // confirmado en un error de guardado. Soporte reintenta al consultar.
    d.viewUrl="";console.warn("No se actualizó la vista de consulta del inventario: "+invText_(err?.message));
  }
}
// Ejecutar desde el editor de la cuenta de Soporte para crear/regenerar la
// vista y ocultar las cuatro hojas originales, solo después de verificarla.
function prepararVistaInventario(){
  const lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    const d=invRead_(),ss=d.sheet.getParent(),result=invViewRefresh_(d,true),sh=result.sheet;
    const technical=INV_VIEW_TECH.map(n=>ss.getSheetByName(n));
    invAssert_(technical.every(Boolean),"No se encontraron todas las hojas técnicas.");
    const formulas=d.bienes.length?sh.getRange(4,1,d.bienes.length,INV_VIEW_HEADERS.length).getFormulas():[];
    invAssert_(formulas.every(row=>row.every(v=>!v)),"La vista contiene fórmulas inesperadas.");
    if(sh.isSheetHidden())sh.showSheet();
    ss.setActiveSheet(sh);technical.forEach(s=>{if(!s.isSheetHidden())s.hideSheet();});
    SpreadsheetApp.flush();
    invAssert_(technical.every(s=>s.isSheetHidden())&&!sh.isSheetHidden(),"No se pudo completar la ocultación de las hojas técnicas.");
    console.log(JSON.stringify({ok:true,revision:d.revision,registros:d.bienes.length,activas:d.bienes.filter(b=>b.state==="Activo").length,trasladadas:d.bienes.filter(b=>b.state==="Trasladado").length,bajas:d.bienes.filter(b=>b.state==="Baja").length,hojasTecnicasOcultas:technical.length,url:result.url}));
  }finally{lock.releaseLock();}
}

// Mantenimiento exclusivo del editor. Corrige AUB a ANB sin cambiar el nombre,
// los responsables ni el historial. No se expone como acción del servicio web.
function corregirCodigoAulaNorteBis(){
  const lock=LockService.getScriptLock();lock.waitLock(25000);
  try{
    const d=invRead_(),old="AUB",code="ANB",value="Aula Norte Bis";
    if(!invDep_(d,old)&&invDep_(d,code)?.[1]===value){
      invTryView_(d);
      console.log(JSON.stringify({ok:true,yaActualizado:true,codigo:code,revision:d.revision}));return;
    }
    invAssert_(invDep_(d,old)?.[1]===value,"Dependencia original no reconocida.");
    invAssert_(!d.dep.some(([c])=>invCatalogNorm_(c)===invCatalogNorm_(code))&&!invOwners_(d,code).length,"El código de destino ya existe.");
    invAssert_(!d.bienes.some(b=>[old,code].includes(b.dep))&&!d.traslados.some(t=>[old,code].includes(t.from)||[old,code].includes(t.to)),"La dependencia tiene bienes o traslados; no se modificó nada.");
    const owners=invOwners_(d,old),changes=[];
    if(owners.length)changes.push({kind:"owner",id:old,data:[]});
    changes.push({kind:"catalog-admin",id:"dependencia",mode:"delete",old},{kind:"catalog-admin",id:"dependencia",mode:"add",old:code,value});
    if(owners.length)changes.push({kind:"owner",id:code,data:owners});
    const op=Utilities.getUuid(),event={op,request:JSON.stringify(["corregirCodigoAulaNorteBis"]),uid:"mantenimiento-inventario",at:invNow_(),by:"Soporte · corrección de código",changes};
    d.sheet.appendRow([op,JSON.stringify(event)]);SpreadsheetApp.flush();
    const result=invRead_();
    invAssert_(!invDep_(result,old)&&invDep_(result,code)?.[1]===value&&JSON.stringify(result.bienes)===JSON.stringify(d.bienes)&&JSON.stringify(result.traslados)===JSON.stringify(d.traslados)&&JSON.stringify(invOwners_(result,code))===JSON.stringify(owners)&&!invOwners_(result,old).length,"Se requiere revisar el evento registrado.");
    invTryView_(result);
    console.log(JSON.stringify({ok:true,nombre:value,codigo:code,registros:result.bienes.length,responsables:owners.length,revision:result.revision,siguiente:code+" - "+String(invNext_(result,code)).padStart(4,"0"),vistaActualizada:Boolean(result.viewUrl)}));
  }finally{lock.releaseLock();}
}
