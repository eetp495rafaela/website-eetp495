import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const leer = path=>fs.readFileSync(new URL("../../"+path,import.meta.url),"utf8");
const ingreso=leer("assets/js/ingreso-estudiante-admin.mjs");
const admin=leer("assets/js/admin.js");
const html=leer("admin/index.html");
const perfil=(id,extra={})=>({id,correo:id,rol:"ALUMNO",estado:"ACTIVO",tipoVinculo:"CURSANDO",...extra});
function transaccion(actual,{movimiento=false,cursoActivo=true,ciclo=2026}={}) {
  const escrituras=[];
  const documentos={"usuarios/a":actual,"configuracion_institucional/ciclo_lectivo":{ciclo},"cursos/1-A":{estado:cursoActivo?"ACTIVO":"INACTIVO",anio:1,division:"A",nombre:"1° A"}, "movimientos/clave":movimiento?{}:null};
  const ctx={interpretarConfiguracion:d=>d.ciclo,claveAuditoriaMovimiento:async()=>"clave",COLECCION_MOVIMIENTOS:"movimientos",COLECCION_RESUMEN_MOVIMIENTOS:"resumen"};
  vm.createContext(ctx);
  vm.runInContext(ingreso.replace(/^import .*;$/gm,"").replace(/export /g,""),ctx);
  const sdk={doc:(_db,...path)=>path.join("/"),serverTimestamp:()=>0,runTransaction:async(_db,f)=>f({
    get:async ref=>({exists:()=>documentos[ref]!=null,data:()=>documentos[ref]}),
    update:(ref,data)=>escrituras.push({ref,data}),set:(ref,data)=>escrituras.push({ref,data})
  })};
  const guardar=()=>ctx.asignarMatriculaInicial({db:{},estudianteId:"a",cursoId:"1-A",division:"A",grupoTaller:"G1",cicloDestino:2027,cicloEsperado:2026,anio:1,tipo:"INGRESANTE",soloSinDatosAcademicos:true,sdk});
  return {ctx,guardar,escrituras};
}
test("alta completamente vacía, excluye parciales y estados incompatibles",()=>{
  const {ctx}=transaccion(perfil("a"));
  assert.equal(ctx.esAltaSinMatricula(perfil("a",{cursoId:null,cicloLectivo:""})),true);
  for(const extra of [{cursoId:"1-A"},{cursoNombre:"1° A"},{cursoAnio:1},{cursoDivision:"A"},{grupoTaller:"G1"},{cicloLectivo:2027},{estado:"INACTIVO"},{tipoVinculo:"CURSADA_COMPLETA"},{rol:"DOCENTE"}]) {
    assert.equal(ctx.esAltaSinMatricula(perfil("a",extra)),false);
  }
});
test("transacción inicial usa ciclo siguiente y registra ingreso sin modificar otros datos",async()=>{
  const t=transaccion(perfil("a"));
  await t.guardar();
  assert.equal(t.escrituras.length,2);
  assert.equal(t.escrituras[0].ref,"usuarios/a");
  assert.equal(t.escrituras[0].data.cicloLectivo,2027);
  assert.equal(t.escrituras[0].data.grupoTaller,"G1");
  assert.equal(t.escrituras[1].data.tipo,"INGRESANTE");
  assert.equal("rol" in t.escrituras[0].data,false);
});
test("revalidación transaccional impide sobrescribir datos o movimientos concurrentes",async()=>{
  for(const t of [transaccion(perfil("a",{cursoId:"1-B"})),transaccion(perfil("a",{cicloLectivo:2027})),transaccion(perfil("a",{cursoNombre:"Dato parcial"})),transaccion(perfil("a"),{movimiento:true}),transaccion(perfil("a"),{cursoActivo:false}),transaccion(perfil("a"),{ciclo:2027})]) {
    await assert.rejects(t.guardar()); assert.equal(t.escrituras.length,0);
  }
});
test("selección visible, únicamente altas sin matrícula; filtro nuevo limpia selección",()=>{
  const {ctx:core}=transaccion(perfil("a"));
  const ctx={esAltaSinMatricula:core.esAltaSinMatricula,seleccionAltas:new Map(),altasVisibles:[],filtroCursoEstudiante:{value:"__SIN_ASIGNAR__"},CURSO_SIN_ASIGNAR:"__SIN_ASIGNAR__",guardandoAsignacionCurso:false,
    barraAsignacionInicialMasiva:{},columnaSeleccionInicial:{},seleccionarTodasAltas:{},contadorAsignacionInicial:{},btnAsignarCursoSeleccionados:{}};
  vm.createContext(ctx);
  vm.runInContext(admin.slice(admin.indexOf("function actualizarSeleccionAltas"),admin.indexOf('seleccionarTodasAltas?.addEventListener')),ctx);
  assert.equal(ctx.prepararSeleccionAltas([perfil("a"),perfil("b",{cicloLectivo:2027}),perfil("c")]),true);
  assert.equal(ctx.altasVisibles.length,2);
  ctx.seleccionAltas.set("a",perfil("a"));ctx.actualizarSeleccionAltas();
  assert.equal(ctx.seleccionarTodasAltas.indeterminate,true);
  assert.equal(ctx.btnAsignarCursoSeleccionados.disabled,false);
  ctx.prepararSeleccionAltas([perfil("c")]);
  assert.equal(ctx.seleccionAltas.size,0);
  ctx.filtroCursoEstudiante.value="1° A";ctx.prepararSeleccionAltas([perfil("c")]);
  assert.equal(ctx.barraAsignacionInicialMasiva.hidden,true);
  assert.equal(ctx.btnAsignarCursoSeleccionados.disabled,true);
  assert.match(html,/id="seleccionarTodasAltas"/);
});
test("lote procesado con límite de concurrencia, informe individual y una sola sincronización",async()=>{
  let activas=0,max=0,sincronizaciones=0,recargas=0,confirmadas=0;
  const reportes=[];
  const elemento=()=>({textContent:"",children:[],appendChild(el){this.children.push(el)}});
  const ctx={Error,cicloVigenteAsignacion:2026,Swal:{fire:async args=>{reportes.push(args);return {isConfirmed:true}}},document:{createElement:elemento},mensajeAsignarCursoEstudiante:elemento(),
    esAltaSinMatricula:()=>true,db:{},doc(){},runTransaction(){},serverTimestamp(){},
    asignarMatriculaInicial:async args=>{
      assert.equal(args.soloSinDatosAcademicos,true);
      max=Math.max(max,++activas);await new Promise(r=>setImmediate(r));activas--;
      if(args.estudianteId==="3") throw new Error("Ya asignado");
      confirmadas++;
    },sincronizarAlumnosRegistroCalificacionesCursoActual:async()=>{sincronizaciones++;return {actualizado:true}},
    cerrarModalAsignarCursoEstudiante(){},cargarEstudiantes:async()=>{recargas++}};
  vm.createContext(ctx);
  vm.runInContext(admin.slice(admin.indexOf("async function guardarAsignacionInicialMasiva"),admin.indexOf("async function cambiarEstadoCurso")),ctx);
  const lote=Array.from({length:8},(_,i)=>perfil(String(i)));
  await ctx.guardarAsignacionInicialMasiva({lote,curso:{id:"1-A"},anio:1,division:"A",grupoTaller:"",cicloLectivoAsignacion:2026,tipoIngreso:"INGRESANTE"});
  assert.equal(max,3);assert.equal(confirmadas,7);assert.equal(sincronizaciones,1);assert.equal(recargas,1);
  assert.match(reportes[1].html.children[0].textContent,/7 asignación.*1 no confirmada/);
  assert.match(reportes[1].html.children.at(-1).children[0].textContent,/Ya asignado/);
});

test("confirmación masiva: capa superior al formulario en ambos temas y tamaños",()=>{
  const css=leer("assets/css/portal-admin.css");
  const reglas=[...css.matchAll(/\.modal-edicion\s*\{([^}]+)\}/g)];
  const niveles=reglas.flatMap(r=>[...r[1].matchAll(/z-index:\s*(\d+)/g)].map(m=>Number(m[1])));
  assert.ok(niveles.length>0);
  const capa=css.match(/\.swal2-container\.confirmacion-asignacion-inicial-masiva\s*\{([^}]+)\}/)?.[1];
  assert.ok(capa);
  assert.ok(Number(capa.match(/z-index:\s*(\d+)\s*!important/)?.[1])>Math.max(...niveles));
  assert.match(admin,/customClass:\s*\{container:\s*"confirmacion-asignacion-inicial-masiva"\}/);
  assert.match(html,/portal-admin\.css\?v=asignacion-masiva-20261228/);
  assert.match(html,/admin\.js\?v=asignacion-masiva-20261228/);
  assert.match(css,/\.swal2-popup:not\(\.modal-cierre-sesion-portal\)\s*\{[^}]*max-width:/);
  assert.match(leer("assets/css/portales/tema-portales-2027.css"),/html\[data-public-theme="dark"\][^\n]*\.swal2-popup:not\(\.swal2-toast\)/);
});

test("dos ingresantes al ciclo siguiente: cancelar conserva el lote y confirmar asigna a ambos",async()=>{
  let decidir, cierres=0, recargas=0;
  const escrituras=[], reportes=[];
  const elemento=()=>({textContent:"",children:[],appendChild(el){this.children.push(el)}});
  const ctx={Error,cicloVigenteAsignacion:2026,
    Swal:{fire:args=>{
      reportes.push(args);
      if(args.title==="Confirmar asignación inicial") return new Promise(resolve=>{decidir=resolve});
      return Promise.resolve({isConfirmed:true});
    }},
    document:{createElement:elemento},mensajeAsignarCursoEstudiante:elemento(),
    esAltaSinMatricula:()=>true,db:{},doc(){},runTransaction(){},serverTimestamp(){},
    asignarMatriculaInicial:async args=>{escrituras.push(args)},
    sincronizarAlumnosRegistroCalificacionesCursoActual:async()=>{assert.fail("No sincronizar el ciclo de origen");},
    cerrarModalAsignarCursoEstudiante(){cierres++},cargarEstudiantes:async()=>{recargas++}};
  vm.createContext(ctx);
  vm.runInContext(admin.slice(admin.indexOf("async function guardarAsignacionInicialMasiva"),admin.indexOf("async function cambiarEstadoCurso")),ctx);
  const lote=[perfil("a"),perfil("b")];
  const args={lote,curso:{id:"1-A",nombre:"1° A"},anio:1,division:"A",grupoTaller:"G1",cicloLectivoAsignacion:2027,tipoIngreso:"INGRESANTE"};
  const cancelado=ctx.guardarAsignacionInicialMasiva(args);
  assert.equal(reportes[0].customClass.container,"confirmacion-asignacion-inicial-masiva");
  assert.equal(reportes[0].focusCancel,true);
  assert.match(reportes[0].text,/2 estudiante.*1° A.*2027.*G1.*INGRESANTE/);
  assert.equal(escrituras.length,0);
  decidir({isConfirmed:false});
  await cancelado;
  assert.equal(escrituras.length,0);
  assert.equal(cierres,0);
  assert.equal(recargas,0);
  assert.equal(lote.length,2);
  const confirmado=ctx.guardarAsignacionInicialMasiva(args);
  assert.equal(escrituras.length,0);
  decidir({isConfirmed:true});
  await confirmado;
  assert.equal(escrituras.length,2);
  assert.deepEqual(escrituras.map(e=>e.estudianteId).sort(),["a","b"]);
  for(const e of escrituras) {
    assert.equal(e.cursoId,"1-A"); assert.equal(e.anio,1); assert.equal(e.division,"A");
    assert.equal(e.grupoTaller,"G1"); assert.equal(e.cicloDestino,2027);
    assert.equal(e.cicloEsperado,2026); assert.equal(e.tipo,"INGRESANTE");
    assert.equal(e.soloSinDatosAcademicos,true);
  }
  assert.equal(cierres,1);assert.equal(recargas,1);
  assert.match(reportes.at(-1).html.children[0].textContent,/2 asignación.*0 no confirmada/);
});
