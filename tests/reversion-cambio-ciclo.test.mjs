import test from "node:test";
import assert from "node:assert/strict";
import { prepararAplicacion, identificarReversion, prepararReversion, esOrigenManualValido, analizarReversionMasiva } from "../assets/js/cambio-ciclo-movimientos-core.mjs";
import { aplicarMovimientosCambioCiclo, revertirMovimientoCambioCiclo, revertirMovimientosCambioCiclo, claveAuditoriaMovimiento, COLECCION_MOVIMIENTOS, sincronizarResumenesMovimientos } from "../assets/js/cambio-ciclo-movimientos-firestore.mjs";
import { COLECCION_RESUMEN_MOVIMIENTOS, tipoMovimientoVisible } from "../assets/js/resumen-movimientos-gestion-core.mjs";
const CICLO=2026, ACTOR="soporte@example.test", MARCA="SERVDATE";
const curso=(id,anio,division="A",estado="ACTIVO")=>({id,anio,division,estado,nombre:`${anio}° ${division}`});
const c1=curso("1a",1),c2=curso("2a",2),c2b=curso("2b",2,"B"),c3=curso("3a",3),c6=curso("6a",6);
const perfil=(c=c2,grupo="G2",ciclo=CICLO)=>({rol:"ALUMNO",estado:"ACTIVO",tipoVinculo:"CURSANDO",cicloLectivo:ciclo,
 cursoId:c.id,cursoAnio:c.anio,cursoDivision:c.division,cursoNombre:c.nombre,grupoTaller:grupo,nombreCompleto:"Ejemplo",correo:"alumno@example.test",datoAjeno:"intacto"});
const id1="movimiento-00001",id2="movimiento-00002",id3="movimiento-00003";
const aplicar=(p=perfil(),o=c2,d=c3,id=id1,extra={})=>prepararAplicacion({perfil:p,esperado:p,cursoOrigen:o,cursoDestino:d,ciclo:CICLO,id,actor:ACTOR,marca:MARCA,...extra});
const merge=(p,patch)=>({...p,...patch});
const revert=(p,esperado=identificarReversion(p,CICLO),o=c2,d=c3,extra={})=>prepararReversion({perfil:p,esperado,ciclo:CICLO,cursoOrigen:o,cursoDestino:d,id:id2,actor:ACTOR,marca:MARCA,...extra});
test("promoción registra exactamente curso, grupo, ciclo y actor; reversión regresa a 2° A ciclo vigente",()=>{
 const p=perfil(),ap=aplicar(p),f=merge(p,ap);
 assert.equal(f.cicloLectivo,2027);assert.equal(f.cursoId,"3a");assert.equal(f.grupoTaller,"G2");
 const m=f.historialMovimientosCiclo[id1];assert.equal(m.tipo,"PROMOCION");assert.equal(m.origen.cursoId,"2a");assert.equal(m.origen.grupoTaller,"G2");assert.equal(m.aplicadoPor,ACTOR);
 const r=revert(f);assert.equal(r.cicloLectivo,2026);assert.equal(r.cursoId,"2a");assert.equal(r.grupoTaller,"G2");
 assert.equal(r.historialMovimientosCiclo[id1].estado,"REVERTIDO");assert.equal(r.historialMovimientosCiclo[id1].revertidoPor,ACTOR);
 assert.equal(r.historialMovimientosCiclo[id1].aplicadoEn,MARCA);assert.equal(r.tipoVinculo,"CURSANDO");assert.equal(r.datoAjeno,undefined);
 assert.equal(merge(f,r).datoAjeno,"intacto");
});
test("repitencia con cambio de división; conserva origen y grupo nulo",()=>{
 const p=perfil(c2,null),f=merge(p,aplicar(p,c2,c2b));
 assert.equal(f.historialMovimientosCiclo[id1].tipo,"REPITENCIA");
 const r=revert(f,identificarReversion(f,CICLO),c2,c2b);
 assert.equal(r.cursoId,"2a");assert.equal(r.grupoTaller,null);assert.equal(r.cicloLectivo,CICLO);
});
test("repitencia en el mismo curso también se revierte por el ciclo",()=>{
 const p=perfil(),f=merge(p,aplicar(p,c2,c2));
 const r=revert(f,identificarReversion(f,CICLO),c2,c2);
 assert.equal(r.cursoId,"2a");assert.equal(r.cicloLectivo,2026);
});
test("se puede decidir un movimiento nuevo después de revertir sin perder auditoría",()=>{
 const p=perfil(),f=merge(p,aplicar(p)),r=merge(f,revert(f)),n=merge(r,aplicar(r,c2,c2b,id3));
 assert.equal(n.historialMovimientosCiclo[id1].estado,"REVERTIDO");assert.equal(n.historialMovimientosCiclo[id3].estado,"APLICADO");
 assert.equal(identificarReversion(n,CICLO).movimiento.id,id3);
});
test("movimiento anterior: no se inventa el origen, curso y grupo requieren confirmación",()=>{
 const p=perfil(c3,"G2",2027);const candidato=identificarReversion(p,CICLO);assert.equal(candidato.modo,"MANUAL");
 assert.throws(()=>revert(p,candidato),/confirmá/);
 assert.throws(()=>revert(p,candidato,c2,c3,{confirmadoManual:true}),/confirmá/);
 const r=revert(p,candidato,c2,c3,{grupoManual:"G1",confirmadoManual:true});
 assert.equal(r.cursoId,"2a");assert.equal(r.grupoTaller,"G1");assert.equal(r.cicloLectivo,2026);
 assert.equal(r.historialMovimientosCiclo[id2].origenManual,true);assert.equal(r.historialMovimientosCiclo[id2].aplicadoEn,undefined);
 assert.throws(()=>revert(p,candidato,c1,c3,{grupoManual:"G1",confirmadoManual:true}),/combinación/);
});
test("se excluyen otras situaciones y orígenes inválidos",()=>{
 const p=perfil(c3,"G1",2027);
 for(const extra of [{estado:"INACTIVO"},{rol:"DOCENTE"},{tipoVinculo:"CURSADA_COMPLETA"},{cicloLectivo:2026},{cursoId:null}])assert.equal(identificarReversion({...p,...extra},CICLO),null);
 assert.equal(identificarReversion(p,2027),null);
 assert.equal(esOrigenManualValido(c1,3),false);assert.equal(esOrigenManualValido(c2,3),true);assert.equal(esOrigenManualValido(c6,6),false);
 assert.throws(()=>revert(p,identificarReversion(p,CICLO),curso("2a",2,"A","INACTIVO"),c3,{grupoManual:"G1",confirmadoManual:true}),/activo/);
});
test("movimientos registrados no admiten reversiones con datos obsoletos, grupo cambiado o ciclo ya vigente",()=>{
 const p=perfil(),f=merge(p,aplicar(p)),e=identificarReversion(f,CICLO);
 assert.throws(()=>revert({...f,grupoTaller:"G1"},e),/no coincide/);
 assert.throws(()=>revert({...f,estado:"INACTIVO"},e),/cambió/);
 assert.throws(()=>revert(f,e,c2,c3,{ciclo:2027}),/cambió|activado/);
 assert.throws(()=>revert(f,e,c2b,c3),/no coincide/);
 assert.throws(()=>revert(merge(f,revert(f)),e),/cambió/);
});
test("bloquea promoción con ficha o destino inconsistente sin alterar cursada completa",()=>{
 const p=perfil();
 assert.throws(()=>aplicar(p,c2,c3,id1,{esperado:{...p,grupoTaller:"G1"}}),/cambió/);
 assert.throws(()=>aplicar(p,c2,c1),/combinación/);
 assert.throws(()=>aplicar(p,c2,c3,id1,{perfil:{...p,estado:"INACTIVO"}}),/activo/);
 const final=perfil(c6);
 const patch=aplicar(final,c6,null,id1,{cursadaCompleta:true});
 assert.equal(patch.tipoVinculo,"CURSADA_COMPLETA");assert.equal(patch.cicloLectivo,2027);assert.equal(patch.historialMovimientosCiclo,undefined);
});
function emular(){
 const docs=new Map([["configuracion_institucional/ciclo_lectivo",{cicloVigente:CICLO}],...([c2,c2b,c3,c6].map(c=>["cursos/"+c.id,c])),["usuarios/a",perfil()],["usuarios/b",perfil(c2,"G1")]]);
 const writes=[];
 const sdk={doc:(_,col,id)=>col+"/"+id,serverTimestamp:()=>MARCA,runTransaction:async(_,fn)=>{
   const pending=[];const result=await fn({get:async ref=>({exists:()=>docs.has(ref),data:()=>docs.get(ref)}),update:(ref,datos)=>pending.push([ref,datos,true]),set:(ref,datos)=>pending.push([ref,datos,false])});
   pending.forEach(([ref,datos,merge])=>{docs.set(ref,merge?{...docs.get(ref),...datos}:datos);writes.push([ref,datos]);});return result;
 }};
 const movimiento=(id,d=c3)=>({estudiante:{...docs.get("usuarios/"+id),id},cursoOrigen:c2,cursoDestino:d,valorDestino:d.id,idMovimiento:"movimiento-"+id+"-001"});
 const aplicar=(movimientos)=>aplicarMovimientosCambioCiclo({db:{},movimientos,ciclo:CICLO,actor:ACTOR,sdk});
 return {docs,writes,sdk,movimiento,aplicar};
}
test("transacción por lote no escribe si uno de los estudiantes cambió",async()=>{
 const e=emular(),m=[e.movimiento("a"),e.movimiento("b")];e.docs.set("usuarios/b",{...e.docs.get("usuarios/b"),grupoTaller:"G2"});
 await assert.rejects(()=>e.aplicar(m),/cambió/);assert.equal(e.writes.length,0);
});
test("transacción aplica varios y revierte sólo el seleccionado; respeta activación concurrente",async()=>{
 const e=emular();await e.aplicar([e.movimiento("a"),e.movimiento("b",c2b)]);assert.equal(e.writes.length,6);
 const clave=await claveAuditoriaMovimiento("a",CICLO);
 const auditRef=COLECCION_MOVIMIENTOS+"/"+clave;
 const p=e.docs.get("usuarios/a");
 assert.equal(p.historialMovimientosCiclo,undefined);
 const expected=identificarReversion({...p,...e.docs.get(auditRef)},CICLO);
 const args={db:{},estudianteId:"a",esperado:expected,cursoOrigenId:"2a",ciclo:CICLO,actor:ACTOR,id:id2,sdk:e.sdk};
 e.docs.set("configuracion_institucional/ciclo_lectivo",{cicloVigente:2027});
 await assert.rejects(()=>revertirMovimientoCambioCiclo(args),/ciclo lectivo vigente cambió/);assert.equal(e.writes.length,6);
 e.docs.set("configuracion_institucional/ciclo_lectivo",{cicloVigente:2026});
 await revertirMovimientoCambioCiclo(args);assert.equal(e.docs.get("usuarios/a").cicloLectivo,2026);
 assert.equal(e.docs.get("usuarios/b").cicloLectivo,2027);assert.equal(e.writes.length,9);
 assert.equal(e.docs.get(auditRef).historialMovimientosCiclo["movimiento-a-001"].estado,"REVERTIDO");
 assert.ok(e.writes.every(([ref])=>ref.startsWith("usuarios/")||ref.startsWith(COLECCION_MOVIMIENTOS+"/")||ref.startsWith(COLECCION_RESUMEN_MOVIMIENTOS+"/")));
 assert.ok(!e.docs.get("usuarios/a").historialMovimientosCiclo);
 await assert.rejects(()=>revertirMovimientoCambioCiclo(args),/cambió/);assert.equal(e.writes.length,9);
});
test("reversión de matrícula previa crea auditoría privada y no modifica otros campos",async()=>{
 const e=emular();e.docs.set("usuarios/a",perfil(c3,"G2",2027));
 const p=e.docs.get("usuarios/a"),expected=identificarReversion(p,CICLO);
 const key=await claveAuditoriaMovimiento("a",CICLO);
 await revertirMovimientoCambioCiclo({db:{},estudianteId:"a",esperado:expected,cursoOrigenId:"2a",grupoManual:"G1",confirmadoManual:true,ciclo:CICLO,actor:ACTOR,id:id2,sdk:e.sdk});
 const a=e.docs.get(COLECCION_MOVIMIENTOS+"/"+key);
 assert.match(key,/^[a-f0-9]{64}$/);assert.notEqual(key,await claveAuditoriaMovimiento("a",2027));
 assert.equal(a.historialMovimientosCiclo[id2].origenManual,true);
 assert.equal(a.historialMovimientosCiclo[id2].estado,"REVERTIDO");
 assert.equal(e.docs.get("usuarios/a").datoAjeno,"intacto");
 assert.equal(e.docs.get("usuarios/a").grupoTaller,"G1");
 assert.equal(e.docs.get("usuarios/a").historialMovimientosCiclo,undefined);
 assert.equal(e.docs.get("usuarios/b").cicloLectivo,2026);
 assert.equal(Object.hasOwn(a,"correo"),false);
});

const cursosMasivos=[c1,c2,c2b,c3,c6];
const registrado=(o=c2,g="G2",d=c3,id=id1)=> {
 const p=perfil(o,g);return identificarReversion(merge(p,aplicar(p,o,d,id)),CICLO);
};
const manual=(d=c3,g="G1")=>identificarReversion(perfil(d,g,2027),CICLO);
test("origen común registrado admite promoción y repitencia con destinos distintos",()=>{
 const comun=analizarReversionMasiva([registrado(),registrado(c2,"G2",c2b)],cursosMasivos);
 assert.equal(comun.origen.cursoId,"2a");assert.equal(comun.origen.grupoTaller,"G2");assert.equal(comun.manuales,0);
 assert.deepEqual(comun.opciones.map(c=>c.id),["2a"]);
});
test("rechaza cursos, grupos o años incompatibles, y selección fuera del límite",()=>{
 assert.throws(()=>analizarReversionMasiva([registrado(),registrado(c2,"G1")],cursosMasivos),/mismo curso y grupo/);
 assert.throws(()=>analizarReversionMasiva([registrado(),registrado(c2b,"G2")],cursosMasivos),/mismo curso y grupo/);
 assert.throws(()=>analizarReversionMasiva([registrado(),manual(c6)],cursosMasivos),/compatible/);
 assert.throws(()=>analizarReversionMasiva([manual()],cursosMasivos),/al menos dos/);
 assert.throws(()=>analizarReversionMasiva(Array(151).fill(manual()),cursosMasivos),/150/);
 assert.throws(()=>analizarReversionMasiva([manual(),null],cursosMasivos),/revisión/);
});
test("origen sin registro limita al curso común válido y no infiere el grupo actual",()=>{
 const comun=analizarReversionMasiva([manual(c3,"G1"),manual(c2b,"G2")],cursosMasivos);
 assert.equal(comun.origen,null);assert.equal(comun.manuales,2);
 assert.deepEqual(comun.opciones.map(c=>c.id),["2a","2b"]);
 const mixto=analizarReversionMasiva([registrado(c2,null,c3),manual(c2b,"G2")],cursosMasivos);
 assert.equal(mixto.origen.grupoTaller,null);assert.equal(mixto.manuales,1);
 assert.deepEqual(mixto.opciones.map(c=>c.id),["2a"]);
});
async function datosReversionMasiva(e,ids) {
 return Promise.all(ids.map(async (estudianteId,i)=>{
   const clave=await claveAuditoriaMovimiento(estudianteId,CICLO);
   const ref=COLECCION_MOVIMIENTOS+"/"+clave;
   const p=e.docs.get("usuarios/"+estudianteId);
   return {estudianteId,esperado:identificarReversion({...p,...e.docs.get(ref)},CICLO),id:"reversion-masiva-"+String(i).padStart(3,"0")};
 }));
}
const revertirMasivo=(e,movimientos,extra={})=>revertirMovimientosCambioCiclo({
 db:{},movimientos,cursoOrigenId:"2a",grupoOrigen:"G2",ciclo:CICLO,actor:ACTOR,sdk:e.sdk,...extra
});
test("revierte juntos dos registrados de igual curso y grupo y conserva históricos privados",async()=>{
 const e=emular();e.docs.set("usuarios/b",perfil(c2,"G2"));
 e.docs.set("usuarios/c",perfil(c3,"G1",2027));
 await e.aplicar([e.movimiento("a"),e.movimiento("b",c2b)]);
 const movs=await datosReversionMasiva(e,["a","b"]);
 assert.equal(await revertirMasivo(e,movs),2);assert.equal(e.writes.length,12);
 for(const id of ["a","b"]){
  const p=e.docs.get("usuarios/"+id);
  assert.equal(p.cursoId,"2a");assert.equal(p.grupoTaller,"G2");assert.equal(p.cicloLectivo,2026);
  assert.equal(p.datoAjeno,"intacto");assert.equal(p.historialMovimientosCiclo,undefined);
  const doc=e.docs.get(COLECCION_MOVIMIENTOS+"/"+await claveAuditoriaMovimiento(id,CICLO));
  assert.equal(doc.historialMovimientosCiclo["movimiento-"+id+"-001"].estado,"REVERTIDO");
 }
 assert.equal(e.docs.get("usuarios/c").cicloLectivo,2027);
 await assert.rejects(()=>revertirMasivo(e,movs),/cambió/);assert.equal(e.writes.length,12);
});
test("17 movimientos heredados exigen confirmar y restauran un origen común explícito",async()=>{
 const e=emular(),ids=Array.from({length:17},(_,i)=>"legacy-"+i);
 for(const id of ids)e.docs.set("usuarios/"+id,perfil(c3,"G1",2027));
 const movimientos=await datosReversionMasiva(e,ids);
 await assert.rejects(()=>revertirMasivo(e,movimientos),/Confirmá/);assert.equal(e.writes.length,0);
 assert.equal(await revertirMasivo(e,movimientos,{confirmadoManual:true,grupoOrigen:null}),17);
 assert.equal(e.writes.length,51);
 for(const id of ids){
   const p=e.docs.get("usuarios/"+id);
   assert.equal(p.cicloLectivo,2026);assert.equal(p.cursoId,"2a");assert.equal(p.grupoTaller,null);
   const a=e.docs.get(COLECCION_MOVIMIENTOS+"/"+await claveAuditoriaMovimiento(id,CICLO));
   assert.equal(Object.values(a.historialMovimientosCiclo)[0].origenManual,true);
 }
});
test("selección mixta conserva el originado registrado y confirma manuales",async()=>{
 const e=emular();await e.aplicar([e.movimiento("a")]);e.docs.set("usuarios/b",perfil(c2b,"G1",2027));
 const m=await datosReversionMasiva(e,["a","b"]);
 await assert.rejects(()=>revertirMasivo(e,m,{confirmadoManual:true,grupoOrigen:"G1"}),/Confirmá/);
 await assert.rejects(()=>revertirMasivo(e,m,{confirmadoManual:true,cursoOrigenId:"2b"}),/compatible/);
 assert.equal(e.writes.length,3);
 assert.equal(await revertirMasivo(e,m,{confirmadoManual:true}),2);
 assert.equal(e.docs.get("usuarios/b").grupoTaller,"G2");
});
test("reversión masiva rechaza selección de grupos distintos y duplicados sin escribir",async()=>{
 const e=emular();await e.aplicar([e.movimiento("a"),e.movimiento("b")]);
 const m=await datosReversionMasiva(e,["a","b"]);
 await assert.rejects(()=>revertirMasivo(e,m),/mismo curso y grupo/);
 await assert.rejects(()=>revertirMasivo(e,[m[0],m[0]]),/repetidos/);
 assert.equal(e.writes.length,6);
});
test("si cambia un único estudiante, el curso o el ciclo, no se modifica ninguno",async()=>{
 const e=emular();e.docs.set("usuarios/b",perfil(c2,"G2"));await e.aplicar([e.movimiento("a"),e.movimiento("b")]);
 const m=await datosReversionMasiva(e,["a","b"]);
 const b=e.docs.get("usuarios/b");
 e.docs.set("usuarios/b",{...b,estado:"INACTIVO"});
 await assert.rejects(()=>revertirMasivo(e,m),/cambió/);assert.equal(e.writes.length,6);
 assert.equal(e.docs.get("usuarios/a").cicloLectivo,2027);
 e.docs.set("usuarios/b",b);
 e.docs.delete("cursos/2a");
 await assert.rejects(()=>revertirMasivo(e,m),/compatible/);assert.equal(e.writes.length,6);
 e.docs.set("cursos/2a",c2);e.docs.set("configuracion_institucional/ciclo_lectivo",{cicloVigente:2027});
 await assert.rejects(()=>revertirMasivo(e,m),/ciclo lectivo vigente cambió/);assert.equal(e.writes.length,6);
});

test("proyección mínima atómica, coherente con la matrícula y sin historial",async()=>{
 const e=emular();
 await e.aplicar([e.movimiento("a"),e.movimiento("b",c2b)]);
 const ref=id=>claveAuditoriaMovimiento(id,CICLO).then(c=>COLECCION_RESUMEN_MOVIMIENTOS+"/"+c);
 const a=await ref("a"),b=await ref("b");
 assert.deepEqual(e.docs.get(a),{cicloDestino:2027,estado:"APLICADO",tipo:"PROMOCION",cursoId:"3a"});
 assert.deepEqual(e.docs.get(b),{cicloDestino:2027,estado:"APLICADO",tipo:"REPITENCIA",cursoId:"2b"});
 assert.equal(tipoMovimientoVisible(e.docs.get("usuarios/a"),2027,e.docs.get(a)),"PROMOCION");
 assert.equal(tipoMovimientoVisible({...e.docs.get("usuarios/a"),cursoId:"2b"},2027,e.docs.get(a)),"SIN REGISTRO");
 assert.equal(tipoMovimientoVisible(e.docs.get("usuarios/a"),2026,e.docs.get(a)),"SIN REGISTRO");
 assert.equal(tipoMovimientoVisible(e.docs.get("usuarios/a"),2027,null),"SIN REGISTRO");
 const [m]=await datosReversionMasiva(e,["a"]); 
 await revertirMovimientoCambioCiclo({db:{},estudianteId:"a",esperado:m.esperado,cursoOrigenId:"2a",ciclo:CICLO,actor:ACTOR,id:id2,sdk:e.sdk});
 assert.deepEqual(e.docs.get(a),{cicloDestino:2027,estado:"REVERTIDO"});
 assert.equal(tipoMovimientoVisible(e.docs.get("usuarios/a"),2027,e.docs.get(a)),"SIN REGISTRO");
});
test("sincroniza únicamente resúmenes auditados y revalida antes de escribir",async()=>{
 const e=emular();await e.aplicar([e.movimiento("a"),e.movimiento("b",c2b)]);
 const key=await claveAuditoriaMovimiento("a",CICLO),ref=COLECCION_RESUMEN_MOVIMIENTOS+"/"+key;
 e.docs.delete(ref);e.docs.set("usuarios/legacy",perfil(c3,"G1",2027));
 const args={db:{},estudiantes:["a","b","legacy"],ciclo:CICLO,sdk:e.sdk};
 assert.equal(await sincronizarResumenesMovimientos(args),1);
 assert.equal(e.writes.at(-1)[0],ref);
 assert.equal(await sincronizarResumenesMovimientos(args),0);
 e.docs.set("configuracion_institucional/ciclo_lectivo",{cicloVigente:2027});
 await assert.rejects(()=>sincronizarResumenesMovimientos(args),/ciclo lectivo vigente cambió/);
});
