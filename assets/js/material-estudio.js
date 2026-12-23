import { TIPO_CLASSROOM, esAulaClassroom, enlaceClassroomValido, enlaceAulaClassroom, detalleAulaClassroom, consultarAulasClassroom } from "./classroom-documentacion.mjs?v=1";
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

const btnAbrirDocumentacionAcademica = document.getElementById(
  "btnAbrirDocumentacionAcademica",
);

const panelDocumentacionAcademica = document.getElementById(
  "panelDocumentacionAcademica",
);

const btnProbarConexionDocumentacion = document.getElementById(
  "btnProbarConexionDocumentacion",
);

const formDocumentacionAcademica = document.getElementById(
  "formDocumentacionAcademica",
);

const tipoDocumentoAcademico = document.getElementById(
  "tipoDocumentoAcademico",
);

const cicloLectivoDocumento = document.getElementById("cicloLectivoDocumento");

const cursoDocumentoAcademico = document.getElementById(
  "cursoDocumentoAcademico",
);

const campoCursoDocumentoAcademico = document.getElementById(
  "campoCursoDocumentoAcademico",
);

const espacioDocumentoAcademico = document.getElementById(
  "espacioDocumentoAcademico",
);

const campoCursosMaterialEstudio = document.getElementById(
  "campoCursosMaterialEstudio",
);

const listaCursosMaterialEstudio = document.getElementById(
  "listaCursosMaterialEstudio",
);

const mensajeDocumentacionAcademica = document.getElementById(
  "mensajeDocumentacionAcademica",
);
const archivoDocumentoAcademico = document.getElementById(
  "archivoDocumentoAcademico",
);

const btnSubirDocumentoAcademico = document.getElementById(
  "btnSubirDocumentoAcademico",
);
const cuerpoTablaDocumentosDocente = document.getElementById(
  "cuerpoTablaDocumentosDocente",
);
const encabezadoTituloTemaDocumentosDocente = document.getElementById(
  "encabezadoTituloTemaDocumentosDocente",
);

const btnVerDocumentosDocente = document.getElementById(
  "btnVerDocumentosDocente",
);

const filtroCursoDocumentosDocente = document.getElementById(
  "filtroCursoDocumentosDocente",
);

const filtroTipoDocumentosDocente = document.getElementById(
  "filtroTipoDocumentosDocente",
);

const campoTituloMaterialEstudio = document.getElementById(
  "campoTituloMaterialEstudio",
);

const tituloMaterialEstudio = document.getElementById("tituloMaterialEstudio");

const campoArchivoDocumentoAcademico = document.getElementById("campoArchivoDocumentoAcademico");
const campoEnlaceClassroom = document.getElementById("campoEnlaceClassroom");
const enlaceClassroom = document.getElementById("enlaceClassroom");
const mensajeAulasClassroom = document.getElementById("mensajeAulasClassroom");
let destinosClassroom = [];
let solicitudOpcionesClassroom = 0;

function esClassroomSeleccionado() {
  return tipoDocumentoAcademico?.value === TIPO_CLASSROOM;
}
function cargarEspaciosClassroom() {
  espacioDocumentoAcademico.innerHTML = '<option value="">Seleccionar espacio curricular</option>';
  const espacios = new Map(destinosClassroom.map(d => [d.espacioId, d.espacioNombre]));
  for (const [id, nombre] of espacios) {
    const opcion = document.createElement("option");
    opcion.value = id;
    opcion.textContent = nombre;
    espacioDocumentoAcademico.appendChild(opcion);
  }
  espacioDocumentoAcademico.disabled = !espacios.size;
  limpiarCursosMaterialEstudio("Primero seleccioná un espacio curricular.");
}
function cargarDestinosClassroom() {
  limpiarCursosMaterialEstudio();
  const destinos = destinosClassroom.filter(d => d.espacioId === espacioDocumentoAcademico.value);
  if (!destinos.length) return;
  listaCursosMaterialEstudio.innerHTML = "";
  for (const destino of destinos) {
    const etiqueta = document.createElement("label");
    etiqueta.className = "opcion-curso-material-estudio";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "destinosClassroom";
    checkbox.value = destino.id;
    const texto = document.createElement("span");
    texto.textContent = destino.cursoNombre + (destino.grupo ? " · " + destino.grupo : "");
    etiqueta.append(checkbox, texto);
    listaCursosMaterialEstudio.appendChild(etiqueta);
  }
}
async function cargarOpcionesClassroom() {
  const solicitud = ++solicitudOpcionesClassroom;
  destinosClassroom = [];
  cargarCursosDisponibles();
  mostrarMensajeDocumentacion("Cargando los cursos y grupos habilitados para Classroom...");
  btnSubirDocumentoAcademico.disabled = true;
  try {
    const usuario = auth.currentUser;
    if (!usuario) throw new Error("Volvé a iniciar sesión.");
    const resultado = await enviarAlBackend({ accion: "obtener_opciones_classroom", idToken: await usuario.getIdToken(true) });
    if (solicitud !== solicitudOpcionesClassroom || !esClassroomSeleccionado()) return;
    if (!resultado.ok || !Array.isArray(resultado.destinos)) throw new Error(resultado.mensaje || "No se pudieron consultar tus asignaciones.");
    destinosClassroom = resultado.destinos;
    cicloLectivoDocumento.value = resultado.cicloLectivoActual;
    cargarEspaciosClassroom();
    mostrarMensajeDocumentacion(destinosClassroom.length ? "Seleccioná el espacio curricular y los destinatarios." : "No tenés cursos o grupos habilitados para publicar aulas virtuales.", destinosClassroom.length ? "" : "error");
  } catch (error) {
    if (solicitud === solicitudOpcionesClassroom && esClassroomSeleccionado()) mostrarMensajeDocumentacion(error.message, "error");
  } finally {
    if (solicitud === solicitudOpcionesClassroom && esClassroomSeleccionado()) btnSubirDocumentoAcademico.disabled = false;
  }
}
async function publicarClassroomDocente() {
  const enlace = enlaceClassroomValido(enlaceClassroom.value);
  const destinatarios = [...listaCursosMaterialEstudio.querySelectorAll('input[name="destinosClassroom"]:checked')].map(i => i.value);
  if (!enlace || !espacioDocumentoAcademico.value || !destinatarios.length) {
    mostrarMensajeDocumentacion("Seleccioná el espacio, los cursos destinatarios e ingresá un enlace válido de Classroom.", "error");
    return;
  }
  const usuario = auth.currentUser;
  if (!usuario) { mostrarMensajeDocumentacion("Volvé a iniciar sesión.", "error"); return; }
  btnSubirDocumentoAcademico.disabled = true;
  tipoDocumentoAcademico.disabled = true;
  mostrarMensajeDocumentacion("Publicando el aula virtual...");
  try {
    const resultado = await enviarAlBackend({
      accion: "publicar_aula_classroom", idToken: await usuario.getIdToken(true),
      cicloLectivo: cicloLectivoDocumento.value, espacioId: espacioDocumentoAcademico.value,
      destinosClassroom: destinatarios, enlaceClassroom: enlace
    });
    if (!resultado.ok) throw new Error(resultado.mensaje || "No se pudo publicar el aula virtual.");
    enlaceClassroom.value = "";
    cargarDestinosClassroom();
    mostrarMensajeDocumentacion("Aula virtual publicada correctamente.", "ok");
    await Swal.fire({ title: "Aula virtual publicada", text: "El enlace está disponible para los destinatarios seleccionados.", icon: "success", confirmButtonText: "Aceptar" });
    try { await cargarDocumentosDisponibles(); } catch (_) {
      mostrarMensajeDocumentacion("El aula fue publicada. Actualizá el listado para consultarla.", "ok");
    }
  } catch (error) {
    mostrarMensajeDocumentacion(error.message || "No se pudo publicar el aula virtual.", "error");
    await Swal.fire({ title: "No se pudo publicar", text: error.message, icon: "warning", confirmButtonText: "Aceptar" });
  } finally {
    tipoDocumentoAcademico.disabled = false;
    btnSubirDocumentoAcademico.disabled = false;
  }
}

let opcionesDocumentacion = [];
let asignacionesExactasDocumentacion = [];
let documentosDisponiblesDocente = [];

function mostrarMensajeDocumentacion(texto, tipo = "") {
  if (!mensajeDocumentacionAcademica) return;

  mensajeDocumentacionAcademica.textContent = texto;
  mensajeDocumentacionAcademica.className = `mensaje-formulario ${tipo}`.trim();
}

async function obtenerTokenAppCheckDocumentacion() {
  const obtenerToken = window.obtenerTokenAppCheckPortal;

  if (typeof obtenerToken !== "function") {
    throw new Error(
      "No se pudo inicializar la verificación de seguridad del portal. Recargá la página.",
    );
  }

  return obtenerToken();
}

async function enviarAlBackend(datos) {
  const appCheckToken = await obtenerTokenAppCheckDocumentacion();

  const respuesta = await fetch(BACKEND_DOCUMENTACION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    /*
     * Apps Script recibe el token en el cuerpo para evitar una petición
     * CORS preflight por encabezados personalizados. El backend lo reenvía
     * a Firebase Authentication como X-Firebase-AppCheck.
     */
    body: JSON.stringify({
      ...datos,
      appCheckToken,
    }),
  });

  if (!respuesta.ok) {
    throw new Error("No se pudo establecer comunicación con el backend.");
  }

  return respuesta.json();
}

function convertirBase64ABlobDocumentoPrivado(
  base64,
  tipoMime = "application/pdf",
) {
  const binario = atob(String(base64 || ""));
  const bytes = new Uint8Array(binario.length);

  for (let i = 0; i < binario.length; i += 1) {
    bytes[i] = binario.charCodeAt(i);
  }

  return new Blob([bytes], { type: tipoMime || "application/pdf" });
}

function convertirArchivoABase64(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();

    lector.onload = () => {
      const resultado = String(lector.result || "");
      const base64 = resultado.includes(",") ? resultado.split(",")[1] : "";

      if (!base64) {
        reject(new Error("No se pudo preparar el archivo para enviarlo."));
        return;
      }

      resolve(base64);
    };

    lector.onerror = () => {
      reject(new Error("No se pudo leer el archivo seleccionado."));
    };

    lector.readAsDataURL(archivo);
  });
}

function esMaterialEstudioSeleccionado() {
  return (
    String(tipoDocumentoAcademico?.value || "")
      .trim()
      .toUpperCase() === "MATERIAL_ESTUDIO"
  );
}

function obtenerNombreCursoExacto(asignacion) {
  return (
    String(asignacion?.cursoNombre || "").trim() ||
    `${asignacion?.cursoAnio || ""}º ${String(
      asignacion?.cursoDivision || "",
    ).trim()}`.trim()
  );
}

function limpiarCursosMaterialEstudio(
  mensaje = "Primero seleccioná un espacio curricular.",
) {
  if (!listaCursosMaterialEstudio) return;

  listaCursosMaterialEstudio.innerHTML = `
    <span class="ayuda-cursos-material-estudio">${mensaje}</span>
  `;
}

function cargarEspaciosMaterialEstudio() {
  if (!espacioDocumentoAcademico) return;

  espacioDocumentoAcademico.innerHTML =
    '<option value="">Seleccionar espacio curricular</option>';

  const espacios = [
    ...new Map(
      asignacionesExactasDocumentacion
        .map((asignacion) => {
          const espacioId = String(asignacion.espacioId || "").trim();
          const espacioNombre = String(asignacion.espacioNombre || "").trim();

          if (!espacioId || !espacioNombre) return null;

          return [
            espacioId,
            {
              espacioId,
              espacioNombre,
              espacioTipo: String(asignacion.espacioTipo || "").trim(),
            },
          ];
        })
        .filter(Boolean),
    ).values(),
  ].sort((a, b) =>
    a.espacioNombre.localeCompare(b.espacioNombre, "es", {
      sensitivity: "base",
    }),
  );

  espacios.forEach((espacio) => {
    const opcion = document.createElement("option");
    opcion.value = espacio.espacioId;
    opcion.textContent = espacio.espacioNombre;
    opcion.dataset.nombre = espacio.espacioNombre;
    opcion.dataset.tipo = espacio.espacioTipo;
    espacioDocumentoAcademico.appendChild(opcion);
  });

  espacioDocumentoAcademico.disabled = !espacios.length;
  limpiarCursosMaterialEstudio();
}

function cargarCursosMaterialEstudio() {
  if (!listaCursosMaterialEstudio || !espacioDocumentoAcademico) return;

  const espacioId = String(espacioDocumentoAcademico.value || "").trim();

  if (!espacioId) {
    limpiarCursosMaterialEstudio();
    return;
  }

  const cursosPorId = new Map();
  for (const asignacion of asignacionesExactasDocumentacion) {
    if (String(asignacion.espacioId || "").trim() !== espacioId) continue;
    const asignacionId = String(asignacion.asignacionId || "").trim();
    const cursoId = String(asignacion.cursoId || "").trim();
    const cursoNombre = obtenerNombreCursoExacto(asignacion);
    if (!asignacionId || !cursoNombre) continue;

    // Conservar todas las asignaciones autorizadas del curso (p. ej. G1 y G2).
    // Si falta el ID del curso, conservar la opción anterior sin agruparla
    // con una división posiblemente distinta.
    const clave = cursoId ? `curso:${cursoId}` : `asignacion:${asignacionId}`;
    if (!cursosPorId.has(clave)) {
      cursosPorId.set(clave, { ...asignacion, cursoId, cursoNombre, ids: new Set() });
    }
    cursosPorId.get(clave).ids.add(asignacionId);
  }
  const cursos = [...cursosPorId.values()].sort((a, b) =>
    a.cursoNombre.localeCompare(b.cursoNombre, "es", {
      numeric: true, sensitivity: "base",
    }),
  );

  if (!cursos.length) {
    limpiarCursosMaterialEstudio(
      "No se encontraron cursos asignados para este espacio curricular.",
    );
    return;
  }

  listaCursosMaterialEstudio.innerHTML = "";

  cursos.forEach((asignacion) => {
    const asignacionIds = [...asignacion.ids];
    const cursoNombre = asignacion.cursoNombre;

    const etiqueta = document.createElement("label");
    etiqueta.className = "opcion-curso-material-estudio";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "asignacionesMaterialEstudio";
    checkbox.value = asignacionIds[0];
    checkbox.dataset.asignacionIds = JSON.stringify(asignacionIds);
    checkbox.dataset.cursoAnio = String(asignacion.cursoAnio || "").trim();
    checkbox.dataset.cursoId = String(asignacion.cursoId || "").trim();
    checkbox.dataset.cursoDivision = String(
      asignacion.cursoDivision || "",
    ).trim();
    checkbox.dataset.cursoNombre = cursoNombre;

    const texto = document.createElement("span");
    texto.textContent = cursoNombre;

    etiqueta.appendChild(checkbox);
    etiqueta.appendChild(texto);
    listaCursosMaterialEstudio.appendChild(etiqueta);
  });
}

function obtenerAsignacionesMaterialEstudioSeleccionadas() {
  if (!listaCursosMaterialEstudio) return [];

  return Array.from(
    listaCursosMaterialEstudio.querySelectorAll(
      'input[name="asignacionesMaterialEstudio"]:checked',
    ),
  );
}

function obtenerIdsAsignacionesMaterialEstudio(seleccion) {
  return [...new Set(seleccion.flatMap((checkbox) =>
    JSON.parse(checkbox.dataset.asignacionIds),
  ))];
}

function cargarCursosDisponibles() {
  if (!cursoDocumentoAcademico || !espacioDocumentoAcademico) return;

  if (esClassroomSeleccionado()) {
    campoCursoDocumentoAcademico.hidden = true;
    cursoDocumentoAcademico.disabled = true;
    cursoDocumentoAcademico.required = false;
    campoCursosMaterialEstudio.hidden = false;
    cargarEspaciosClassroom();
    return;
  }

  const esMaterialEstudio = esMaterialEstudioSeleccionado();

  if (campoCursoDocumentoAcademico) {
    campoCursoDocumentoAcademico.hidden = esMaterialEstudio;
  }

  if (campoCursosMaterialEstudio) {
    campoCursosMaterialEstudio.hidden = !esMaterialEstudio;
  }

  cursoDocumentoAcademico.required = !esMaterialEstudio;

  if (esMaterialEstudio) {
    cursoDocumentoAcademico.innerHTML =
      '<option value="">No aplica en modo multicurso</option>';
    cursoDocumentoAcademico.disabled = true;
    cargarEspaciosMaterialEstudio();
    return;
  }

  limpiarCursosMaterialEstudio();

  cursoDocumentoAcademico.innerHTML =
    '<option value="">Seleccionar curso</option>';

  const cursos = [
    ...new Map(
      opcionesDocumentacion.map((opcion) => [
        opcion.cursoAnio,
        {
          anio: opcion.cursoAnio,
          nombre: opcion.curso,
        },
      ]),
    ).values(),
  ].sort((a, b) => a.anio - b.anio);

  cursos.forEach((curso) => {
    const opcion = document.createElement("option");
    opcion.value = String(curso.anio);
    opcion.textContent = curso.nombre;
    cursoDocumentoAcademico.appendChild(opcion);
  });

  cursoDocumentoAcademico.disabled = !cursos.length;

  espacioDocumentoAcademico.innerHTML =
    '<option value="">Primero seleccioná un curso</option>';
  espacioDocumentoAcademico.disabled = true;
}

function cargarEspaciosDisponibles() {
  if (!cursoDocumentoAcademico || !espacioDocumentoAcademico) return;

  if (esClassroomSeleccionado()) {
    cargarDestinosClassroom();
    return;
  }
  if (esMaterialEstudioSeleccionado()) {
    cargarCursosMaterialEstudio();
    return;
  }

  espacioDocumentoAcademico.innerHTML =
    '<option value="">Seleccionar espacio curricular</option>';

  const anioSeleccionado = Number(cursoDocumentoAcademico.value || 0);

  if (!anioSeleccionado) {
    espacioDocumentoAcademico.disabled = true;
    return;
  }

  const espacios = opcionesDocumentacion
    .filter((opcion) => opcion.cursoAnio === anioSeleccionado)
    .sort((a, b) => a.espacioNombre.localeCompare(b.espacioNombre, "es"));

  espacios.forEach((espacio) => {
    const opcion = document.createElement("option");

    opcion.value = espacio.espacioId;
    opcion.textContent = espacio.espacioNombre;

    opcion.dataset.nombre = espacio.espacioNombre;
    opcion.dataset.tipo = espacio.espacioTipo || "";

    espacioDocumentoAcademico.appendChild(opcion);
  });

  espacioDocumentoAcademico.disabled = !espacios.length;
}

async function cargarOpcionesDocumentacion() {
  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("No se detectó una sesión activa. Volvé a iniciar sesión.");
  }

  const idToken = await usuario.getIdToken(true);

  const resultado = await enviarAlBackend({
    accion: "obtener_opciones_documentacion",
    idToken,
  });

  if (!resultado.ok) {
    throw new Error(
      resultado.mensaje || "No se pudieron cargar tus asignaciones.",
    );
  }

  opcionesDocumentacion = Array.isArray(resultado.opciones)
    ? resultado.opciones
    : [];

  asignacionesExactasDocumentacion = Array.isArray(
    resultado.asignacionesExactas,
  )
    ? resultado.asignacionesExactas
    : [];

  if (
    !opcionesDocumentacion.length &&
    !asignacionesExactasDocumentacion.length
  ) {
    throw new Error(
      "No tenés asignaciones docentes activas para cargar documentación.",
    );
  }

  const ciclo = Number(resultado.cicloLectivoActual);

  if (!Number.isInteger(ciclo) || ciclo < 2020 || ciclo > 2100) {
    throw new Error("El servicio no informó un ciclo lectivo válido.");
  }

  cicloLectivoDocumento.value = String(ciclo);

  if (!esClassroomSeleccionado()) cargarCursosDisponibles();

  return resultado;
}

function obtenerEtiquetaTipoDocumento(tipoDocumento) {
  const etiquetas = {
    PLAN_ANUAL: "Plan Anual",
    PROGRAMA_EXAMEN: "Programa de Examen",
    MATERIAL_ESTUDIO: "Material de Estudio",
    AULA_CLASSROOM: "Aula virtual de Classroom",
  };

  return etiquetas[tipoDocumento] || "Sin tipo";
}

function actualizarEncabezadoTituloTemaDocumentosDocente() {
  if (!encabezadoTituloTemaDocumentosDocente) return;

  const tipo = String(filtroTipoDocumentosDocente?.value || "")
    .trim()
    .toUpperCase();

  encabezadoTituloTemaDocumentosDocente.textContent =
    tipo === "PLAN_ANUAL" || tipo === "PROGRAMA_EXAMEN" || tipo === TIPO_CLASSROOM
      ? "Ciclo Lectivo"
      : tipo === "MATERIAL_ESTUDIO"
        ? "Título / Tema"
        : "Ciclo Lectivo / Título / Tema";
}

function obtenerCicloOTituloDocumentosDocente(documento) {
  const tipo = String(documento?.tipoDocumento || "")
    .trim()
    .toUpperCase();

  if (tipo === "PLAN_ANUAL" || tipo === "PROGRAMA_EXAMEN" || tipo === TIPO_CLASSROOM) {
    return String(documento?.cicloLectivo || "").trim() || "—";
  }

  if (tipo === "MATERIAL_ESTUDIO") {
    return String(documento?.tituloMaterial || "").trim() || "—";
  }

  return "—";
}

function formatearFechaCarga(fechaTexto) {
  const fecha = String(fechaTexto || "").trim();

  if (!fecha) {
    return "Sin fecha";
  }

  return fecha;
}

function escaparHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function normalizarCursoFiltro(texto) {
  return String(texto || "")
    .trim()
    .replace(/°/g, "º")
    .replace(/\s+/g, " ")
    .toUpperCase();
}

function obtenerAnioCursoFiltro(texto) {
  const coincidencia = String(texto || "").match(/(\d+)/);
  return coincidencia ? Number(coincidencia[1]) : 0;
}

function obtenerCursosIndividualesDocumento(documento) {
  const curso = String(documento?.curso || "").trim();

  if (!curso) return [];

  if (
    String(documento?.tipoDocumento || "")
      .trim()
      .toUpperCase() !== "MATERIAL_ESTUDIO"
  ) {
    return [curso];
  }

  return curso
    .split(/\s+-\s+/)
    .map((valor) => valor.trim())
    .filter(Boolean);
}

function cargarOpcionesFiltroCursoDocumentos(documentos) {
  if (!filtroCursoDocumentosDocente) return;

  const valorAnterior = filtroCursoDocumentosDocente.value;
  const cursosPorClave = new Map();

  asignacionesExactasDocumentacion.forEach((asignacion) => {
    const nombreCurso = obtenerNombreCursoExacto(asignacion);
    const clave = normalizarCursoFiltro(nombreCurso);

    if (clave && nombreCurso) {
      cursosPorClave.set(clave, nombreCurso);
    }
  });

  if (!cursosPorClave.size) {
    (Array.isArray(documentos) ? documentos : []).forEach((documento) => {
      obtenerCursosIndividualesDocumento(documento).forEach((nombreCurso) => {
        const clave = normalizarCursoFiltro(nombreCurso);
        if (clave) cursosPorClave.set(clave, nombreCurso);
      });
    });
  }

  const cursos = [...cursosPorClave.values()].sort((a, b) =>
    a.localeCompare(b, "es", {
      numeric: true,
      sensitivity: "base",
    }),
  );

  filtroCursoDocumentosDocente.innerHTML =
    '<option value="">Todos los cursos</option>';

  cursos.forEach((curso) => {
    const opcion = document.createElement("option");
    opcion.value = curso;
    opcion.textContent = curso;
    filtroCursoDocumentosDocente.appendChild(opcion);
  });

  if (
    valorAnterior &&
    Array.from(filtroCursoDocumentosDocente.options).some(
      (opcion) => opcion.value === valorAnterior,
    )
  ) {
    filtroCursoDocumentosDocente.value = valorAnterior;
  }

  filtroCursoDocumentosDocente.disabled = !documentos.length;
}

function documentoCoincideConCurso(documento, cursoSeleccionado) {
  if (!cursoSeleccionado) return true;

  const anioSeleccionado = obtenerAnioCursoFiltro(cursoSeleccionado);
  const anioDocumento = Number(documento?.cursoAnio || 0);
  const tipoDocumento = String(documento?.tipoDocumento || "")
    .trim()
    .toUpperCase();

  /*
   * Plan Anual y Programa de Examen se comparten por año y espacio
   * curricular. Por eso un Plan de 4º también debe aparecer cuando
   * el docente filtra, por ejemplo, por 4º C.
   */
  if (tipoDocumento === TIPO_CLASSROOM) {
    return normalizarCursoFiltro(documento.curso) === normalizarCursoFiltro(cursoSeleccionado);
  }
  if (tipoDocumento !== "MATERIAL_ESTUDIO") {
    return Boolean(anioSeleccionado) && anioDocumento === anioSeleccionado;
  }

  const cursoBuscado = normalizarCursoFiltro(cursoSeleccionado);
  const cursosDocumento = obtenerCursosIndividualesDocumento(documento).map(
    normalizarCursoFiltro,
  );

  if (cursosDocumento.includes(cursoBuscado)) {
    return true;
  }

  /* Compatibilidad con materiales antiguos guardados sólo por año. */
  const tieneDivisionExacta = cursosDocumento.some((curso) =>
    /\d+\s*º\s+\S+/.test(curso),
  );

  return (
    !tieneDivisionExacta &&
    Boolean(anioSeleccionado) &&
    anioDocumento === anioSeleccionado
  );
}

function aplicarFiltrosDocumentosDocente() {
  const cursoSeleccionado = String(
    filtroCursoDocumentosDocente?.value || "",
  ).trim();

  const tipoSeleccionado = String(filtroTipoDocumentosDocente?.value || "")
    .trim()
    .toUpperCase();

  const filtrados = documentosDisponiblesDocente.filter((documento) => {
    const coincideCurso = documentoCoincideConCurso(
      documento,
      cursoSeleccionado,
    );

    const coincideTipo =
      !tipoSeleccionado ||
      String(documento.tipoDocumento || "")
        .trim()
        .toUpperCase() === tipoSeleccionado;

    return coincideCurso && coincideTipo;
  });

  mostrarDocumentosEnTabla(
    filtrados,
    "No hay documentos que coincidan con los filtros seleccionados.",
  );
}

function configurarFiltrosDocumentosDocente(documentos) {
  const hayDocumentos = Array.isArray(documentos) && documentos.length > 0;

  cargarOpcionesFiltroCursoDocumentos(documentos || []);

  if (filtroTipoDocumentosDocente) {
    filtroTipoDocumentosDocente.disabled = !hayDocumentos;
  }
}

function mostrarDocumentosEnTabla(
  documentos,
  mensajeVacio = "No hay documentación cargada para tus cursos y espacios curriculares asignados.",
) {
  if (!cuerpoTablaDocumentosDocente) return;
  actualizarEncabezadoTituloTemaDocumentosDocente();

  if (!Array.isArray(documentos) || !documentos.length) {
    cuerpoTablaDocumentosDocente.innerHTML = `
      <tr role="row">
        <td role="cell" colspan="5" class="tabla-documentos-vacia">
          ${escaparHtml(mensajeVacio)}
        </td>
      </tr>
    `;

    return;
  }

  cuerpoTablaDocumentosDocente.innerHTML = documentos
    .map((documento) => {
      const idDocumento = escaparHtml(documento.id);
      const cicloOTitulo = obtenerCicloOTituloDocumentosDocente(documento);
      const tipo = String(documento.tipoDocumento || "").trim().toUpperCase();
      const etiquetaCicloOTitulo =
        tipo === "MATERIAL_ESTUDIO" ? "Título / Tema"
          : tipo === "PLAN_ANUAL" || tipo === "PROGRAMA_EXAMEN" || tipo === TIPO_CLASSROOM ? "Ciclo Lectivo"
            : "Ciclo Lectivo / Título / Tema";

      return `
        <tr role="row">
          <td role="cell"><span class="etiqueta-documento-movil" aria-hidden="true">Tipo</span>${escaparHtml(
            obtenerEtiquetaTipoDocumento(documento.tipoDocumento),
          )}</td>
          <td role="cell"><span class="etiqueta-documento-movil" aria-hidden="true">Espacio Curricular</span>${escaparHtml(documento.espacioCurricular)}${esAulaClassroom(documento) ? detalleAulaClassroom(documento) : ""}</td>
          <td role="cell"><span class="etiqueta-documento-movil" aria-hidden="true">${etiquetaCicloOTitulo}</span>${escaparHtml(cicloOTitulo)}</td>
          <td role="cell"><span class="etiqueta-documento-movil" aria-hidden="true">Fecha de carga</span>${escaparHtml(formatearFechaCarga(documento.fechaCarga))}</td>
          <td role="cell" class="acciones-documento-docente">
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              ${esAulaClassroom(documento) ? enlaceAulaClassroom(documento) : `
              <button class="btn-ver-documento" type="button" data-id-documento="${idDocumento}">
                <i class="fa-solid fa-eye"></i> Ver
              </button>`}

              ${
                !esAulaClassroom(documento) && documento.puedeEliminar === true
                  ? `
                    <button
                      class="btn-eliminar-material-docente"
                      type="button"
                      data-id-documento="${idDocumento}"
                      style="background: linear-gradient(135deg, #ef4444, #dc2626); color: #ffffff; box-shadow: 0 8px 18px rgba(220, 38, 38, 0.22);"
                    >
                      <i class="fa-solid fa-trash-can"></i>
                      Eliminar
                    </button>
                  `
                  : ""
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function abrirDocumentoPrivadoDocente(idDocumento, boton = null) {
  const usuario = auth.currentUser;
  if (!usuario)
    throw new Error("No se detectó una sesión activa. Volvé a iniciar sesión.");

  const ventana = window.open("", "_blank");
  const textoOriginal = boton?.innerHTML || "";

  if (boton) {
    boton.disabled = true;
    boton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Abriendo...';
  }

  try {
    const idToken = await usuario.getIdToken(true);
    const resultado = await enviarAlBackend({
      accion: "obtener_archivo_documento_docente",
      idToken,
      idDocumento,
    });

    if (!resultado.ok || !resultado.archivo?.archivoBase64) {
      throw new Error(resultado.mensaje || "No se pudo abrir el documento.");
    }

    const blob = convertirBase64ABlobDocumentoPrivado(
      resultado.archivo.archivoBase64,
      resultado.archivo.tipoMime,
    );
    const url = URL.createObjectURL(blob);

    if (ventana) ventana.location.href = url;
    else window.open(url, "_blank");

    setTimeout(() => URL.revokeObjectURL(url), 120000);
  } catch (error) {
    if (ventana && !ventana.closed) ventana.close();
    throw error;
  } finally {
    if (boton) {
      boton.disabled = false;
      boton.innerHTML = textoOriginal;
    }
  }
}

async function eliminarMaterialEstudioPropio(idDocumento, boton = null) {
  const id = String(idDocumento || "").trim();

  if (!id) {
    throw new Error("No se recibió el identificador del material.");
  }

  const documento = documentosDisponiblesDocente.find(
    (item) => String(item.id || "").trim() === id,
  );

  if (!documento) {
    throw new Error("El material ya no está disponible en la lista actual.");
  }

  if (
    String(documento.tipoDocumento || "")
      .trim()
      .toUpperCase() !== "MATERIAL_ESTUDIO" ||
    documento.puedeEliminar !== true
  ) {
    throw new Error("No tenés permiso para eliminar este documento.");
  }

  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("No se detectó una sesión activa. Volvé a iniciar sesión.");
  }

  const titulo = String(
    documento.tituloMaterial || "Material de Estudio",
  ).trim();
  const curso = String(documento.curso || "").trim();
  const espacio = String(documento.espacioCurricular || "").trim();

  const confirmacion = await Swal.fire({
    title: "¿Eliminar material de estudio?",
    html: `
      <p><strong>${escaparHtml(titulo)}</strong></p>
      <p>${escaparHtml(espacio)}${curso ? ` · ${escaparHtml(curso)}` : ""}</p>
      <p>El archivo dejará de estar disponible para los estudiantes.</p>
    `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
  });

  if (!confirmacion.isConfirmed) return;

  const textoOriginal = boton?.innerHTML || "";

  if (boton) {
    boton.disabled = true;
    boton.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> Eliminando...';
  }

  try {
    const idToken = await usuario.getIdToken(true);

    const resultado = await enviarAlBackend({
      accion: "eliminar_material_estudio_docente",
      idToken,
      idDocumento: id,
    });

    if (!resultado.ok) {
      throw new Error(resultado.mensaje || "No se pudo eliminar el material.");
    }

    documentosDisponiblesDocente = documentosDisponiblesDocente.filter(
      (item) => String(item.id || "").trim() !== id,
    );

    configurarFiltrosDocumentosDocente(documentosDisponiblesDocente);
    aplicarFiltrosDocumentosDocente();

    mostrarMensajeDocumentacion(
      "Material de Estudio eliminado correctamente.",
      "ok",
    );

    await Swal.fire({
      title: "Material eliminado",
      text: "El material dejó de estar disponible para los estudiantes.",
      icon: "success",
      confirmButtonText: "Aceptar",
    });
  } finally {
    if (boton && boton.isConnected) {
      boton.disabled = false;
      boton.innerHTML = textoOriginal;
    }
  }
}

cuerpoTablaDocumentosDocente?.addEventListener("click", async (event) => {
  const botonEliminar = event.target.closest(".btn-eliminar-material-docente");

  if (botonEliminar) {
    const idDocumento = String(botonEliminar.dataset.idDocumento || "").trim();

    if (!idDocumento) return;

    try {
      await eliminarMaterialEstudioPropio(idDocumento, botonEliminar);
    } catch (error) {
      console.error("Error al eliminar Material de Estudio:", error);
      mostrarMensajeDocumentacion(
        error.message || "No se pudo eliminar el material.",
        "error",
      );

      await Swal.fire({
        title: "No se pudo eliminar",
        text: error.message || "No se pudo eliminar el material.",
        icon: "error",
        confirmButtonText: "Aceptar",
      });
    }

    return;
  }

  const botonVer = event.target.closest(".btn-ver-documento");
  if (!botonVer) return;

  const idDocumento = String(botonVer.dataset.idDocumento || "").trim();

  if (!idDocumento) return;

  try {
    await abrirDocumentoPrivadoDocente(idDocumento, botonVer);
  } catch (error) {
    console.error("Error al abrir documento privado:", error);
    mostrarMensajeDocumentacion(
      error.message || "No se pudo abrir el documento.",
      "error",
    );
  }
});

async function cargarDocumentosDisponibles() {
  if (!cuerpoTablaDocumentosDocente) return;

  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("No se detectó una sesión activa. Volvé a iniciar sesión.");
  }

  cuerpoTablaDocumentosDocente.innerHTML = `
    <tr>
      <td colspan="5" class="tabla-documentos-vacia">
        Cargando documentación disponible...
      </td>
    </tr>
  `;

  const idToken = await usuario.getIdToken(true);

  const resultado = await enviarAlBackend({
    accion: "obtener_documentos_docente",
    idToken,
  });

  if (!resultado.ok) {
    throw new Error(
      resultado.mensaje || "No se pudo cargar la documentación disponible.",
    );
  }

  documentosDisponiblesDocente = Array.isArray(resultado.documentos)
    ? resultado.documentos
    : [];

  documentosDisponiblesDocente.push(...await consultarAulasClassroom(enviarAlBackend, "docente", idToken, mensajeAulasClassroom));
  configurarFiltrosDocumentosDocente(documentosDisponiblesDocente);
  aplicarFiltrosDocumentosDocente();
}

function actualizarCampoTituloMaterialEstudio() {
  if (
    !tipoDocumentoAcademico ||
    !campoTituloMaterialEstudio ||
    !tituloMaterialEstudio
  ) {
    return;
  }

  const esMaterialEstudio =
    String(tipoDocumentoAcademico.value || "")
      .trim()
      .toUpperCase() === "MATERIAL_ESTUDIO";

  const esClassroom = esClassroomSeleccionado();
  campoArchivoDocumentoAcademico.hidden = esClassroom;
  archivoDocumentoAcademico.disabled = esClassroom;
  archivoDocumentoAcademico.required = !esClassroom;
  campoEnlaceClassroom.hidden = !esClassroom;
  enlaceClassroom.disabled = !esClassroom;
  enlaceClassroom.required = esClassroom;
  if (!esClassroom) enlaceClassroom.value = "";
  btnSubirDocumentoAcademico.innerHTML = esClassroom
    ? '<i class="fa-solid fa-link"></i> Publicar aula virtual'
    : '<i class="fa-solid fa-cloud-arrow-up"></i> Subir documento';
  campoTituloMaterialEstudio.hidden = !esMaterialEstudio;

  tituloMaterialEstudio.required = esMaterialEstudio;

  if (!esMaterialEstudio) {
    tituloMaterialEstudio.value = "";
  }
}

if (btnAbrirDocumentacionAcademica) {
  btnAbrirDocumentacionAcademica.addEventListener("click", async () => {
    panelDocumentacionAcademica.hidden = false;

    panelDocumentacionAcademica.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });

    if (opcionesDocumentacion.length) {
      mostrarMensajeDocumentacion("Tus asignaciones ya están cargadas.", "ok");
      return;
    }

    mostrarMensajeDocumentacion(
      "Cargando tus cursos y espacios curriculares...",
    );

    try {
      const resultado = await cargarOpcionesDocumentacion();

      if (cuerpoTablaDocumentosDocente) {
        cuerpoTablaDocumentosDocente.innerHTML = `
          <tr>
            <td colspan="5" class="tabla-documentos-vacia">
              Todavía no se consultó la documentación cargada. Presioná
              “Ver documentación cargada” para mostrarla.
            </td>
          </tr>
        `;
      }

      mostrarMensajeDocumentacion(
        `Asignaciones cargadas correctamente para ${resultado.docente.nombreCompleto}.`,
        "ok",
      );
    } catch (error) {
      console.error("Error al cargar asignaciones de documentación:", error);

      mostrarMensajeDocumentacion(
        error.message || "No se pudieron cargar tus asignaciones.",
        "error",
      );
    }
  });
}

if (btnVerDocumentosDocente) {
  btnVerDocumentosDocente.addEventListener("click", async () => {
    btnVerDocumentosDocente.disabled = true;

    const textoOriginal = btnVerDocumentosDocente.innerHTML;

    btnVerDocumentosDocente.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin"></i>
      Cargando...
    `;

    try {
      await cargarDocumentosDisponibles();

      mostrarMensajeDocumentacion("Documentación cargada correctamente.", "ok");
    } catch (error) {
      console.error("Error al cargar documentación docente:", error);

      if (cuerpoTablaDocumentosDocente) {
        cuerpoTablaDocumentosDocente.innerHTML = `
          <tr>
            <td colspan="5" class="tabla-documentos-vacia">
              No se pudo cargar la documentación disponible.
            </td>
          </tr>
        `;
      }

      mostrarMensajeDocumentacion(
        error.message || "No se pudo cargar la documentación disponible.",
        "error",
      );
    } finally {
      btnVerDocumentosDocente.disabled = false;
      btnVerDocumentosDocente.innerHTML = textoOriginal;
    }
  });
}

if (filtroCursoDocumentosDocente) {
  filtroCursoDocumentosDocente.addEventListener(
    "change",
    aplicarFiltrosDocumentosDocente,
  );
}

if (filtroTipoDocumentosDocente) {
  filtroTipoDocumentosDocente.addEventListener(
    "change",
    aplicarFiltrosDocumentosDocente,
  );
}

if (btnProbarConexionDocumentacion) {
  btnProbarConexionDocumentacion.addEventListener("click", async () => {
    btnProbarConexionDocumentacion.disabled = true;

    mostrarMensajeDocumentacion("Verificando sesión y asignaciones...");

    try {
      const resultado = await cargarOpcionesDocumentacion();

      await Swal.fire({
        title: "Conexión correcta",
        html: `
            <p><strong>${resultado.docente.nombreCompleto}</strong></p>
            <p>Se cargaron correctamente tus cursos y espacios curriculares habilitados.</p>
          `,
        icon: "success",
        confirmButtonText: "Aceptar",
      });

      mostrarMensajeDocumentacion("Asignaciones cargadas correctamente.", "ok");
    } catch (error) {
      console.error("Error al cargar opciones de documentación:", error);

      mostrarMensajeDocumentacion(
        error.message || "No se pudieron cargar las asignaciones.",
        "error",
      );
    } finally {
      btnProbarConexionDocumentacion.disabled = false;
    }
  });
}

if (tipoDocumentoAcademico) {
  tipoDocumentoAcademico.addEventListener("change", () => {
    actualizarCampoTituloMaterialEstudio();
    if (esClassroomSeleccionado()) {
      cargarOpcionesClassroom();
    } else {
      solicitudOpcionesClassroom++;
      btnSubirDocumentoAcademico.disabled = false;
      cargarCursosDisponibles();
    }
  });

  actualizarCampoTituloMaterialEstudio();
}

if (cursoDocumentoAcademico) {
  cursoDocumentoAcademico.addEventListener("change", cargarEspaciosDisponibles);
}

if (espacioDocumentoAcademico) {
  espacioDocumentoAcademico.addEventListener("change", () => {
    if (esClassroomSeleccionado()) {
      cargarDestinosClassroom();
    } else if (esMaterialEstudioSeleccionado()) {
      cargarCursosMaterialEstudio();
    }
  });
}

if (formDocumentacionAcademica) {
  formDocumentacionAcademica.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (esClassroomSeleccionado()) {
      await publicarClassroomDocente();
      return;
    }

    const usuario = auth.currentUser;

    const tipoDocumento = String(tipoDocumentoAcademico.value || "")
      .trim()
      .toUpperCase();

    const tituloMaterial = String(tituloMaterialEstudio?.value || "").trim();

    const espacioId = String(espacioDocumentoAcademico.value || "").trim();

    const opcionEspacio =
      espacioDocumentoAcademico.options[
        espacioDocumentoAcademico.selectedIndex
      ];

    const esMaterialEstudio = tipoDocumento === "MATERIAL_ESTUDIO";

    const asignacionesSeleccionadas = esMaterialEstudio
      ? obtenerAsignacionesMaterialEstudioSeleccionadas()
      : [];

    const asignacionIds = obtenerIdsAsignacionesMaterialEstudio(asignacionesSeleccionadas);

    const asignacionId = asignacionIds[0] || "";

    const cursoAnio = esMaterialEstudio
      ? String(asignacionesSeleccionadas[0]?.dataset.cursoAnio || "").trim()
      : String(cursoDocumentoAcademico.value || "").trim();

    const archivo = archivoDocumentoAcademico.files[0];

    if (!usuario) {
      mostrarMensajeDocumentacion(
        "No se detectó una sesión activa. Volvé a iniciar sesión.",
        "error",
      );
      return;
    }

    if (!tipoDocumento || !espacioId || (!esMaterialEstudio && !cursoAnio)) {
      mostrarMensajeDocumentacion(
        esMaterialEstudio
          ? "Seleccioná el tipo de documento y el espacio curricular."
          : "Seleccioná tipo de documento, curso y espacio curricular.",
        "error",
      );
      return;
    }

    if (esMaterialEstudio && !asignacionIds.length) {
      mostrarMensajeDocumentacion(
        "Seleccioná al menos un curso destinatario para el material de estudio.",
        "error",
      );
      return;
    }

    if (tipoDocumento === "MATERIAL_ESTUDIO" && !tituloMaterial) {
      mostrarMensajeDocumentacion(
        "Ingresá un Título / Tema para el material de estudio.",
        "error",
      );
      return;
    }

    if (!archivo) {
      mostrarMensajeDocumentacion(
        "Seleccioná un archivo PDF antes de continuar.",
        "error",
      );
      return;
    }

    const tipoMime = String(archivo.type || "")
      .trim()
      .toLowerCase();

    if (
      tipoMime !== "application/pdf" &&
      !archivo.name.toLowerCase().endsWith(".pdf")
    ) {
      mostrarMensajeDocumentacion("Solo se permiten archivos PDF.", "error");
      return;
    }

    const LIMITE_ARCHIVO_MB = 25;

    if (archivo.size > LIMITE_ARCHIVO_MB * 1024 * 1024) {
      mostrarMensajeDocumentacion(
        `El archivo supera el tamaño máximo permitido de ${LIMITE_ARCHIVO_MB} MB.`,
        "error",
      );
      return;
    }

    btnSubirDocumentoAcademico.disabled = true;

    mostrarMensajeDocumentacion("Preparando archivo y verificando permisos...");

    try {
      const idToken = await usuario.getIdToken(true);

      const archivoBase64 = await convertirArchivoABase64(archivo);

      const resultado = await enviarAlBackend({
        accion: "subir_documento",
        idToken,
        tipoDocumento,
        cicloLectivo: cicloLectivoDocumento.value,
        cursoAnio,
        espacioId,
        asignacionId,
        asignacionIds,
        espacioNombre: opcionEspacio?.dataset.nombre || "",
        tituloMaterial,
        nombreOriginal: archivo.name,
        tipoMime: "application/pdf",
        archivoBase64,
      });

      if (!resultado.ok) {
        throw new Error(resultado.mensaje || "No se pudo cargar el documento.");
      }

      await Swal.fire({
        title: "Documento cargado",
        html: `
            <p><strong>${resultado.documento.nombre}</strong></p>
            <p>
              ${
                resultado.documento.reemplazo
                  ? "Se reemplazó la versión anterior del documento."
                  : "El documento fue guardado correctamente."
              }
            </p>
            ${
              esMaterialEstudio
                ? `<p>Destinado a <strong>${asignacionesSeleccionadas.length}</strong> curso${
                    asignacionesSeleccionadas.length === 1 ? "" : "s"
                  }.</p>`
                : ""
            }
          `,
        icon: "success",
        confirmButtonText: "Aceptar",
      });

      archivoDocumentoAcademico.value = "";
      if (tituloMaterialEstudio) {
        tituloMaterialEstudio.value = "";
      }

      if (esMaterialEstudio) {
        cargarCursosMaterialEstudio();
      }

      await cargarDocumentosDisponibles();

      mostrarMensajeDocumentacion(
        "Documento cargado correctamente. La tabla fue actualizada.",
        "ok",
      );
    } catch (error) {
      console.error("Error al subir documentación académica:", error);

      mostrarMensajeDocumentacion(
        error.message || "No se pudo cargar el documento.",
        "error",
      );
    } finally {
      btnSubirDocumentoAcademico.disabled = false;
    }
  });
}
