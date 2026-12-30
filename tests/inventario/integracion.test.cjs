const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const source=read('inventario/inventario.js'),html=read('inventario/index.html');
const item={id:'x',assetId:'x',dep:'ELK',n:1,desc:'Multímetro Digital',condition:'Excelente',state:'Activo',spec:{'Marca / modelo':'UNI-T'},history:[],verified:true,observations:'Prueba',alta:'2021-09',procedencia:'Programa 39'};
function mock(role,deps=[],support=false){
 const nodes=new Map(),node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',hidden:true,addEventListener(){},setAttribute(){},querySelectorAll(){return []},insertAdjacentHTML(_,v){this.innerHTML+=v}});return nodes.get(id)};
 const ctx=vm.createContext({document:{getElementById:node,querySelector:()=>({getAttribute:()=>'../assets/img/logo.png'}),documentElement:{dataset:{}},body:{style:{},hasAttribute:()=>false}},window:{},localStorage:{getItem:()=>null,setItem(){}},console,Intl,Date,URL,setTimeout,clearTimeout});
 const code=source.replace(/^import .*;$/m,'').split('setTheme();\nfunction start()')[0].replace(/\$\("themeBtn"\)\.addEventListener[\s\S]*$/,'').replace('window.addEventListener("afterprint",endPrinting);','');
 vm.runInContext(code,ctx);ctx.testData={revision:0,dep:[['ELK','Electrónica'],['ELE','Electricidad']],catalog:{descripcion:['Multímetro Digital'],procedencia:['Programa 39']},bienes:[item,{...item,id:'y',dep:'ELE',n:1}],traslados:[],owners:support?{ELK:{id:'teacher@example.test',name:'Docente de Taller'}}:{},access:{support,deps},name:'Usuario',role};
 vm.runInContext('setData(testData)',ctx);
 return {ctx,node,eval:(js)=>vm.runInContext(js,ctx)};
}
test('el inventario utiliza sesión institucional, no selector de roles ni persistencia de datos',()=>{
 assert.match(html,/data-roles-permitidos="SOPORTE,DOCENTE,DOCENTE_APOYO,DIRECCION,SECRETARIA,PRECEPTORIA,ASISTENTE_ADMINISTRATIVO"/);
 assert.match(html,/proteger-portal\.js/);assert.doesNotMatch(html,/Simular acceso|Restablecer prueba|datos de ejemplo/);
 assert.match(source,/user\.getIdToken\(\)/);assert.match(source,/obtenerTokenAppCheckPortal\(\)/);assert.match(source,/credentials:"omit"/);
 assert.doesNotMatch(source,/localStorage\.setItem\([^,]+,JSON\.stringify\(db\)/);
});
test('lectura: gestión y docente sin dependencia no editan ni solicitan traslados',()=>{
 for(const role of ['DOCENTE','DOCENTE_APOYO','SECRETARIA','DIRECCION','PRECEPTORIA','ASISTENTE_ADMINISTRATIVO']){let m=mock(role);assert.equal(m.eval('canAny()'),false);assert.equal(m.eval('canEdit("ELK")'),false);m.eval('refreshNav()');assert.doesNotMatch(m.node('tabs').innerHTML,/Permisos|Catálogos/);m.eval('renderInventory()');assert.doesNotMatch(m.node('content').innerHTML,/Alta de bien/);assert.match(m.node('content').innerHTML,/Exportar PDF/);}
});
test('responsable: solo su dependencia editable; Soporte tiene acceso total',()=>{
 let m=mock('DOCENTE',['ELK']);assert.equal(m.eval('canEdit("ELK")'),true);assert.equal(m.eval('canEdit("ELE")'),false);m.eval('renderInventory()');assert.match(m.node('content').innerHTML,/Alta de bien/);
 m=mock('SOPORTE',[],true);m.eval('refreshNav()');assert.match(m.node('tabs').innerHTML,/Permisos/);assert.equal(m.eval('canEdit("ELE")'),true);assert.equal(m.eval('responsible("ELK")'),'teacher@example.test');
});
test('el filtro Dependencia ordena por nombre en español, conserva selección y códigos sin modificar catálogo',()=>{
 const deps=[['Z','Taller Mecánico'],['ELK','Electrónica'],['A10','Aula 10'],['ELE','Electricidad'],['A2','Aula 2'],['BIO','Ámbito de Biología'],['ADM','Administración']];
 for(const [role,access,support] of [['DOCENTE',[],false],['SOPORTE',[],true],['SECRETARIA',['ELE'],false]]){
  const m=mock(role,access,support);m.ctx.testData.dep=deps; m.eval('setData(testData);filters.dep="ELE";renderInventory()');
  const select=m.node('content').innerHTML.match(/<select id="dep">([\s\S]*?)<\/select>/)[1];
  assert.deepEqual([...select.matchAll(/<option value="([^"]*)"[^>]*>(.*?)<\/option>/g)].map(x=>[x[1],x[2]]),[
   ['','Todas las dependencias'],['ADM','Administración'],['BIO','Ámbito de Biología'],['A2','Aula 2'],['A10','Aula 10'],['ELE','Electricidad'],['ELK','Electrónica'],['Z','Taller Mecánico']
  ]);
  assert.match(select,/<option value="ELE" selected>Electricidad<\/option>/);
  assert.equal(m.eval('inventoryRows().length'),1);
  assert.equal(m.eval('inventoryRows()[0].dep'),'ELE');
  assert.deepEqual(m.ctx.testData.dep,deps);assert.equal(m.eval('DEP[0][0]'),'Z');
  assert.match(m.eval('selectDeps("",DEP.filter(([d])=>d!=="ELE"),"Seleccionar destino")'),/^<option value="" selected>Seleccionar destino<\/option><option value="Z">Taller Mecánico/);
 }
 assert.match(html,/inventario\.js\?v=7/);
});
test('alta: dependencias autorizadas ordenadas, selector de cantidad sólo con backend compatible y no en edición',()=>{
 const m=mock('DOCENTE',['ELK','A2']);m.ctx.testData.dep=[['ELK','Electrónica'],['ELE','Electricidad'],['A2','Aula 2']];
 m.ctx.testData.altaMultiple=true;m.eval('setData(testData); openModal=(title,body,footer)=>{$("modalBody").innerHTML=body;$("modalFooter").innerHTML=footer};');
 m.node('f_dep').value='ELK';m.node('f_cantidad').value='1';m.node('f_desc').value='Multímetro Digital';m.eval('showForm()');
 const html=m.node('modalBody').innerHTML;
 assert.match(html,/<select id="f_dep"[^>]*><option value="A2">Aula 2<\/option><option value="ELK" selected>Electrónica<\/option>/);
 const q=html.match(/<select id="f_cantidad"[^>]*>([\s\S]*?)<\/select>/)[1];
 assert.deepEqual([...q.matchAll(/<option value="(\d+)"[^>]*>/g)].map(x=>Number(x[1])),[1,2,3,4,5,6,7,8,9,10]);
 assert.match(q,/<option value="1" selected>/);
 assert.equal(m.node('nextCode').value,'ELK - 0002');
 m.eval('showForm("x")');assert.doesNotMatch(m.node('modalBody').innerHTML,/id="f_cantidad"/);
 m.eval('db.altaMultiple=false;showForm()');assert.doesNotMatch(m.node('modalBody').innerHTML,/id="f_cantidad"/);
});
test('filtros locales y exportación PDF solo de resultados seleccionados',()=>{
 const m=mock('DOCENTE');assert.equal(m.eval('inventoryRows().length'),2);m.eval('filters.dep="ELK"');assert.equal(m.eval('inventoryRows().length'),1);
 const report=m.eval('printReportHTML()');assert.match(report,/ELK - 0001/);assert.doesNotMatch(report,/ELE - 0001/);assert.match(report,/E.E.T.P. N° 495/);assert.match(report,/UNI-T/);
 assert.match(source,/window\.print\(\)/);assert.match(html,/@media print/);assert.match(html,/portal-theme-sun/);assert.match(html,/portal-theme-moon/);
});
test('los cuatro portales enlazan inventario; Alumno no tiene acceso y PWA no almacena la aplicación',()=>{
 for(const portal of ['admin','docentes','docentes-apoyo','gestion'])assert.match(read(portal+'/index.html'),/href="\.\.\/inventario\/"/);
 assert.doesNotMatch(read('alumnos/index.html'),/href="\.\.\/inventario\/"/);
 const sw=read('sw.js');assert.match(sw,/"inventario"/);assert.match(sw,/CACHE_PREFIX \+ "v36"/);assert.match(sw,/await cache\.put\(OFFLINE, response\)/);
});
test('mutaciones delegadas al servidor con revisión y UUID, sin alertas o confirmaciones nativas',()=>{
 assert.match(source,/api\(action,payload,crypto\.randomUUID\(\),db\.revision\)/);
 assert.match(source,/needsRefresh=true/);assert.match(source,/mutate\("solicitar"/);assert.match(source,/mutate\("baja"/);assert.match(source,/mutate\("permiso"/);
 assert.doesNotMatch(source,/\b(?:alert|confirm|prompt)\s*\(/);
});

test('backend obtiene clave privada desde propiedades y rechaza configuración faltante',()=>{
 const gs=read('docs/inventario/Inventario.gs');
 const ctx=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='FIREBASE_API_KEY'?'clave-de-prueba':null})}});
 vm.runInContext(gs,ctx);assert.equal(ctx.invApiKey_(),'clave-de-prueba');
 assert.doesNotMatch(gs,/AIza[\w-]+/);
 ctx.PropertiesService={getScriptProperties:()=>({getProperty:()=>null})};
 assert.throws(()=>ctx.invApiKey_(),/Falta configurar la autenticación/);
});
test('backend diferencia el rechazo de identidad del de perfil sin exponer credenciales',()=>{
 const calls=[],warnings=[],ctx=vm.createContext({console:{warn:m=>warnings.push(m)},PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'clave + de prueba'})},UrlFetchApp:{fetch:(url,options)=>{calls.push({url,options});return {getResponseCode:()=>403,getContentText:()=> '{"error":{"message":"secreto"}}'};}}});
 vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 const req={idToken:'x'.repeat(140),appCheckToken:'y'.repeat(80),role:'SOPORTE'};
 assert.throws(()=>ctx.invAuth_(req),/identidad, HTTP 403/);
 assert.match(calls[0].url,/key=clave%20%2B%20de%20prueba$/);
 assert.equal(calls[0].options.headers['X-Firebase-AppCheck'],req.appCheckToken);
 assert.equal(JSON.parse(calls[0].options.payload).idToken,req.idToken);
 assert.throws(()=>ctx.invFirestore_({token:req.idToken,appCheck:req.appCheckToken},'/usuarios/test'),/perfil, HTTP 403/);
 assert.equal(calls[1].options.headers.Authorization,'Bearer '+req.idToken);
 assert.equal(calls[1].options.headers['X-Firebase-AppCheck'],req.appCheckToken);
 assert.doesNotMatch(warnings.join(' '),/secreto|clave de prueba|xxxxxxxx/);
 ctx.UrlFetchApp.fetch=()=>{throw Error('clave secreta en URL');};
 assert.throws(()=>ctx.invAuth_(req),e=>e.message==='No se pudo validar la autorización institucional (identidad).');
});

test('permisos: muestra todos los responsables y permite filtrar por cualquiera de ellos',()=>{
 const m=mock('SOPORTE',[],true);
 m.eval('db.ownerLists={ELK:[{id:"a@school.test",name:"Ana Docente"},{id:"b@school.test",name:"Beto Docente"}]}');
 m.eval('renderOwners()');assert.match(m.node('ownersResult').innerHTML,/Ana Docente/);assert.match(m.node('ownersResult').innerHTML,/Beto Docente/);
 m.eval('ownerFilter="Beto";renderOwners()');assert.match(m.node('ownersResult').innerHTML,/Electrónica/);assert.doesNotMatch(m.node('ownersResult').innerHTML,/Electricidad/);
 const choices=m.eval('ownerChoiceHTML([{id:"a",name:"Ana"},{id:"b",name:"Beto"}],new Set(["a","b"]),"")');
 assert.equal((choices.match(/ checked/g)||[]).length,2);
 assert.match(html,/owner-choice-list/);assert.match(html,/accent-color:var\(--blue\)/);
});
test('el listado docente se reutiliza en memoria y solo se actualiza fuera del plazo o explícitamente',async()=>{
 const m=mock('SOPORTE',[],true);
 m.eval('var calls=0;api=async()=>{calls++;return {teachers:[{id:"a",name:"Ana"}]}};');
 await m.eval('loadEligible()');await m.eval('loadEligible()');assert.equal(m.eval('calls'),1);
 await m.eval('loadEligible(true)');assert.equal(m.eval('calls'),2);
 m.eval('eligibleAt=Date.now()-ELIGIBLE_TTL-1');await m.eval('loadEligible()');assert.equal(m.eval('calls'),3);
});
test('backend: responsables de todos los roles institucionales, historial anterior y edición independiente del rol de ingreso',()=>{
 const ctx=vm.createContext({});vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 const a={id:'a@school.test',name:'Ana'},b={id:'b@school.test',name:'Beto'},d={owners:{ELK:a,AIC:[a,b]}};
 for(const role of ['DOCENTE','DOCENTE_APOYO','DIRECCION','SECRETARIA','PRECEPTORIA','ASISTENTE_ADMINISTRATIVO']){
  for(const [email,deps] of [[a.id,['ELK','AIC']],[b.id,['AIC']],['c@school.test',[]]]){
   const r=ctx.invAccess_(d,{role,email});assert.deepEqual(Array.from(r.deps),deps);
  }
  const m=mock(role,['ELK']);assert.equal(m.eval('canEdit("ELK")'),true);assert.equal(m.eval('canEdit("ELE")'),false);m.eval('renderInventory()');assert.match(m.node('content').innerHTML,/Alta de bien/);m.eval('refreshNav()');assert.doesNotMatch(m.node('tabs').innerHTML,/Permisos|Catálogos/);
 }
 assert.equal(ctx.invAccess_(d,{role:'ALUMNO',email:a.id}).deps.length,0);
 assert.equal(ctx.invAccess_(d,{role:'SOPORTE',email:'s'}).support,true);
 const r=ctx.invPublic_(d,{role:'SOPORTE',name:'Soporte'},{});assert.equal(r.ownerLists.AIC.length,2);assert.equal(r.owners.AIC.id,a.id);
 assert.deepEqual(Object.keys(ctx.invPublic_(d,{role:'DIRECCION'},{}).ownerLists),[]);
 assert.throws(()=>ctx.invOwnerIds_(d,{dep:'AIC',teacher:a.id}),/Actualizá/);
 assert.throws(()=>ctx.invOwnerIds_(d,{dep:'AIC',teachers:'a'}),/Selección/);
 assert.deepEqual(Array.from(ctx.invOwnerIds_(d,{dep:'AIC',teachers:[a.id,a.id.toUpperCase(),b.id]})),[a.id,b.id]);
 delete d.owners.AIC;assert.equal(ctx.invAccess_(d,{role:'SECRETARIA',email:b.id}).deps.length,0);
});
test('designaciones: solo perfiles nuevos, sin consultas de Taller ni ciclo, excluye cuentas no autorizadas',()=>{
 const ctx=vm.createContext({Utilities:{formatDate:()=> '2026-12-28'}});vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 const roles={'b@school.test':'SECRETARIA','c@school.test':'DOCENTE_APOYO','d@school.test':'DOCENTE','s@school.test':'ALUMNO'};
 let calls=[];
 ctx.invFirestore_=(actor,path)=>{calls.push(path);const id=decodeURIComponent(path.split('/').pop());return {fields:{estado:{stringValue:"ACTIVO"},rol:{stringValue:roles[id]||"DIRECCION"},nombreCompleto:{stringValue:"Persona"}}}};
 const a={id:'a@school.test',name:'Ana'},d={owners:{ELK:[a]},dep:[['ELK','Electrónica']]},support={role:'SOPORTE'};
 const result=ctx.invChooseOwners_(d,support,{dep:'ELK',teachers:[a.id,'b@school.test','c@school.test','d@school.test']});
 assert.equal(result.length,4);assert.equal(calls.length,3);assert.ok(calls.every(p=>p.startsWith('/usuarios/')));
 ctx.invChooseOwners_(d,support,{dep:'ELK',teachers:[]});ctx.invChooseOwners_(d,support,{dep:'ELK',teachers:[a.id]});assert.equal(calls.length,3);
 assert.throws(()=>ctx.invChooseOwners_(d,{role:'DOCENTE'},{dep:'ELK',teachers:['x@school.test']}),/Soporte/);
 assert.throws(()=>ctx.invChooseOwners_(d,support,{dep:'ELK',teachers:['s@school.test']}),/cuenta institucional activa/);
 for(const p of [{rol:'ALUMNO',estado:'ACTIVO'},{rol:'DOCENTE',roles:['ALUMNO'],estado:'ACTIVO'},{rol:'DOCENTE',estado:'INACTIVO'},{rol:'DIRECCION',estado:'ACTIVO',fechaFinAcceso:'2026-12-27'},{rol:'OTRO',estado:'ACTIVO'}])assert.equal(ctx.invStaffProfile_(p),false);
 for(const rol of ['SOPORTE','DOCENTE','DOCENTE_APOYO','DIRECCION','SECRETARIA','PRECEPTORIA','ASISTENTE_ADMINISTRATIVO'])assert.equal(ctx.invStaffProfile_({rol,estado:'ACTIVO'}),true);
});
test('listado de responsables: solo Soporte, una consulta por roles y campos mínimos, sin alumnos ni cuentas vencidas',()=>{
 const ctx=vm.createContext({Utilities:{formatDate:()=> '2026-12-28'}});vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 let calls=[];
 const doc=(name,rol,estado='ACTIVO',extra={})=>({document:{name:'projects/test/databases/(default)/documents/usuarios/'+name+'@school.test',fields:{rol:{stringValue:rol},estado:{stringValue:estado},nombreCompleto:{stringValue:name},...extra}}});
 ctx.invFirestore_=(a,path,body)=>{calls.push({path,body});return [doc('Ana','DOCENTE'),doc('Beto','DIRECCION'),doc('Cami','DOCENTE_APOYO'),doc('Estudiante','ALUMNO'),doc('Inactiva','SECRETARIA','INACTIVO'),doc('Vencida','PRECEPTORIA','ACTIVO',{fechaFinAcceso:{stringValue:'2026-12-27'}}),{},doc('Doble','DOCENTE','ACTIVO',{roles:{arrayValue:{values:[{stringValue:'DOCENTE'},{stringValue:'SECRETARIA'}]}}})]};
 assert.throws(()=>ctx.invTeachers_({role:'DOCENTE'}),/Soporte/);assert.equal(calls.length,0);
 const rows=ctx.invTeachers_({role:'SOPORTE'});assert.deepEqual(Array.from(rows,r=>r.name),['Ana','Beto','Cami','Doble']);assert.equal(calls.length,1);
 const q=calls[0].body.structuredQuery;assert.equal(q.from[0].collectionId,'usuarios');assert.equal(q.where.compositeFilter.op,'OR');assert.deepEqual(Array.from(q.where.compositeFilter.filters,f=>f.fieldFilter.op),['IN','ARRAY_CONTAINS_ANY']);assert.doesNotMatch(JSON.stringify(q),/ALUMNO|asignaciones_docentes|ciclo_lectivo/);
 const m=mock('SOPORTE',[],true);assert.match(m.eval('ownerChoiceHTML([{id:"b",name:"Beto",roles:["DIRECCION"]}],new Set(),"Dirección")'),/Beto/);
});
test('navegación: un único enlace Inventario Escolar en cada menú, sin planilla externa ni restricción de Taller',()=>{
 for(const portal of ['docentes','gestion','docentes-apoyo']){
  const h=read(portal+'/index.html'),nav=h.match(/<nav[^>]*id="side-nav"[\s\S]*?<\/nav>/)[0],footer=h.match(/<div class="side-footer">[\s\S]*?<\/aside>/)[0];
  const links=[...nav.matchAll(/<a\b[^>]*href="\.\.\/inventario\/"[^>]*>[\s\S]*?<\/a\s*>/g)];
  assert.equal(links.length,1,portal);assert.match(links[0][0],/Inventario Escolar/);assert.doesNotMatch(links[0][0].split('>')[0],/data-solo-docente-taller|\bhidden\b|target="_blank"/);assert.doesNotMatch(footer,/href="\.\.\/inventario\/"/);assert.doesNotMatch(h,/1DOCCY-1cXT2BWGwQdeYaRG3r4FasH5ICI-MXOsqyGuQ/);
  if(portal==='docentes')assert.match(links[0][0],/data-tool="\.\.\/inventario\/"[\s\S]*data-acceso-docente-limitado/);
 }
 assert.match(read('assets/js/portales/docentes-2027.js'),/if \(!href\.startsWith\("#"\)\)/);
 assert.match(read('assets/js/portales/gestion-2027.js'),/if \(!h\.startsWith\("#"\)\) return/);
 assert.match(read('assets/js/docentes-apoyo-navegacion.js'),/document\.querySelectorAll\("#side-nav \.nav-item"\)/);
});
test('contraste de ambos temas: texto principal, secundario, estados y acentos sobre sus superficies',()=>{
 const root=html.match(/:root\{([^}]+)\}/)[1],dark=html.match(/html\[data-theme=dark\]\{([^}]+)\}/)[1];
 const vars=s=>Object.fromEntries([...s.matchAll(/(--[\w-]+):\s*(#[\da-f]{3,6})(?=;|$)/gi)].map(m=>[m[1],m[2]]));
 const light=vars(root),night={...light,...vars(dark)};
 const luminance=hex=>{let h=hex.slice(1);if(h.length===3)h=[...h].map(c=>c+c).join('');const v=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return v[0]*.2126+v[1]*.7152+v[2]*.0722;};
 for(const [name,p] of [['claro',light],['oscuro',night]]){
  for(const [f,b] of [['--texto','--fondo'],['--texto','--surface'],['--texto','--head'],['--texto-suave','--surface'],['--texto-suave','--fondo'],['--texto-suave','--head'],['--success','--successbg'],['--warn','--warnbg'],['--danger','--dangerbg'],['--muted','--mutedbg'],['--blue','--bluebg'],['--blue','--surface'],['--danger','--surface']]){
   const a=luminance(p[f]),z=luminance(p[b]);const ratio=(Math.max(a,z)+.05)/(Math.min(a,z)+.05);assert.ok(ratio>=4.5,name+' '+f+' sobre '+b+' = '+ratio.toFixed(2));
  }
 }
 assert.equal(night['--texto'],'#ffffff');assert.match(html,/html\[data-theme="dark"\]\{color-scheme:dark\}/);
 assert.match(html,/input::placeholder,textarea::placeholder\{opacity:1\}/);
 assert.match(html,/\.notice a\{color:var\(--blue\)/);
});

test('Catálogos: cuatro listas editables solo desde Soporte y estados dinámicos',()=>{
 const m=mock('SOPORTE',[],true);m.eval('testData.catalog.conservacion=["Excelente","En reparación"];setData(testData);renderCatalogs()');
 const markup=m.node('content').innerHTML;for(const v of ['Descripciones','Procedencias','Dependencias','Estados de conservación','En reparación','Agregar','Editar','Eliminar'])assert.ok(markup.includes(v));
 assert.match(m.eval('catalogKey("  PROGRAMA 39 ")'),/^programa 39$/);assert.equal(m.eval('STATES.includes("En reparación")'),true);
 const readOnly=mock('DOCENTE',['ELK']);readOnly.eval('renderCatalogs()');assert.doesNotMatch(readOnly.node('content').innerHTML,/Editar|Eliminar/);
 assert.match(html,/catalog-row/);assert.match(html,/min-height:44px/);
});
test('Google Sheets privado: URL solo para Soporte, sin enlaces para otros responsables',()=>{
 const url="https://docs.google.com/spreadsheets/d/privada-test/edit#gid=4321",m=mock('SOPORTE',[],true);
 m.ctx.testData.sheetUrl=url;m.eval('setData(testData)');assert.equal(m.node('sheetLink').hidden,false);assert.equal(m.node('sheetLink').href,url);
 const readOnly=mock('DOCENTE',['ELK']);readOnly.ctx.testData.sheetUrl=url;readOnly.eval('setData(testData)');assert.equal(readOnly.node('sheetLink').hidden,true);
 const ctx=vm.createContext({});vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 const d={owners:{},catalog:{},viewUrl:url,sheet:{getParent:()=>({getUrl:()=>url.split("#")[0]})}};
 assert.equal(ctx.invPublic_(d,{role:'SOPORTE'},{}).sheetUrl,url);
 assert.equal(ctx.invPublic_(d,{role:'DOCENTE'},{}).sheetUrl,undefined);
 delete d.viewUrl;assert.equal(ctx.invPublic_(d,{role:'SOPORTE'},{}).sheetUrl,undefined);
 assert.match(html,/id="sheetLink" target="_blank" rel="noopener noreferrer" hidden/);
});
test('PDF agrupa todos los resultados filtrados por dependencia con encabezado repetible',()=>{
 const m=mock('SOPORTE',[],true),report=m.eval('printReportHTML()');
 assert.match(report,/Electrónica · ELK · 1 registro/);assert.match(report,/Electricidad · ELE · 1 registro/);
 assert.equal((report.match(/class="print-dependency"/g)||[]).length,2);
 m.eval('filters.dep="ELK"');assert.doesNotMatch(m.eval('printReportHTML()'),/Electricidad · ELE/);assert.match(html,/display:table-header-group/);
});
test('backend: opciones case-insensitive, reasignación histórica y código fijo de dependencia',()=>{
 const ctx=vm.createContext({});vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 const d={dep:[['ELK','Electrónica']],catalog:{descripcion:['Multímetro Digital'],procedencia:['Programa 39','programa 39']},bienes:[{...item,procedencia:'programa 39',history:[],state:'Baja'}],traslados:[],owners:{}};
 const actor={name:'Soporte',uid:'test'},support={support:true,deps:[]},run=p=>{const e=ctx.invPlan_(d,actor,support,'catalogo-gestionar',p);ctx.invApply_(d,e)};
 assert.throws(()=>ctx.invPlan_(d,actor,{support:false,deps:['ELK']},'catalogo-gestionar',{key:'procedencia',mode:'add',value:'X'}),/Soporte/);
 assert.throws(()=>run({key:'procedencia',mode:'add',value:'PROGRAMA 39'}),/ya existe/);
 assert.throws(()=>run({key:'procedencia',mode:'delete',old:'programa 39'}),/reemplazo/);
 run({key:'procedencia',mode:'delete',old:'programa 39',replacement:'Programa 39'});
 assert.equal(d.bienes[0].procedencia,'Programa 39');assert.equal(d.bienes[0].state,'Baja');assert.equal(d.bienes[0].history.length,1);
 run({key:'conservacion',mode:'add',value:'En reparación'});assert.ok(d.catalog.conservacion.includes('En reparación'));
 assert.throws(()=>run({key:'dependencia',mode:'delete',old:'ELK'}),/bienes/);
 run({key:'dependencia',mode:'edit',old:'ELK',value:'Taller Electrónica'});assert.equal(d.dep[0][0],'ELK');assert.equal(d.bienes[0].n,1);
});
test('inventario oficial 2027: encabezado y PDF sin textos de prueba; acciones adaptadas al móvil',()=>{
 assert.match(html,/Inventario institucional · Registro oficial/);assert.match(html,/Vigente desde el ciclo lectivo 2027/);
 assert.doesNotMatch(html,/Integración de prueba/);assert.match(html,/\.title-row\{flex-direction:column;align-items:stretch\}/);
 const m=mock('SOPORTE',[],true);assert.match(m.eval('printReportHTML()'),/Registro oficial/);assert.doesNotMatch(m.eval('printReportHTML()'),/Integración de prueba/);
});
test('Vista de Google Sheets: todos los bienes, códigos, historial patrimonial, fechas y texto literal',()=>{
 const ctx=vm.createContext({});vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 const d={dep:[["ELK","Electrónica"],["AUB","Aula Norte Bis"]],bienes:[
 {dep:"ELK",n:7,desc:"=IMPORTXML(1)",condition:"Bueno",state:"Trasladado",alta:"2021-09",procedencia:"Programa 39",observations:"=1+1",verified:true,spec:{"Memoria RAM":"4 GB"}},
 {dep:"AUB",n:1,desc:"Banco",condition:"Regular",state:"Baja",baja:"2026-12-29",verified:false,spec:{}},
 {dep:"AUB",n:3,desc:"PC",condition:"Excelente",state:"Activo",altaOriginal:"Sin dato",spec:{}}]};
 const original=JSON.stringify(d);const rows=ctx.invViewRows_(d);
 assert.equal(rows.length,3);assert.equal(rows[0][0],"AUB - 0001");assert.equal(rows[0][4],"Baja");assert.equal(rows[0][10],"29/12/2026");assert.equal(rows[1][4],"Activo");assert.equal(rows[1][5],"Sin dato");
 assert.equal(rows[2][0],"ELK - 0007");assert.equal(rows[2][1],"'=IMPORTXML(1)");assert.equal(rows[2][9],"'=1+1");assert.equal(rows[2][5],"09/2021");assert.equal(rows[2][11],"Sí");assert.ok(rows[2].includes("4 GB"));assert.equal(JSON.stringify(d),original);
});
test('La proyección se repara sin comprometer una operación confirmada ni devolver URL técnica',()=>{
 const ctx=vm.createContext({console:{warn(){}}});vm.runInContext(read('docs/inventario/Inventario.gs'),ctx);
 const d={revision:14,bienes:[],viewUrl:"old"};
 ctx.invViewRefresh_=()=>{throw Error("sin cuota Sheets")};ctx.invTryView_(d);assert.equal(d.viewUrl,"");assert.equal(d.revision,14);
 ctx.invViewRefresh_=()=>({url:"https://docs.google.com/spreadsheets/d/private/edit#gid=9"});ctx.invTryView_(d);assert.match(d.viewUrl,/#gid=9$/);
 const gs=read('docs/inventario/Inventario.gs');assert.match(gs,/if\(action==="listar"\)\{if\(access.support\)invTryView_\(d\)/);assert.match(gs,/invApply_\(d,event\);d.revision\+\+;\s*invTryView_\(d\);/);
 assert.match(gs,/technical\.every\(s=>s.isSheetHidden\(\)\)/);assert.match(gs,/sh\.protect\(\)\.setDescription\("Vista de consulta del inventario"\)\.setWarningOnly\(true\)/);
});
