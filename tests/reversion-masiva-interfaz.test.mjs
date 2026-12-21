import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { etiquetaMovimiento } from "../assets/js/resumen-movimientos-gestion-core.mjs";
import { analizarReversionMasiva, MAX_REVERSION_MASIVA } from "../assets/js/cambio-ciclo-movimientos-core.mjs";

const source=fs.readFileSync(new URL("../assets/js/cambio-ciclo-estudiantes-admin.js",import.meta.url),"utf8");
const codigo=source.slice(source.indexOf("function crearIdMovimientoCiclo()"));
function element(dataset={}) {
 const handlers={};
 return {dataset,checked:false,disabled:false,hidden:false,value:"",textContent:"",addEventListener:(evt,fn)=>{handlers[evt]=fn;},trigger:evt=>handlers[evt]?.()};
}
const cursos=[{id:"2a",anio:2,division:"A",nombre:"2° A",estado:"ACTIVO"},{id:"3a",anio:3,division:"A",nombre:"3° A",estado:"ACTIVO"}];
function item(id,grupo="G1",modo="REGISTRADO"){
 const actual={cursoId:"3a",cursoAnio:3,cursoDivision:"A",cursoNombre:"3° A",grupoTaller:grupo,cicloLectivo:2027};
 return {perfil:{id,nombreCompleto:id,...actual},candidato:modo==="BLOQUEADO"?null:
   {modo,actual,movimiento:modo==="MANUAL"?null:{id:"mov-"+id,tipo:"PROMOCION",origen:{...actual,cursoId:"2a",cursoAnio:2,cursoNombre:"2° A",cicloLectivo:2026}}}};
}
function simular(items) {
 const doc={getElementById: id=>modalInputs[id]};
 const modalInputs={};
 const llamadas=[],escrituras=[],respuestas=[];
 const context=vm.createContext({
  analizarReversionMasiva,MAX_REVERSION_MASIVA,etiquetaMovimiento,
  obtenerCicloSiguiente:c=>c+1,nombreCurso:c=>c.nombre,
  escaparHtml:v=>String(v??"").replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;"),
  mostrarMensaje:(el,msg)=>el.textContent=msg,
  normalizarCorreo:v=>v.toLowerCase(),
  usuarioActual:{email:"soporte@example.test"},auth:{currentUser:{email:"soporte@example.test"}},
  cicloMovimientosRealizados:2026,cursosReversion:cursos,movimientosRealizados:items,
  reversionEnCurso:false,consultandoMovimientos:false,cambioCicloEnCurso:false,
  db:{},doc:()=>{},runTransaction:()=>{},serverTimestamp:()=>{},
  document:doc,
  window:{crypto:{randomUUID:()=>"id-ficticio-00001"},Swal:{fire:async config=>{llamadas.push(config);return respuestas.shift()??{isConfirmed:true};},showValidationMessage:msg=>llamadas.push(msg)}},
  revertirMovimientosCambioCiclo:async args=>{escrituras.push(args);return args.movimientos.length;}
 });
 for(const key of ["btnVerMovimientos","buscarMovimiento","cursoDestinoMovimiento","grupoActualMovimiento","barraReversionMasiva",
 "seleccionarTodosMovimientos","cantidadReversionMasiva","estadoReversionMasiva","btnRevertirSeleccionados","mensajeMovimientos"]) context[key]=element();
 let checks=[],botones=[],html="";
 const cuerpo={
  get innerHTML(){return html;},
  set innerHTML(value){
   html=value;
   checks=Array.from(value.matchAll(/data-seleccionar-reversion="([^"]+)" data-bloqueado="([^"]+)"/g),m=>element({seleccionarReversion:m[1],bloqueado:m[2]}));
   botones=Array.from(value.matchAll(/data-revertir-movimiento="([^"]+)" data-bloqueado="([^"]+)"/g),m=>element({revertirMovimiento:m[1],bloqueado:m[2]}));
  },
  querySelectorAll(sel){if(sel.startsWith("[data-seleccionar-reversion]"))return sel.includes('data-bloqueado')?checks.filter(c=>c.dataset.bloqueado==="false"):checks;if(sel.startsWith("[data-revertir-movimiento]"))return botones;return [];}
 };
 context.cuerpoMovimientos=cuerpo;
 vm.runInContext(codigo,context);
 context.cargarMovimientosRealizados=async()=>{context.recargas=(context.recargas||0)+1;};
 context.renderizarMovimientosRealizados();
 const elegir=id=>{const check=checks.find(c=>c.dataset.seleccionarReversion===id);check.checked=true;check.trigger("change");};
 return {context,llamadas,escrituras,respuestas,modalInputs,elegir,checks:()=>checks};
}
test("casillas, contador y selección de visibles excluyen bloqueados; filtro limpia selección",()=>{
 const h=simular([item("A"),item("B"),item("C","G2"),item("D","G1","BLOQUEADO")]),c=h.context;
 assert.ok(c.btnRevertirSeleccionados.disabled);assert.equal(h.checks().at(-1).disabled,true);
 c.grupoActualMovimiento.value="G1";c.grupoActualMovimiento.trigger("change");
 c.seleccionarTodosMovimientos.checked=true;c.seleccionarTodosMovimientos.trigger("change");
 assert.equal(c.cantidadReversionMasiva.textContent,"2 seleccionados");assert.equal(c.btnRevertirSeleccionados.disabled,false);
 assert.ok(!h.checks().find(x=>x.dataset.seleccionarReversion==="D").checked);
 c.buscarMovimiento.value="A";c.buscarMovimiento.trigger("input");
 assert.equal(c.cantidadReversionMasiva.textContent,"0 seleccionados");assert.ok(c.btnRevertirSeleccionados.disabled);
});
test("selección incompatible bloquea acción mostrando causa",()=>{
 const h=simular([item("A"),item("B","G2")]);h.elegir("A");h.elegir("B");
 assert.ok(h.context.btnRevertirSeleccionados.disabled);
 assert.match(h.context.estadoReversionMasiva.textContent,/mismo curso y grupo/);
});
test("cancelar no escribe y confirmar envía solo seleccionados, origen común y recarga",async()=>{
 const h=simular([item("A"),item("B"),item("C")]);h.elegir("A");h.elegir("B");
 h.respuestas.push({isConfirmed:false});await h.context.confirmarReversionMasiva();assert.equal(h.escrituras.length,0);
 h.respuestas.push({isConfirmed:true});await h.context.confirmarReversionMasiva();
 assert.equal(h.escrituras.length,1);
 assert.deepEqual(Array.from(h.escrituras[0].movimientos,m=>m.estudianteId),["A","B"]);
 assert.equal(h.escrituras[0].grupoOrigen,"G1");assert.equal(h.escrituras[0].cursoOrigenId,"2a");
 assert.equal(h.context.recargas,1);
});
test("heredados exigen origen explícito y casilla de confirmación final",async()=>{
 const h=simular([item("A","G1","MANUAL"),item("B","G1","MANUAL")]);h.elegir("A");h.elegir("B");
 h.respuestas.push({isConfirmed:true,value:{origen:"2a",grupo:"G2"}},{isConfirmed:false});
 await h.context.confirmarReversionMasiva();assert.equal(h.escrituras.length,0);
 const config=h.llamadas.at(-1);assert.match(config.html,/confirmarOrigenMasivo/);
 assert.equal(config.preConfirm(),false);
 h.modalInputs.confirmarOrigenMasivo={checked:true};assert.equal(config.preConfirm(),true);
 h.respuestas.push({isConfirmed:true,value:{origen:"2a",grupo:"G2"}},{isConfirmed:true});
 await h.context.confirmarReversionMasiva();
 assert.equal(h.escrituras[0].grupoOrigen,"G2");assert.equal(h.escrituras[0].confirmadoManual,true);
});
test("ingresantes figuran en el listado pero quedan fuera de selección y reversión",()=>{
 const ingreso={...item("I","G1","BLOQUEADO"),ingresante:true,motivo:"No corresponde revertir un ingreso."};
 const h=simular([ingreso,item("A"),item("B")]);
 assert.match(h.context.cuerpoMovimientos.innerHTML,/INGRESANTE/);
 assert.equal(h.checks().find(x=>x.dataset.seleccionarReversion==="I").disabled,true);
 h.context.seleccionarTodosMovimientos.checked=true;
 h.context.seleccionarTodosMovimientos.trigger("change");
 assert.equal(h.context.cantidadReversionMasiva.textContent,"2 seleccionados");
 assert.equal(h.checks().find(x=>x.dataset.seleccionarReversion==="I").checked,false);
});

test("DE OTRA ESCUELA aparece con etiqueta específica y no integra lotes de reversión",()=>{
 const ingreso={...item("E","G1","BLOQUEADO"),ingresante:true,tipoIngreso:"DE_OTRA_ESCUELA",motivo:"No corresponde revertir un ingreso."};
 const h=simular([ingreso,item("A"),item("B")]);
 assert.match(h.context.cuerpoMovimientos.innerHTML,/DE OTRA ESCUELA/);
 assert.equal(h.checks().find(x=>x.dataset.seleccionarReversion==="E").disabled,true);
 h.context.seleccionarTodosMovimientos.checked=true;
 h.context.seleccionarTodosMovimientos.trigger("change");
 assert.equal(h.context.cantidadReversionMasiva.textContent,"2 seleccionados");
 assert.equal(h.checks().find(x=>x.dataset.seleccionarReversion==="E").checked,false);
});
