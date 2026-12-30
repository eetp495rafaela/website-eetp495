const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const { randomUUID } = require("node:crypto");
const path = require("node:path");
const source = readFileSync(path.join(__dirname, "../assets/js/usuarios-inactivos-admin.js"), "utf8")
  .replace(/import\s+[\s\S]*?\s+from\s+"[^"]+";/g, "")
  .replace(/export \{ llamarBackendBajaGlobal \};/, "");

function fixture({ modo = "normal", cancelar = false } = {}) {
  const ids = new Map(), llamadas = [], modales = [], eliminados = [];
  function elemento() {
    return {
      dataset: {}, disabled: false, hidden: false, checked: false,
      children: [], listeners: {}, classList: { add() {} },
      addEventListener(evento, fn) { this.listeners[evento] = fn; },
      setAttribute() {}, append(...hijos) { this.children.push(...hijos); },
      appendChild(hijo) { this.children.push(hijo); },
      replaceChildren() { this.children = []; },
      querySelectorAll(selector) {
        const resultado = [];
        function visitar(nodo) {
          if (selector === ".check-baja-masiva" && nodo.className === "check-baja-masiva") resultado.push(nodo);
          if (selector === "button.btn-tabla" && nodo.className?.includes("btn-tabla")) resultado.push(nodo);
          nodo.children?.forEach(visitar);
        }
        visitar(this);
        return resultado;
      },
    };
  }
  const doc = {
    getElementById(id) {
      if (!ids.has(id)) ids.set(id, elemento());
      return ids.get(id);
    },
    createElement: elemento,
  };
  const Swal = {
    async fire(opts) {
      modales.push(opts);
      if (opts.title === "Revisar baja global masiva") return { isConfirmed: !cancelar };
      if (opts.title === "Confirmación definitiva") {
        const frase = opts.inputPlaceholder;
        assert.ok(opts.inputValidator("INCORRECTA"));
        assert.equal(opts.inputValidator(frase), undefined);
        return { isConfirmed: true, value: frase };
      }
      return { isConfirmed: true };
    },
    update() {}, showLoading() {},
  };
  const usuario = { uid: "soporte", email: "soporte@example.test", getIdToken: async () => "token-ficticio" };
  const window = {
    Swal, crypto: { randomUUID }, addEventListener() {}, removeEventListener() {},
  };
  const ctx = vm.createContext({ document: doc, window, Swal, console });
  vm.runInContext(source, ctx);
  ctx.obtenerUsuarioFirebaseActual = async () => usuario;
  ctx.llamarBackendBajaGlobal = async (datos) => {
    llamadas.push(datos);
    if (datos.accion === "estado_backend") return { capacidades: { bajaMasivaAlumnos: modo !== "viejo" } };
    if (datos.accion === "prevalidar_baja_masiva_alumno") {
      return {
        correo: datos.correoObjetivo,
        apto: !(modo === "bloqueado" && datos.correoObjetivo === "alumno0@example.test"),
        motivo: "Informe no accesible", ticket: "ticket-" + datos.correoObjetivo,
        resumen: { asistencias: 2, archivosConservados: 1, ...(["limpieza", "limpieza-incompleta"].includes(modo) ? { limpiezaDefinitiva: {total: 3} } : {}) },
      };
    }
    if (datos.accion === "confirmar_baja_masiva_alumnos") {
      return {
        grupo: "grupo", cantidad: datos.seleccion.length,
        correos: modo === "autorizacion-incorrecta" ? [] : datos.seleccion.map(x => x.correo),
      };
    }
    if (datos.accion === "ejecutar_baja_masiva_alumno") {
      if (modo === "error" && eliminados.length === 2) throw new Error("Respuesta no recibida");
      eliminados.push(datos.correoObjetivo);
      return { correo: datos.correoObjetivo, resultado: { correo: datos.correoObjetivo, ok: true, completada: true, ...(modo === "limpieza" ? { etapas: { perfilUsuarios: { limpiezaDefinitiva: { documentosIndividualesEliminados: 3, documentosRestantesVerificados: 0, perfilAusente: true, authenticationAusente: true } } } } : {}) } };
    }
    throw new Error("Acción no prevista");
  };
  function alumno(i, cambios = {}) {
    const correo = "alumno" + i + "@example.test";
    return { id: correo, correo, nombreCompleto: "Estudiante " + i,
      rol: "ALUMNO", roles: ["ALUMNO"], estado: "INACTIVO", tipoVinculo: "EGRESADO", ...cambios };
  }
  const usuarios = Array.from({ length: 17 }, (_, i) => alumno(i));
  usuarios.push(alumno(18, { rol: "DOCENTE", roles: ["DOCENTE"] }));
  usuarios.push(alumno(19, { estado: "ACTIVO" }));
  usuarios.push(alumno(20, { roles: ["ALUMNO", "DOCENTE"] }));
  usuarios.push(alumno(21, { tipoVinculo: "REGULAR" }));
  usuarios.push(alumno(22, { id: "otro@example.test" }));
  usuarios.push(alumno(23, { correo: "soportetecnico.tec495@gmail.com", id: "soportetecnico.tec495@gmail.com" }));
  ctx.consultarUsuariosInactivos = async () => usuarios.filter(u => !eliminados.includes(u.correo));
  ctx.mostrarUsuariosInactivos(usuarios);
  const todos = doc.getElementById("seleccionarTodosBajaMasiva");
  function seleccionarTodos() { todos.checked = true; todos.listeners.change(); }
  function checks() { return doc.getElementById("cuerpoTablaUsuariosInactivos").querySelectorAll(".check-baja-masiva"); }
  return { ctx, ids, llamadas, modales, eliminados, todos, seleccionarTodos, checks };
}
test("seleccionar todos marca exclusivamente alumnos candidatos; desmarcar actualiza contador", () => {
  const f = fixture();
  assert.equal(f.checks().filter(c => !c.disabled).length, 17);
  assert.equal(f.checks().filter(c => c.disabled).length, 6);
  f.seleccionarTodos();
  assert.equal(f.checks().filter(c => c.checked).length, 17);
  const primero = f.checks()[0]; primero.checked = false; primero.listeners.change();
  assert.equal(f.todos.indeterminate, true);
  assert.equal(f.ids.get("textoBtnBajaMasivaAlumnos").textContent, "Eliminar seleccionados (16)");
});
test("17 bajas: primero todas las prevalidaciones, luego autorización, ejecución secuencial", async () => {
  const f = fixture(); f.seleccionarTodos(); await f.ctx.iniciarBajaMasivaAlumnos();
  assert.equal(f.llamadas.filter(x => x.accion === "prevalidar_baja_masiva_alumno").length, 17);
  const indiceConfirmacion = f.llamadas.findIndex(x => x.accion === "confirmar_baja_masiva_alumnos");
  assert.equal(indiceConfirmacion, 18);
  assert.equal(f.llamadas[indiceConfirmacion].confirmacion, "ELIMINAR 17 ESTUDIANTES");
  assert.ok(f.llamadas.slice(indiceConfirmacion + 1).every(x => x.accion === "ejecutar_baja_masiva_alumno"));
  assert.equal(f.eliminados.length, 17);
  assert.equal(f.checks().length, 6);
});
test("un bloqueado se excluye y se confirma la cantidad exacta de aptos", async () => {
  const f = fixture({ modo: "bloqueado" }); f.seleccionarTodos(); await f.ctx.iniciarBajaMasivaAlumnos();
  assert.equal(f.eliminados.length, 16); assert.ok(!f.eliminados.includes("alumno0@example.test"));
  assert.match(f.modales.find(x => x.title === "Revisar baja global masiva").html, /Bloqueados: 1/);
  assert.equal(f.llamadas.find(x => x.accion === "confirmar_baja_masiva_alumnos").confirmacion, "ELIMINAR 16 ESTUDIANTES");
});
test("cancelar y backend anterior no provocan bajas", async () => {
  for (const opts of [{ cancelar: true }, { modo: "viejo" }, { modo: "autorizacion-incorrecta" }]) {
    const f = fixture(opts); f.seleccionarTodos(); await f.ctx.iniciarBajaMasivaAlumnos();
    assert.equal(f.eliminados.length, 0);
    assert.ok(!f.llamadas.some(x => x.accion === "ejecutar_baja_masiva_alumno"));
  }
});
test("interrupción: dos confirmados, uno sin confirmar, catorce sin intentar", async () => {
  const f = fixture({ modo: "error" }); f.seleccionarTodos(); await f.ctx.iniciarBajaMasivaAlumnos();
  assert.equal(f.eliminados.length, 2);
  assert.equal(f.llamadas.filter(x => x.accion === "ejecutar_baja_masiva_alumno").length, 3);
  const resultado = f.modales.find(x => x.title === "Baja masiva interrumpida");
  assert.match(resultado.html, /2 eliminados correctamente/);
  assert.match(resultado.html, /1 sin confirmar/);
  assert.match(resultado.html, /14 pendientes/);
});

test("vista previa definitiva individual informa vínculos sin afirmar resultados con el backend anterior", () => {
  const f=fixture();
  const previo=f.ctx.crearResumenPlanBajaGlobal({roles:["ALUMNO"],accionesPrevistas:{cuenta:{eliminarFirebaseAuthentication:true}}});
  assert.doesNotMatch(previo,/Registros individuales y vínculos detectados/);
  const nuevo=f.ctx.crearResumenPlanBajaGlobal({roles:["ALUMNO"],accionesPrevistas:{cuenta:{limpiezaDefinitiva:{total:4}}}});
  assert.match(nuevo,/Registros individuales y vínculos detectados.*4/);
});
test("baja masiva definitiva muestra la revisión y exige verificación por estudiante", async () => {
  const f=fixture({modo:"limpieza"});f.seleccionarTodos();await f.ctx.iniciarBajaMasivaAlumnos();
  assert.equal(f.eliminados.length,17);
  assert.match(f.modales.find(x=>x.title==="Revisar baja global masiva").html,/3 registros individuales y vínculos detectados/);
});
test("si el backend omite verificar la limpieza definitiva se detiene el lote", async () => {
  const f=fixture({modo:"limpieza-incompleta"});f.seleccionarTodos();await f.ctx.iniciarBajaMasivaAlumnos();
  assert.equal(f.llamadas.filter(x=>x.accion==="ejecutar_baja_masiva_alumno").length,1);
  const resultado=f.modales.find(x=>x.title==="Baja masiva interrumpida");
  assert.match(resultado.html,/0 eliminados correctamente/);
  assert.match(resultado.html,/1 sin confirmar/);
});
