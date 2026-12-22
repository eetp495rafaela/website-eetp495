import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {matriculaInicial} from "../assets/js/matricula-estudiantes-core.mjs";

const fuente = readFileSync(new URL("../assets/js/admin.js", import.meta.url), "utf8");
const html = readFileSync(new URL("../admin/index.html", import.meta.url), "utf8");
const sinAsignar = "__SIN_ASIGNAR__";
const perfil = (id, extra={}) => ({
  id, nombreCompleto: "Estudiante " + id, correo: id + "@example.test",
  rol: "ALUMNO", estado: "ACTIVO", tipoVinculo: "CURSANDO", ...extra,
});
const matriculado = (id, ciclo=2027, extra={}) => perfil(id, {
  cursoId:"1a", cursoAnio:1, cursoDivision:"A", cursoNombre:"1° A",
  grupoTaller:"G1", cicloLectivo:ciclo, ...extra,
});
const segmentos = [
  fuente.slice(fuente.indexOf("function estudianteSinAsignar("), fuente.indexOf("function normalizarTextoFiltro(")),
  fuente.slice(fuente.indexOf("function obtenerCicloLectivoDelEstudiante("), fuente.indexOf("async function registrarUsuario(")),
];
class Opcion {
  constructor(textContent="", value="") { this.textContent=textContent; this.value=value; }
}
function select() {
  return {value:"", options:[], disabled:false,
    replaceChildren(...hijos) { this.options=hijos; this.value=hijos[0]?.value??""; },
    appendChild(hijo){ this.options.push(hijo); },
  };
}
function interfaz(estudiantesCargados, ciclo=2026) {
  const ctx=vm.createContext({
    matriculaInicial, estudiantesCargados, cicloLectivoVigenteEstudiantes:ciclo,
    opcionesCicloLectivoEstudiantesInicializadas:false,
    CURSO_SIN_ASIGNAR:sinAsignar, cicloFiltroAntesSinAsignar:null,
    filtroCursoEstudiante:select(), filtroCicloLectivoEstudiante:select(),
    filtroEstadoEstudiante:{value:""}, buscarEstudiante:{value:""},
    Option:Opcion, document:{createElement:()=>new Opcion()},
    renderizarEstudiantes:lista=>{ctx.visibles=lista.map(a=>a.id);},
  });
  for(const codigo of segmentos) vm.runInContext(codigo,ctx);
  ctx.recargar=()=>{
    ctx.cargarOpcionesFiltroCursosEstudiantes();
    ctx.cargarOpcionesFiltroCicloLectivoEstudiantes();
    ctx.aplicarFiltrosEstudiantes();
  };
  ctx.elegir=curso=>{ctx.filtroCursoEstudiante.value=curso;ctx.aplicarFiltrosEstudiantes();};
  ctx.recargar();
  return ctx;
}

test("opción disponible desde HTML y después de consultar estudiantes",()=>{
  assert.match(html, /<select id="filtroCursoEstudiante">\s*<option value="">Todos los cursos<\/option>\s*<option value="__SIN_ASIGNAR__">Sin asignar<\/option>/);
  const u=interfaz([matriculado("uno")]);
  assert.deepEqual(Array.from(u.filtroCursoEstudiante.options, x=>[x.textContent,x.value]),
    [["Todos los cursos",""],["Sin asignar",sinAsignar],["1° A","1° A"]]);
});

test("los 100 ingresantes sin matrícula aparecen aunque antes se hubiera seleccionado 2027",()=>{
  const pendientes=Array.from({length:100},(_,i)=>perfil("nuevo-"+i));
  const u=interfaz([...pendientes, matriculado("anterior",2026),matriculado("promovido")]);
  u.filtroCicloLectivoEstudiante.value="2027";
  u.elegir("1° A");
  assert.deepEqual(Array.from(u.visibles),["promovido"]);
  u.elegir(sinAsignar);
  assert.equal(u.filtroCicloLectivoEstudiante.value,"");
  assert.equal(u.filtroCicloLectivoEstudiante.disabled,true);
  assert.deepEqual(Array.from(u.visibles),pendientes.map(p=>p.id));
  assert.equal(u.obtenerCicloLectivoDelEstudiante(pendientes[0]),null);
});

test("sin asignar excluye bajas, egresados, cursada completa, matrículas existentes e inconsistentes",()=>{
  const u=interfaz([perfil("nuevo"),perfil("legacy",{tipoVinculo:"",situacionRevista:"CURSANDO",cursoId:null,cursoNombre:null}),
    perfil("inactivo",{estado:"INACTIVO"}),perfil("baja",{tipoVinculo:"BAJA"}),
    perfil("egresado",{tipoVinculo:"EGRESADO"}),perfil("completa",{tipoVinculo:"CURSADA_COMPLETA"}),
    perfil("docente",{rol:"DOCENTE"}),matriculado("matriculado",2027,{grupoTaller:null}),
    perfil("id",{cursoId:"1a"}),perfil("nombre",{cursoNombre:"1° A"}),
    perfil("anio",{cursoAnio:1}),perfil("division",{cursoDivision:"A"}),perfil("grupo",{grupoTaller:"G1"})]);
  u.elegir(sinAsignar);
  assert.deepEqual(Array.from(u.visibles),["nuevo","legacy"]);
});

test("búsqueda y estado se siguen respetando",()=>{
  const u=interfaz([perfil("primero"),perfil("segundo")]);
  u.elegir(sinAsignar);
  u.buscarEstudiante.value="SEGUNDO";u.aplicarFiltrosEstudiantes();
  assert.deepEqual(Array.from(u.visibles),["segundo"]);
  u.filtroEstadoEstudiante.value="INACTIVO";u.aplicarFiltrosEstudiantes();
  assert.equal(u.visibles.length,0);
});

test("la selección persiste tras recargar y el estudiante desaparece al recibir su curso",()=>{
  const u=interfaz([perfil("primero"),perfil("segundo"),matriculado("tercero")]);
  u.filtroCicloLectivoEstudiante.value="2027";
  u.elegir(sinAsignar);
  u.estudiantesCargados[0]=matriculado("primero");
  u.recargar();
  assert.equal(u.filtroCursoEstudiante.value,sinAsignar);
  assert.equal(u.filtroCicloLectivoEstudiante.disabled,true);
  assert.deepEqual(Array.from(u.visibles),["segundo"]);
  u.estudiantesCargados[1]=matriculado("segundo");
  u.recargar();
  assert.equal(u.filtroCursoEstudiante.value,sinAsignar);
  assert.equal(u.visibles.length,0);
  u.elegir("1° A");
  assert.equal(u.filtroCicloLectivoEstudiante.disabled,false);
  assert.equal(u.filtroCicloLectivoEstudiante.value,"2027");
  assert.deepEqual(Array.from(u.visibles),["primero","segundo","tercero"]);
});

test("el ciclo por defecto y las matrículas históricas conservan la lógica anterior",()=>{
  const u=interfaz([perfil("nuevo"),matriculado("legacy",undefined,{cicloLectivo:undefined}),
    matriculado("vigente",2026),matriculado("siguiente",2027)]);
  assert.equal(u.filtroCicloLectivoEstudiante.value,"2026");
  assert.deepEqual(Array.from(u.visibles),["legacy","vigente"]);
  u.elegir(sinAsignar);
  u.elegir("");
  assert.equal(u.filtroCicloLectivoEstudiante.value,"2026");
  assert.deepEqual(Array.from(u.visibles),["legacy","vigente"]);
  u.filtroCicloLectivoEstudiante.value="";u.aplicarFiltrosEstudiantes();
  assert.deepEqual(Array.from(u.visibles),["nuevo","legacy","vigente","siguiente"]);
});
