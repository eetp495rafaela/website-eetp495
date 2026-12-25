const test=require("node:test"), assert=require("node:assert/strict"), fs=require("node:fs"), vm=require("node:vm");
const path=require("node:path"), base=path.resolve(__dirname,"..");
const src=fs.readFileSync(path.join(base,"assets/js/cambio-ciclo-estudiantes-admin.js"),"utf8").replace(/import\s+[\s\S]*?\s+from\s+"[^"]+";/g,"");
const html=fs.readFileSync(path.join(base,"admin/index.html"),"utf8");
const bg=fs.readFileSync(path.join(base,"assets/js/usuarios-inactivos-admin.js"),"utf8");
function fixture({legacy=false,cancel=false,failed=false}={}){
 const ids=new Map(), calls=[], modal=[], user={uid:"S",email:"soporte@example.test",getIdToken:async()=>"token"};
 const elemento=()=>({innerHTML:"",disabled:false,checked:false,value:"",dataset:{},classList:{add(){}},addEventListener(){},querySelectorAll(){return []}});
 const document={getElementById(id){if(!ids.has(id))ids.set(id,elemento());return ids.get(id)}};
 const alumno={id:"est@example.test",correo:"est@example.test",nombreCompleto:"Alumno <Prueba>",estado:"INACTIVO",tipoVinculo:"EGRESADO",rol:"ALUMNO",roles:["ALUMNO"],fechaEgreso:{toDate:()=>new Date("2026-12-24T21:00:00Z")}};
 let actualizado=false, cb;
 const ctx=vm.createContext({document,console,window:{Swal:{fire:async o=>{modal.push(o);if(o.title!=="Revertir egreso")return {isConfirmed:true};if(cancel)return {isConfirmed:false};assert.ok(o.html.includes("EGRESADO → <strong>CURSADA COMPLETA</strong>"));return {isConfirmed:true,value:{sinBajaPrevia:true,origenComprobado:legacy,cursoId:legacy?"6-a":"",grupo:legacy?"G1":""}}},showValidationMessage(){}}},getApps:()=>[{}],getApp:()=>({}),getAuth:()=>({currentUser:user}),getFirestore:()=>({}),onAuthStateChanged:(_,f)=>{cb=f},collection:(_db,n)=>n,where:(...a)=>a,query:(col,...w)=>({col,w}),getDocsFromServer:async q=>({docs:(q.col==="cursos"?[{id:"6-a",data:()=>({anio:6,estado:"ACTIVO",division:"A"})}]:!actualizado&&q.w.some(w=>w[2]==="EGRESADO")?[{id:alumno.id,data:()=>alumno}]:[])}),
 llamarBackendBajaGlobal:async d=>{calls.push(d);if(d.accion==="prevalidar_reversion_egreso")return {correo:alumno.correo,ticket:"test",registrado:!legacy,matricula:legacy?null:{cursoNombre:"6° A",grupoTaller:"G1"},cicloLectivo:2027};if(failed)throw Error("Bloqueo de seguridad");actualizado=true;return {correo:alumno.correo,estado:"ACTIVO",tipoVinculo:"CURSADA_COMPLETA"}}});
 vm.runInContext(src,ctx);cb(user);
 return {ctx,ids,calls,modal,alumno,async run(){await ctx.cargarEgresados();await ctx.confirmarReversionEgreso(alumno.id)}};
}
test("interfaz exclusivamente de Soporte, controles existentes intactos y transporte único",()=>{
 for(const id of ["btnVerEgresadosAdmin","buscarEgresadoAdmin","cuerpoEgresadosAdmin","mensajeEgresadosAdmin","btnMarcarEgresadosAdmin","btnVerMovimientosCicloAdmin"])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 assert.ok(html.includes("usuarios-inactivos-admin.js?v=egresos-20261225"));
 assert.ok(src.includes("const CAMPOS_EGRESO"));assert.ok(bg.includes("export { llamarBackendBajaGlobal }"));
 assert.ok(!src.includes("revertir_cursada_completa"));
});
test("consulta bajo demanda, confirma individualmente y refresca los listados",async()=>{
 const f=fixture();await f.run();assert.deepEqual(f.calls.map(d=>d.accion),["prevalidar_reversion_egreso","revertir_egreso"]);assert.equal(f.calls[1].correoObjetivo,f.alumno.correo);assert.equal(f.calls[1].idToken,"token");assert.ok(f.ids.get("cuerpoEgresadosAdmin").innerHTML.includes("No hay egresados"));
});
test("egreso heredado presenta selector y confirmación manual",async()=>{const f=fixture({legacy:true});await f.run();const m=f.modal.find(x=>x.title==="Revertir egreso");assert.ok(m.html.includes("Último curso comprobado"));assert.ok(m.html.includes("Sin curso"));assert.equal(f.calls[1].origenComprobado,true)});
test("cancelación no escribe y error no se reintenta",async()=>{const c=fixture({cancel:true});await c.run();assert.equal(c.calls.length,1);const f=fixture({failed:true});await f.run();assert.equal(f.calls.length,2);assert.ok(f.ids.get("mensajeEgresadosAdmin").textContent.includes("Bloqueo de seguridad"))});
