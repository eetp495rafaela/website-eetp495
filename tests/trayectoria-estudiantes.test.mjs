import test from "node:test";
import assert from "node:assert/strict";
import { activoCursando,cicloMatricula,datosMatricula,evaluarAsignacion,revisarIdentidades } from "../assets/js/matricula-estudiantes-core.mjs";
import { asignarIngresante } from "../assets/js/ingreso-estudiante-admin.mjs";
import { cambiarSeccionEstudiante,COLECCION_CAMBIOS_SECCION } from "../assets/js/cambio-seccion-estudiantes.mjs";
import { aplicarMovimientosCambioCiclo,revertirMovimientoCambioCiclo,revertirMovimientosCambioCiclo,claveAuditoriaMovimiento,COLECCION_MOVIMIENTOS,sincronizarResumenesMovimientos } from "../assets/js/cambio-ciclo-movimientos-firestore.mjs";
import { identificarReversion } from "../assets/js/cambio-ciclo-movimientos-core.mjs";
import { COLECCION_RESUMEN_MOVIMIENTOS,tipoMovimientoVisible,ultimoCambioVisible } from "../assets/js/resumen-movimientos-gestion-core.mjs";
import { revisarPreparacionMatricula } from "../assets/js/preparacion-matricula-core.mjs";
import fs from "node:fs";
import vm from "node:vm";
const curso=(id,anio,division)=>({id,anio,division,nombre:`${anio}° ${division}`,estado:"ACTIVO"});
const uno=curso("1a",1,"A"),dos=curso("2a",2,"A"),tres=curso("3a",3,"A"),tresB=curso("3b",3,"B"),tresC=curso("3c",3,"C");
const cursos=[uno,dos,tres,tresB,tresC], mail="prueba@example.test",actor="soporte@example.test";
const nuevo={rol:"ALUMNO",estado:"ACTIVO",tipoVinculo:"CURSANDO",correo:mail,datoIntacto:42};
const mat=(c,ciclo=2026,g="G1")=>({...nuevo,...datosMatricula(c,ciclo,g)});
const conf="configuracion_institucional/ciclo_lectivo";
function entorno() {
  const docs=new Map([[conf,{cicloVigente:2026}],...cursos.map(c=>["cursos/"+c.id,c])]);
  const escrituras=[];
  const sdk={doc:(_,c,i)=>c+"/"+i,serverTimestamp:()=>123,runTransaction:async(_,fn)=>{
    const pendientes=[];
    const r=await fn({get:async ref=>({exists:()=>docs.has(ref),data:()=>structuredClone(docs.get(ref))}),set:(ref,d)=>pendientes.push([ref,d,false]),update:(ref,d)=>pendientes.push([ref,d,true])});
    for(const [ref,d,merge] of pendientes){docs.set(ref,merge?{...docs.get(ref),...d}:d);escrituras.push(ref);}
    return r;
  }};
  return {docs,escrituras,sdk};
}
const key=async(c=2027,id=mail)=>claveAuditoriaMovimiento(id,c-1);
const resumen=async(e,c=2027,id=mail)=>e.docs.get(COLECCION_RESUMEN_MOVIMIENTOS+"/"+await key(c,id));
const perfil=(e,id=mail)=>e.docs.get("usuarios/"+id);
const ingreso=(e,c=uno,extra={})=>asignarIngresante({db:{},estudianteId:mail,cursoId:c.id,division:c.division,anio:c.anio,grupoTaller:"G1",cicloDestino:2027,cicloEsperado:2026,tipo:c.anio===1?"INGRESANTE":"DE_OTRA_ESCUELA",sdk:e.sdk,...extra});
const mover=(e,c,extra={})=>cambiarSeccionEstudiante({db:{},estudiante:perfil(e),curso:c,anio:c.anio,division:c.division,grupoTaller:"G2",cicloDestino:2027,cicloEsperado:2026,actor,sdk:e.sdk,...extra});
async function promocionar(e,id=mail,origen=dos,destino=tres) {
  e.docs.set("usuarios/"+id,{...mat(origen),correo:id});
  await aplicarMovimientosCambioCiclo({db:{},movimientos:[{estudiante:{...perfil(e,id),id},cursoOrigen:origen,cursoDestino:destino,valorDestino:destino.id,idMovimiento:"promocion-"+id.replace(/[^a-z]/g,"")}],ciclo:2026,actor,sdk:e.sdk});
}
test("alta nueva y matrícula 2027 son atómicas, ingreso queda excluido de 2026",async()=>{
 const e=entorno();await ingreso(e,uno,{nuevoPerfil:nuevo});
 assert.equal(perfil(e).cicloLectivo,2027);assert.equal((await resumen(e)).tipo,"INGRESANTE");
 assert.equal(e.escrituras.length,2);await assert.rejects(()=>ingreso(e,uno,{nuevoPerfil:nuevo}));assert.equal(e.escrituras.length,2);
});
test("alta masiva de 2° a 6° clasifica procedencia externa, y un conflicto no crea cuenta",async()=>{
 const e=entorno();await ingreso(e,tres,{nuevoPerfil:nuevo});assert.equal((await resumen(e)).tipo,"DE_OTRA_ESCUELA");
 const f=entorno();await assert.rejects(()=>ingreso(f,tres,{nuevoPerfil:nuevo,cicloEsperado:2025}));assert.equal(f.escrituras.length,0);
});
test("reimportación conserva matrícula promocionada, separa cambio sección, año y ciclo",()=>{
 const original=mat(tres,2027);
 assert.equal(evaluarAsignacion(original,datosMatricula(dos,2027,"G1"),2026,{permitirCambios:true}),"REVISAR");
 assert.equal(evaluarAsignacion(original,datosMatricula(tresB,2027,"G1"),2026),"REVISAR");
 assert.equal(evaluarAsignacion(original,datosMatricula(tresB,2027,"G1"),2026,{permitirCambios:true}),"CAMBIO");
 assert.equal(evaluarAsignacion(original,datosMatricula(tres,2027,"G1"),2026),"SIN_CAMBIOS");
 assert.equal(evaluarAsignacion({...nuevo,estado:"INACTIVO"},datosMatricula(tres,2027,"G1"),2026),"NO_CURSANDO");
 assert.equal(evaluarAsignacion(nuevo,datosMatricula(tres,2027,"G1"),2026),"INICIAL");
});
test("duplicados de DNI y correo se detectan antes de escribir",()=>{
 assert.equal(revisarIdentidades([{correo:mail,dni:"12.345.678"}],[{correo:mail,dni:"12345678"}]).length,0);
 assert.ok(revisarIdentidades([{correo:mail,dni:"12345678"}],[{correo:"otro@example.test",dni:"12345678"}]).length);
 assert.ok(revisarIdentidades([{correo:mail},{correo:mail}],[]).length);
});
test("promoción 2° A → 3° A → 3° B conserva promoción y registra nuevo CAMBIO DE SECCIÓN; reversión vuelve a 2° A",async()=>{
 const e=entorno();await promocionar(e);await mover(e,tresB);
 const r=await resumen(e), p=perfil(e), audit=e.docs.get(COLECCION_MOVIMIENTOS+"/"+await key());
 const m=Object.values(audit.historialMovimientosCiclo)[0];
 assert.equal(m.tipo,"PROMOCION");assert.equal(m.origen.cursoId,"2a");assert.equal(m.destinoOriginal.cursoId,"3a");assert.equal(m.destino.cursoId,"3b");
 assert.equal(tipoMovimientoVisible(p,2027,r),"PROMOCION");assert.equal(ultimoCambioVisible(p,2027,r),"CAMBIO_SECCION");
 const cambios=e.docs.get(COLECCION_CAMBIOS_SECCION+"/"+await key());const evento=Object.values(cambios.movimientos)[0];assert.equal(evento.origen.cursoId,"3a");assert.equal(evento.destino.cursoId,"3b");
 assert.equal(e.escrituras.some(x=>x.startsWith("calificaciones_taller/")),false);
 assert.equal(await sincronizarResumenesMovimientos({db:{},estudiantes:[mail],ciclo:2026,sdk:e.sdk}),0);
 const esperado=identificarReversion({...p,historialMovimientosCiclo:audit.historialMovimientosCiclo},2026);
 await revertirMovimientoCambioCiclo({db:{},estudianteId:mail,esperado,cursoOrigenId:"2a",ciclo:2026,actor,id:"reversion-1234",sdk:e.sdk});
 assert.equal(perfil(e).cursoId,"2a");assert.equal(perfil(e).grupoTaller,"G1");assert.equal((await resumen(e)).estado,"REVERTIDO");assert.deepEqual(e.docs.get(COLECCION_CAMBIOS_SECCION+"/"+await key()),cambios);
});
test("dos promovidos con origen común y cambio de sección pueden revertirse juntos",async()=>{
 const e=entorno(),otro="otro@example.test";await promocionar(e);await promocionar(e,otro);
 await mover(e,tresB);await mover(e,tresC,{estudiante:perfil(e,otro)});
 const movimientos=[];
 for(const id of [mail,otro]){
  const a=e.docs.get(COLECCION_MOVIMIENTOS+"/"+await key(2027,id));
  movimientos.push({estudianteId:id,id:"revertir-lote-"+id.replace(/[^a-z]/g,""),esperado:identificarReversion({...perfil(e,id),historialMovimientosCiclo:a.historialMovimientosCiclo},2026)});
 }
 assert.equal(await revertirMovimientosCambioCiclo({db:{},movimientos,cursoOrigenId:"2a",grupoOrigen:"G1",ciclo:2026,actor,sdk:e.sdk}),2);
 assert.equal(perfil(e,otro).cursoId,"2a");
});
test("repitencia y procedencia externa retienen tipo después de cambios sucesivos de sección y grupo",async()=>{
 const e=entorno();await promocionar(e,mail,tres,tres);await mover(e,tresB);await mover(e,tresB,{grupoTaller:"G1"});
 assert.equal(tipoMovimientoVisible(perfil(e),2027,await resumen(e)),"REPITENCIA");assert.equal((await resumen(e)).ultimoMovimiento,"CAMBIO_GRUPO");
 const f=entorno();await ingreso(f,tres,{nuevoPerfil:nuevo});await mover(f,tresB);assert.equal((await resumen(f)).tipo,"DE_OTRA_ESCUELA");assert.equal((await resumen(f)).ultimoMovimiento,"CAMBIO_SECCION");
});
test("ciclo vigente: cambio sección mantiene promoción sin reescribir auditoría de ciclo cerrado",async()=>{
 const e=entorno();await promocionar(e);e.docs.set(conf,{cicloVigente:2027});
 const hoy=new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Argentina/Cordoba",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 e.docs.set("configuracion_periodos/2027",{trimestre1Inicio:hoy,trimestre1Fin:hoy});
 const ref=COLECCION_MOVIMIENTOS+"/"+await key(), ant=structuredClone(e.docs.get(ref));
 await mover(e,tresB,{cicloEsperado:2027});
 assert.deepEqual(e.docs.get(ref),ant);assert.equal(tipoMovimientoVisible(perfil(e),2027,await resumen(e)),"PROMOCION");
});
test("edición no acepta curso de otro año, ciclo distinto, ficha obsoleta o activación concurrente",async()=>{
 const e=entorno();await promocionar(e);const n=e.escrituras.length;
 await assert.rejects(()=>mover(e,dos));await assert.rejects(()=>mover(e,tresB,{cicloDestino:2026}));await assert.rejects(()=>mover(e,tresB,{estudiante:{...perfil(e),grupoTaller:"G2"}}));
 e.docs.set(conf,{cicloVigente:2027});await assert.rejects(()=>mover(e,tresB));assert.equal(e.escrituras.length,n);
});
test("activación: bloquea antiguos, sin curso y matrícula inválida; no bloquea cursada completa, baja ni exceptuados",()=>{
 const perfiles=[{...mat(dos),id:"a"},{...nuevo,id:"b"},{...mat(tres,2027,null),id:"c"},{...mat(tres,2027),cursoId:"inexistente",id:"d"},{...nuevo,id:"e",tipoVinculo:"CURSADA_COMPLETA"},{...nuevo,id:"f",estado:"INACTIVO",tipoVinculo:"EGRESADO"},{...nuevo,id:"g",estado:"INACTIVO",tipoVinculo:"BAJA"}];
 const r=revisarPreparacionMatricula(perfiles,cursos,new Map([["c",{estado:"APLICADO",tipo:"PROMOCION",cicloDestino:2027,cursoId:"3a"}]]),2026);
 assert.equal(r.bloqueantes,3);assert.equal(r.PROMOCION,1);assert.equal(r.cursadaCompleta,1);assert.equal(r.egresados,1);assert.equal(r.bajas,1);
 const s=revisarPreparacionMatricula([perfiles[2]],cursos,new Map(),2026);assert.equal(s.bloqueantes,0);assert.equal(s.sinRegistro.length,1);
});
test("la planilla maestra no modifica curso, grupo, ciclo, estado ni revista de estudiante existente",()=>{
 const src=fs.readFileSync(new URL("../assets/js/admin.js",import.meta.url),"utf8");
 const f=src.slice(src.indexOf("function prepararActualizacionUsuarioExistente("),src.indexOf("async function revisarUsuariosExistentes("));
 const c=vm.createContext({normalizarTextoComparacion:s=>String(s??"").trim(),normalizarCorreo:s=>String(s??"").toLowerCase(),serverTimestamp:()=>123,usuarioSoporte:{email:actor}});
 vm.runInContext(f,c);
 const p={...mat(tres,2027),nombreCompleto:"Alumno",dni:"12345678",roles:["ALUMNO"],fechaFinAcceso:"2028-01-01"};
 const result=c.prepararActualizacionUsuarioExistente({correo:mail,rol:"ALUMNO",tipoVinculo:"CURSADA_COMPLETA",fechaFinAcceso:"2026-12-31",cursoId:"2a",anio:2,division:"A",grupoTaller:"G2",datosExistentes:p});
 assert.deepEqual(Object.keys(result),[]);
});
test("el selector de ciclo separa legado del año siguiente y valores inválidos",()=>{
 assert.equal(cicloMatricula({},2026),2026);assert.equal(cicloMatricula({cicloLectivo:2027},2026),2027);assert.equal(cicloMatricula({cicloLectivo:"inválido"},2026),null);assert.equal(activoCursando({...nuevo,tipoVinculo:"EGRESADO",situacionRevista:"CURSANDO"}),false);
});
import { hayMovimientosDeSalida } from "../assets/js/matricula-proteccion-registro.mjs";
test("una matrícula anticipada de ingresante no bloquea Taller; una promoción sí protege la nómina de origen",async()=>{
 const e=entorno();await ingreso(e,uno,{nuevoPerfil:nuevo});
 const sdk={collection:(_,col)=>col,query:(...x)=>x,where:(...x)=>x,getDocsFromServer:async ([col])=>({docs:[...e.docs].filter(([k,v])=>k.startsWith(col+"/")&&(col==="usuarios"?v.cicloLectivo===2027:true)).map(([k,v])=>({id:k.slice(col.length+1),data:()=>v}))})};
 assert.equal(await hayMovimientosDeSalida({},2026,sdk),false);
 await promocionar(e,"otro@example.test");assert.equal(await hayMovimientosDeSalida({},2026,sdk),true);
});
test("los dos importadores reales delegan al mismo ingreso/cambio controlado y pasan el ciclo seleccionado",async()=>{
 const src=fs.readFileSync(new URL("../assets/js/admin.js",import.meta.url),"utf8");
 const fn1=src.slice(src.indexOf("async function importarAsignacionesCursosAlumnos("),src.indexOf("if (archivoImportacionCursosAlumnos)"));
 const fn2=src.slice(src.indexOf("function perfilUsuarioNuevo("),src.indexOf('archivoImportacionUsuarios.addEventListener("change"'));
 const llamadas=[];
 const c=vm.createContext({db:{},doc:()=>{},runTransaction:()=>{},serverTimestamp:()=>1,usuarioSoporte:{email:actor},normalizarCorreo:x=>x,
   datosMatricula,evaluarAsignacion,clasificarIngreso:anio=>anio===1?"INGRESANTE":"DE_OTRA_ESCUELA",
   ejecutarImportacionSegura:async(f,op)=>Promise.all(f.map(op)),sincronizarCursosImportados:async()=>{},
   asignarIngresante:async args=>llamadas.push(args),cambiarSeccionEstudiante:async args=>llamadas.push(args)});
 vm.runInContext(fn1+"\n"+fn2,c);
 const base={correo:mail,rol:"ALUMNO",tipoVinculo:"CURSANDO",cursoId:"1a",anio:1,division:"A",cursoNombre:"1° A",grupoTaller:"G1"};
 await c.importarUsuariosMaestro([{...base,existe:false}],2027,2026);
 await c.importarAsignacionesCursosAlumnos([{...base,perfil:nuevo}],2027,2026);
 assert.equal(llamadas.length,2);assert.equal(llamadas[0].cicloDestino,2027);assert.ok(llamadas[0].nuevoPerfil);assert.equal(llamadas[1].tipo,"INGRESANTE");assert.equal(llamadas[1].cicloDestino,2027);
});
