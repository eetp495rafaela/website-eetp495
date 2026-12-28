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
 for(const role of ['DOCENTE','DOCENTE_APOYO','SECRETARIA','DIRECCION','PRECEPTORIA']){let m=mock(role);assert.equal(m.eval('canAny()'),false);assert.equal(m.eval('canEdit("ELK")'),false);m.eval('refreshNav()');assert.doesNotMatch(m.node('tabs').innerHTML,/Permisos|Catálogos/);m.eval('renderInventory()');assert.doesNotMatch(m.node('content').innerHTML,/Alta de bien/);}
});
test('responsable: solo su dependencia editable; Soporte tiene acceso total',()=>{
 let m=mock('DOCENTE',['ELK']);assert.equal(m.eval('canEdit("ELK")'),true);assert.equal(m.eval('canEdit("ELE")'),false);m.eval('renderInventory()');assert.match(m.node('content').innerHTML,/Alta de bien/);
 m=mock('SOPORTE',[],true);m.eval('refreshNav()');assert.match(m.node('tabs').innerHTML,/Permisos/);assert.equal(m.eval('canEdit("ELE")'),true);assert.equal(m.eval('responsible("ELK")'),'teacher@example.test');
});
test('filtros locales y exportación PDF solo de resultados seleccionados',()=>{
 const m=mock('DOCENTE');assert.equal(m.eval('inventoryRows().length'),2);m.eval('filters.dep="ELK"');assert.equal(m.eval('inventoryRows().length'),1);
 const report=m.eval('printReportHTML()');assert.match(report,/ELK - 0001/);assert.doesNotMatch(report,/ELE - 0001/);assert.match(report,/E.E.T.P. N° 495/);assert.match(report,/UNI-T/);
 assert.match(source,/window\.print\(\)/);assert.match(html,/@media print/);assert.match(html,/portal-theme-sun/);assert.match(html,/portal-theme-moon/);
});
test('los cuatro portales enlazan inventario; Alumno no tiene acceso y PWA no almacena la aplicación',()=>{
 for(const portal of ['admin','docentes','docentes-apoyo','gestion'])assert.match(read(portal+'/index.html'),/href="\.\.\/inventario\/"/);
 assert.doesNotMatch(read('alumnos/index.html'),/href="\.\.\/inventario\/"/);
 const sw=read('sw.js');assert.match(sw,/"inventario"/);assert.match(sw,/CACHE_PREFIX \+ "v25"/);assert.match(sw,/await cache\.put\(OFFLINE, response\)/);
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
