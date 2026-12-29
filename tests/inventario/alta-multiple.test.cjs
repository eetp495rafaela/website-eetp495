const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const gs=fs.readFileSync(path.join(__dirname,'../../docs/inventario/Inventario.gs'),'utf8');
const clone=v=>JSON.parse(JSON.stringify(v));
const actor={uid:'soporte',email:'s@example.test',name:'Soporte',role:'SOPORTE'};
const values={desc:'Multímetro Digital',condition:'Bueno',procedencia:'Programa 39',alta:'2026-12',tomo:'3',folio:'4',observations:'Datos comunes',verified:false,spec:{'Marca / modelo':'UNI-T'}};
function fixture(){
 let i=0;const initial={dep:[['ELK','Electrónica'],['ELE','Electricidad']],catalog:{descripcion:['Multímetro Digital'],procedencia:['Programa 39']},bienes:[{id:'old',assetId:'old',dep:'ELK',n:15,state:'Baja',history:[]},{id:'other',assetId:'other',dep:'ELE',n:99,state:'Activo',history:[]}],traslados:[],owners:{},revision:0,events:{}};
 const ctx=vm.createContext({Utilities:{getUuid:()=>String(++i).padStart(36,'0')},console});
 vm.runInContext(gs,ctx);
 return {ctx,d:clone(initial),initial};
}
test('alta individual anterior y alta múltiple generan códigos correlativos e identidades únicas sin reutilizar bajas',()=>{
 const {ctx,d}=fixture();
 const access={support:true,deps:[]};
 let one=ctx.invPlan_(d,actor,access,'alta',{dep:'ELK',values});
 ctx.invApply_(d,one);assert.equal(d.bienes.at(-1).n,16);
 const many=ctx.invPlan_(d,actor,access,'alta-multiple',{dep:'ELK',cantidad:5,values});
 assert.equal(d.bienes.length,3);assert.equal(many.changes.length,1);
 ctx.invApply_(d,many);
 const added=d.bienes.slice(-5);
 assert.deepEqual(added.map(b=>b.n),[17,18,19,20,21]);
 assert.equal(new Set(added.map(b=>b.id)).size,5);
 for(const b of added){assert.equal(b.id,b.assetId);assert.equal(b.desc,values.desc);assert.equal(b.observations,values.observations);assert.equal(b.history.length,1);assert.match(b.history[0].text,new RegExp('ELK - '+String(b.n).padStart(4,'0')));}
 assert.equal(d.bienes[0].state,'Baja');assert.equal(d.bienes[1].n,99);
 assert.equal(ctx.invNext_(d,'ELK'),22);
 const edit=ctx.invPlan_(d,actor,access,'editar',{id:added[0].id,values:{...values,observations:'Editado'}});
 ctx.invApply_(d,edit);assert.equal(d.bienes.at(-5).observations,'Editado');assert.equal(d.bienes.at(-4).observations,values.observations);
});
test('valida cantidad estricta, catálogo y permiso antes de modificar datos',()=>{
 const {ctx,d,initial}=fixture();
 for(const cantidad of [undefined,null,0,1,11,-1,2.5,'5',true,{}])assert.throws(()=>ctx.invPlan_(d,actor,{support:true,deps:[]},'alta-multiple',{dep:'ELK',cantidad,values}),/cantidad/);
 assert.throws(()=>ctx.invPlan_(d,actor,{support:false,deps:['ELE']},'alta-multiple',{dep:'ELK',cantidad:5,values}),/no autorizada/);
 assert.throws(()=>ctx.invPlan_(d,actor,{support:true,deps:[]},'alta-multiple',{dep:'ELK',cantidad:5,values:{...values,desc:'Fuera de catálogo'}}),/catálogo/);
 assert.deepEqual(d,initial);
 const e=ctx.invPlan_(d,actor,{support:false,deps:['ELK']},'alta-multiple',{dep:'ELK',cantidad:2,values});
 ctx.invApply_(d,e);assert.deepEqual(d.bienes.slice(-2).map(b=>b.n),[16,17]);
});
test('diez altas con campos extensos se codifican en un evento compacto y se reconstruyen sin cambios al releer',()=>{
 const {ctx,d,initial}=fixture();
 const extensive={...values,observations:'a'.repeat(5000),spec:Object.fromEntries(['Marca / modelo','Gabinete','Motherboard','Monitor','Disco rígido','Memoria RAM','Microprocesador','Tipo de sistema','Sistema operativo','Teclado','Mouse','Parlantes'].map(k=>[k,'x'.repeat(500)]))};
 const p={dep:'ELK',cantidad:10,values:extensive};const e={...ctx.invPlan_(d,actor,{support:true,deps:[]},'alta-multiple',p),op:'abc',request:JSON.stringify(['alta-multiple',p])};
 const serialized=JSON.stringify(e);assert.ok(serialized.length<48000);ctx.invApply_(d,e);
 const reconstructed=clone(initial);ctx.invApply_(reconstructed,JSON.parse(serialized));
 assert.deepEqual(clone(d),clone(reconstructed));assert.equal(d.bienes.length,12);assert.equal(d.bienes.at(-1).n,25);
 assert.notEqual(d.bienes.at(-1).spec,d.bienes.at(-2).spec);
});
test('doPost: lote atómico de una fila, reintento idempotente y revisión desactualizada sin escrituras',()=>{
 const {ctx,initial}=fixture();const rows=[];let auth=0,view=0,locks=0,unlocks=0;
 ctx.LockService={getScriptLock:()=>({waitLock(){locks++},hasLock:()=>true,releaseLock(){unlocks++}})};
 ctx.SpreadsheetApp={flush(){}};
 ctx.invJson_=v=>clone(v);ctx.invAuth_=()=>{auth++;return actor};ctx.invTryView_=()=>{view++};
 ctx.invRead_=()=>{const d=clone(initial);for(const row of rows){const event=JSON.parse(row[1]);ctx.invApply_(d,event);d.events[event.op]={uid:event.uid,request:event.request};d.revision++}d.sheet={appendRow:row=>rows.push(row)};return d;};
 const request={action:'alta-multiple',payload:{dep:'ELK',cantidad:5,values},op:'00000000-0000-0000-0000-000000000001',revision:0};
 const post=req=>ctx.doPost({postData:{contents:JSON.stringify(req)}});
 let res=post(request);assert.equal(res.ok,true);assert.equal(res.data.altaMultiple,true);assert.equal(res.data.bienes.length,7);assert.equal(rows.length,1);assert.equal(view,1);
 res=post(request);assert.equal(res.replayed,true);assert.equal(rows.length,1);assert.equal(res.data.bienes.length,7);
 const stale=post({...request,op:'00000000-0000-0000-0000-000000000002'});assert.equal(stale.ok,false);assert.match(stale.error,/cambió/);assert.equal(rows.length,1);
 const wrong=post({...request,payload:{...request.payload,cantidad:4}});assert.equal(wrong.ok,false);assert.equal(rows.length,1);
 assert.equal(auth,4);assert.equal(locks,4);assert.equal(unlocks,4);
});

test('corrección AUB a ANB conserva responsables, bienes e historial; correlativo inicial e idempotencia',()=>{
 const {ctx,initial}=fixture();const rows=[],logs=[];let views=0;
 initial.dep.push(['AUB','Aula Norte Bis']);
 initial.owners.AUB=[{id:'uno@example.test',name:'Uno'},{id:'dos@example.test',name:'Dos'}];
 ctx.console={log:x=>logs.push(JSON.parse(x))};
 ctx.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
 ctx.SpreadsheetApp={flush(){}};
 ctx.invTryView_=d=>{views++;d.viewUrl='privada';};
 ctx.invRead_=()=>{const d=clone(initial);for(const row of rows){ctx.invApply_(d,JSON.parse(row[1]));d.revision++;}d.sheet={appendRow:row=>rows.push(row)};return d;};
 ctx.corregirCodigoAulaNorteBis();let d=ctx.invRead_();
 assert.equal(rows.length,1);assert.equal(logs[0].siguiente,'ANB - 0001');assert.equal(views,1);
 assert.equal(ctx.invDep_(d,'AUB'),undefined);assert.equal(ctx.invDep_(d,'ANB')[1],'Aula Norte Bis');
 assert.deepEqual(clone(d.owners.ANB),initial.owners.AUB);assert.equal(d.owners.AUB,undefined);
 assert.deepEqual(d.bienes,initial.bienes);assert.deepEqual(d.traslados,initial.traslados);
 assert.equal(ctx.invAccess_(d,{role:'DOCENTE',email:'uno@example.test'}).deps.join(','),'ANB');
 ctx.corregirCodigoAulaNorteBis();assert.equal(rows.length,1);assert.equal(logs[1].yaActualizado,true);
 const e=ctx.invPlan_(d,actor,{support:true,deps:[]},'alta-multiple',{dep:'ANB',cantidad:3,values});
 ctx.invApply_(d,e);assert.deepEqual(d.bienes.slice(-3).map(b=>b.dep+" - "+String(b.n).padStart(4,"0")),['ANB - 0001','ANB - 0002','ANB - 0003']);
});
test('corrección de prefijo aborta sin escritura si hay bienes históricos, traslados o colisión del código',()=>{
 for(const conflict of ['bien','traslado','codigo','responsables']){
  const {ctx,initial}=fixture();let writes=0,unlocks=0;
  initial.dep.push(['AUB','Aula Norte Bis']);
  if(conflict==='bien')initial.bienes.push({dep:'AUB',state:'Baja'});
  if(conflict==='traslado')initial.traslados.push({from:'ELE',to:'AUB',status:'Rechazado'});
  if(conflict==='codigo')initial.dep.push(['anb','Otra dependencia']);
  if(conflict==='responsables')initial.owners.ANB=[{id:'otro@example.test'}];
  ctx.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){unlocks++}})};
  ctx.invRead_=()=>({...clone(initial),sheet:{appendRow(){writes++}}});
  assert.throws(()=>ctx.corregirCodigoAulaNorteBis(),/bienes o traslados|destino ya existe/);
  assert.equal(writes,0);assert.equal(unlocks,1);
 }
});
