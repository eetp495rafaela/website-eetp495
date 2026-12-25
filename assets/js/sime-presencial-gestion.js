import { getApps, getApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

const endpoint = "https://script.google.com/macros/s/AKfycbwAoJxUZp7KRFneMwMUsfilojhYM7HdBl8_JVue1T9AukKD-EIacqT7UxhdokdSO6TRdQ/exec";
const el = id => document.getElementById(id);
const panel = el("panelSimePresencialGestion");
const contenido = el("contenidoSimePresencialGestion");
const estado = el("estadoSimePresencialGestion");
const mensaje = el("mensajeSimePresencial");
const consultar = el("btnConsultarSimePresencialGestion");
const buscar = el("formBuscarAlumnoPresencial");
const identificador = el("identificadorAlumnoPresencial");
const tarjeta = el("datosAlumnoPresencial");
const form = el("formInscripcionPresencial");
const anio = el("anioCursadoPresencial");
const curso = el("cursoOrigenPresencial");
const materias = el("materiasPresencial");
const registrar = el("btnRegistrarPresencial");
const accionesPermiso = el("accionesPermisoPresencial");
const verPermiso = el("btnVerPermisoPresencial");
let configuracion = null, alumno = null, permiso = null, ocupado = false, confirmado = false;
let secuenciaMaterias = 0, sesion = "";

const auth = () => getApps().length ? getAuth(getApp()) : null;
const rol = () => String(window.portalUsuario?.rol || "").trim().toUpperCase();
const autorizado = () => ["DIRECCION", "SECRETARIA"].includes(rol()) && !!auth()?.currentUser
  && auth().currentUser.email?.toLowerCase() === String(window.portalUsuario?.correo || "").toLowerCase();

function aviso(texto, error = false) {
  mensaje.textContent = texto;
  mensaje.classList.toggle("error", error);
}
function limpiarAlumno() {
  secuenciaMaterias++;
  alumno = null; permiso = null; confirmado = false;
  tarjeta.hidden = true; tarjeta.replaceChildren();
  form.hidden = true; form.reset(); registrar.disabled = true;
  materias.textContent = "Seleccioná el curso de origen.";
  accionesPermiso.hidden = true;
}
function limpiarTodo() {
  configuracion = null; limpiarAlumno(); buscar.reset();
  contenido.hidden = true;
  estado.textContent = "Consultá la modalidad y vigencia del período de inscripción.";
  aviso("");
}
function configurarAcceso() {
  const identidad = autorizado() ? auth().currentUser.uid + "|" + rol() : "";
  if (identidad !== sesion) {
    sesion = identidad;
    limpiarTodo();
  }
  panel.hidden = !identidad;
}
async function llamar(accion, datos = {}) {
  if (!autorizado()) throw new Error("No hay una sesión autorizada de Dirección o Secretaría.");
  const usuario = auth().currentUser, rolActivo = rol(), sesionPeticion = sesion;
  const idToken = await usuario.getIdToken();
  if (!autorizado() || sesion !== sesionPeticion) throw new Error("La sesión cambió. Volvé a consultar.");
  const respuesta = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ accion, idToken, rolActivo, ...datos }) });
  if (!respuesta.ok) throw new Error("No se pudo conectar con S.I.M.E.");
  const resultado = await respuesta.json();
  if (!autorizado() || sesion !== sesionPeticion) throw new Error("La sesión cambió. Volvé a consultar.");
  if (!resultado.ok) throw new Error(resultado.mensaje || "No se pudo completar la operación.");
  return resultado;
}
function opcionesAnios(anios) {
  anio.replaceChildren(new Option("Seleccionar año", ""));
  for (const valor of anios || []) anio.add(new Option(String(valor), String(valor)));
}
async function consultarDisponibilidad() {
  if (ocupado) return;
  ocupado = true; consultar.disabled = true;
  limpiarTodo(); estado.textContent = "Consultando disponibilidad...";
  try {
    const r = await llamar("obtener_configuracion_presencial");
    configuracion = r.configuracion;
    const c = configuracion;
    if (!c?.estadoRealInscripciones?.abierto) {
      estado.textContent = c?.estadoRealInscripciones?.motivo || "Inscripciones cerradas.";
      return;
    }
    if (c.modalidadInscripcion !== "PRESENCIAL") {
      estado.textContent = "Modalidad ONLINE: cada estudiante se inscribe desde su portal.";
      return;
    }
    estado.textContent = "PRESENCIAL · " + c.turnoExamen + " · Ciclo lectivo " + c.cicloLectivo + " · Inscripciones abiertas";
    opcionesAnios(c.aniosCursado); contenido.hidden = false;
    identificador.focus();
  } catch (error) {
    estado.textContent = error.message || "No se pudo comprobar la disponibilidad.";
  } finally {
    ocupado = false; consultar.disabled = false;
  }
}

function mostrarAlumno(a) {
  tarjeta.replaceChildren();
  const nombre = document.createElement("strong"); nombre.textContent = a.nombreCompleto;
  const detalle = document.createElement("p"); detalle.textContent = "DNI: " + a.dni + " · " + a.correo;
  const cursoActual = document.createElement("p"); cursoActual.textContent = [a.cursoNombre, a.tipoVinculo].filter(Boolean).join(" · ");
  const label = document.createElement("label");
  const check = document.createElement("input"); check.type = "checkbox";
  check.addEventListener("change", () => { confirmado = check.checked; actualizarBoton(); });
  label.append(check, " Confirmo que los datos corresponden al estudiante presente.");
  tarjeta.append(nombre, detalle, cursoActual, label); tarjeta.hidden = false;
  form.hidden = false;
}
async function buscarAlumno(event) {
  event.preventDefault();
  if (ocupado || !configuracion) return;
  limpiarAlumno(); aviso("Buscando estudiante...");
  ocupado = true; el("btnBuscarAlumnoPresencial").disabled = true; identificador.disabled = true;
  try {
    const r = await llamar("buscar_alumno_presencial", { identificador: identificador.value.trim() });
    alumno = r.alumno; mostrarAlumno(alumno); aviso("");
  } catch (error) { aviso(error.message, true); }
  finally { ocupado = false; el("btnBuscarAlumnoPresencial").disabled = false; identificador.disabled = false; }
}
function actualizarBoton() {
  registrar.disabled = ocupado || !alumno || !confirmado || !anio.value || !curso.value
    || !materias.querySelector("input:checked");
}
async function cargarMaterias() {
  const secuencia = ++secuenciaMaterias, origen = Number(curso.value);
  materias.textContent = origen ? "Cargando materias..." : "Seleccioná el curso de origen.";
  actualizarBoton();
  if (!origen || !alumno) return;
  try {
    const r = await llamar("obtener_materias_presencial", { cursoOrigen: origen });
    if (secuencia !== secuenciaMaterias || !alumno || Number(curso.value) !== origen) return;
    materias.replaceChildren();
    for (const m of r.materias || []) {
      const label = document.createElement("label");
      const check = document.createElement("input");
      check.type = "checkbox"; check.value = m.espacioId;
      check.addEventListener("change", actualizarBoton);
      label.append(check, document.createTextNode(m.nombre)); materias.append(label);
    }
    if (!materias.children.length) materias.textContent = "No hay materias disponibles.";
  } catch (error) {
    if (secuencia !== secuenciaMaterias) return;
    materias.textContent = "No se pudieron cargar las materias."; aviso(error.message, true);
  }
  actualizarBoton();
}
async function guardar(event) {
  event.preventDefault();
  if (ocupado || !alumno || !confirmado || !configuracion) return;
  const seleccion = Array.from(materias.querySelectorAll("input:checked"));
  if (!seleccion.length || seleccion.length > 12) { aviso("Seleccioná entre 1 y 12 materias.", true); return; }
  const estudiante = alumno;
  const datos = {
    alumnoCorreo: estudiante.correo, alumnoDni: estudiante.dni,
    cursoOrigen: Number(curso.value), anioCursado: Number(anio.value),
    espaciosIds: seleccion.map(c => c.value),
    periodoEsperado: { cicloLectivo: configuracion.cicloLectivo, turnoExamen: configuracion.turnoExamen },
  };
  if (!datos.cursoOrigen || !datos.anioCursado) return;
  ocupado = true; actualizarBoton();
  const controles = [consultar, identificador, el("btnBuscarAlumnoPresencial"), ...form.querySelectorAll("select, input"), ...tarjeta.querySelectorAll("input")];
  controles.forEach(c => c.disabled = true);
  try {
    const detalle = estudiante.nombreCompleto + " · DNI " + estudiante.dni + " · " + estudiante.correo + "\n"
      + datos.cursoOrigen + "° · Año cursado " + datos.anioCursado + "\n"
      + seleccion.map(c => c.parentElement.textContent.trim()).join(", ");
    const confirmacion = await Swal.fire({ title: "Confirmar inscripción presencial", text: detalle,
      icon: "question", showCancelButton: true, confirmButtonText: "Registrar y generar permiso", cancelButtonText: "Cancelar" });
    if (!confirmacion.isConfirmed) return;
    aviso("Registrando inscripción y generando permiso...");
    const r = await llamar("registrar_inscripcion_presencial", datos);
    permiso = r.inscripcion.idInscripcion;
    form.hidden = true; accionesPermiso.hidden = false;
    aviso("Inscripción registrada correctamente. El permiso ya está disponible en el portal del estudiante, en Mis inscripciones.");
  } catch (error) { aviso(error.message + " Consultá disponibilidad o el listado antes de volver a registrar.", true); }
  finally {
    controles.forEach(c => c.disabled = false);
    ocupado = false; actualizarBoton();
  }
}
async function abrirPermiso() {
  if (!permiso || ocupado || !autorizado()) return;
  const ventana = window.open("", "_blank");
  verPermiso.disabled = true;
  try {
    const r = await llamar("obtener_permiso_inscripcion_admin", { idInscripcion: permiso });
    const bytes = Uint8Array.from(atob(r.permisoBase64), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    if (ventana) { ventana.opener = null; ventana.location.href = url; }
    else {
      const a = document.createElement("a"); a.href = url; a.download = "permiso-sime.pdf"; a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) { ventana?.close(); aviso(error.message, true); }
  finally { verPermiso.disabled = false; }
}

if (panel) {
  configurarAcceso();
  window.addEventListener("portalUsuarioListo", configurarAcceso);
  if (auth()) onAuthStateChanged(auth(), configurarAcceso);
  consultar.addEventListener("click", consultarDisponibilidad);
  buscar.addEventListener("submit", buscarAlumno);
  identificador.addEventListener("input", () => { if (alumno) limpiarAlumno(); });
  curso.addEventListener("change", cargarMaterias);
  anio.addEventListener("change", actualizarBoton);
  form.addEventListener("submit", guardar);
  verPermiso.addEventListener("click", abrirPermiso);
  el("btnNuevaInscripcionPresencial").addEventListener("click", () => { limpiarAlumno(); buscar.reset(); aviso(""); identificador.focus(); });
}
