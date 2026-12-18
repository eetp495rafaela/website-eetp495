import {
  getApps,
  getApp,
  initializeApp,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAARktrOpu-Rz683q4RxTK2h1nmkUaUbuA",
  authDomain: "portal-institucional-eet-fa5c7.firebaseapp.com",
  projectId: "portal-institucional-eet-fa5c7",
  storageBucket: "portal-institucional-eet-fa5c7.firebasestorage.app",
  messagingSenderId: "658183549494",
  appId: "1:658183549494:web:84fe7da91b1ea8990f1e97",
};

const BACKEND_DOCUMENTACION_URL =
  "https://script.google.com/macros/s/AKfycbyJA5XiNV_JqALCztCcSctp4eVpW25jxJaKPYvGD8qVm7mbM6oJWx99Op4vqX7pk2Eqzw/exec";
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const botonAbrir = document.getElementById("btnAbrirCargaDocumentacionAdmin");
const botonCancelar = document.getElementById("btnCancelarCargaDocumentacionAdmin");
const panel = document.getElementById("panelCargaDocumentacionAdmin");
const formulario = document.getElementById("formCargaDocumentacionAdmin");
const tipo = document.getElementById("tipoDocumentoCargaAdmin");
const ciclo = document.getElementById("cicloLectivoCargaAdmin");
const anio = document.getElementById("cursoAnioCargaAdmin");
const espacio = document.getElementById("espacioCargaAdmin");
const campoCursos = document.getElementById("campoCursosMaterialCargaAdmin");
const listaCursos = document.getElementById("listaCursosMaterialCargaAdmin");
const campoTitulo = document.getElementById("campoTituloMaterialCargaAdmin");
const titulo = document.getElementById("tituloMaterialCargaAdmin");
const archivo = document.getElementById("archivoDocumentoCargaAdmin");
const botonSubir = document.getElementById("btnSubirDocumentoCargaAdmin");
const mensaje = document.getElementById("mensajeCargaDocumentacionAdmin");

let opcionesSoporte = null;

function mostrarMensaje(texto, tipoMensaje = "") {
  if (!mensaje) return;
  mensaje.textContent = texto;
  mensaje.className = `mensaje-formulario ${tipoMensaje}`.trim();
}

async function enviarAlBackend(datos) {
  const obtenerTokenAppCheck = window.obtenerTokenAppCheckPortal;
  if (typeof obtenerTokenAppCheck !== "function") {
    throw new Error("No se pudo inicializar la verificación de seguridad. Recargá la página.");
  }
  const appCheckToken = await obtenerTokenAppCheck();
  const respuesta = await fetch(BACKEND_DOCUMENTACION_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ ...datos, appCheckToken }),
  });
  if (!respuesta.ok) throw new Error("No se pudo establecer comunicación con el backend.");
  return respuesta.json();
}

function leerArchivoBase64(file) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onerror = () => reject(new Error("No se pudo leer el archivo seleccionado."));
    lector.onload = () => {
      const resultado = String(lector.result || "");
      const base64 = resultado.includes(",") ? resultado.split(",")[1] : "";
      if (!base64) reject(new Error("No se pudo preparar el PDF."));
      else resolve(base64);
    };
    lector.readAsDataURL(file);
  });
}

function agregarOpcion(select, valor, texto) {
  const opcion = document.createElement("option");
  opcion.value = String(valor);
  opcion.textContent = String(texto);
  select.appendChild(opcion);
}

function actualizarEspacios() {
  if (!opcionesSoporte || !espacio) return;
  const anioSeleccionado = Number(anio.value || 0);
  const valorAnterior = espacio.value;
  espacio.replaceChildren();
  agregarOpcion(espacio, "", "Seleccionar espacio curricular");
  opcionesSoporte.espacios
    .filter((item) => Number(item.cursoAnio) === anioSeleccionado)
    .forEach((item) => agregarOpcion(espacio, item.espacioId, item.espacioNombre));
  espacio.disabled = !anioSeleccionado || espacio.options.length <= 1;
  if ([...espacio.options].some((item) => item.value === valorAnterior)) {
    espacio.value = valorAnterior;
  }
}

function actualizarCursosMaterial() {
  if (!opcionesSoporte || !listaCursos) return;
  listaCursos.replaceChildren();
  const anioSeleccionado = Number(anio.value || 0);
  const cursos = opcionesSoporte.cursos.filter(
    (item) => Number(item.cursoAnio) === anioSeleccionado,
  );
  if (!cursos.length) {
    const ayuda = document.createElement("p");
    ayuda.className = "ayuda-carga-documentacion-admin";
    ayuda.textContent = "No hay cursos activos para el año seleccionado.";
    listaCursos.appendChild(ayuda);
    return;
  }
  cursos.forEach((curso) => {
    const etiqueta = document.createElement("label");
    etiqueta.className = "opcion-curso-documentacion-admin";
    const casilla = document.createElement("input");
    casilla.type = "checkbox";
    casilla.name = "cursosMaterialCargaAdmin";
    casilla.value = curso.cursoId;
    const nombre = document.createElement("span");
    nombre.textContent = curso.cursoNombre;
    etiqueta.append(casilla, nombre);
    listaCursos.appendChild(etiqueta);
  });
}

function actualizarTipoDocumento() {
  const esMaterial = tipo.value === "MATERIAL_ESTUDIO";
  campoCursos.hidden = !esMaterial;
  campoTitulo.hidden = !esMaterial;
  titulo.required = esMaterial;
  actualizarCursosMaterial();
}

async function cargarOpciones() {
  if (opcionesSoporte) return;
  const usuario = auth.currentUser;
  if (!usuario) throw new Error("No se detectó una sesión activa. Volvé a iniciar sesión.");
  mostrarMensaje("Consultando cursos y espacios curriculares...");
  const resultado = await enviarAlBackend({
    accion: "obtener_opciones_documentacion_soporte",
    idToken: await usuario.getIdToken(true),
  });
  if (!resultado.ok) throw new Error(resultado.mensaje || "No se pudieron cargar las opciones.");
  opcionesSoporte = resultado.opciones || { cursos: [], espacios: [] };
  ciclo.value = String(resultado.cicloLectivoActual || opcionesSoporte.cicloLectivo || "");

  const anios = [...new Set(opcionesSoporte.cursos.map((item) => Number(item.cursoAnio)).filter(Boolean))]
    .filter((valor) => opcionesSoporte.espacios.some((item) => Number(item.cursoAnio) === valor))
    .sort((a, b) => a - b);
  anio.replaceChildren();
  agregarOpcion(anio, "", "Seleccionar año");
  anios.forEach((valor) => agregarOpcion(anio, valor, `${valor}º año`));
  anio.disabled = anios.length === 0;
  actualizarEspacios();
  actualizarCursosMaterial();
  mostrarMensaje(anios.length ? "" : "No hay cursos y espacios activos para cargar documentación.", anios.length ? "" : "error");
}

async function abrirFormulario() {
  if (!panel) return;
  panel.hidden = false;
  botonAbrir?.setAttribute("aria-expanded", "true");
  try {
    await cargarOpciones();
  } catch (error) {
    mostrarMensaje(error.message || "No se pudieron consultar las opciones de carga.", "error");
  }
}

function cerrarFormulario() {
  if (!panel) return;
  panel.hidden = true;
  botonAbrir?.setAttribute("aria-expanded", "false");
  formulario?.reset();
  if (opcionesSoporte) {
    ciclo.value = String(opcionesSoporte.cicloLectivo || ciclo.value);
    actualizarTipoDocumento();
    actualizarEspacios();
  }
  mostrarMensaje("");
}

botonAbrir?.addEventListener("click", () => {
  if (panel.hidden) abrirFormulario();
  else cerrarFormulario();
});
botonCancelar?.addEventListener("click", cerrarFormulario);
tipo?.addEventListener("change", actualizarTipoDocumento);
anio?.addEventListener("change", () => {
  actualizarEspacios();
  actualizarCursosMaterial();
});

formulario?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const usuario = auth.currentUser;
  if (!usuario) {
    mostrarMensaje("No se detectó una sesión activa. Volvé a iniciar sesión.", "error");
    return;
  }

  const tipoDocumento = String(tipo.value || "").trim();
  const cursoAnio = Number(anio.value || 0);
  const espacioId = String(espacio.value || "").trim();
  const archivoSeleccionado = archivo.files?.[0];
  const cursoIds = [...formulario.querySelectorAll('input[name="cursosMaterialCargaAdmin"]:checked')]
    .map((casilla) => casilla.value);
  const tituloMaterial = String(titulo.value || "").trim();

  if (!tipoDocumento || !cursoAnio || !espacioId || !archivoSeleccionado) {
    mostrarMensaje("Completá el tipo, año, espacio curricular y archivo PDF.", "error");
    return;
  }
  if (tipoDocumento === "MATERIAL_ESTUDIO" && (!cursoIds.length || !tituloMaterial)) {
    mostrarMensaje("Seleccioná al menos un curso destinatario e ingresá el título o tema.", "error");
    return;
  }
  if (archivoSeleccionado.size > 25 * 1024 * 1024) {
    mostrarMensaje("El archivo supera el tamaño máximo permitido de 25 MB.", "error");
    return;
  }
  if (archivoSeleccionado.type !== "application/pdf" && !archivoSeleccionado.name.toLowerCase().endsWith(".pdf")) {
    mostrarMensaje("Solo se permiten archivos PDF.", "error");
    return;
  }

  botonSubir.disabled = true;
  mostrarMensaje("Preparando el archivo y verificando permisos...");
  try {
    const resultado = await enviarAlBackend({
      accion: "subir_documento_soporte",
      idToken: await usuario.getIdToken(true),
      tipoDocumento,
      cicloLectivo: ciclo.value,
      cursoAnio,
      espacioId,
      cursoIds,
      tituloMaterial,
      nombreOriginal: archivoSeleccionado.name,
      tipoMime: "application/pdf",
      archivoBase64: await leerArchivoBase64(archivoSeleccionado),
    });
    if (!resultado.ok) throw new Error(resultado.mensaje || "No se pudo cargar el documento.");

    await Swal.fire({
      title: "Documento cargado",
      text: resultado.documento?.reemplazo
        ? "Se reemplazó la versión anterior del documento."
        : "El archivo se publicó correctamente.",
      icon: "success",
      confirmButtonText: "Aceptar",
    });
    formulario.reset();
    ciclo.value = String(opcionesSoporte?.cicloLectivo || ciclo.value);
    actualizarTipoDocumento();
    actualizarEspacios();
    cerrarFormulario();
    document.getElementById("btnCargarDocumentacionAdmin")?.click();
  } catch (error) {
    console.error("Error al cargar documentación desde Soporte:", error);
    mostrarMensaje(error.message || "No se pudo cargar el documento.", "error");
  } finally {
    botonSubir.disabled = false;
  }
});
