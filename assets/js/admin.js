import { hayMovimientosDeSalida } from "./matricula-proteccion-registro.mjs";
import { cicloMatricula, activoCursando, matriculaInicial, datosMatricula, evaluarAsignacion, revisarIdentidades, clasificarIngreso } from "./matricula-estudiantes-core.mjs";
import { validarPeriodos as validarPeriodosRecuperatorios } from "./recuperatorios-core.mjs";
import { obtenerCicloVigente } from "./ciclo-lectivo.js";
import { cambiarSeccionEstudiante } from "./cambio-seccion-estudiantes.mjs?v=matricula-20261221";
import { tipoIngresoDisponible, asignarIngresante, asignarMatriculaInicial, esAltaSinMatricula } from "./ingreso-estudiante-admin.mjs?v=asignacion-inicial-20261223";

import {
  getApps,
  getApp,
  initializeApp,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  getDocsFromServer,
  query,
  where,
  setDoc,
  updateDoc,
  addDoc,
  writeBatch,
  runTransaction,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAARktrOpu-Rz683q4RxTK2h1nmkUaUbuA",
  authDomain: "portal-institucional-eet-fa5c7.firebaseapp.com",
  projectId: "portal-institucional-eet-fa5c7",
  storageBucket: "portal-institucional-eet-fa5c7.firebasestorage.app",
  messagingSenderId: "658183549494",
  appId: "1:658183549494:web:84fe7da91b1ea8990f1e97",
};

const INFORMES_BACKEND_URL =
  "https://script.google.com/macros/s/AKfycbwiPaqdCFtfChD_b0xUDOF4zqhbOs_WJ45aVBHW9kn6hnbRTGEp93A4mp2W0r0v7pXt4w/exec";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const formulario = document.getElementById("formRegistroUsuario");
const mensajeRegistro = document.getElementById("mensajeRegistroUsuario");
const btnRegistrar = document.getElementById("btnRegistrarUsuario");
const rolPrincipalUsuario = document.getElementById("rol");

const checksRolesAdicionalesUsuario = Array.from(
  document.querySelectorAll('input[name="rolesAdicionales"]'),
);
const btnVerUsuarios = document.getElementById("btnVerUsuarios");
const btnVerEstudiantes = document.getElementById("btnVerEstudiantes");

const btnImportarCursosAlumnos = document.getElementById(
  "btnImportarCursosAlumnos",
);

const archivoImportacionCursosAlumnos = document.getElementById(
  "archivoImportacionCursosAlumnos",
);

const buscarEstudiante = document.getElementById("buscarEstudiante");

const filtroCursoEstudiante = document.getElementById("filtroCursoEstudiante");
const filtroCicloLectivoEstudiante = document.getElementById(
  "filtroCicloLectivoEstudiante",
);

const filtroEstadoEstudiante = document.getElementById(
  "filtroEstadoEstudiante",
);

const cuerpoTablaEstudiantes = document.getElementById(
  "cuerpoTablaEstudiantes",
);

const mensajeEstudiantes = document.getElementById("mensajeEstudiantes");
const modalAsignarCursoEstudiante = document.getElementById(
  "modalAsignarCursoEstudiante",
);

const formAsignarCursoEstudiante = document.getElementById(
  "formAsignarCursoEstudiante",
);

const asignarCursoEstudianteCorreo = document.getElementById(
  "asignarCursoEstudianteCorreo",
);

const asignarCursoEstudianteAnio = document.getElementById(
  "asignarCursoEstudianteAnio",
);

const asignarCursoEstudianteDivision = document.getElementById(
  "asignarCursoEstudianteDivision",
);

const asignarCursoEstudianteGrupo = document.getElementById(
  "asignarCursoEstudianteGrupo",
);
const asignarCursoEstudianteCiclo = document.getElementById(
  "asignarCursoEstudianteCiclo",
);

const campoMovimientoIngreso = document.getElementById("campoMovimientoIngreso");
const asignarMovimientoIngreso = document.getElementById("asignarMovimientoIngreso");

const subtituloAsignarCursoEstudiante = document.getElementById(
  "subtituloAsignarCursoEstudiante",
);

const mensajeAsignarCursoEstudiante = document.getElementById(
  "mensajeAsignarCursoEstudiante",
);

const btnCerrarAsignacionCursoEstudiante = document.getElementById(
  "btnCerrarAsignacionCursoEstudiante",
);

const btnCancelarAsignacionCursoEstudiante = document.getElementById(
  "btnCancelarAsignacionCursoEstudiante",
);
const btnImportarUsuarios = document.getElementById("btnImportarUsuarios");

const archivoImportacionUsuarios = document.getElementById(
  "archivoImportacionUsuarios",
);
const cuerpoTabla = document.getElementById("cuerpoTablaUsuarios");
const mensajeUsuarios = document.getElementById("mensajeUsuarios");
const buscarUsuario = document.getElementById("buscarUsuario");
const filtroRol = document.getElementById("filtroRol");
const filtroEstado = document.getElementById("filtroEstado");
const formRegistroCurso = document.getElementById("formRegistroCurso");
const cursoAnio = document.getElementById("cursoAnio");
const cursoDivision = document.getElementById("cursoDivision");
const cursoNombre = document.getElementById("cursoNombre");
const cursoEstado = document.getElementById("cursoEstado");
const btnRegistrarCurso = document.getElementById("btnRegistrarCurso");
const btnVerCursos = document.getElementById("btnVerCursos");
const cuerpoTablaCursos = document.getElementById("cuerpoTablaCursos");
const mensajeRegistroCurso = document.getElementById("mensajeRegistroCurso");
const mensajeCursos = document.getElementById("mensajeCursos");
const modalEditarCurso = document.getElementById("modalEditarCurso");

const formEditarCurso = document.getElementById("formEditarCurso");

const editarCursoId = document.getElementById("editarCursoId");

const editarCursoAnio = document.getElementById("editarCursoAnio");

const editarCursoDivision = document.getElementById("editarCursoDivision");

const editarCursoNombre = document.getElementById("editarCursoNombre");

const editarCursoEstado = document.getElementById("editarCursoEstado");

const mensajeEditarCurso = document.getElementById("mensajeEditarCurso");

const btnCerrarEdicionCurso = document.getElementById("btnCerrarEdicionCurso");

const btnCancelarEdicionCurso = document.getElementById(
  "btnCancelarEdicionCurso",
);

const btnGuardarEdicionCurso = document.getElementById(
  "btnGuardarEdicionCurso",
);
const btnImportarPlanEstudios = document.getElementById(
  "btnImportarPlanEstudios",
);
const btnVerEspaciosCurriculares = document.getElementById(
  "btnVerEspaciosCurriculares",
);
const cuerpoTablaEspaciosCurriculares = document.getElementById(
  "cuerpoTablaEspaciosCurriculares",
);
const mensajeImportacionPlan = document.getElementById(
  "mensajeImportacionPlan",
);
const mensajeEspaciosCurriculares = document.getElementById(
  "mensajeEspaciosCurriculares",
);
const formRegistroAsignacion = document.getElementById(
  "formRegistroAsignacion",
);
const asignacionDocente = document.getElementById("asignacionDocente");
const asignacionCurso = document.getElementById("asignacionCurso");
const asignacionEspacio = document.getElementById("asignacionEspacio");
const asignacionCicloLectivo = document.getElementById(
  "asignacionCicloLectivo",
);
const asignacionEstado = document.getElementById("asignacionEstado");
const btnRegistrarAsignacion = document.getElementById(
  "btnRegistrarAsignacion",
);
const btnVerAsignaciones = document.getElementById("btnVerAsignaciones");
const cuerpoTablaAsignaciones = document.getElementById(
  "cuerpoTablaAsignaciones",
);
const mensajeRegistroAsignacion = document.getElementById(
  "mensajeRegistroAsignacion",
);
const mensajeAsignaciones = document.getElementById("mensajeAsignaciones");

// =========================
// PERÍODOS DE ASISTENCIA
// =========================

const btnConfigurarPeriodosAsistencia = document.getElementById(
  "btnConfigurarPeriodosAsistencia",
);

const panelPeriodosAsistencia = document.getElementById(
  "panelPeriodosAsistencia",
);

const cicloLectivoPeriodos = document.getElementById("cicloLectivoPeriodos");

const trimestre1Inicio = document.getElementById("trimestre1Inicio");
const trimestre1Fin = document.getElementById("trimestre1Fin");

const trimestre2Inicio = document.getElementById("trimestre2Inicio");
const trimestre2Fin = document.getElementById("trimestre2Fin");

const trimestre3Inicio = document.getElementById("trimestre3Inicio");
const trimestre3Fin = document.getElementById("trimestre3Fin");

const btnGuardarPeriodosAsistencia = document.getElementById(
  "btnGuardarPeriodosAsistencia",
);

const mensajePeriodosAsistencia = document.getElementById(
  "mensajePeriodosAsistencia",
);

// Resumen de los tres trimestres efectivamente guardados para el ciclo elegido.
// Firestore no permite listar todos los ciclos; cada consulta usa getDoc por ID.
function mostrarPeriodosRegistradosAdmin(ciclo, datos) {
  const contenedor = document.getElementById("resumenPeriodosRegistradosAdmin");
  if (!contenedor) return;
  contenedor.replaceChildren();
  const encabezado = document.createElement("h4");
  encabezado.textContent = "Períodos registrados · Ciclo " + ciclo;
  contenedor.appendChild(encabezado);
  if (!datos) {
    const vacio = document.createElement("p");
    vacio.textContent = "No se registraron períodos para este ciclo lectivo.";
    contenedor.appendChild(vacio);
    return;
  }
  const grilla = document.createElement("div");
  grilla.className = "grilla-periodos-registrados";
  const fechaVisible = (valor) => {
    const texto = String(valor || "");
    const partes = texto.split("-");
    return partes.length === 3 ? [partes[2], partes[1], partes[0]].join("/") : texto || "Sin registrar";
  };
  for (let n = 1; n <= 3; n += 1) {
    const tarjeta = document.createElement("div");
    tarjeta.className = "tarjeta-periodo-registrado";
    const titulo = document.createElement("strong");
    titulo.textContent = n + "° Trimestre";
    const detalle = document.createElement("span");
    detalle.textContent = fechaVisible(datos["trimestre" + n + "Inicio"]) +
      " al " + fechaVisible(datos["trimestre" + n + "Fin"]);
    tarjeta.append(titulo, detalle);
    grilla.appendChild(tarjeta);
  }
  contenedor.appendChild(grilla);
}

async function cargarPeriodosAsistencia(cicloLectivo) {
  if (!cicloLectivo) return;

  try {
    mensajePeriodosAsistencia.textContent =
      "Cargando períodos de asistencia...";
    mensajePeriodosAsistencia.className = "mensaje-formulario";

    const referencia = doc(db, "configuracion_periodos", String(cicloLectivo));

    const documento = await getDoc(referencia);

    if (!documento.exists()) {
      trimestre1Inicio.value = "";
      trimestre1Fin.value = "";
      trimestre2Inicio.value = "";
      trimestre2Fin.value = "";
      trimestre3Inicio.value = "";
      trimestre3Fin.value = "";
      document.getElementById("trimestre1CargaFin").value = "";
      document.getElementById("trimestre2CargaFin").value = "";
      document.getElementById("trimestre3CargaFin").value = "";
      document.getElementById("recuperatoriosInicio").value = "";
      document.getElementById("recuperatoriosFin").value = "";

      mostrarPeriodosRegistradosAdmin(cicloLectivo, null);
      mensajePeriodosAsistencia.textContent = `Todavía no hay períodos configurados para ${cicloLectivo}.`;

      mensajePeriodosAsistencia.className = "mensaje-formulario";

      return;
    }

    const datos = documento.data();
    mostrarPeriodosRegistradosAdmin(cicloLectivo, datos);

    trimestre1Inicio.value = datos.trimestre1Inicio || "";
    trimestre1Fin.value = datos.trimestre1Fin || "";

    trimestre2Inicio.value = datos.trimestre2Inicio || "";
    trimestre2Fin.value = datos.trimestre2Fin || "";

    trimestre3Inicio.value = datos.trimestre3Inicio || "";
    trimestre3Fin.value = datos.trimestre3Fin || "";
    document.getElementById("trimestre1CargaFin").value = datos.trimestre1CargaFin || datos.trimestre1Fin || "";
    document.getElementById("trimestre2CargaFin").value = datos.trimestre2CargaFin || datos.trimestre2Fin || "";
    document.getElementById("trimestre3CargaFin").value = datos.trimestre3CargaFin || datos.trimestre3Fin || "";
    document.getElementById("recuperatoriosInicio").value = datos.recuperatoriosInicio || "";
    document.getElementById("recuperatoriosFin").value = datos.recuperatoriosFin || "";

    mensajePeriodosAsistencia.textContent = `Períodos del ciclo lectivo ${cicloLectivo} cargados correctamente.`;

    mensajePeriodosAsistencia.className = "mensaje-formulario ok";
  } catch (error) {
    console.error("Error al cargar períodos de asistencia:", error);
    const contenedor = document.getElementById("resumenPeriodosRegistradosAdmin");
    if (contenedor) contenedor.textContent = "No se pudieron consultar los períodos registrados.";

    mensajePeriodosAsistencia.textContent =
      "No se pudieron cargar los períodos. Revisá conexión o permisos de Firebase.";

    mensajePeriodosAsistencia.className = "mensaje-formulario error";
  }
}

async function guardarPeriodosAsistencia() {
  if (!usuarioSoporte) {
    mensajePeriodosAsistencia.textContent = "Esperando validación de sesión.";
    mensajePeriodosAsistencia.className = "mensaje-formulario error";
    return;
  }

  const cicloLectivo = Number(cicloLectivoPeriodos?.value || 0);

  const t1Inicio = trimestre1Inicio?.value || "";
  const t1Fin = trimestre1Fin?.value || "";

  const t2Inicio = trimestre2Inicio?.value || "";
  const t2Fin = trimestre2Fin?.value || "";

  const t3Inicio = trimestre3Inicio?.value || "";
  const t3Fin = trimestre3Fin?.value || "";
  const extrasRec = Object.fromEntries(['trimestre1CargaFin','trimestre2CargaFin','trimestre3CargaFin','recuperatoriosInicio','recuperatoriosFin'].map(k=>[k,document.getElementById(k).value]));
  for (const [n,f] of [[1,t1Fin],[2,t2Fin],[3,t3Fin]]) extrasRec[`trimestre${n}CargaFin`] ||= f;
  const erroresRec = validarPeriodosRecuperatorios({trimestre1Inicio:t1Inicio,trimestre1Fin:t1Fin,trimestre2Inicio:t2Inicio,trimestre2Fin:t2Fin,trimestre3Inicio:t3Inicio,trimestre3Fin:t3Fin,...extrasRec},cicloLectivo);
  if (erroresRec.length) { mensajePeriodosAsistencia.textContent=erroresRec.join(' '); mensajePeriodosAsistencia.className='mensaje-formulario error'; return; }

  if (
    !cicloLectivo ||
    !t1Inicio ||
    !t1Fin ||
    !t2Inicio ||
    !t2Fin ||
    !t3Inicio ||
    !t3Fin
  ) {
    mensajePeriodosAsistencia.textContent =
      "Completá el ciclo lectivo y todas las fechas.";
    mensajePeriodosAsistencia.className = "mensaje-formulario error";
    return;
  }

  if (t1Inicio > t1Fin || t2Inicio > t2Fin || t3Inicio > t3Fin) {
    mensajePeriodosAsistencia.textContent =
      "La fecha de inicio de cada trimestre debe ser anterior a su fecha de finalización.";
    mensajePeriodosAsistencia.className = "mensaje-formulario error";
    return;
  }

  try {
    btnGuardarPeriodosAsistencia.disabled = true;

    mensajePeriodosAsistencia.textContent =
      "Guardando períodos de asistencia...";
    mensajePeriodosAsistencia.className = "mensaje-formulario";

    await setDoc(
      doc(db, "configuracion_periodos", String(cicloLectivo)),
      {
        cicloLectivo,

        trimestre1Inicio: t1Inicio,
        trimestre1Fin: t1Fin,

        trimestre2Inicio: t2Inicio,
        trimestre2Fin: t2Fin,

        trimestre3Inicio: t3Inicio,
        trimestre3Fin: t3Fin,
        ...extrasRec,

        actualizadoEn: serverTimestamp(),
        actualizadoPor: normalizarCorreo(usuarioSoporte.email),
      },
      { merge: true },
    );

    mostrarPeriodosRegistradosAdmin(cicloLectivo, {
      trimestre1Inicio: t1Inicio, trimestre1Fin: t1Fin,
      trimestre2Inicio: t2Inicio, trimestre2Fin: t2Fin,
      trimestre3Inicio: t3Inicio, trimestre3Fin: t3Fin,
    });
    mensajePeriodosAsistencia.textContent = `Períodos del ciclo lectivo ${cicloLectivo} guardados correctamente.`;

    mensajePeriodosAsistencia.className = "mensaje-formulario ok";
  } catch (error) {
    console.error("Error al guardar períodos de asistencia:", error);

    mensajePeriodosAsistencia.textContent =
      "No se pudieron guardar los períodos. Revisá conexión o permisos de Firebase.";

    mensajePeriodosAsistencia.className = "mensaje-formulario error";
  } finally {
    btnGuardarPeriodosAsistencia.disabled = false;
  }
}

if (btnGuardarPeriodosAsistencia) {
  btnGuardarPeriodosAsistencia.addEventListener(
    "click",
    guardarPeriodosAsistencia,
  );
}

// =========================
// MESAS DE EXAMEN - ADMIN
// =========================

const formMesaExamenAdmin = document.getElementById("formMesaExamenAdmin");
const mesaExamenAdminId = document.getElementById("mesaExamenAdminId");
const mesaExamenAdminFecha = document.getElementById("mesaExamenAdminFecha");
const mesaExamenAdminHora = document.getElementById("mesaExamenAdminHora");
const mesaExamenAdminPeriodo = document.getElementById(
  "mesaExamenAdminPeriodo",
);
const mesaExamenAdminEstado = document.getElementById("mesaExamenAdminEstado");
const mesaExamenAdminEspacio = document.getElementById(
  "mesaExamenAdminEspacio",
);
const mesaExamenAdminCursos = document.getElementById("mesaExamenAdminCursos");
const btnGuardarMesaExamenAdmin = document.getElementById(
  "btnGuardarMesaExamenAdmin",
);
const btnCancelarMesaExamenAdmin = document.getElementById(
  "btnCancelarMesaExamenAdmin",
);
const mensajeMesaExamenAdmin = document.getElementById(
  "mensajeMesaExamenAdmin",
);

const btnActualizarMesasExamenAdmin = document.getElementById(
  "btnActualizarMesasExamenAdmin",
);
const btnLimpiarPeriodoMesasAdmin = document.getElementById(
  "btnLimpiarPeriodoMesasAdmin",
);
const buscarMesaExamenAdmin = document.getElementById("buscarMesaExamenAdmin");
const filtroMesaExamenAdminEstado = document.getElementById(
  "filtroMesaExamenAdminEstado",
);
const filtroMesaExamenAdminPeriodo = document.getElementById(
  "filtroMesaExamenAdminPeriodo",
);
const filtroMesaExamenAdminCurso = document.getElementById(
  "filtroMesaExamenAdminCurso",
);
const cuerpoTablaMesasExamenAdmin = document.getElementById(
  "cuerpoTablaMesasExamenAdmin",
);
const mensajeListadoMesasExamenAdmin = document.getElementById(
  "mensajeListadoMesasExamenAdmin",
);

let mesasExamenAdminCargadas = [];
let cursosMesasExamenAdmin = [];
let espaciosMesasExamenAdmin = [];

const filtroCicloAsignacion = document.getElementById("filtroCicloAsignacion");

const filtroCursoAsignacion = document.getElementById("filtroCursoAsignacion");

const buscarDocenteAsignacion = document.getElementById(
  "buscarDocenteAsignacion",
);

const modalEditarAsignacion = document.getElementById("modalEditarAsignacion");

const formEditarAsignacion = document.getElementById("formEditarAsignacion");

const editarAsignacionIdOriginal = document.getElementById(
  "editarAsignacionIdOriginal",
);

const editarAsignacionDocente = document.getElementById(
  "editarAsignacionDocente",
);

const editarAsignacionCurso = document.getElementById("editarAsignacionCurso");

const editarAsignacionEspacio = document.getElementById(
  "editarAsignacionEspacio",
);

const editarAsignacionCicloLectivo = document.getElementById(
  "editarAsignacionCicloLectivo",
);

const editarAsignacionEstado = document.getElementById(
  "editarAsignacionEstado",
);

const mensajeEditarAsignacion = document.getElementById(
  "mensajeEditarAsignacion",
);

const btnCerrarEdicionAsignacion = document.getElementById(
  "btnCerrarEdicionAsignacion",
);

const btnCancelarEdicionAsignacion = document.getElementById(
  "btnCancelarEdicionAsignacion",
);

const btnGuardarEdicionAsignacion = document.getElementById(
  "btnGuardarEdicionAsignacion",
);
const btnCerrarSesion = document.getElementById("btnCerrarSesion");
const modalEditar = document.getElementById("modalEditarUsuario");
const formEditar = document.getElementById("formEditarUsuario");
const editarCorreo = document.getElementById("editarCorreo");
const editarCorreoVisible = document.getElementById("editarCorreoVisible");
const editarNombreCompleto = document.getElementById("editarNombreCompleto");
const editarDni = document.getElementById("editarDni");
const editarRol = document.getElementById("editarRol");
const checksEditarRolesAdicionales = Array.from(
  document.querySelectorAll('input[name="editarRolesAdicionales"]'),
);
const editarTipoVinculo = document.getElementById("editarTipoVinculo");
const editarFechaFinAcceso = document.getElementById("editarFechaFinAcceso");
const mensajeEditarUsuario = document.getElementById("mensajeEditarUsuario");
const btnCerrarEdicion = document.getElementById("btnCerrarEdicion");
const btnCancelarEdicion = document.getElementById("btnCancelarEdicion");
const btnGuardarEdicion = document.getElementById("btnGuardarEdicion");

let usuarioSoporte = null;
let usuariosCargados = [];
let estudiantesCargados = [];
let cicloLectivoVigenteEstudiantes = 0;
let opcionesCicloLectivoEstudiantesInicializadas = false;
const CURSO_SIN_ASIGNAR = "__SIN_ASIGNAR__";
let cicloFiltroAntesSinAsignar = null;
let asignacionesCargadas = [];
let estudianteEnAsignacion = null;
let estudiantesEnAsignacionMasiva = [];
const seleccionAltas = new Map();
let altasVisibles = [];
const barraAsignacionInicialMasiva = document.getElementById("barraAsignacionInicialMasiva");
const columnaSeleccionInicial = document.getElementById("columnaSeleccionInicial");
const seleccionarTodasAltas = document.getElementById("seleccionarTodasAltas");
const contadorAsignacionInicial = document.getElementById("contadorAsignacionInicial");
const btnAsignarCursoSeleccionados = document.getElementById("btnAsignarCursoSeleccionados");
const tituloAsignarCursoEstudiante = document.getElementById("tituloAsignarCursoEstudiante");
let cicloVigenteAsignacion = null;
let guardandoAsignacionCurso = false;
let cursoEnEdicion = null;
let asignacionEnEdicion = null;
let usuarioEnEdicion = null;

function normalizarCorreo(correo) {
  return String(correo || "")
    .trim()
    .toLowerCase();
}

function normalizarTextoMayusculas(valor) {
  return String(valor || "")
    .trim()
    .toUpperCase();
}

function usuarioEsAlumnoCursandoParaCalificaciones(usuario) {
  const rolPrincipal = normalizarTextoMayusculas(usuario?.rol);
  const roles = Array.isArray(usuario?.roles)
    ? usuario.roles.map((rol) => normalizarTextoMayusculas(rol))
    : [];
  const tipoVinculo = normalizarTextoMayusculas(usuario?.tipoVinculo);
  const situacionRevista = normalizarTextoMayusculas(
    usuario?.situacionRevista,
  );

  return (
    normalizarTextoMayusculas(usuario?.estado) === "ACTIVO" &&
    (rolPrincipal === "ALUMNO" || roles.includes("ALUMNO")) &&
    (tipoVinculo === "CURSANDO" || situacionRevista === "CURSANDO")
  );
}

function crearMapaAlumnosCalificacionesDesdeUsuarios(estudiantes) {
  const alumnos = {};

  estudiantes.forEach((estudiante) => {
    const id = String(estudiante.id || estudiante.correo || "").trim();

    if (!id) return;

    alumnos[id] = {
      id,
      correo: normalizarCorreo(estudiante.correo || id),
      dni: String(estudiante.dni || "").trim(),
      nombre: String(
        estudiante.nombreCompleto || estudiante.nombre || id,
      ).trim(),
      grupoTaller: normalizarTextoMayusculas(estudiante.grupoTaller),
    };
  });

  return alumnos;
}

async function sincronizarAlumnosRegistroCalificacionesCursoActual(cursoId, cicloIngreso = null) {
  const idCurso = String(cursoId || "").trim();

  if (!idCurso || !usuarioSoporte) {
    return { actualizado: false, motivo: "SIN_CURSO" };
  }

  const cicloLectivo = await obtenerCicloVigente(db);
  if (cicloIngreso !== null && cicloIngreso !== cicloLectivo) {
    return { actualizado: false, motivo: "CICLO_NO_VIGENTE" };
  }
  const referenciaRegistro = doc(
    db,
    "calificaciones_taller",
    `${cicloLectivo}__${idCurso}`,
  );

  const registro = await getDoc(referenciaRegistro);

  if (!registro.exists()) {
    return { actualizado: false, motivo: "SIN_REGISTRO" };
  }

  if(await hayMovimientosDeSalida(db,cicloLectivo,{collection,query,where,getDocsFromServer})) return {actualizado:false,motivo:"TRANSICION"};
  const consultaEstudiantes = query(
    collection(db, "usuarios"),
    where("cursoId", "==", idCurso),
  );

  const resultadoEstudiantes = await getDocsFromServer(consultaEstudiantes);

  const estudiantes = resultadoEstudiantes.docs
    .map((documento) => ({
      id: documento.id,
      ...documento.data(),
    }))
    .filter(usuarioEsAlumnoCursandoParaCalificaciones)
    .filter(usuario => cicloMatricula(usuario,cicloLectivo) === cicloLectivo);

  const alumnos=crearMapaAlumnosCalificacionesDesdeUsuarios(estudiantes);
  const anterior=registro.data();
  const certificada=Array.isArray(anterior.alumnosObligatorios)&&Array.isArray(anterior.alumnosExceptuados);
  await updateDoc(referenciaRegistro, {
    alumnos,
    ...(certificada?{alumnosObligatorios:Object.keys(alumnos).filter(id=>["G1","G2"].includes(alumnos[id].grupoTaller)),
      alumnosExceptuados:Object.keys(alumnos).filter(id=>!["G1","G2"].includes(alumnos[id].grupoTaller))}:{}),
    actualizadoEn: serverTimestamp(),
    actualizadoPor: normalizarCorreo(usuarioSoporte.email),
  });

  return {
    actualizado: true,
    cantidad: estudiantes.length,
  };
}

async function enviarAlBackendInformesAdmin(datos) {
  const respuesta = await fetch(INFORMES_BACKEND_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(datos),
  });

  if (!respuesta.ok) {
    throw new Error(
      "No se pudo establecer comunicación con el backend de Informes Pedagógicos.",
    );
  }

  return respuesta.json();
}

async function sincronizarPermisosInformesUsuarioAdmin(correoObjetivo) {
  const correo = normalizarCorreo(correoObjetivo);
  const usuario = auth.currentUser;

  if (!correo) {
    throw new Error("No se recibió el usuario a sincronizar.");
  }

  if (!usuario) {
    throw new Error("No hay una sesión activa para sincronizar permisos.");
  }

  let ultimoError = null;

  // La operación es idempotente. Se reintenta una vez ante un fallo transitorio.
  for (let intento = 1; intento <= 2; intento += 1) {
    try {
      const idToken = await usuario.getIdToken(true);

      const resultado = await enviarAlBackendInformesAdmin({
        accion: "sincronizar_permisos_usuario",
        idToken,
        correoObjetivo: correo,
      });

      if (!resultado?.ok) {
        const detalleErrores = Array.isArray(resultado?.errores)
          ? resultado.errores
              .map((item) => String(item?.mensaje || "").trim())
              .filter(Boolean)
              .join(" | ")
          : "";

        throw new Error(
          detalleErrores ||
            resultado?.mensaje ||
            "La sincronización de permisos quedó incompleta.",
        );
      }

      return resultado;
    } catch (error) {
      ultimoError = error;

      if (intento < 2) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }

  throw ultimoError || new Error("No se pudieron sincronizar los permisos.");
}

function actualizarSelectorRolesAdicionales() {
  if (!rolPrincipalUsuario) return;

  const rolPrincipal = String(rolPrincipalUsuario.value || "")
    .trim()
    .toUpperCase();

  const esAlumno = ["ALUMNO", "DOCENTE_APOYO"].includes(rolPrincipal);

  checksRolesAdicionalesUsuario.forEach((checkbox) => {
    const rolCheckbox = String(checkbox.value || "")
      .trim()
      .toUpperCase();

    const coincideConPrincipal = rolCheckbox === rolPrincipal;

    checkbox.disabled = esAlumno || coincideConPrincipal;

    if (esAlumno || coincideConPrincipal) {
      checkbox.checked = false;
    }
  });
}

function obtenerRolesUsuarioAdmin(usuario) {
  const rolPrincipal = String(usuario?.rol || "")
    .trim()
    .toUpperCase();

  const rolesGuardados = Array.isArray(usuario?.roles)
    ? usuario.roles.map((rol) =>
        String(rol || "")
          .trim()
          .toUpperCase(),
      )
    : [];

  return Array.from(new Set([rolPrincipal, ...rolesGuardados])).filter(Boolean);
}

function actualizarSelectorRolesEdicion() {
  if (!editarRol) return;

  const rolPrincipal = String(editarRol.value || "")
    .trim()
    .toUpperCase();

  const correoEditado = normalizarCorreo(editarCorreo?.value);

  const correoActual = normalizarCorreo(usuarioSoporte?.email);

  const esMiCuenta = Boolean(correoEditado) && correoEditado === correoActual;

  const esAlumno = ["ALUMNO", "DOCENTE_APOYO"].includes(rolPrincipal);

  checksEditarRolesAdicionales.forEach((checkbox) => {
    const rolCheckbox = String(checkbox.value || "")
      .trim()
      .toUpperCase();

    const coincideConPrincipal = rolCheckbox === rolPrincipal;

    checkbox.disabled = esMiCuenta || esAlumno || coincideConPrincipal;

    if (esAlumno || coincideConPrincipal) {
      checkbox.checked = false;
    }
  });
}

function escaparHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function mostrarMensajeRegistro(texto, tipo = "") {
  if (!mensajeRegistro) return;

  mensajeRegistro.textContent = texto;
  mensajeRegistro.className = `mensaje-formulario ${tipo}`.trim();
}

function mostrarMensajeUsuarios(texto, tipo = "") {
  if (!mensajeUsuarios) return;

  mensajeUsuarios.textContent = texto;
  mensajeUsuarios.className = `mensaje-formulario ${tipo}`.trim();
}

function mostrarMensajeEstudiantes(texto, tipo = "") {
  if (!mensajeEstudiantes) return;

  mensajeEstudiantes.textContent = texto;
  mensajeEstudiantes.className = `mensaje-formulario ${tipo}`.trim();
}

function crearCelda(texto) {
  const celda = document.createElement("td");
  celda.textContent = texto || "-";
  return celda;
}

function crearCeldaEstado(estado) {
  const celda = document.createElement("td");
  const etiqueta = document.createElement("span");

  const valor = String(estado || "")
    .trim()
    .toUpperCase();

  etiqueta.className = ["ACTIVO", "ACTIVA"].includes(valor)
    ? "estado estado-activo"
    : "estado estado-inactivo";

  etiqueta.textContent = valor || "SIN ESTADO";

  celda.appendChild(etiqueta);

  return celda;
}

function crearBoton(icono, texto, clase = "") {
  const boton = document.createElement("button");

  boton.type = "button";
  boton.className = `btn-tabla ${clase}`.trim();
  boton.innerHTML = `<i class="${icono}"></i> ${texto}`;

  return boton;
}

function crearCeldaAcciones(usuario) {
  const celda = document.createElement("td");
  const contenedor = document.createElement("div");

  contenedor.className = "acciones-tabla";

  /* =====================================================
     EDITAR
  ===================================================== */

  const btnEditar = crearBoton(
    "fa-solid fa-pen-to-square",
    "Editar",
    "btn-editar",
  );

  btnEditar.addEventListener("click", () => {
    editarUsuario(usuario);
  });

  contenedor.appendChild(btnEditar);

  /* =====================================================
     DATOS DEL USUARIO
  ===================================================== */

  const correoActual = normalizarCorreo(usuarioSoporte?.email);

  const esMiCuenta = normalizarCorreo(usuario.correo) === correoActual;

  const estadoActual = String(usuario.estado || "")
    .trim()
    .toUpperCase();

  const tipoVinculo = String(usuario.tipoVinculo || "")
    .trim()
    .toUpperCase();

  const rolesUsuario = obtenerRolesUsuarioAdmin(usuario);

  const esAlumno = rolesUsuario.includes("ALUMNO");

  const estaDeBaja = esAlumno && tipoVinculo === "BAJA";

  /* =====================================================
     ACTIVAR / DESACTIVAR

     Solamente cambia el estado.
     No modifica tipoVinculo.
  ===================================================== */

  if (!esMiCuenta && !estaDeBaja) {
    const estaActivo = estadoActual === "ACTIVO";

    const btnEstado = crearBoton(
      estaActivo ? "fa-solid fa-user-slash" : "fa-solid fa-user-check",

      estaActivo ? "Desactivar" : "Activar",

      estaActivo ? "btn-desactivar" : "btn-activar",
    );

    btnEstado.addEventListener("click", () => {
      cambiarEstadoUsuario(usuario);
    });

    contenedor.appendChild(btnEstado);
  }

  /* =====================================================
     DAR DE BAJA

     Solo para alumnos que todavía
     NO tengan tipoVinculo = BAJA.
  ===================================================== */

  if (!esMiCuenta && esAlumno && !estaDeBaja) {
    const btnDarDeBaja = crearBoton(
      "fa-solid fa-user-xmark",
      "Dar de baja",
      "btn-dar-de-baja",
    );

    btnDarDeBaja.addEventListener("click", () => {
      darDeBajaEstudiante(usuario, "usuarios");
    });

    contenedor.appendChild(btnDarDeBaja);
  }


  // Las filas de usuarios con dos o tres acciones comparten el ancho compacto.
  const cantidadAcciones = contenedor.children.length;
  if (cantidadAcciones === 2 || cantidadAcciones === 3) {
    contenedor.classList.add("acciones-usuarios-compactas");
    if (cantidadAcciones === 2) {
      contenedor.classList.add("acciones-usuarios-dobles");
    }

    for (const boton of contenedor.children) {
      const etiqueta = boton.textContent.trim();
      const icono = boton.querySelector("i");

      boton.title = etiqueta;
      boton.setAttribute("aria-label", etiqueta);
      icono.setAttribute("aria-hidden", "true");
      boton.replaceChildren(icono);
    }
  }

  celda.appendChild(contenedor);

  return celda;
}

function renderizarUsuarios(usuarios) {
  cuerpoTabla.innerHTML = "";

  if (!usuarios.length) {
    mostrarMensajeUsuarios("No se encontraron usuarios con esos filtros.");
    return;
  }

  usuarios.forEach((usuario) => {
    const fila = document.createElement("tr");

    fila.appendChild(crearCelda(usuario.nombreCompleto));
    fila.appendChild(crearCelda(usuario.correo));
    fila.appendChild(crearCelda(usuario.rol));
    fila.appendChild(crearCeldaEstado(usuario.estado));
    fila.appendChild(crearCelda(usuario.tipoVinculo));
    fila.appendChild(crearCeldaAcciones(usuario));

    cuerpoTabla.appendChild(fila);
  });

  mostrarMensajeUsuarios(`${usuarios.length} usuario(s) mostrado(s).`, "ok");
}

async function darDeBajaEstudiante(estudiante, origen = "estudiantes") {
  const correo = normalizarCorreo(estudiante.correo || estudiante.id);

  if (!correo) {
    await Swal.fire({
      title: "No se pudo identificar al estudiante",
      text: "El estudiante no tiene correo asociado.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });

    return;
  }

  const nombre = estudiante.nombreCompleto || correo;

  const cursoActual = estudiante.cursoNombre || "Sin curso asignado";

  const estadoActual = String(estudiante.estado || "")
    .trim()
    .toUpperCase();

  const tipoVinculoActual = String(estudiante.tipoVinculo || "")
    .trim()
    .toUpperCase();

  /* =====================================================
     BAJA YA COMPLETADA
  ===================================================== */

  if (estadoActual === "INACTIVO" && tipoVinculoActual === "BAJA") {
    await Swal.fire({
      title: "La baja ya está completa",
      text: "El estudiante ya se encuentra inactivo y con vínculo BAJA.",
      icon: "info",
      confirmButtonText: "Aceptar",
    });

    return;
  }

  /* =====================================================
     DETERMINAR TIPO DE OPERACIÓN
  ===================================================== */

  const completarBaja =
    estadoActual === "INACTIVO" && tipoVinculoActual !== "BAJA";

  const confirmacion = await Swal.fire({
    title: completarBaja
      ? "¿Completar la baja del estudiante?"
      : "¿Dar de baja al estudiante?",

    html: `
      <p>
        <strong>
          ${escaparHtml(nombre)}
        </strong>
      </p>

      <p>
        ${escaparHtml(correo)}
      </p>

      <p>
        Curso actual:
        <strong>
          ${escaparHtml(cursoActual)}
        </strong>
      </p>

      <hr>

      ${
        completarBaja
          ? `
            <p>
              La cuenta ya se encuentra inactiva.
              Se completará la baja formal del estudiante.
            </p>

            <p>
              Su situación pasará a
              <strong>BAJA</strong>.
            </p>
          `
          : `
            <p>
              El estudiante quedará inactivo,
              se quitará de su curso y no podrá
              acceder al Portal Alumno.
            </p>
          `
      }

      <p>
        <strong>
          Esta acción no elimina registros históricos.
        </strong>
      </p>
    `,

    icon: "warning",
    showCancelButton: true,

    confirmButtonText: completarBaja ? "Sí, completar baja" : "Sí, dar de baja",

    cancelButtonText: "Cancelar",
    confirmButtonColor: "#b42318",

    reverseButtons: true,
    focusCancel: true,
  });

  if (!confirmacion.isConfirmed) {
    return;
  }

  /* =====================================================
     ACTUALIZAR FIRESTORE
  ===================================================== */

  try {
    await updateDoc(doc(db, "usuarios", correo), {
      estado: "INACTIVO",

      tipoVinculo: "BAJA",

      cursoId: null,
      cursoAnio: null,
      cursoDivision: null,
      cursoNombre: null,
      grupoTaller: null,

      fechaBaja: serverTimestamp(),

      actualizadoEn: serverTimestamp(),

      actualizadoPor: normalizarCorreo(usuarioSoporte?.email),
    });

    /* =================================================
       ÉXITO
    ================================================= */

    await Swal.fire({
      title: completarBaja ? "Baja completada" : "Estudiante dado de baja",

      text: "El estudiante quedó inactivo y con situación BAJA.",

      icon: "success",
      confirmButtonText: "Aceptar",
    });

    /* =================================================
       REFRESCAR LA VISTA CORRECTA
    ================================================= */

    if (origen === "usuarios") {
      await cargarUsuarios();
    } else {
      await cargarEstudiantes();
    }
  } catch (error) {
    console.error("Error al dar de baja al estudiante:", error);

    await Swal.fire({
      title: "No se pudo completar la baja",
      text: "Revisá conexión o permisos de Firebase.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });
  }
}

function actualizarSeleccionAltas() {
  const total = altasVisibles.length, cantidad = seleccionAltas.size;
  if (contadorAsignacionInicial) contadorAsignacionInicial.textContent = `${cantidad} estudiante(s) seleccionado(s)`;
  if (btnAsignarCursoSeleccionados) btnAsignarCursoSeleccionados.disabled = !cantidad || guardandoAsignacionCurso;
  if (seleccionarTodasAltas) {
    seleccionarTodasAltas.disabled = !total || guardandoAsignacionCurso;
    seleccionarTodasAltas.checked = total > 0 && cantidad === total;
    seleccionarTodasAltas.indeterminate = cantidad > 0 && cantidad < total;
  }
}

function prepararSeleccionAltas(estudiantes) {
  // Nunca mantener selecciones ocultas al cambiar filtros o recargar.
  seleccionAltas.clear();
  const mostrar = filtroCursoEstudiante?.value === CURSO_SIN_ASIGNAR;
  altasVisibles = mostrar ? estudiantes.filter(e => esAltaSinMatricula(e) && e.correo && e.id === e.correo) : [];
  if (barraAsignacionInicialMasiva) barraAsignacionInicialMasiva.hidden = !mostrar;
  if (columnaSeleccionInicial) columnaSeleccionInicial.hidden = !mostrar;
  actualizarSeleccionAltas();
  return mostrar;
}

seleccionarTodasAltas?.addEventListener("change", () => {
  if (guardandoAsignacionCurso) return;
  seleccionAltas.clear();
  if (seleccionarTodasAltas.checked) for (const e of altasVisibles) seleccionAltas.set(e.correo, e);
  cuerpoTablaEstudiantes.querySelectorAll("input[data-alta-inicial]").forEach(check => {
    check.checked = seleccionAltas.has(check.value);
  });
  actualizarSeleccionAltas();
});
btnAsignarCursoSeleccionados?.addEventListener("click", () => {
  if (guardandoAsignacionCurso || !seleccionAltas.size) return;
  const lote = Array.from(seleccionAltas.values());
  abrirModalAsignarCursoEstudiante(lote[0], lote);
});

function renderizarEstudiantes(estudiantes) {
  cuerpoTablaEstudiantes.innerHTML = "";
  const mostrarSeleccion = prepararSeleccionAltas(estudiantes);
  const elegibles = new Set(altasVisibles.map(e => e.correo));

  if (!estudiantes.length) {
    mostrarMensajeEstudiantes(
      "No se encontraron estudiantes con esos filtros.",
    );
    return;
  }

  estudiantes.forEach((estudiante) => {
    const fila = document.createElement("tr");
    if (mostrarSeleccion) {
      const celda = document.createElement("td");
      celda.className = "col-seleccion-inicial";
      if (elegibles.has(estudiante.correo)) {
        const check = document.createElement("input");
        check.type = "checkbox";
        check.dataset.altaInicial = "";
        check.value = estudiante.correo;
        check.setAttribute("aria-label", `Seleccionar ${estudiante.nombreCompleto || estudiante.correo}`);
        check.addEventListener("change", () => {
          if (guardandoAsignacionCurso) { check.checked = seleccionAltas.has(estudiante.correo); return; }
          if (check.checked) seleccionAltas.set(estudiante.correo, estudiante);
          else seleccionAltas.delete(estudiante.correo);
          actualizarSeleccionAltas();
        });
        celda.appendChild(check);
      }
      fila.appendChild(celda);
    }

    const cursoActual = estudiante.cursoNombre || "Sin curso asignado";

    const grupoTaller = estudiante.grupoTaller || "Sin grupo";

    fila.appendChild(crearCelda(estudiante.nombreCompleto));

    fila.appendChild(crearCelda(estudiante.correo));

    fila.appendChild(crearCelda(cursoActual));

    fila.appendChild(
      crearCelda(String(obtenerCicloLectivoDelEstudiante(estudiante) || "Sin ciclo")),
    );

    fila.appendChild(crearCelda(grupoTaller));

    fila.appendChild(crearCeldaEstado(estudiante.estado));

    const celdaAcciones = document.createElement("td");
    celdaAcciones.className = "celda-acciones";

    const contenedorAcciones = document.createElement("div");
    contenedorAcciones.className = "acciones-tabla";

    const tipoVinculoEstudiante = String(estudiante.tipoVinculo || "")
      .trim()
      .toUpperCase();

    const esCursadaCompleta = tipoVinculoEstudiante === "CURSADA_COMPLETA";

    /* =====================================================
   ASIGNAR / EDITAR CURSO

   Los alumnos con CURSADA_COMPLETA ya finalizaron
   su cursado y no deben tener curso, división ni
   grupo de Taller asignados.
===================================================== */

    if (!esCursadaCompleta) {
      const btnAsignarCurso = document.createElement("button");

      btnAsignarCurso.type = "button";
      btnAsignarCurso.className = "btn-tabla btn-editar";

      btnAsignarCurso.innerHTML = estudiante.cursoNombre
        ? '<i class="fa-solid fa-pen-to-square"></i> Editar'
        : '<i class="fa-solid fa-school"></i> Asignar curso';

      btnAsignarCurso.addEventListener("click", () => {
        abrirModalAsignarCursoEstudiante(estudiante);
      });

      contenedorAcciones.appendChild(btnAsignarCurso);
    }

    const estaActivo =
      String(estudiante.estado || "")
        .trim()
        .toUpperCase() === "ACTIVO";

    if (estaActivo) {
      const btnDarDeBaja = document.createElement("button");
      btnDarDeBaja.type = "button";
      btnDarDeBaja.className = "btn-tabla btn-desactivar";
      btnDarDeBaja.innerHTML =
        '<i class="fa-solid fa-user-slash"></i> Dar de baja';

      btnDarDeBaja.addEventListener("click", () => {
        darDeBajaEstudiante(estudiante);
      });

      contenedorAcciones.appendChild(btnDarDeBaja);
    }

    celdaAcciones.appendChild(contenedorAcciones);

    fila.appendChild(celdaAcciones);

    cuerpoTablaEstudiantes.appendChild(fila);
  });

  mostrarMensajeEstudiantes(
    `${estudiantes.length} estudiante(s) mostrado(s).`,
    "ok",
  );
}

function aplicarFiltrosUsuarios() {
  const textoBusqueda = String(buscarUsuario?.value || "")
    .trim()
    .toLowerCase();

  const rolSeleccionado = String(filtroRol?.value || "")
    .trim()
    .toUpperCase();

  const estadoSeleccionado = String(filtroEstado?.value || "")
    .trim()
    .toUpperCase();

  const usuariosFiltrados = usuariosCargados.filter((usuario) => {
    const nombre = String(usuario.nombreCompleto || "").toLowerCase();
    const correo = String(usuario.correo || "").toLowerCase();

    const rolesUsuario = obtenerRolesUsuarioAdmin(usuario);
    const estado = String(usuario.estado || "")
      .trim()
      .toUpperCase();

    const coincideBusqueda =
      !textoBusqueda ||
      nombre.includes(textoBusqueda) ||
      correo.includes(textoBusqueda);

    const coincideRol =
      !rolSeleccionado || rolesUsuario.includes(rolSeleccionado);

    const coincideEstado = !estadoSeleccionado || estado === estadoSeleccionado;

    return coincideBusqueda && coincideRol && coincideEstado;
  });

  renderizarUsuarios(usuariosFiltrados);
}

function estudianteSinAsignar(estudiante) {
  return matriculaInicial(estudiante) &&
    !String(estudiante.cursoNombre || "").trim();
}

function sincronizarFiltroCicloSinAsignar() {
  if (!filtroCicloLectivoEstudiante || !filtroCursoEstudiante) return;

  if (filtroCursoEstudiante.value === CURSO_SIN_ASIGNAR) {
    if (cicloFiltroAntesSinAsignar === null) {
      cicloFiltroAntesSinAsignar = filtroCicloLectivoEstudiante.value;
    }
    // La primera matrícula todavía no tiene por qué pertenecer a un ciclo.
    filtroCicloLectivoEstudiante.value = "";
    filtroCicloLectivoEstudiante.disabled = true;
  } else {
    filtroCicloLectivoEstudiante.disabled = false;
    if (cicloFiltroAntesSinAsignar !== null) {
      const disponibles = Array.from(filtroCicloLectivoEstudiante.options);
      filtroCicloLectivoEstudiante.value = disponibles.some(
        (opcion) => opcion.value === cicloFiltroAntesSinAsignar,
      ) ? cicloFiltroAntesSinAsignar : "";
      cicloFiltroAntesSinAsignar = null;
    }
  }
}

function aplicarFiltrosEstudiantes() {
  sincronizarFiltroCicloSinAsignar();
  const textoBusqueda = String(buscarEstudiante?.value || "")
    .trim()
    .toLowerCase();

  const cursoSeleccionado = String(filtroCursoEstudiante?.value || "").trim();
  const cicloSeleccionado = String(
    filtroCicloLectivoEstudiante?.value || "",
  ).trim();

  const estadoSeleccionado = String(filtroEstadoEstudiante?.value || "")
    .trim()
    .toUpperCase();

  const estudiantesFiltrados = estudiantesCargados.filter((estudiante) => {
    const nombre = String(estudiante.nombreCompleto || "").toLowerCase();

    const correo = String(estudiante.correo || "").toLowerCase();

    const cursoNombre = String(estudiante.cursoNombre || "").trim();

    const estado = String(estudiante.estado || "")
      .trim()
      .toUpperCase();

    const coincideBusqueda =
      !textoBusqueda ||
      nombre.includes(textoBusqueda) ||
      correo.includes(textoBusqueda);

    const coincideCurso = cursoSeleccionado === CURSO_SIN_ASIGNAR
      ? estudianteSinAsignar(estudiante)
      : !cursoSeleccionado || cursoNombre === cursoSeleccionado;

    const coincideCiclo =
      !cicloSeleccionado ||
      obtenerCicloLectivoDelEstudiante(estudiante) === Number(cicloSeleccionado);

    const coincideEstado = !estadoSeleccionado || estado === estadoSeleccionado;

    return coincideBusqueda && coincideCurso && coincideCiclo && coincideEstado;
  });

  renderizarEstudiantes(estudiantesFiltrados);
}

function normalizarTextoFiltro(texto) {
  return String(texto || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function cargarCiclosFiltroAsignaciones(vigente) {
  const anterior = Number(filtroCicloAsignacion.value);
  const ciclos = [...new Set([
    vigente,
    ...asignacionesCargadas.map(a => Number(a.cicloLectivo)),
  ])].filter(c => Number.isInteger(c) && c >= 2020 && c <= 2100)
    .sort((a, b) => b - a);

  filtroCicloAsignacion.replaceChildren(
    ...ciclos.map(c => new Option(String(c), String(c)))
  );

  filtroCicloAsignacion.value = String(
    ciclos.includes(anterior) ? anterior : vigente
  );
  filtroCicloAsignacion.disabled = false;
}

function asignacionesDelCiclo() {
  const ciclo = Number(filtroCicloAsignacion.value);
  return asignacionesCargadas.filter(
    a => Number(a.cicloLectivo) === ciclo
  );
}

function cargarCursosFiltroAsignaciones(asignaciones) {
  if (!filtroCursoAsignacion) return;

  const valorActual = String(filtroCursoAsignacion.value || "").trim();

  const cursos = Array.from(
    new Set(
      asignaciones
        .map((asignacion) => String(asignacion.cursoNombre || "").trim())
        .filter(Boolean),
    ),
  ).sort((a, b) =>
    a.localeCompare(b, "es", {
      numeric: true,
      sensitivity: "base",
    }),
  );

  filtroCursoAsignacion.innerHTML = `
    <option value="">Todos los cursos</option>
    ${cursos
      .map(
        (curso) => `
          <option value="${curso}">${curso}</option>
        `,
      )
      .join("")}
  `;

  if (valorActual && cursos.includes(valorActual)) {
    filtroCursoAsignacion.value = valorActual;
  }
}

function renderizarAsignaciones(asignaciones) {
  if (!cuerpoTablaAsignaciones) return;

  cuerpoTablaAsignaciones.innerHTML = "";

  if (!asignaciones.length) {
    const fila = document.createElement("tr");
    const celda = document.createElement("td");

    celda.colSpan = 8;
    celda.className = "tabla-vacia";
    celda.textContent = "No se encontraron asignaciones con esos filtros.";

    fila.appendChild(celda);
    cuerpoTablaAsignaciones.appendChild(fila);

    mostrarMensajeAsignaciones(
      "No se encontraron asignaciones con esos filtros.",
    );

    return;
  }

  asignaciones.forEach((asignacion) => {
    const fila = document.createElement("tr");

    fila.appendChild(crearCelda(asignacion.docenteNombre));
    fila.appendChild(crearCelda(asignacion.cursoNombre));
    fila.appendChild(crearCelda(asignacion.espacioNombre));
    fila.appendChild(crearCelda(asignacion.cicloLectivo));
    fila.appendChild(crearCelda(textoTipoEspacio(asignacion.espacioTipo)));
    fila.appendChild(crearCelda(asignacion.docenteCorreo));
    fila.appendChild(crearCeldaEstado(asignacion.estado));
    fila.appendChild(crearCeldaAccionesAsignacion(asignacion));

    cuerpoTablaAsignaciones.appendChild(fila);
  });

  mostrarMensajeAsignaciones(
    `${asignaciones.length} asignación(es) mostrada(s).`,
    "ok",
  );
}

function aplicarFiltrosAsignaciones() {
  const cursoSeleccionado = String(filtroCursoAsignacion?.value || "").trim();

  const textoDocente = normalizarTextoFiltro(buscarDocenteAsignacion?.value);

  const asignacionesFiltradas = asignacionesDelCiclo().filter((asignacion) => {
    const cursoNombre = String(asignacion.cursoNombre || "").trim();

    const docenteNombre = normalizarTextoFiltro(asignacion.docenteNombre);

    const docenteCorreo = normalizarTextoFiltro(asignacion.docenteCorreo);

    const coincideCurso =
      !cursoSeleccionado || cursoNombre === cursoSeleccionado;

    const coincideDocente =
      !textoDocente ||
      docenteNombre.includes(textoDocente) ||
      docenteCorreo.includes(textoDocente);

    return coincideCurso && coincideDocente;
  });

  renderizarAsignaciones(asignacionesFiltradas);
}

function mostrarMensajeCurso(texto, tipo = "") {
  if (!mensajeRegistroCurso) return;

  mensajeRegistroCurso.textContent = texto;
  mensajeRegistroCurso.className = `mensaje-formulario ${tipo}`.trim();
}

function abrirModalEditarCurso(curso) {
  cursoEnEdicion = curso;

  editarCursoId.value = curso.id;
  editarCursoAnio.value = curso.anio || "";
  editarCursoDivision.value = curso.division || "";
  editarCursoNombre.value = curso.nombre || `${curso.anio}º ${curso.division}`;

  editarCursoEstado.value = curso.estado || "ACTIVO";
  mensajeEditarCurso.textContent = "";

  modalEditarCurso.classList.add("mostrar");
  modalEditarCurso.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function cerrarModalEditarCurso() {
  cursoEnEdicion = null;

  formEditarCurso.reset();
  mensajeEditarCurso.textContent = "";

  modalEditarCurso.classList.remove("mostrar");
  modalEditarCurso.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function actualizarOpcionMovimientoIngreso() {
  if (!campoMovimientoIngreso || !asignarMovimientoIngreso) return;
  const tipo=!asignarCursoEstudianteCiclo.disabled
    ? tipoIngresoDisponible(estudianteEnAsignacion,Number(asignarCursoEstudianteAnio.value),Number(asignarCursoEstudianteCiclo.value),cicloVigenteAsignacion)
    : null;
  const disponible=Boolean(tipo);
  campoMovimientoIngreso.hidden=!disponible;
  campoMovimientoIngreso.style.display=disponible?"":"none";
  asignarMovimientoIngreso.disabled=!disponible;
  for (const opcion of asignarMovimientoIngreso.options) {
    if (!opcion.value) continue;
    opcion.disabled=opcion.value!==tipo;
    opcion.hidden=opcion.disabled;
  }
  if(!disponible || asignarMovimientoIngreso.value!==tipo) asignarMovimientoIngreso.value="";
}
asignarCursoEstudianteAnio.addEventListener("change",actualizarOpcionMovimientoIngreso);
asignarCursoEstudianteCiclo.addEventListener("change",actualizarOpcionMovimientoIngreso);

async function abrirModalAsignarCursoEstudiante(estudiante, lote = []) {
  if (guardandoAsignacionCurso) return;
  const tipoVinculo = String(estudiante.tipoVinculo || "")
    .trim()
    .toUpperCase();

  /* =====================================================
     CURSADA COMPLETA
  ===================================================== */

  if (tipoVinculo === "CURSADA_COMPLETA") {
    Swal.fire({
      title: "Asignación no disponible",

      text: "Este estudiante tiene Cursada Completa y no corresponde asignarle curso, división ni grupo de Taller.",

      icon: "info",

      confirmButtonText: "Aceptar",
    });

    return;
  }

  /* =====================================================
     ABRIR MODAL
  ===================================================== */

  estudianteEnAsignacion = estudiante;
  estudiantesEnAsignacionMasiva = lote.slice();
  if (tituloAsignarCursoEstudiante) tituloAsignarCursoEstudiante.textContent = lote.length
    ? "Asignar curso a seleccionados" : "Asignar curso al estudiante";
  cicloVigenteAsignacion = null;
  if (asignarMovimientoIngreso) asignarMovimientoIngreso.value="";

  asignarCursoEstudianteCorreo.value = estudiante.correo || "";

  subtituloAsignarCursoEstudiante.textContent = lote.length
    ? `${lote.length} estudiante(s) sin matrícula. Se les asignarán los mismos datos.`
    : `${
    estudiante.nombreCompleto || "Estudiante"
  } — ${estudiante.correo || ""}`;

  asignarCursoEstudianteAnio.value = estudiante.cursoAnio || "";
  asignarCursoEstudianteAnio.disabled = Boolean(estudiante.cursoId);

  asignarCursoEstudianteDivision.value = estudiante.cursoDivision || "";

  asignarCursoEstudianteGrupo.value = estudiante.grupoTaller || "";

  mensajeAsignarCursoEstudiante.textContent = "";
  asignarCursoEstudianteCiclo.disabled = true;
  actualizarOpcionMovimientoIngreso();
  asignarCursoEstudianteCiclo.replaceChildren(
    new Option("Cargando ciclos...", ""),
  );
  modalAsignarCursoEstudiante.classList.add("mostrar");
  modalAsignarCursoEstudiante.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

  try {
    const cicloVigente = await obtenerCicloVigente(db);
    if (estudianteEnAsignacion !== estudiante) return;
    cicloVigenteAsignacion=cicloVigente;
    const cicloGuardado = Number(estudiante.cicloLectivo);
    const ciclosDisponibles = new Set([
      cicloVigente,
      cicloVigente + 1,
      ...(Number.isInteger(cicloGuardado) &&
      cicloGuardado >= 2020 &&
      cicloGuardado <= 2100
        ? [cicloGuardado]
        : []),
    ]);

    if(estudiante.cursoId) {
      ciclosDisponibles.clear();
      const fijo=cicloMatricula(estudiante,cicloVigente);
      if(fijo!==null)ciclosDisponibles.add(fijo);
    }
    asignarCursoEstudianteCiclo.replaceChildren(
      ...Array.from(ciclosDisponibles)
        .sort((a, b) => a - b)
        .map((ciclo) => new Option(String(ciclo), String(ciclo))),
    );
    asignarCursoEstudianteCiclo.value = String(
      Number.isInteger(cicloGuardado) && ciclosDisponibles.has(cicloGuardado)
        ? cicloGuardado
        : cicloVigente,
    );
    if(estudiante.cursoId && !ciclosDisponibles.size) {
      mensajeAsignarCursoEstudiante.textContent="La matrícula tiene un ciclo inválido y requiere revisión.";
      return;
    }
    asignarCursoEstudianteCiclo.disabled = false;
    actualizarOpcionMovimientoIngreso();
  } catch (error) {
    if (estudianteEnAsignacion !== estudiante) return;
    console.error("No se pudieron cargar los ciclos lectivos:", error);
    mensajeAsignarCursoEstudiante.textContent =
      "No se pudo consultar el ciclo vigente. Cerrá y volvé a abrir la asignación.";
    mensajeAsignarCursoEstudiante.className = "mensaje-formulario error";
    asignarCursoEstudianteCiclo.replaceChildren(
      new Option("No disponible", ""),
    );
  }
}

function cerrarModalAsignarCursoEstudiante(forzar=false) {
  if (guardandoAsignacionCurso && forzar!==true) return;
  estudianteEnAsignacion = null;
  estudiantesEnAsignacionMasiva = [];
  cicloVigenteAsignacion = null;
  actualizarOpcionMovimientoIngreso();

  formAsignarCursoEstudiante.reset();
  mensajeAsignarCursoEstudiante.textContent = "";

  modalAsignarCursoEstudiante.classList.remove("mostrar");
  modalAsignarCursoEstudiante.setAttribute("aria-hidden", "true");

  document.body.style.overflow = "";
}

btnCerrarAsignacionCursoEstudiante.addEventListener(
  "click",
  cerrarModalAsignarCursoEstudiante,
);

btnCancelarAsignacionCursoEstudiante.addEventListener(
  "click",
  cerrarModalAsignarCursoEstudiante,
);

modalAsignarCursoEstudiante.addEventListener("click", (event) => {
  if (event.target === modalAsignarCursoEstudiante) {
    cerrarModalAsignarCursoEstudiante();
  }
});

formAsignarCursoEstudiante.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!estudianteEnAsignacion || guardandoAsignacionCurso) {
    return;
  }
  const estudiante=estudianteEnAsignacion;
  const lote = estudiantesEnAsignacionMasiva.slice();

  const anio = Number(asignarCursoEstudianteAnio.value);
  const division = String(asignarCursoEstudianteDivision.value || "")
    .trim()
    .toUpperCase();

  const grupoTaller = String(asignarCursoEstudianteGrupo.value || "")
    .trim()
    .toUpperCase();
  const cicloLectivoAsignacion = Number(asignarCursoEstudianteCiclo.value);
  const tipoIngreso = asignarMovimientoIngreso?.value || "";
  const marcarIngreso = Boolean(tipoIngreso);

  if (marcarIngreso && tipoIngresoDisponible(estudiante,anio,cicloLectivoAsignacion,cicloVigenteAsignacion)!==tipoIngreso) {
    mensajeAsignarCursoEstudiante.textContent="Elegí el movimiento de primera matrícula correspondiente al año: INGRESANTE en 1°; DE OTRA ESCUELA de 2° a 6°.";
    mensajeAsignarCursoEstudiante.className="mensaje-formulario error";
    return;
  }

  if (!anio || !division) {
    mensajeAsignarCursoEstudiante.textContent = "Completá año y división.";
    mensajeAsignarCursoEstudiante.className = "mensaje-formulario error";
    return;
  }

  if (grupoTaller && !["G1", "G2"].includes(grupoTaller)) {
    mensajeAsignarCursoEstudiante.textContent =
      "El grupo de Taller debe ser G1 o G2.";
    mensajeAsignarCursoEstudiante.className = "mensaje-formulario error";
    return;
  }

  if (
    !Number.isInteger(cicloLectivoAsignacion) ||
    cicloLectivoAsignacion < 2020 ||
    cicloLectivoAsignacion > 2100
  ) {
    mensajeAsignarCursoEstudiante.textContent =
      "Seleccioná un ciclo lectivo válido.";
    mensajeAsignarCursoEstudiante.className = "mensaje-formulario error";
    return;
  }

  guardandoAsignacionCurso=true;
  const btnGuardarAsignacion=formAsignarCursoEstudiante.querySelector('button[type="submit"]');
  if (btnGuardarAsignacion) btnGuardarAsignacion.disabled=true;
  try {
    mensajeAsignarCursoEstudiante.textContent = "Verificando curso...";
    mensajeAsignarCursoEstudiante.className = "mensaje-formulario";

    const consultaCursos = await getDocs(collection(db, "cursos"));

    const curso = consultaCursos.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .find(
        (item) =>
          Number(item.anio) === anio &&
          String(item.division || "")
            .trim()
            .toUpperCase() === division &&
          String(item.estado || "ACTIVO")
            .trim()
            .toUpperCase() === "ACTIVO",
      );

    if (!curso) {
      mensajeAsignarCursoEstudiante.textContent = `No existe un curso activo para ${anio}º ${division}.`;
      mensajeAsignarCursoEstudiante.className = "mensaje-formulario error";
      return;
    }

    if (lote.length) {
      await guardarAsignacionInicialMasiva({lote, curso, anio, division, grupoTaller, cicloLectivoAsignacion, tipoIngreso});
      return;
    }

    let avisoSincronizacionCalificaciones = "";
    if (estudiante.cursoId) {
      const resultado = await cambiarSeccionEstudiante({
        db, estudiante, curso, anio, division, grupoTaller,
        cicloDestino:cicloLectivoAsignacion,cicloEsperado:cicloVigenteAsignacion,actor:normalizarCorreo(usuarioSoporte.email),
        sdk:{doc,runTransaction,serverTimestamp}
      });
      if(resultado.trasladado) avisoSincronizacionCalificaciones="<p>Calificaciones trasladadas; asistencias históricas conservadas.</p>";
      else if(resultado.actualizado) avisoSincronizacionCalificaciones="<p>Cambio de sección/grupo registrado. Se conserva el movimiento de ingreso al ciclo.</p>";
    } else {
      if (marcarIngreso) {
        await asignarIngresante({db,estudianteId:estudiante.correo,cursoId:curso.id,division,grupoTaller,anio,tipo:tipoIngreso,
          cicloDestino:cicloLectivoAsignacion,cicloEsperado:cicloVigenteAsignacion,sdk:{doc,runTransaction,serverTimestamp}});
      } else {
        await asignarMatriculaInicial({db,estudianteId:estudiante.correo,cursoId:curso.id,division,grupoTaller,anio,
          cicloDestino:cicloLectivoAsignacion,cicloEsperado:cicloVigenteAsignacion,sdk:{doc,runTransaction,serverTimestamp}});
      }

      try {
        const sincronizacion = cicloLectivoAsignacion !== cicloVigenteAsignacion
          ? {actualizado:false}
          : await sincronizarAlumnosRegistroCalificacionesCursoActual(curso.id,cicloLectivoAsignacion);

        if (sincronizacion.motivo==="TRANSICION") avisoSincronizacionCalificaciones="<p>Se conservó la nómina de calificaciones del ciclo de origen durante la transición.</p>";
        if (sincronizacion.actualizado) {
          avisoSincronizacionCalificaciones =
            "<p>El Registro de Calificaciones de Taller también quedó actualizado.</p>";
        }
      } catch (errorSincronizacion) {
        console.warn(
          "El curso/grupo se guardó, pero no se pudo sincronizar el Registro de Calificaciones:",
          errorSincronizacion,
        );

        avisoSincronizacionCalificaciones = `
          <p style="color:#9b2c2c">
            El curso/grupo se guardó, pero no se pudo actualizar automáticamente
            el Registro de Calificaciones. Podés sincronizarlo desde
            Calificaciones de Taller → Inicializar / actualizar.
          </p>
        `;
      }

    }

    const nombreEstudiante = estudiante.nombreCompleto;

    cerrarModalAsignarCursoEstudiante(true);

    await Swal.fire({
      title: "Curso asignado",
      html: `
    <p><strong>${nombreEstudiante}</strong></p>
    <p>${curso.nombre || `${anio}º ${division}`} · ${grupoTaller || "Exceptuado de Taller"} · Ciclo ${cicloLectivoAsignacion}${marcarIngreso ? (tipoIngreso==="DE_OTRA_ESCUELA"?" · DE OTRA ESCUELA":" · INGRESANTE") : ""}</p>
    ${avisoSincronizacionCalificaciones}
  `,
      icon: "success",
      confirmButtonText: "Aceptar",
    });

    await cargarEstudiantes();
  } catch (error) {
    console.error("Error al asignar curso al estudiante:", error);

    mensajeAsignarCursoEstudiante.textContent =
      error instanceof Error && !error.code && error.message
        ? error.message
        : "No se pudo guardar la asignación. Revisá conexión o permisos.";
    mensajeAsignarCursoEstudiante.className = "mensaje-formulario error";
  } finally {
    guardandoAsignacionCurso=false;
    if(btnGuardarAsignacion) btnGuardarAsignacion.disabled=false;
    actualizarSeleccionAltas();
  }
});

// Primera asignación por alumno, sin modificar matrículas existentes.
// Las transacciones conservan las validaciones y la auditoría ya publicadas.
async function guardarAsignacionInicialMasiva({lote, curso, anio, division, grupoTaller, cicloLectivoAsignacion, tipoIngreso}) {
  const cicloEsperado = cicloVigenteAsignacion;
  const resultadoConfirmacion = await Swal.fire({
    title: "Confirmar asignación inicial",
    text: `${lote.length} estudiante(s) → ${curso.nombre || anio + "° " + division} · Ciclo ${cicloLectivoAsignacion} · ${grupoTaller || "Exceptuado de Taller"} · ${tipoIngreso.replaceAll("_", " ") || "Sin registrar movimiento de ingreso"}. Solo se modificarán altas sin matrícula.`,
    icon: "question", showCancelButton: true, confirmButtonText: "Asignar", cancelButtonText: "Cancelar",
    customClass: {container: "confirmacion-asignacion-inicial-masiva"},
    focusCancel: true,
  });
  if (!resultadoConfirmacion.isConfirmed) {
    mensajeAsignarCursoEstudiante.textContent = "";
    return;
  }
  let procesados = 0, exitos = 0, indice = 0;
  const errores = [];
  const campo = mensajeAsignarCursoEstudiante;
  campo.className = "mensaje-formulario";
  campo.textContent = `Asignando 0 de ${lote.length}...`;
  // Concurrencia acotada: no se duplica una selección ni se reintenta el lote.
  await Promise.all(Array.from({length: Math.min(3, lote.length)}, async () => {
    while (indice < lote.length) {
      const e = lote[indice++];
      try {
        if (!esAltaSinMatricula(e) || e.id !== e.correo) throw new Error("El perfil requiere revisión.");
        await asignarMatriculaInicial({db, estudianteId:e.correo, cursoId:curso.id, anio, division, grupoTaller,
          cicloDestino:cicloLectivoAsignacion, cicloEsperado, tipo:tipoIngreso || null, soloSinDatosAcademicos:true,
          sdk:{doc,runTransaction,serverTimestamp}});
        exitos++;
      } catch (error) {
        errores.push({estudiante:e, detalle: error instanceof Error && !error.code ? error.message : "No confirmado. Revisá la conexión o los permisos."});
      } finally {
        campo.textContent = `Procesados ${++procesados} de ${lote.length}...`;
      }
    }
  }));
  let aviso = "";
  if (exitos && cicloLectivoAsignacion === cicloEsperado) {
    try {
      const resultado = await sincronizarAlumnosRegistroCalificacionesCursoActual(curso.id,cicloLectivoAsignacion);
      if (resultado.actualizado) aviso = "Se actualizó la nómina de Calificaciones de Taller.";
      else if (resultado.motivo === "TRANSICION") aviso = "Se conservó la nómina de calificaciones del ciclo de origen.";
    } catch {
      aviso = "Las matrículas confirmadas se guardaron. Revisá la sincronización de Calificaciones de Taller desde su módulo.";
    }
  }
  cerrarModalAsignarCursoEstudiante(true);
  const contenido = document.createElement("div");
  const resumen = document.createElement("p");
  resumen.textContent = `${exitos} asignación(es) confirmada(s), ${errores.length} no confirmada(s).`;
  contenido.appendChild(resumen);
  if (aviso) {
    const nota = document.createElement("p"); nota.textContent = aviso; contenido.appendChild(nota);
  }
  if (errores.length) {
    const lista = document.createElement("ul"); lista.className = "lista-reversion-masiva";
    for (const error of errores) {
      const item = document.createElement("li");
      item.textContent = `${error.estudiante.nombreCompleto || error.estudiante.correo}: ${error.detalle}`;
      lista.appendChild(item);
    }
    contenido.appendChild(lista);
  }
  await Swal.fire({title: errores.length ? "Resultado de la asignación" : "Cursos asignados",
    html:contenido, icon: errores.length ? "warning" : "success", confirmButtonText:"Aceptar"});
  await cargarEstudiantes();
}

async function cambiarEstadoCurso(curso) {
  const estaActivo = curso.estado !== "INACTIVO";

  const nuevoEstado = estaActivo ? "INACTIVO" : "ACTIVO";

  const accion = estaActivo ? "desactivar" : "activar";

  const confirmacion = await Swal.fire({
    title: `¿${estaActivo ? "Desactivar" : "Activar"} curso?`,
    text: estaActivo
      ? `El curso ${curso.nombre} dejará de estar disponible para nuevas asignaciones.`
      : `El curso ${curso.nombre} volverá a estar disponible.`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: `Sí, ${accion}`,
    cancelButtonText: "Cancelar",
    confirmButtonColor: estaActivo ? "#dc3545" : "#198754",
  });

  if (!confirmacion.isConfirmed) return;

  try {
    await updateDoc(doc(db, "cursos", curso.id), {
      estado: nuevoEstado,
      actualizadoEn: serverTimestamp(),
    });

    await Swal.fire({
      title: "Cambio realizado",
      text: `El curso fue ${estaActivo ? "desactivado" : "activado"} correctamente.`,
      icon: "success",
      confirmButtonText: "Aceptar",
    });

    await cargarCursos();
  } catch (error) {
    console.error("Error al cambiar el estado del curso:", error);

    await Swal.fire({
      title: "No se pudo realizar el cambio",
      text: "Revisá la conexión o los permisos de Firebase.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });
  }
}

btnCerrarEdicionCurso.addEventListener("click", cerrarModalEditarCurso);

btnCancelarEdicionCurso.addEventListener("click", cerrarModalEditarCurso);

modalEditarCurso.addEventListener("click", function (event) {
  if (event.target === modalEditarCurso) {
    cerrarModalEditarCurso();
  }
});

function mostrarMensajeListadoCursos(texto, tipo = "") {
  if (!mensajeCursos) return;

  mensajeCursos.textContent = texto;
  mensajeCursos.className = `mensaje-formulario ${tipo}`.trim();
}

function actualizarNombreCurso() {
  if (!cursoAnio || !cursoDivision || !cursoNombre) return;

  const anio = String(cursoAnio.value || "").trim();
  const division = String(cursoDivision.value || "")
    .trim()
    .toUpperCase();

  cursoDivision.value = division;

  cursoNombre.value = anio && division ? `${anio}º ${division}` : "";
}

function crearCeldaCurso(texto) {
  const celda = document.createElement("td");
  celda.textContent = texto || "-";
  return celda;
}

function crearCeldaEstadoCurso(estado) {
  const celda = document.createElement("td");
  const etiqueta = document.createElement("span");

  const valor = String(estado || "")
    .trim()
    .toUpperCase();

  etiqueta.className =
    valor === "ACTIVO" ? "estado estado-activo" : "estado estado-inactivo";

  etiqueta.textContent = valor || "SIN ESTADO";

  celda.appendChild(etiqueta);

  return celda;
}

async function cargarCursos() {
  if (!usuarioSoporte) {
    mostrarMensajeListadoCursos("Esperando validación de sesión...", "error");
    return;
  }

  if (!cuerpoTablaCursos) return;

  mostrarMensajeListadoCursos("Cargando cursos...");
  cuerpoTablaCursos.innerHTML = "";

  try {
    const consulta = await getDocs(collection(db, "cursos"));

    const cursos = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .sort((a, b) => {
        const anioA = Number(a.anio || 0);
        const anioB = Number(b.anio || 0);

        if (anioA !== anioB) {
          return anioA - anioB;
        }

        return String(a.division || "").localeCompare(
          String(b.division || ""),
          "es",
        );
      });

    if (!cursos.length) {
      mostrarMensajeListadoCursos("Todavía no hay cursos registrados.");
      return;
    }

    cursos.forEach((curso) => {
      const fila = document.createElement("tr");

      fila.appendChild(crearCeldaCurso(curso.nombre));
      fila.appendChild(crearCeldaCurso(curso.anio));
      fila.appendChild(crearCeldaCurso(curso.division));
      fila.appendChild(crearCeldaEstadoCurso(curso.estado));

      const celdaAcciones = document.createElement("td");
      celdaAcciones.className = "celda-acciones";

      const contenedorAcciones = document.createElement("div");
      contenedorAcciones.className = "acciones-tabla";

      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn-tabla btn-editar";
      btnEditar.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Editar';

      btnEditar.addEventListener("click", () => {
        abrirModalEditarCurso(curso);
      });

      const estaActivo = curso.estado !== "INACTIVO";

      const btnEstado = document.createElement("button");
      btnEstado.type = "button";
      btnEstado.className = estaActivo
        ? "btn-tabla btn-desactivar"
        : "btn-tabla btn-activar";

      btnEstado.innerHTML = estaActivo
        ? '<i class="fa-solid fa-ban"></i> Desactivar'
        : '<i class="fa-solid fa-circle-check"></i> Activar';

      btnEstado.addEventListener("click", () => {
        cambiarEstadoCurso(curso);
      });

      contenedorAcciones.appendChild(btnEditar);
      contenedorAcciones.appendChild(btnEstado);
      celdaAcciones.appendChild(contenedorAcciones);

      fila.appendChild(celdaAcciones);

      cuerpoTablaCursos.appendChild(fila);
    });

    mostrarMensajeListadoCursos(`${cursos.length} curso(s) cargado(s).`, "ok");
  } catch (error) {
    console.error("Error al cargar cursos:", error);

    mostrarMensajeListadoCursos(
      "No se pudieron cargar los cursos. Revisá permisos o conexión.",
      "error",
    );
  }
}

async function registrarCurso(event) {
  event.preventDefault();

  if (!usuarioSoporte) {
    mostrarMensajeCurso("Esperando validación de sesión.", "error");
    return;
  }

  const anio = Number(cursoAnio?.value || 0);
  const division = String(cursoDivision?.value || "")
    .trim()
    .toUpperCase();
  const nombre = `${anio}º ${division}`;
  const estado = String(cursoEstado?.value || "ACTIVO")
    .trim()
    .toUpperCase();

  if (!anio || !division) {
    mostrarMensajeCurso("Completá año y división antes de registrar.", "error");
    return;
  }

  if (anio < 1 || anio > 7) {
    mostrarMensajeCurso("El año debe estar entre 1 y 7.", "error");
    return;
  }

  btnRegistrarCurso.disabled = true;
  mostrarMensajeCurso("Verificando curso...");

  try {
    const consulta = await getDocs(collection(db, "cursos"));

    const existe = consulta.docs.some((documento) => {
      const datos = documento.data();

      return (
        Number(datos.anio) === anio &&
        String(datos.division || "")
          .trim()
          .toUpperCase() === division
      );
    });

    if (existe) {
      mostrarMensajeCurso(`El curso ${nombre} ya está registrado.`, "error");
      return;
    }

    await addDoc(collection(db, "cursos"), {
      anio,
      division,
      nombre,
      estado,
      fechaAlta: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
      creadoPor: normalizarCorreo(usuarioSoporte.email),
    });

    formRegistroCurso.reset();
    actualizarNombreCurso();

    mostrarMensajeCurso(`Curso ${nombre} registrado correctamente.`, "ok");

    await cargarCursos();
  } catch (error) {
    console.error("Error al registrar curso:", error);

    mostrarMensajeCurso(
      "No se pudo registrar el curso. Revisá permisos o conexión.",
      "error",
    );
  } finally {
    btnRegistrarCurso.disabled = false;
  }
}

const PLAN_ESTUDIOS_INICIAL = [
  // PRIMER AÑO
  { anio: 1, nombre: "Biología", tipo: "AULA" },
  { anio: 1, nombre: "Dibujo Técnico", tipo: "AULA" },
  { anio: 1, nombre: "Educación Artística: Música", tipo: "AULA" },
  { anio: 1, nombre: "Educación Física", tipo: "EDUCACION_FISICA" },
  { anio: 1, nombre: "Educación Tecnológica", tipo: "AULA" },
  { anio: 1, nombre: "Formación Ética y Ciudadana", tipo: "AULA" },
  { anio: 1, nombre: "Geografía", tipo: "AULA" },
  { anio: 1, nombre: "Lengua Extranjera: Inglés", tipo: "AULA" },
  { anio: 1, nombre: "Lengua y Literatura", tipo: "AULA" },
  { anio: 1, nombre: "Matemática", tipo: "AULA" },
  { anio: 1, nombre: "Ruedas de Convivencia", tipo: "AULA" },
  { anio: 1, nombre: "Taller Electricidad", tipo: "TALLER" },
  { anio: 1, nombre: "Taller Informática", tipo: "TALLER" },
  {
    anio: 1,
    nombre: "Taller Organización de la Empresa",
    tipo: "TALLER",
  },

  // SEGUNDO AÑO
  {
    anio: 2,
    nombre: "Educación Artística: Artes Visuales",
    tipo: "AULA",
  },
  { anio: 2, nombre: "Dibujo Técnico", tipo: "AULA" },
  { anio: 2, nombre: "Educación Física", tipo: "EDUCACION_FISICA" },
  { anio: 2, nombre: "Educación Tecnológica", tipo: "AULA" },
  { anio: 2, nombre: "Físico-Química", tipo: "AULA" },
  { anio: 2, nombre: "Formación Ética y Ciudadana", tipo: "AULA" },
  { anio: 2, nombre: "Historia", tipo: "AULA" },
  { anio: 2, nombre: "Lengua Extranjera: Inglés", tipo: "AULA" },
  { anio: 2, nombre: "Lengua y Literatura", tipo: "AULA" },
  { anio: 2, nombre: "Matemática", tipo: "AULA" },
  { anio: 2, nombre: "Ruedas de Convivencia", tipo: "AULA" },
  { anio: 2, nombre: "Taller Electrónica", tipo: "TALLER" },
  { anio: 2, nombre: "Taller Informática", tipo: "TALLER" },
  {
    anio: 2,
    nombre: "Taller Documentos Comerciales",
    tipo: "TALLER",
  },

  // TERCER AÑO
  { anio: 3, nombre: "Educación Física", tipo: "EDUCACION_FISICA" },
  { anio: 3, nombre: "Física", tipo: "AULA" },
  { anio: 3, nombre: "Formación Ética y Ciudadana", tipo: "AULA" },
  { anio: 3, nombre: "Hardware I", tipo: "AULA" },
  { anio: 3, nombre: "Historia", tipo: "AULA" },
  { anio: 3, nombre: "Lengua Extranjera: Inglés", tipo: "AULA" },
  { anio: 3, nombre: "Lengua y Literatura", tipo: "AULA" },
  { anio: 3, nombre: "Matemática", tipo: "AULA" },
  { anio: 3, nombre: "Materiales y Procesos", tipo: "AULA" },
  { anio: 3, nombre: "Software I", tipo: "AULA" },
  { anio: 3, nombre: "T.I.C.", tipo: "AULA" },
  { anio: 3, nombre: "Taller", tipo: "TALLER" },

  // CUARTO AÑO
  { anio: 4, nombre: "Automatización y Control", tipo: "AULA" },
  { anio: 4, nombre: "Economía", tipo: "AULA" },
  { anio: 4, nombre: "Educación Física", tipo: "EDUCACION_FISICA" },
  { anio: 4, nombre: "Formación Ética y Ciudadana", tipo: "AULA" },
  { anio: 4, nombre: "Fundamentos de Gestión", tipo: "AULA" },
  { anio: 4, nombre: "Geografía", tipo: "AULA" },
  { anio: 4, nombre: "Hardware II", tipo: "AULA" },
  { anio: 4, nombre: "Lengua Extranjera: Inglés", tipo: "AULA" },
  { anio: 4, nombre: "Lengua y Literatura", tipo: "AULA" },
  { anio: 4, nombre: "Matemática", tipo: "AULA" },
  { anio: 4, nombre: "Software II", tipo: "AULA" },
  { anio: 4, nombre: "Taller", tipo: "TALLER" },

  // QUINTO AÑO
  { anio: 5, nombre: "Educación Física", tipo: "EDUCACION_FISICA" },
  { anio: 5, nombre: "Formación Ética y Ciudadana", tipo: "AULA" },
  { anio: 5, nombre: "Hardware III", tipo: "AULA" },
  { anio: 5, nombre: "Inglés Técnico", tipo: "AULA" },
  { anio: 5, nombre: "Lengua y Literatura", tipo: "AULA" },
  {
    anio: 5,
    nombre: "Marco Jurídico de los Procesos Productivos",
    tipo: "AULA",
  },
  { anio: 5, nombre: "Matemática", tipo: "AULA" },
  { anio: 5, nombre: "Organización y Gestión", tipo: "AULA" },
  { anio: 5, nombre: "Procesos Productivos", tipo: "AULA" },
  { anio: 5, nombre: "Programación I", tipo: "AULA" },
  { anio: 5, nombre: "Software III", tipo: "AULA" },
  { anio: 5, nombre: "Taller", tipo: "TALLER" },

  // SEXTO AÑO
  { anio: 6, nombre: "Formación Ética Profesional", tipo: "AULA" },
  { anio: 6, nombre: "Hardware IV", tipo: "AULA" },
  { anio: 6, nombre: "Inglés Técnico", tipo: "AULA" },
  { anio: 6, nombre: "Lengua y Literatura", tipo: "AULA" },
  { anio: 6, nombre: "Matemática Aplicada", tipo: "AULA" },
  { anio: 6, nombre: "Organización y Gestión Comercial", tipo: "AULA" },
  { anio: 6, nombre: "Prácticas Profesionalizantes", tipo: "AULA" },
  { anio: 6, nombre: "Programación II", tipo: "AULA" },
  { anio: 6, nombre: "Proyecto Tecnológico", tipo: "AULA" },
  { anio: 6, nombre: "Redes", tipo: "AULA" },
  { anio: 6, nombre: "Software IV", tipo: "AULA" },
];

function mostrarMensajeImportacionPlan(texto, tipo = "") {
  if (!mensajeImportacionPlan) return;

  mensajeImportacionPlan.textContent = texto;
  mensajeImportacionPlan.className = `mensaje-formulario ${tipo}`.trim();
}

function mostrarMensajeEspaciosCurriculares(texto, tipo = "") {
  if (!mensajeEspaciosCurriculares) return;

  mensajeEspaciosCurriculares.textContent = texto;
  mensajeEspaciosCurriculares.className = `mensaje-formulario ${tipo}`.trim();
}

function crearIdEspacioCurricular(anio, nombre) {
  // Inglés Técnico de 5° conserva su identidad histórica (asignaciones,
  // horarios, mesas y documentos ya existentes). No crear otro espacio.
  if (Number(anio) === 5 && String(nombre).trim() === "Inglés Técnico") {
    return "5-lengua-extranjera-ingles";
  }
  const textoLimpio = String(nombre)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${anio}-${textoLimpio}`;
}

function textoTipoEspacio(tipo) {
  const tipos = {
    AULA: "Aula",
    TALLER: "Taller",
    EDUCACION_FISICA: "Educación Física",
  };

  return tipos[tipo] || tipo || "-";
}

async function importarPlanEstudios() {
  if (!usuarioSoporte) {
    mostrarMensajeImportacionPlan("Esperando validación de sesión.", "error");
    return;
  }

  const resultado = await Swal.fire({
    icon: "question",
    title: "¿Importar Plan de Estudios?",
    text: "Se cargarán los espacios curriculares de 1º a 6º año.",
    showCancelButton: true,
    confirmButtonText: "Sí, importar",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
    focusCancel: true,
  });

  if (!resultado.isConfirmed) return;

  btnImportarPlanEstudios.disabled = true;
  mostrarMensajeImportacionPlan("Importando Plan de Estudios...");

  try {
    const lote = writeBatch(db);
    const correoSoporte = normalizarCorreo(usuarioSoporte.email);

    PLAN_ESTUDIOS_INICIAL.forEach((espacio) => {
      const espacioId = crearIdEspacioCurricular(espacio.anio, espacio.nombre);

      const referencia = doc(db, "espacios_curriculares", espacioId);

      lote.set(
        referencia,
        {
          anio: espacio.anio,
          nombre: espacio.nombre,
          tipo: espacio.tipo,
          estado: "ACTIVO",
          actualizadoEn: serverTimestamp(),
          actualizadoPor: correoSoporte,
        },
        { merge: true },
      );
    });

    await lote.commit();

    mostrarMensajeImportacionPlan(
      `Plan importado correctamente: ${PLAN_ESTUDIOS_INICIAL.length} espacios curriculares.`,
      "ok",
    );

    await Swal.fire({
      icon: "success",
      title: "Plan importado",
      text: `Se registraron ${PLAN_ESTUDIOS_INICIAL.length} espacios curriculares.`,
      confirmButtonText: "Entendido",
    });

    await cargarEspaciosCurriculares();
  } catch (error) {
    console.error("Error al importar el Plan de Estudios:", error);

    mostrarMensajeImportacionPlan(
      "No se pudo importar el Plan de Estudios.",
      "error",
    );
  } finally {
    btnImportarPlanEstudios.disabled = false;
  }
}

async function cargarEspaciosCurriculares() {
  if (!usuarioSoporte) {
    mostrarMensajeEspaciosCurriculares(
      "Esperando validación de sesión...",
      "error",
    );
    return;
  }

  if (!cuerpoTablaEspaciosCurriculares) return;

  mostrarMensajeEspaciosCurriculares("Cargando espacios...");
  cuerpoTablaEspaciosCurriculares.innerHTML = "";

  try {
    const consulta = await getDocs(collection(db, "espacios_curriculares"));

    const espacios = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .sort((a, b) => {
        const diferenciaAnio = Number(a.anio) - Number(b.anio);

        if (diferenciaAnio !== 0) {
          return diferenciaAnio;
        }

        return String(a.nombre || "").localeCompare(
          String(b.nombre || ""),
          "es",
        );
      });

    if (!espacios.length) {
      mostrarMensajeEspaciosCurriculares(
        "Todavía no hay espacios curriculares registrados.",
      );
      return;
    }

    espacios.forEach((espacio) => {
      const fila = document.createElement("tr");

      fila.appendChild(crearCelda(espacio.anio));
      fila.appendChild(crearCelda(espacio.nombre));
      fila.appendChild(crearCelda(textoTipoEspacio(espacio.tipo)));
      fila.appendChild(crearCeldaEstado(espacio.estado));

      cuerpoTablaEspaciosCurriculares.appendChild(fila);
    });

    mostrarMensajeEspaciosCurriculares(
      `${espacios.length} espacio(s) cargado(s).`,
      "ok",
    );
  } catch (error) {
    console.error("Error al cargar espacios curriculares:", error);

    mostrarMensajeEspaciosCurriculares(
      "No se pudieron cargar los espacios curriculares.",
      "error",
    );
  }
}

// =========================
// MESAS DE EXAMEN - ADMIN
// Opciones de formulario
// =========================

function mostrarMensajeMesaExamenAdmin(texto, tipo = "") {
  if (!mensajeMesaExamenAdmin) return;

  mensajeMesaExamenAdmin.textContent = texto || "";
  mensajeMesaExamenAdmin.className = `mensaje-formulario ${tipo}`.trim();
}

function mostrarMensajeListadoMesasExamenAdmin(texto, tipo = "") {
  if (!mensajeListadoMesasExamenAdmin) return;

  mensajeListadoMesasExamenAdmin.textContent = texto || "";
  mensajeListadoMesasExamenAdmin.className =
    `mensaje-formulario ${tipo}`.trim();
}

function ordenarCursosMesasAdmin(cursos) {
  return cursos.sort((a, b) => {
    const anioA = Number(a.anio || 0);
    const anioB = Number(b.anio || 0);

    if (anioA !== anioB) return anioA - anioB;

    return String(a.division || "").localeCompare(
      String(b.division || ""),
      "es",
      {
        numeric: true,
        sensitivity: "base",
      },
    );
  });
}

function ordenarEspaciosMesasAdmin(espacios) {
  return espacios.sort((a, b) => {
    const anioA = Number(a.anio || 0);
    const anioB = Number(b.anio || 0);

    if (anioA !== anioB) return anioA - anioB;

    return String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", {
      numeric: true,
      sensitivity: "base",
    });
  });
}

async function cargarCursosMesasExamenAdmin() {
  if (!mesaExamenAdminCursos) return;

  mesaExamenAdminCursos.innerHTML = "Cargando cursos...";

  try {
    const consulta = await getDocs(collection(db, "cursos"));

    cursosMesasExamenAdmin = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .filter((curso) => {
        const estado = String(curso.estado || "ACTIVO")
          .trim()
          .toUpperCase();

        return estado === "ACTIVO";
      });

    ordenarCursosMesasAdmin(cursosMesasExamenAdmin);

    if (!cursosMesasExamenAdmin.length) {
      mesaExamenAdminCursos.innerHTML = "No hay cursos activos cargados.";
      return;
    }

    const cursosAgrupados = cursosMesasExamenAdmin.reduce((grupos, curso) => {
      const anio = Number(curso.anio || 0);

      if (!grupos[anio]) {
        grupos[anio] = [];
      }

      grupos[anio].push(curso);

      return grupos;
    }, {});

    mesaExamenAdminCursos.innerHTML = [1, 2, 3, 4, 5, 6]
      .map((anio) => {
        const cursosDelAnio = (cursosAgrupados[anio] || []).sort((a, b) =>
          String(a.division || "").localeCompare(
            String(b.division || ""),
            "es",
            {
              numeric: true,
              sensitivity: "base",
            },
          ),
        );

        if (!cursosDelAnio.length) {
          return "";
        }

        return `
      <div class="columna-cursos-mesa-admin">
        <div class="titulo-anio-mesa-admin">
          ${anio}°
        </div>

        <div class="checks-anio-mesa-admin">
          ${cursosDelAnio
            .map((curso) => {
              const division = String(curso.division || "").trim();

              return `
                <label class="item-curso-mesa-admin">
                  <input
                    type="checkbox"
                    value="${curso.id}"
                    data-nombre="${curso.nombre || ""}"
                    data-anio="${curso.anio || ""}"
                    data-division="${curso.division || ""}"
                  />
                  <span>${division}</span>
                </label>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
      })
      .join("");

    cargarFiltroCursosMesasAdmin();
  } catch (error) {
    console.error("Error al cargar cursos para Mesas de Examen:", error);

    mesaExamenAdminCursos.innerHTML = "No se pudieron cargar los cursos.";

    mostrarMensajeMesaExamenAdmin(
      "No se pudieron cargar los cursos para mesas.",
      "error",
    );
  }
}

async function cargarEspaciosMesasExamenAdmin() {
  if (!mesaExamenAdminEspacio) return;

  mesaExamenAdminEspacio.innerHTML = `
    <option value="">Cargando espacios curriculares...</option>
  `;

  try {
    const consulta = await getDocs(collection(db, "espacios_curriculares"));

    const espaciosReales = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .filter((espacio) => {
        const estado = String(espacio.estado || "ACTIVO")
          .trim()
          .toUpperCase();

        return estado === "ACTIVO";
      });

    const talleresPrimerAnio = [
      "Taller Electricidad",
      "Taller Informática",
      "Taller Organización de la Empresa",
    ];

    const talleresSegundoAnio = [
      "Taller Electrónica",
      "Taller Informática",
      "Taller Documentos Comerciales",
    ];

    espaciosMesasExamenAdmin = espaciosReales.filter((espacio) => {
      const anio = Number(espacio.anio || 0);
      const nombre = String(espacio.nombre || "").trim();

      if (anio === 1 && talleresPrimerAnio.includes(nombre)) {
        return false;
      }

      if (anio === 2 && talleresSegundoAnio.includes(nombre)) {
        return false;
      }

      return true;
    });

    // Taller unificado para mesas de examen de 1º año
    espaciosMesasExamenAdmin.push({
      id: "TALLER_EXAMEN_1",
      nombre: "Taller",
      anio: 1,
      tipo: "TALLER_EXAMEN",
    });

    // Taller unificado para mesas de examen de 2º año
    espaciosMesasExamenAdmin.push({
      id: "TALLER_EXAMEN_2",
      nombre: "Taller",
      anio: 2,
      tipo: "TALLER_EXAMEN",
    });

    ordenarEspaciosMesasAdmin(espaciosMesasExamenAdmin);

    if (!espaciosMesasExamenAdmin.length) {
      mesaExamenAdminEspacio.innerHTML = `
        <option value="">No hay espacios activos cargados</option>
      `;
      return;
    }

    mesaExamenAdminEspacio.innerHTML = `
      <option value="">Seleccionar espacio curricular</option>
      ${espaciosMesasExamenAdmin
        .map(
          (espacio) => `
            <option
              value="${espacio.id}"
              data-nombre="${espacio.nombre || ""}"
              data-anio="${espacio.anio || ""}"
              data-tipo="${espacio.tipo || ""}"
            >
              ${espacio.anio || "-"}º · ${espacio.nombre || "Sin nombre"}
            </option>
          `,
        )
        .join("")}
    `;
  } catch (error) {
    console.error(
      "Error al cargar espacios curriculares para Mesas de Examen:",
      error,
    );

    mesaExamenAdminEspacio.innerHTML = `
      <option value="">Error al cargar espacios</option>
    `;

    mostrarMensajeMesaExamenAdmin(
      "No se pudieron cargar los espacios curriculares.",
      "error",
    );
  }
}

function cargarFiltroCursosMesasAdmin() {
  if (!filtroMesaExamenAdminCurso) return;

  const valorActual = String(filtroMesaExamenAdminCurso.value || "").trim();

  filtroMesaExamenAdminCurso.innerHTML = `
    <option value="">Todos los cursos</option>
    ${cursosMesasExamenAdmin
      .map(
        (curso) => `
          <option value="${curso.nombre || ""}">
            ${curso.nombre || `${curso.anio}º ${curso.division}`}
          </option>
        `,
      )
      .join("")}
  `;

  if (valorActual) {
    filtroMesaExamenAdminCurso.value = valorActual;
  }
}

function cargarHorariosMesasExamenAdmin() {
  if (!mesaExamenAdminHora) return;

  const valorActual = String(mesaExamenAdminHora.value || "").trim();

  const opciones = ['<option value="">Seleccionar hora</option>'];

  const inicioMinutos = 7 * 60 + 15; // 07:15
  const finMinutos = 18 * 60; // 18:00

  for (
    let totalMinutos = inicioMinutos;
    totalMinutos <= finMinutos;
    totalMinutos += 15
  ) {
    const hora = Math.floor(totalMinutos / 60);
    const minuto = totalMinutos % 60;

    const hh = String(hora).padStart(2, "0");
    const mm = String(minuto).padStart(2, "0");
    const valor = `${hh}:${mm}`;

    opciones.push(`<option value="${valor}">${valor}</option>`);
  }

  mesaExamenAdminHora.innerHTML = opciones.join("");

  if (
    valorActual &&
    opciones.some((opcion) => opcion.includes(`value="${valorActual}"`))
  ) {
    mesaExamenAdminHora.value = valorActual;
  }
}

function cargarPeriodosMesasExamenAdmin() {
  if (!mesaExamenAdminPeriodo) return;

  const valorActual = String(mesaExamenAdminPeriodo.value || "").trim();

  const meses = [
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre",
  ];

  const anioActual = new Date().getFullYear();
  const anios = [anioActual, anioActual + 1];

  const opciones = ['<option value="">Seleccionar período</option>'];

  anios.forEach((anio) => {
    meses.forEach((mes) => {
      const periodo = `${mes} ${anio}`;
      opciones.push(`<option value="${periodo}">${periodo}</option>`);
    });
  });

  mesaExamenAdminPeriodo.innerHTML = opciones.join("");

  if (valorActual) {
    mesaExamenAdminPeriodo.value = valorActual;
  }
}

// TRIBUNALES EXAMINADORES: docentes activos registrados en el portal.
const selectTribunalMesaAdmin = [1, 2, 3].map((numero) =>
  document.getElementById(`tribunalMesaAdmin${numero}`),
);
let docentesTribunalMesaAdmin = [];

function normalizarCorreoTribunalMesaAdmin(correo) {
  return String(correo || "").trim().toLowerCase();
}

async function cargarDocentesTribunalMesaAdmin() {
  selectTribunalMesaAdmin.forEach((select) => {
    if (select) select.innerHTML = '<option value="">Cargando docentes...</option>';
  });

  try {
    // Ambas consultas cumplen las reglas de lectura de Dirección, incluso
    // si un docente tiene DOCENTE como rol adicional.
    const consultas = await Promise.all([
      getDocs(query(collection(db, "usuarios"), where("rol", "==", "DOCENTE"), where("estado", "==", "ACTIVO"))),
      getDocs(query(collection(db, "usuarios"), where("roles", "array-contains", "DOCENTE"), where("estado", "==", "ACTIVO"))),
    ]);
    const porCorreo = new Map();
    consultas.forEach((resultado) => resultado.forEach((documento) => {
      const datos = documento.data();
      const correo = normalizarCorreoTribunalMesaAdmin(datos.correo || documento.id);
      const roles = Array.isArray(datos.roles) ? datos.roles : [];
      if (!correo || String(datos.estado || "").toUpperCase() !== "ACTIVO" ||
          !(String(datos.rol || "").toUpperCase() === "DOCENTE" || roles.includes("DOCENTE"))) return;
      const nombre = String(datos.nombreCompleto || datos.nombre || correo).trim();
      porCorreo.set(correo, { correo, nombre });
    }));
    docentesTribunalMesaAdmin = [...porCorreo.values()].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }),
    );
    selectTribunalMesaAdmin.forEach((select) => {
      if (!select) return;
      const actual = select.value;
      select.replaceChildren(new Option("Seleccionar docente", ""));
      docentesTribunalMesaAdmin.forEach((docente) =>
        select.add(new Option(`${docente.nombre} — ${docente.correo}`, docente.correo)),
      );
      if (actual) select.value = actual;
    });
  } catch (error) {
    console.error("No se pudieron consultar los docentes del tribunal:", error);
    selectTribunalMesaAdmin.forEach((select) => {
      if (select) select.innerHTML = '<option value="">No se pudieron cargar docentes</option>';
    });
  }
}

function obtenerTribunalMesaAdmin() {
  return selectTribunalMesaAdmin.map((select) => {
    const correo = normalizarCorreoTribunalMesaAdmin(select?.value);
    const docente = docentesTribunalMesaAdmin.find((item) => item.correo === correo);
    return docente ? { correo: docente.correo, nombre: docente.nombre } : null;
  }).filter(Boolean);
}

function tribunalCompletoMesaAdmin(tribunal) {
  return Array.isArray(tribunal) && tribunal.length === 3 &&
    new Set(tribunal.map((item) => normalizarCorreoTribunalMesaAdmin(item.correo))).size === 3;
}

function seleccionarTribunalMesaAdmin(tribunal) {
  const lista = Array.isArray(tribunal) ? tribunal : [];
  selectTribunalMesaAdmin.forEach((select, i) => {
    if (!select) return;
    const correo = normalizarCorreoTribunalMesaAdmin(lista[i]?.correo);
    // Un docente inactivo previamente asignado no se reemplaza silenciosamente.
    if (correo && ![...select.options].some((op) => op.value === correo)) {
      select.add(new Option(`${lista[i]?.nombre || correo} (no activo)`, correo));
    }
    select.value = correo;
  });
}

function nombreTribunalMesaAdmin(mesa) {
  const miembros = Array.isArray(mesa.tribunal) ? mesa.tribunal : [];
  return miembros.length ? miembros.map((persona) =>
    String(persona.nombre || persona.correo || "").trim()).filter(Boolean).join(" · ") : "Sin asignar";
}

async function prepararFormularioMesasExamenAdmin() {
  if (!formMesaExamenAdmin) return;

  mostrarMensajeMesaExamenAdmin("Cargando opciones de mesas...");

  cargarHorariosMesasExamenAdmin();
  cargarPeriodosMesasExamenAdmin();

  await Promise.all([
    cargarCursosMesasExamenAdmin(),
    cargarEspaciosMesasExamenAdmin(),
    cargarDocentesTribunalMesaAdmin(),
  ]);

  mostrarMensajeMesaExamenAdmin(
    "Opciones cargadas. Ya podés registrar una mesa.",
    "ok",
  );
}

// =========================
// MESAS DE EXAMEN - ADMIN
// Guardar / listar / editar / eliminar
// =========================

function obtenerCursosSeleccionadosMesaAdmin() {
  if (!mesaExamenAdminCursos) return [];

  return Array.from(
    mesaExamenAdminCursos.querySelectorAll('input[type="checkbox"]:checked'),
  ).map((checkbox) => ({
    id: checkbox.value,
    nombre: checkbox.dataset.nombre || "",
    anio: Number(checkbox.dataset.anio || 0),
    division: checkbox.dataset.division || "",
  }));
}

function obtenerEspacioSeleccionadoMesaAdmin() {
  if (!mesaExamenAdminEspacio) return null;

  const opcion = mesaExamenAdminEspacio.selectedOptions[0];

  if (!opcion || !opcion.value) return null;

  return {
    id: opcion.value,
    nombre: opcion.dataset.nombre || opcion.textContent || "",
    anio: Number(opcion.dataset.anio || 0),
    tipo: opcion.dataset.tipo || "",
  };
}

function limpiarFormularioMesaExamenAdmin() {
  if (!formMesaExamenAdmin) return;

  formMesaExamenAdmin.reset();
  seleccionarTribunalMesaAdmin([]);

  if (mesaExamenAdminId) {
    mesaExamenAdminId.value = "";
  }

  if (mesaExamenAdminEstado) {
    mesaExamenAdminEstado.value = "OCULTA";
  }

  if (mesaExamenAdminCursos) {
    mesaExamenAdminCursos
      .querySelectorAll('input[type="checkbox"]')
      .forEach((checkbox) => {
        checkbox.checked = false;
      });
  }

  if (btnCancelarMesaExamenAdmin) {
    btnCancelarMesaExamenAdmin.hidden = true;
  }

  if (btnGuardarMesaExamenAdmin) {
    btnGuardarMesaExamenAdmin.innerHTML = `
      <i class="fa-solid fa-floppy-disk"></i>
      Guardar mesa
    `;
  }

  mostrarMensajeMesaExamenAdmin("");
}

async function guardarMesaExamenAdmin(event) {
  event.preventDefault();

  const usuario = auth.currentUser;

  if (!usuario) {
    mostrarMensajeMesaExamenAdmin(
      "No se detectó una sesión activa. Volvé a iniciar sesión.",
      "error",
    );
    return;
  }

  const idMesa = String(mesaExamenAdminId?.value || "").trim();
  const fecha = String(mesaExamenAdminFecha?.value || "").trim();
  const hora = String(mesaExamenAdminHora?.value || "").trim();
  const periodo = String(mesaExamenAdminPeriodo?.value || "").trim();
  const estado = idMesa
    ? String(mesaExamenAdminEstado?.value || "OCULTA")
        .trim()
        .toUpperCase()
    : "OCULTA";

  const espacio = obtenerEspacioSeleccionadoMesaAdmin();
  const cursos = obtenerCursosSeleccionadosMesaAdmin();
  const tribunal = obtenerTribunalMesaAdmin();

  if (!tribunalCompletoMesaAdmin(tribunal)) {
    mostrarMensajeMesaExamenAdmin("Seleccioná tres docentes diferentes para el tribunal.", "error");
    return;
  }

  if (!fecha || !hora || !periodo || !estado || !espacio || !cursos.length) {
    mostrarMensajeMesaExamenAdmin(
      "Completá fecha, hora, período, espacio curricular y al menos un curso.",
      "error",
    );

    if (window.Swal) {
      Swal.fire({
        title: "Faltan datos",
        text: "Completá todos los campos obligatorios antes de guardar.",
        icon: "warning",
        confirmButtonText: "Aceptar",
      });
    }

    return;
  }

  const datosMesa = {
    fecha,
    hora,
    periodo,
    estado,
    espacioId: espacio.id,
    espacioNombre: espacio.nombre,
    espacioAnio: espacio.anio,
    espacioTipo: espacio.tipo,
    cursos,
    cursosNombres: cursos.map((curso) => curso.nombre),
    tribunal,
    actualizadoEn: serverTimestamp(),
    actualizadoPor: usuario.email || "",
  };

  try {
    if (btnGuardarMesaExamenAdmin) {
      btnGuardarMesaExamenAdmin.disabled = true;
      btnGuardarMesaExamenAdmin.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        Guardando...
      `;
    }

    if (idMesa) {
      await updateDoc(doc(db, "mesas_examen", idMesa), datosMesa);
    } else {
      await addDoc(collection(db, "mesas_examen"), {
        ...datosMesa,
        creadoEn: serverTimestamp(),
        creadoPor: usuario.email || "",
      });
    }

    await Swal.fire({
      title: idMesa ? "Mesa actualizada" : "Mesa guardada",
      text: "La mesa de examen se guardó correctamente.",
      icon: "success",
      timer: 1600,
      showConfirmButton: false,
    });

    limpiarFormularioMesaExamenAdmin();
    await cargarMesasExamenAdmin();
  } catch (error) {
    console.error("Error al guardar mesa de examen:", error);

    mostrarMensajeMesaExamenAdmin(
      error.message || "No se pudo guardar la mesa.",
      "error",
    );

    if (window.Swal) {
      Swal.fire({
        title: "No se pudo guardar",
        text: error.message || "Revisá conexión o permisos de Firebase.",
        icon: "error",
        confirmButtonText: "Aceptar",
      });
    }
  } finally {
    if (btnGuardarMesaExamenAdmin) {
      btnGuardarMesaExamenAdmin.disabled = false;
      btnGuardarMesaExamenAdmin.innerHTML = mesaExamenAdminId?.value
        ? `<i class="fa-solid fa-floppy-disk"></i> Actualizar mesa`
        : `<i class="fa-solid fa-floppy-disk"></i> Guardar mesa`;
    }
  }
}

function formatearFechaMesaAdmin(fechaTexto) {
  const texto = String(fechaTexto || "").trim();

  if (!texto) return "-";

  const partes = texto.split("-");

  if (partes.length === 3) {
    const [anio, mes, dia] = partes;
    return `${dia}/${mes}/${anio}`;
  }

  return texto;
}

function ordenarMesasExamenAdmin(mesas) {
  return [...mesas].sort((a, b) => {
    const fechaA = String(a.fecha || "");
    const fechaB = String(b.fecha || "");

    if (fechaA !== fechaB) {
      return fechaA.localeCompare(fechaB);
    }

    return String(a.hora || "").localeCompare(String(b.hora || ""));
  });
}

function cargarFiltrosMesasExamenAdmin() {
  if (buscarMesaExamenAdmin) {
    const valorEspacio = String(buscarMesaExamenAdmin.value || "").trim();

    const espacios = Array.from(
      new Set(
        mesasExamenAdminCargadas
          .map((mesa) => String(mesa.espacioNombre || "").trim())
          .filter(Boolean),
      ),
    ).sort((a, b) =>
      a.localeCompare(b, "es", {
        numeric: true,
        sensitivity: "base",
      }),
    );

    buscarMesaExamenAdmin.innerHTML = `
      <option value="">Todos los espacios</option>
      ${espacios
        .map(
          (espacio) => `
            <option value="${escaparHtml(espacio)}">
              ${escaparHtml(espacio)}
            </option>
          `,
        )
        .join("")}
    `;

    if (valorEspacio && espacios.includes(valorEspacio)) {
      buscarMesaExamenAdmin.value = valorEspacio;
    }
  }

  if (filtroMesaExamenAdminPeriodo) {
    const valorPeriodo = String(
      filtroMesaExamenAdminPeriodo.value || "",
    ).trim();

    const periodos = Array.from(
      new Set(
        mesasExamenAdminCargadas
          .map((mesa) => String(mesa.periodo || "").trim())
          .filter(Boolean),
      ),
    ).sort((a, b) =>
      a.localeCompare(b, "es", {
        numeric: true,
        sensitivity: "base",
      }),
    );

    filtroMesaExamenAdminPeriodo.innerHTML = `
      <option value="">Todos los períodos</option>
      ${periodos
        .map(
          (periodo) => `
            <option value="${escaparHtml(periodo)}">
              ${escaparHtml(periodo)}
            </option>
          `,
        )
        .join("")}
    `;

    if (valorPeriodo && periodos.includes(valorPeriodo)) {
      filtroMesaExamenAdminPeriodo.value = valorPeriodo;
    }
  }
}

function aplicarFiltrosMesasExamenAdmin() {
  const espacioSeleccionado = String(buscarMesaExamenAdmin?.value || "").trim();

  const estado = String(filtroMesaExamenAdminEstado?.value || "")
    .trim()
    .toUpperCase();

  const periodo = String(filtroMesaExamenAdminPeriodo?.value || "").trim();
  const curso = String(filtroMesaExamenAdminCurso?.value || "").trim();

  const filtradas = mesasExamenAdminCargadas.filter((mesa) => {
    const espacioNombre = String(mesa.espacioNombre || "").toLowerCase();
    const periodoMesa = String(mesa.periodo || "").trim();
    const estadoMesa = String(mesa.estado || "")
      .trim()
      .toUpperCase();

    const cursosNombres = Array.isArray(mesa.cursosNombres)
      ? mesa.cursosNombres
      : [];

    const textoCursos = cursosNombres.join(" ").toLowerCase();

    const coincideEspacio =
      !espacioSeleccionado || mesa.espacioNombre === espacioSeleccionado;

    const coincideEstado = !estado || estadoMesa === estado;
    const coincidePeriodo = !periodo || periodoMesa === periodo;
    const coincideCurso = !curso || cursosNombres.includes(curso);

    return (
      coincideEspacio && coincideEstado && coincidePeriodo && coincideCurso
    );
  });

  renderizarMesasExamenAdmin(filtradas);
}

function renderizarMesasExamenAdmin(mesas) {
  if (!cuerpoTablaMesasExamenAdmin) return;

  const ordenadas = ordenarMesasExamenAdmin(mesas);

  if (!ordenadas.length) {
    cuerpoTablaMesasExamenAdmin.innerHTML = `
      <tr>
        <td colspan="8" class="tabla-vacia">
          No hay mesas de examen para mostrar.
        </td>
      </tr>
    `;

    mostrarMensajeListadoMesasExamenAdmin(
      "No se encontraron mesas con esos filtros.",
    );
    return;
  }

  cuerpoTablaMesasExamenAdmin.innerHTML = ordenadas
    .map((mesa) => {
      const estado = String(mesa.estado || "OCULTA")
        .trim()
        .toUpperCase();
      const estaPublicada = estado === "PUBLICADA";

      const cursos = Array.isArray(mesa.cursosNombres)
        ? mesa.cursosNombres.join(", ")
        : "";

      return `
        <tr>
          <td>${escaparHtml(formatearFechaMesaAdmin(mesa.fecha))}</td>
          <td>${escaparHtml(mesa.hora)}</td>
          <td>
            <strong>${escaparHtml(mesa.espacioNombre)}</strong>
          </td>
          <td class="celda-mesa-cursos" title="${escaparHtml(cursos)}">${escaparHtml(cursos)}</td>
          <td>${escaparHtml(mesa.periodo)}</td>
          <td class="celda-mesa-tribunal" title="${escaparHtml(nombreTribunalMesaAdmin(mesa))}">${escaparHtml(nombreTribunalMesaAdmin(mesa))}</td>
          <td>
            <span class="estado-mesa-admin ${estaPublicada ? "publicada" : "oculta"}">
              ${estaPublicada ? "PUBLICADA" : "OCULTA"}
            </span>
          </td>
          <td>
            <div class="acciones-tabla">
              <button
                class="btn-tabla btn-editar btn-mesa-icono"
                type="button"
                title="Editar mesa"
                aria-label="Editar mesa"
                data-accion-mesa="editar"
                data-id-mesa="${escaparHtml(mesa.id)}"
              >
                <i class="fa-solid fa-pen-to-square" aria-hidden="true"></i>
              </button>

              <button
                class="btn-tabla btn-mesa-icono ${estaPublicada ? "btn-ocultar-mesa" : "btn-publicar-mesa"}"
                type="button"
                title="${estaPublicada ? "Ocultar mesa" : "Publicar mesa"}"
                aria-label="${estaPublicada ? "Ocultar mesa" : "Publicar mesa"}"
                data-accion-mesa="estado"
                data-id-mesa="${escaparHtml(mesa.id)}"
              >
                <i class="fa-solid ${estaPublicada ? "fa-eye-slash" : "fa-eye"}" aria-hidden="true"></i>
              </button>

              <button
                class="btn-tabla btn-mesa-icono btn-eliminar-mesa"
                type="button"
                title="Eliminar mesa"
                aria-label="Eliminar mesa"
                data-accion-mesa="eliminar"
                data-id-mesa="${escaparHtml(mesa.id)}"
              >
                <i class="fa-solid fa-trash-can" aria-hidden="true"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  mostrarMensajeListadoMesasExamenAdmin(
    `${ordenadas.length} mesa(s) mostrada(s).`,
    "ok",
  );
}

async function cargarMesasExamenAdmin() {
  if (!cuerpoTablaMesasExamenAdmin) return;

  cuerpoTablaMesasExamenAdmin.innerHTML = `
    <tr>
      <td colspan="8" class="tabla-vacia">
        Cargando mesas de examen...
      </td>
    </tr>
  `;

  try {
    const consulta = await getDocs(collection(db, "mesas_examen"));

    mesasExamenAdminCargadas = consulta.docs.map((documento) => ({
      id: documento.id,
      ...documento.data(),
    }));

    cargarFiltrosMesasExamenAdmin();
    aplicarFiltrosMesasExamenAdmin();
  } catch (error) {
    console.error("Error al cargar mesas de examen:", error);

    cuerpoTablaMesasExamenAdmin.innerHTML = `
      <tr>
        <td colspan="8" class="tabla-vacia">
          No se pudieron cargar las mesas de examen.
        </td>
      </tr>
    `;

    mostrarMensajeListadoMesasExamenAdmin(
      error.message || "No se pudieron cargar las mesas.",
      "error",
    );
  }
}

function editarMesaExamenAdmin(idMesa) {
  const mesa = mesasExamenAdminCargadas.find((item) => item.id === idMesa);

  if (!mesa) {
    Swal.fire("Error", "No se encontró la mesa seleccionada.", "error");
    return;
  }

  mesaExamenAdminId.value = mesa.id;
  mesaExamenAdminFecha.value = mesa.fecha || "";
  mesaExamenAdminHora.value = mesa.hora || "";
  mesaExamenAdminPeriodo.value = mesa.periodo || "";
  mesaExamenAdminEstado.value = mesa.estado || "PUBLICADA";
  mesaExamenAdminEspacio.value = mesa.espacioId || "";
  seleccionarTribunalMesaAdmin(mesa.tribunal);

  const idsCursos = Array.isArray(mesa.cursos)
    ? mesa.cursos.map((curso) => String(curso.id || ""))
    : [];

  mesaExamenAdminCursos
    .querySelectorAll('input[type="checkbox"]')
    .forEach((checkbox) => {
      checkbox.checked = idsCursos.includes(checkbox.value);
    });

  if (btnCancelarMesaExamenAdmin) {
    btnCancelarMesaExamenAdmin.hidden = false;
  }

  if (btnGuardarMesaExamenAdmin) {
    btnGuardarMesaExamenAdmin.innerHTML = `
      <i class="fa-solid fa-floppy-disk"></i>
      Actualizar mesa
    `;
  }

  mostrarMensajeMesaExamenAdmin(
    "Editando mesa seleccionada. Revisá los datos y guardá los cambios.",
    "ok",
  );

  document
    .getElementById("mesas-examen-admin")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function cambiarEstadoMesaExamenAdmin(idMesa) {
  const mesa = mesasExamenAdminCargadas.find((item) => item.id === idMesa);

  if (!mesa) return;

  const estadoActual = String(mesa.estado || "OCULTA")
    .trim()
    .toUpperCase();
  const nuevoEstado = estadoActual === "PUBLICADA" ? "OCULTA" : "PUBLICADA";

  if (nuevoEstado === "PUBLICADA" && !tribunalCompletoMesaAdmin(mesa.tribunal)) {
    await Swal.fire("Tribunal incompleto", "Editá la mesa y seleccioná tres docentes distintos antes de publicarla.", "warning");
    return;
  }

  const confirmacion = await Swal.fire({
    title: nuevoEstado === "PUBLICADA" ? "¿Publicar mesa?" : "¿Ocultar mesa?",
    text:
      nuevoEstado === "PUBLICADA"
        ? "La mesa volverá a ser visible para docentes y estudiantes."
        : "La mesa dejará de ser visible para docentes y estudiantes.",
    icon: "question",
    showCancelButton: true,
    confirmButtonText:
      nuevoEstado === "PUBLICADA" ? "Sí, publicar" : "Sí, ocultar",
    cancelButtonText: "Cancelar",
  });

  if (!confirmacion.isConfirmed) return;

  try {
    await updateDoc(doc(db, "mesas_examen", idMesa), {
      estado: nuevoEstado,
      actualizadoEn: serverTimestamp(),
      actualizadoPor: auth.currentUser?.email || "",
    });

    await cargarMesasExamenAdmin();
  } catch (error) {
    console.error("Error al cambiar estado de mesa:", error);

    Swal.fire({
      title: "No se pudo cambiar el estado",
      text: error.message || "Revisá conexión o permisos.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });
  }
}

async function eliminarMesaExamenAdmin(idMesa) {
  const mesa = mesasExamenAdminCargadas.find((item) => item.id === idMesa);

  const confirmacion = await Swal.fire({
    title: "¿Eliminar mesa?",
    html: `
      <p>Se eliminará la mesa:</p>
      <p><strong>${escaparHtml(mesa?.espacioNombre || "Mesa seleccionada")}</strong></p>
      <p>Esta acción no se puede deshacer.</p>
    `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#b42318",
  });

  if (!confirmacion.isConfirmed) return;

  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, "mesas_examen", idMesa));
    await batch.commit();

    await Swal.fire({
      title: "Mesa eliminada",
      text: "La mesa fue eliminada correctamente.",
      icon: "success",
      timer: 1400,
      showConfirmButton: false,
    });

    await cargarMesasExamenAdmin();
  } catch (error) {
    console.error("Error al eliminar mesa:", error);

    Swal.fire({
      title: "No se pudo eliminar",
      text: error.message || "Revisá conexión o permisos.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });
  }
}

async function limpiarPeriodoMesasExamenAdmin() {
  const periodos = Array.from(
    new Set(
      mesasExamenAdminCargadas
        .map((mesa) => String(mesa.periodo || "").trim())
        .filter(Boolean),
    ),
  ).sort((a, b) => a.localeCompare(b, "es"));

  if (!periodos.length) {
    Swal.fire("Sin períodos", "No hay mesas cargadas para limpiar.", "info");
    return;
  }

  const opciones = periodos
    .map(
      (periodo) => `
        <option value="${escaparHtml(periodo)}">
          ${escaparHtml(periodo)}
        </option>
      `,
    )
    .join("");

  const seleccion = await Swal.fire({
    title: "Limpiar período",
    html: `
      <p>Seleccioná el período que querés eliminar.</p>
      <select id="periodoLimpiarMesasAdmin" class="swal2-select">
        <option value="">Seleccionar período</option>
        ${opciones}
      </select>
    `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Continuar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#b42318",
    preConfirm: () => {
      const periodo = document.getElementById("periodoLimpiarMesasAdmin").value;

      if (!periodo) {
        Swal.showValidationMessage("Seleccioná un período.");
        return false;
      }

      return periodo;
    },
  });

  if (!seleccion.isConfirmed) return;

  const periodoSeleccionado = seleccion.value;

  const mesasDelPeriodo = mesasExamenAdminCargadas.filter(
    (mesa) => String(mesa.periodo || "").trim() === periodoSeleccionado,
  );

  const confirmacionFinal = await Swal.fire({
    title: "Confirmación final",
    html: `
      <p>Se eliminarán <strong>${mesasDelPeriodo.length}</strong> mesa(s) del período:</p>
      <p><strong>${escaparHtml(periodoSeleccionado)}</strong></p>
      <p>Esta acción no se puede deshacer.</p>
    `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar período",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#b42318",
  });

  if (!confirmacionFinal.isConfirmed) return;

  try {
    const batch = writeBatch(db);

    mesasDelPeriodo.forEach((mesa) => {
      batch.delete(doc(db, "mesas_examen", mesa.id));
    });

    await batch.commit();

    await Swal.fire({
      title: "Período eliminado",
      text: `Se eliminaron ${mesasDelPeriodo.length} mesa(s).`,
      icon: "success",
      timer: 1700,
      showConfirmButton: false,
    });

    await cargarMesasExamenAdmin();
  } catch (error) {
    console.error("Error al limpiar período:", error);

    Swal.fire({
      title: "No se pudo limpiar el período",
      text: error.message || "Revisá conexión o permisos.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });
  }
}

function mostrarMensajeRegistroAsignacion(texto, tipo = "") {
  if (!mensajeRegistroAsignacion) return;

  mensajeRegistroAsignacion.textContent = texto;
  mensajeRegistroAsignacion.className = `mensaje-formulario ${tipo}`.trim();
}

function limpiarSelect(select, textoInicial) {
  if (!select) return;

  select.innerHTML = "";

  const opcionInicial = document.createElement("option");
  opcionInicial.value = "";
  opcionInicial.textContent = textoInicial;

  select.appendChild(opcionInicial);
}

function agregarOpcion(select, valor, texto) {
  const opcion = document.createElement("option");

  opcion.value = valor;
  opcion.textContent = texto;

  select.appendChild(opcion);
}

async function cargarDocentesAsignacion() {
  if (!asignacionDocente || !usuarioSoporte) return;

  limpiarSelect(asignacionDocente, "Seleccionar docente");

  try {
    const consulta = await getDocs(collection(db, "usuarios"));

    const docentes = consulta.docs
      .map((documento) => documento.data())
      .filter((usuario) => {
        const rolesUsuario = obtenerRolesUsuarioAdmin(usuario);

        const estado = String(usuario.estado || "")
          .trim()
          .toUpperCase();

        return rolesUsuario.includes("DOCENTE") && estado === "ACTIVO";
      })
      .sort((a, b) =>
        String(a.nombreCompleto || "").localeCompare(
          String(b.nombreCompleto || ""),
          "es",
        ),
      );

    if (!docentes.length) {
      limpiarSelect(asignacionDocente, "No hay docentes activos registrados");
      return;
    }

    docentes.forEach((docente) => {
      agregarOpcion(
        asignacionDocente,
        normalizarCorreo(docente.correo),
        `${docente.nombreCompleto} — ${docente.correo}`,
      );
    });
  } catch (error) {
    console.error("Error al cargar docentes:", error);

    limpiarSelect(asignacionDocente, "No se pudieron cargar docentes");
  }
}

async function cargarCursosAsignacion() {
  if (!asignacionCurso || !usuarioSoporte) return;

  limpiarSelect(asignacionCurso, "Seleccionar curso");

  try {
    const consulta = await getDocs(collection(db, "cursos"));

    const cursos = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .filter(
        (curso) =>
          String(curso.estado || "")
            .trim()
            .toUpperCase() === "ACTIVO",
      )
      .sort((a, b) => {
        const diferenciaAnio = Number(a.anio || 0) - Number(b.anio || 0);

        if (diferenciaAnio !== 0) {
          return diferenciaAnio;
        }

        return String(a.division || "").localeCompare(
          String(b.division || ""),
          "es",
        );
      });

    if (!cursos.length) {
      limpiarSelect(asignacionCurso, "No hay cursos activos registrados");
      return;
    }

    cursos.forEach((curso) => {
      agregarOpcion(
        asignacionCurso,
        curso.id,
        curso.nombre || `${curso.anio}º ${curso.division}`,
      );
    });
  } catch (error) {
    console.error("Error al cargar cursos para asignación:", error);

    limpiarSelect(asignacionCurso, "No se pudieron cargar cursos");
  }
}

async function cargarEspaciosAsignacion() {
  if (!asignacionEspacio) return;

  limpiarSelect(asignacionEspacio, "Seleccioná primero un curso");

  const cursoId = String(asignacionCurso?.value || "").trim();

  if (!cursoId) return;

  try {
    const cursoDocumento = await getDoc(doc(db, "cursos", cursoId));

    if (!cursoDocumento.exists()) {
      limpiarSelect(asignacionEspacio, "Curso no encontrado");
      return;
    }

    const curso = cursoDocumento.data();
    const anioCurso = Number(curso.anio || 0);

    if (!anioCurso) {
      limpiarSelect(asignacionEspacio, "Curso sin año válido");
      return;
    }

    const consulta = await getDocs(collection(db, "espacios_curriculares"));

    const espacios = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .filter((espacio) => {
        const estado = String(espacio.estado || "")
          .trim()
          .toUpperCase();

        return Number(espacio.anio) === anioCurso && estado === "ACTIVO";
      })
      .sort((a, b) =>
        String(a.nombre || "").localeCompare(String(b.nombre || ""), "es"),
      );

    if (!espacios.length) {
      limpiarSelect(asignacionEspacio, "No hay espacios activos para este año");
      return;
    }

    limpiarSelect(asignacionEspacio, "Seleccionar espacio curricular");

    espacios.forEach((espacio) => {
      agregarOpcion(
        asignacionEspacio,
        espacio.id,
        `${espacio.nombre} (${textoTipoEspacio(espacio.tipo)})`,
      );
    });
  } catch (error) {
    console.error("Error al cargar espacios para asignación:", error);

    limpiarSelect(asignacionEspacio, "No se pudieron cargar los espacios");
  }
}

async function prepararFormularioAsignaciones() {
  await Promise.all([cargarDocentesAsignacion(), cargarCursosAsignacion()]);

  limpiarSelect(asignacionEspacio, "Seleccioná primero un curso");
}

function crearIdAsignacion(docenteCorreo, cursoId, espacioId, cicloLectivo) {
  return [
    encodeURIComponent(docenteCorreo),
    cursoId,
    espacioId,
    cicloLectivo,
  ].join("__");
}

function mostrarMensajeAsignaciones(texto, tipo = "") {
  if (!mensajeAsignaciones) return;

  mensajeAsignaciones.textContent = texto;
  mensajeAsignaciones.className = `mensaje-formulario ${tipo}`.trim();
}

async function registrarAsignacion(event) {
  event.preventDefault();

  if (!usuarioSoporte) {
    mostrarMensajeRegistroAsignacion(
      "Esperando validación de sesión.",
      "error",
    );
    return;
  }

  const docenteCorreo = normalizarCorreo(asignacionDocente.value);
  const cursoId = String(asignacionCurso.value || "").trim();
  const espacioId = String(asignacionEspacio.value || "").trim();
  const cicloLectivo = Number(asignacionCicloLectivo.value || 0);
  const estado = String(asignacionEstado.value || "ACTIVA")
    .trim()
    .toUpperCase();

  if (!docenteCorreo || !cursoId || !espacioId || !cicloLectivo) {
    mostrarMensajeRegistroAsignacion(
      "Completá docente, curso, espacio curricular y ciclo lectivo.",
      "error",
    );
    return;
  }

  if (cicloLectivo < 2020 || cicloLectivo > 2100) {
    mostrarMensajeRegistroAsignacion(
      "Ingresá un ciclo lectivo válido.",
      "error",
    );
    return;
  }

  btnRegistrarAsignacion.disabled = true;
  mostrarMensajeRegistroAsignacion("Verificando asignación...");

  try {
    const [docenteDocumento, cursoDocumento, espacioDocumento] =
      await Promise.all([
        getDoc(doc(db, "usuarios", docenteCorreo)),
        getDoc(doc(db, "cursos", cursoId)),
        getDoc(doc(db, "espacios_curriculares", espacioId)),
      ]);

    if (!docenteDocumento.exists()) {
      throw new Error("El docente seleccionado no existe.");
    }

    if (!cursoDocumento.exists()) {
      throw new Error("El curso seleccionado no existe.");
    }

    if (!espacioDocumento.exists()) {
      throw new Error("El espacio curricular seleccionado no existe.");
    }

    const docente = docenteDocumento.data();
    const curso = cursoDocumento.data();
    const espacio = espacioDocumento.data();

    const rolDocente = String(docente.rol || "")
      .trim()
      .toUpperCase();

    const estadoDocente = String(docente.estado || "")
      .trim()
      .toUpperCase();

    if (rolDocente !== "DOCENTE" || estadoDocente !== "ACTIVO") {
      throw new Error("El usuario seleccionado no es un docente activo.");
    }

    const estadoCurso = String(curso.estado || "")
      .trim()
      .toUpperCase();

    if (estadoCurso !== "ACTIVO") {
      throw new Error("El curso seleccionado no está activo.");
    }

    const estadoEspacio = String(espacio.estado || "")
      .trim()
      .toUpperCase();

    if (estadoEspacio !== "ACTIVO") {
      throw new Error("El espacio curricular seleccionado no está activo.");
    }

    if (Number(espacio.anio) !== Number(curso.anio)) {
      throw new Error("El espacio curricular no corresponde al año del curso.");
    }

    const asignacionId = crearIdAsignacion(
      docenteCorreo,
      cursoId,
      espacioId,
      cicloLectivo,
    );

    const referenciaAsignacion = doc(db, "asignaciones_docentes", asignacionId);

    const asignacionExistente = await getDoc(referenciaAsignacion);

    if (asignacionExistente.exists()) {
      mostrarMensajeRegistroAsignacion(
        "Esta asignación ya está registrada para ese ciclo lectivo.",
        "error",
      );
      return;
    }

    await setDoc(referenciaAsignacion, {
      docenteCorreo,
      docenteNombre: docente.nombreCompleto || docenteCorreo,

      cursoId,
      cursoNombre: curso.nombre || `${curso.anio}º ${curso.division}`,
      cursoAnio: Number(curso.anio),
      cursoDivision: curso.division || "",

      espacioId,
      espacioNombre: espacio.nombre || "",
      espacioTipo: espacio.tipo || "",

      cicloLectivo,
      estado,

      fechaAlta: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
      creadoPor: normalizarCorreo(usuarioSoporte.email),
    });

    formRegistroAsignacion.reset();
    limpiarSelect(asignacionEspacio, "Seleccioná primero un curso");

    mostrarMensajeRegistroAsignacion(
      "Asignación docente registrada correctamente.",
      "ok",
    );

    await cargarAsignaciones();
  } catch (error) {
    console.error("Error al registrar asignación:", error);

    mostrarMensajeRegistroAsignacion(
      error.message || "No se pudo registrar la asignación.",
      "error",
    );
  } finally {
    btnRegistrarAsignacion.disabled = false;
  }
}
function mostrarMensajeEdicionAsignacion(texto, tipo = "") {
  if (!mensajeEditarAsignacion) return;

  mensajeEditarAsignacion.textContent = texto;
  mensajeEditarAsignacion.className = `mensaje-formulario ${tipo}`.trim();
}

function cerrarModalEditarAsignacion() {
  if (!modalEditarAsignacion) return;

  modalEditarAsignacion.classList.remove("abierta");
  modalEditarAsignacion.setAttribute("aria-hidden", "true");

  document.body.classList.remove("modal-abierto");

  asignacionEnEdicion = null;

  if (formEditarAsignacion) {
    formEditarAsignacion.reset();
  }

  mostrarMensajeEdicionAsignacion("");
}

async function cargarDocentesEnSelect(select, correoSeleccionado = "") {
  limpiarSelect(select, "Seleccionar docente");

  const consulta = await getDocs(collection(db, "usuarios"));

  const docentes = consulta.docs
    .map((documento) => documento.data())
    .filter((usuario) => {
      const rol = String(usuario.rol || "")
        .trim()
        .toUpperCase();
      const estado = String(usuario.estado || "")
        .trim()
        .toUpperCase();

      return rol === "DOCENTE" && estado === "ACTIVO";
    })
    .sort((a, b) =>
      String(a.nombreCompleto || "").localeCompare(
        String(b.nombreCompleto || ""),
        "es",
      ),
    );

  docentes.forEach((docente) => {
    const correo = normalizarCorreo(docente.correo);

    agregarOpcion(select, correo, `${docente.nombreCompleto} — ${correo}`);
  });

  select.value = correoSeleccionado;
}

async function cargarCursosEnSelect(select, cursoSeleccionado = "") {
  limpiarSelect(select, "Seleccionar curso");

  const consulta = await getDocs(collection(db, "cursos"));

  const cursos = consulta.docs
    .map((documento) => ({
      id: documento.id,
      ...documento.data(),
    }))
    .filter(
      (curso) =>
        String(curso.estado || "")
          .trim()
          .toUpperCase() === "ACTIVO",
    )
    .sort((a, b) => {
      const diferenciaAnio = Number(a.anio || 0) - Number(b.anio || 0);

      if (diferenciaAnio !== 0) {
        return diferenciaAnio;
      }

      return String(a.division || "").localeCompare(
        String(b.division || ""),
        "es",
      );
    });

  cursos.forEach((curso) => {
    agregarOpcion(
      select,
      curso.id,
      curso.nombre || `${curso.anio}º ${curso.division}`,
    );
  });

  select.value = cursoSeleccionado;
}

async function cargarEspaciosEnSelect(
  select,
  cursoId,
  espacioSeleccionado = "",
) {
  limpiarSelect(select, "Seleccionar espacio curricular");

  if (!cursoId) {
    limpiarSelect(select, "Seleccioná primero un curso");
    return;
  }

  const cursoDocumento = await getDoc(doc(db, "cursos", cursoId));

  if (!cursoDocumento.exists()) {
    limpiarSelect(select, "Curso no encontrado");
    return;
  }

  const curso = cursoDocumento.data();
  const anioCurso = Number(curso.anio || 0);

  const consulta = await getDocs(collection(db, "espacios_curriculares"));

  const espacios = consulta.docs
    .map((documento) => ({
      id: documento.id,
      ...documento.data(),
    }))
    .filter((espacio) => {
      const estado = String(espacio.estado || "")
        .trim()
        .toUpperCase();

      return Number(espacio.anio) === anioCurso && estado === "ACTIVO";
    })
    .sort((a, b) =>
      String(a.nombre || "").localeCompare(String(b.nombre || ""), "es"),
    );

  espacios.forEach((espacio) => {
    agregarOpcion(
      select,
      espacio.id,
      `${espacio.nombre} (${textoTipoEspacio(espacio.tipo)})`,
    );
  });

  select.value = espacioSeleccionado;
}

async function abrirModalEditarAsignacion(asignacion) {
  if (!modalEditarAsignacion) return;

  asignacionEnEdicion = asignacion;

  editarAsignacionIdOriginal.value = asignacion.id;
  editarAsignacionCicloLectivo.value = asignacion.cicloLectivo || "";
  editarAsignacionEstado.value = String(
    asignacion.estado || "ACTIVA",
  ).toUpperCase();

  mostrarMensajeEdicionAsignacion("Cargando datos...");

  modalEditarAsignacion.classList.add("abierta");
  modalEditarAsignacion.setAttribute("aria-hidden", "false");

  document.body.classList.add("modal-abierto");

  try {
    await Promise.all([
      cargarDocentesEnSelect(editarAsignacionDocente, asignacion.docenteCorreo),
      cargarCursosEnSelect(editarAsignacionCurso, asignacion.cursoId),
    ]);

    await cargarEspaciosEnSelect(
      editarAsignacionEspacio,
      asignacion.cursoId,
      asignacion.espacioId,
    );

    mostrarMensajeEdicionAsignacion("");
  } catch (error) {
    console.error("Error al cargar edición de asignación:", error);

    mostrarMensajeEdicionAsignacion(
      "No se pudieron cargar los datos de la asignación.",
      "error",
    );
  }
}

function crearCeldaAccionesAsignacion(asignacion) {
  const celda = document.createElement("td");
  const contenedor = document.createElement("div");

  contenedor.className = "acciones-tabla";

  const btnEditar = crearBoton(
    "fa-solid fa-pen-to-square",
    "Editar",
    "btn-editar",
  );

  btnEditar.addEventListener("click", () => {
    abrirModalEditarAsignacion(asignacion);
  });

  const estado = String(asignacion.estado || "")
    .trim()
    .toUpperCase();

  const activa = estado === "ACTIVA";

  const btnEstado = crearBoton(
    activa ? "fa-solid fa-ban" : "fa-solid fa-circle-check",
    activa ? "Desactivar" : "Activar",
    activa ? "btn-desactivar" : "btn-activar",
  );

  btnEstado.addEventListener("click", () => {
    cambiarEstadoAsignacion(asignacion);
  });

  const btnEliminar = document.createElement("button");

  btnEliminar.type = "button";
  btnEliminar.className = "btn-tabla btn-eliminar-asignacion btn-icono-tabla";
  btnEliminar.title = "Eliminar asignación";
  btnEliminar.setAttribute("aria-label", "Eliminar asignación");
  btnEliminar.innerHTML = '<i class="fa-solid fa-trash-can"></i>';

  btnEliminar.addEventListener("click", () => {
    eliminarAsignacion(asignacion);
  });

  contenedor.appendChild(btnEditar);
  contenedor.appendChild(btnEstado);
  contenedor.appendChild(btnEliminar);

  celda.appendChild(contenedor);

  return celda;
}

async function eliminarAsignacion(asignacion) {
  if (!usuarioSoporte || !asignacion?.id) return;

  try {
    mostrarMensajeAsignaciones("Verificando vínculos de la asignación...");

    const [consultaReemplazos, consultaHorariosDocente] = await Promise.all([
      getDocs(
        query(
          collection(db, "reemplazos_docentes"),
          where("asignacionTitularId", "==", asignacion.id),
        ),
      ),
      getDocs(
        query(
          collection(db, "horarios"),
          where("docenteCorreo", "==", normalizarCorreo(asignacion.docenteCorreo)),
        ),
      ),
    ]);

    const reemplazosActivos = consultaReemplazos.docs.filter((documento) => {
      const datos = documento.data();
      return String(datos.estado || "").trim().toUpperCase() === "ACTIVO";
    });

    if (reemplazosActivos.length) {
      await Swal.fire({
        icon: "warning",
        title: "No se puede eliminar",
        html: `
          <p>Esta asignación tiene <strong>${reemplazosActivos.length}</strong> reemplazo(s) vigente(s).</p>
          <p style="margin-top:8px;">Finalizá o eliminá primero los reemplazos activos y luego volvé a intentar.</p>
        `,
        confirmButtonText: "Aceptar",
      });

      mostrarMensajeAsignaciones(
        "La asignación no se eliminó porque tiene reemplazos vigentes.",
        "error",
      );
      return;
    }

    const cursoId = String(asignacion.cursoId || "").trim();
    const espacioId = String(asignacion.espacioId || "").trim();
    const cicloLectivo = Number(asignacion.cicloLectivo || 0);
    const correoDocente = normalizarCorreo(asignacion.docenteCorreo);

    const horariosVinculados = consultaHorariosDocente.docs.filter((documento) => {
      const datos = documento.data();
      const asignacionHorario = String(datos.asignacionId || "").trim();

      if (asignacionHorario) {
        return asignacionHorario === asignacion.id;
      }

      return (
        String(datos.cursoId || "").trim() === cursoId &&
        String(datos.espacioId || "").trim() === espacioId &&
        Number(datos.cicloLectivo || 0) === cicloLectivo &&
        normalizarCorreo(datos.docenteCorreo) === correoDocente
      );
    });

    const resultado = await Swal.fire({
      icon: "warning",
      title: "¿Eliminar asignación definitivamente?",
      html: `
        <p>Se eliminará de Firestore la asignación de:</p>
        <strong>${asignacion.docenteNombre || asignacion.docenteCorreo}</strong>
        <p style="margin-top:8px;">
          ${asignacion.cursoNombre || "Curso"} — ${asignacion.espacioNombre || "Espacio curricular"}
        </p>
        ${
          horariosVinculados.length
            ? `<p style="margin-top:12px;">Además, <strong>${horariosVinculados.length}</strong> bloque(s) horario(s) vinculado(s) quedarán como <strong>Docente sin asignar</strong>.</p>`
            : ""
        }
        <p style="margin-top:12px;"><strong>Esta acción no elimina asistencias ni calificaciones históricas.</strong></p>
        <p style="margin-top:8px;">Esta acción no se puede deshacer.</p>
      `,
      showCancelButton: true,
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      focusCancel: true,
      confirmButtonColor: "#b42318",
    });

    if (!resultado.isConfirmed) {
      mostrarMensajeAsignaciones("");
      return;
    }

    if (horariosVinculados.length > 450) {
      throw new Error(
        "La asignación tiene demasiados bloques horarios vinculados para eliminarlos en una sola operación.",
      );
    }

    const lote = writeBatch(db);
    const correoSoporte = normalizarCorreo(usuarioSoporte.email);

    horariosVinculados.forEach((documento) => {
      lote.update(documento.ref, {
        asignacionId: "",
        docenteNombre: "",
        docenteCorreo: "",
        actualizadoEn: serverTimestamp(),
        actualizadoPor: correoSoporte,
      });
    });

    lote.delete(doc(db, "asignaciones_docentes", asignacion.id));

    await lote.commit();

    mostrarMensajeAsignaciones(
      horariosVinculados.length
        ? `Asignación eliminada. Se liberaron ${horariosVinculados.length} bloque(s) horario(s).`
        : "Asignación eliminada correctamente.",
      "ok",
    );

    await cargarAsignaciones();
  } catch (error) {
    console.error("Error al eliminar asignación:", error);

    mostrarMensajeAsignaciones(
      error.message || "No se pudo eliminar la asignación.",
      "error",
    );

    await Swal.fire({
      icon: "error",
      title: "No se pudo eliminar",
      text: error.message || "Ocurrió un error al eliminar la asignación.",
      confirmButtonText: "Aceptar",
    });
  }
}

async function cambiarEstadoAsignacion(asignacion) {
  const estadoActual = String(asignacion.estado || "")
    .trim()
    .toUpperCase();

  const nuevoEstado = estadoActual === "ACTIVA" ? "INACTIVA" : "ACTIVA";

  const accion = nuevoEstado === "ACTIVA" ? "activar" : "desactivar";

  const resultado = await Swal.fire({
    icon: nuevoEstado === "ACTIVA" ? "question" : "warning",
    title:
      nuevoEstado === "ACTIVA"
        ? "¿Activar asignación?"
        : "¿Desactivar asignación?",
    html: `
      <p>Vas a ${accion} la siguiente asignación:</p>
      <strong>${asignacion.docenteNombre}</strong>
      <p style="margin-top: 8px;">
        ${asignacion.cursoNombre} — ${asignacion.espacioNombre}
      </p>
    `,
    showCancelButton: true,
    confirmButtonText:
      nuevoEstado === "ACTIVA" ? "Sí, activar" : "Sí, desactivar",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
    focusCancel: true,
  });

  if (!resultado.isConfirmed) return;

  try {
    await updateDoc(doc(db, "asignaciones_docentes", asignacion.id), {
      estado: nuevoEstado,
      actualizadoEn: serverTimestamp(),
      actualizadoPor: normalizarCorreo(usuarioSoporte.email),
    });

    mostrarMensajeAsignaciones(
      `Asignación ${accion === "activar" ? "activada" : "desactivada"} correctamente.`,
      "ok",
    );

    await cargarAsignaciones();
  } catch (error) {
    console.error("Error al cambiar estado de asignación:", error);

    mostrarMensajeAsignaciones("No se pudo actualizar la asignación.", "error");
  }
}

async function guardarEdicionAsignacion(event) {
  event.preventDefault();

  if (!asignacionEnEdicion || !usuarioSoporte) return;

  const docenteCorreo = normalizarCorreo(editarAsignacionDocente.value);

  const cursoId = String(editarAsignacionCurso.value || "").trim();
  const espacioId = String(editarAsignacionEspacio.value || "").trim();

  const cicloLectivo = Number(editarAsignacionCicloLectivo.value || 0);

  const estado = String(editarAsignacionEstado.value || "ACTIVA")
    .trim()
    .toUpperCase();

  if (!docenteCorreo || !cursoId || !espacioId || !cicloLectivo) {
    mostrarMensajeEdicionAsignacion(
      "Completá todos los campos obligatorios.",
      "error",
    );
    return;
  }

  btnGuardarEdicionAsignacion.disabled = true;
  mostrarMensajeEdicionAsignacion("Guardando cambios...");

  try {
    const [docenteDocumento, cursoDocumento, espacioDocumento] =
      await Promise.all([
        getDoc(doc(db, "usuarios", docenteCorreo)),
        getDoc(doc(db, "cursos", cursoId)),
        getDoc(doc(db, "espacios_curriculares", espacioId)),
      ]);

    if (
      !docenteDocumento.exists() ||
      !cursoDocumento.exists() ||
      !espacioDocumento.exists()
    ) {
      throw new Error("No se pudieron validar los datos seleccionados.");
    }

    const docente = docenteDocumento.data();
    const curso = cursoDocumento.data();
    const espacio = espacioDocumento.data();

    if (Number(espacio.anio) !== Number(curso.anio)) {
      throw new Error("El espacio curricular no corresponde al año del curso.");
    }

    const nuevoId = crearIdAsignacion(
      docenteCorreo,
      cursoId,
      espacioId,
      cicloLectivo,
    );

    const idOriginal = asignacionEnEdicion.id;

    if (nuevoId !== idOriginal) {
      const duplicada = await getDoc(doc(db, "asignaciones_docentes", nuevoId));

      if (duplicada.exists()) {
        throw new Error(
          "Ya existe una asignación igual para ese ciclo lectivo.",
        );
      }
    }

    const datosActualizados = {
      docenteCorreo,
      docenteNombre: docente.nombreCompleto || docenteCorreo,

      cursoId,
      cursoNombre: curso.nombre || `${curso.anio}º ${curso.division}`,
      cursoAnio: Number(curso.anio),
      cursoDivision: curso.division || "",

      espacioId,
      espacioNombre: espacio.nombre || "",
      espacioTipo: espacio.tipo || "",

      cicloLectivo,
      estado,

      actualizadoEn: serverTimestamp(),
      actualizadoPor: normalizarCorreo(usuarioSoporte.email),
    };

    const lote = writeBatch(db);

    lote.set(doc(db, "asignaciones_docentes", nuevoId), datosActualizados, {
      merge: true,
    });

    if (nuevoId !== idOriginal) {
      lote.delete(doc(db, "asignaciones_docentes", idOriginal));
    }

    await lote.commit();

    cerrarModalEditarAsignacion();

    mostrarMensajeAsignaciones("Asignación actualizada correctamente.", "ok");

    await cargarAsignaciones();
  } catch (error) {
    console.error("Error al guardar edición de asignación:", error);

    mostrarMensajeEdicionAsignacion(
      error.message || "No se pudo actualizar la asignación.",
      "error",
    );
  } finally {
    btnGuardarEdicionAsignacion.disabled = false;
  }
}
async function cargarAsignaciones() {
  if (!usuarioSoporte || !cuerpoTablaAsignaciones) {
    return;
  }

  mostrarMensajeAsignaciones("Cargando asignaciones...");
  cuerpoTablaAsignaciones.innerHTML = "";

  try {
    const vigente = await obtenerCicloVigente(db);
    const consulta = await getDocsFromServer(
      collection(db, "asignaciones_docentes")
    );

    asignacionesCargadas = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .sort((a, b) => {
        const cicloA = Number(a.cicloLectivo || 0);
        const cicloB = Number(b.cicloLectivo || 0);

        if (cicloA !== cicloB) {
          return cicloB - cicloA;
        }

        const cursoA = String(a.cursoNombre || "");
        const cursoB = String(b.cursoNombre || "");

        if (cursoA !== cursoB) {
          return cursoA.localeCompare(cursoB, "es", {
            numeric: true,
            sensitivity: "base",
          });
        }

        return String(a.docenteNombre || "").localeCompare(
          String(b.docenteNombre || ""),
          "es",
        );
      });

    if (!asignacionesCargadas.length) {
      const fila = document.createElement("tr");
      const celda = document.createElement("td");

      celda.colSpan = 8;
      celda.className = "tabla-vacia";
      celda.textContent = "Todavía no hay asignaciones registradas.";

      fila.appendChild(celda);
      cuerpoTablaAsignaciones.appendChild(fila);

      mostrarMensajeAsignaciones("Todavía no hay asignaciones registradas.");
      return;
    }

    cargarCiclosFiltroAsignaciones(vigente);
    cargarCursosFiltroAsignaciones(asignacionesDelCiclo());
    aplicarFiltrosAsignaciones();
  } catch (error) {
    console.error("Error al cargar asignaciones:", error);

    mostrarMensajeAsignaciones(
      "No se pudieron cargar las asignaciones.",
      "error",
    );
  }
}

async function cargarUsuarios() {
  if (!usuarioSoporte) {
    mostrarMensajeUsuarios("Esperando validación de sesión...", "error");
    return;
  }

  mostrarMensajeUsuarios("Cargando usuarios...");
  cuerpoTabla.innerHTML = "";

  try {
    const consulta = await getDocs(collection(db, "usuarios"));

    usuariosCargados = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .sort((a, b) =>
        String(a.nombreCompleto || "").localeCompare(
          String(b.nombreCompleto || ""),
          "es",
        ),
      );

    if (!usuariosCargados.length) {
      mostrarMensajeUsuarios("Todavía no hay usuarios registrados.");
      return;
    }

    aplicarFiltrosUsuarios();
  } catch (error) {
    console.error("Error al cargar usuarios:", error);

    mostrarMensajeUsuarios(
      "No se pudieron cargar los usuarios. Revisá permisos o conexión.",
      "error",
    );
  }
}

async function cargarEstudiantes() {
  if (!usuarioSoporte) {
    mostrarMensajeEstudiantes("Esperando validación de sesión...", "error");
    return;
  }

  mostrarMensajeEstudiantes("Cargando estudiantes...");
  prepararSeleccionAltas([]);
  cuerpoTablaEstudiantes.innerHTML = "";

  try {
    cicloLectivoVigenteEstudiantes = await obtenerCicloVigente(db);
    const consulta = await getDocs(collection(db, "usuarios"));

    estudiantesCargados = consulta.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .filter(
        (usuario) =>
          String(usuario.rol || "")
            .trim()
            .toUpperCase() === "ALUMNO",
      )
      .sort((a, b) =>
        String(a.nombreCompleto || "").localeCompare(
          String(b.nombreCompleto || ""),
          "es",
        ),
      );

    if (!estudiantesCargados.length) {
      mostrarMensajeEstudiantes("Todavía no hay estudiantes registrados.");
      return;
    }

    cargarOpcionesFiltroCursosEstudiantes();
    cargarOpcionesFiltroCicloLectivoEstudiantes();
    aplicarFiltrosEstudiantes();
  } catch (error) {
    console.error("Error al cargar estudiantes:", error);

    mostrarMensajeEstudiantes(
      "No se pudieron cargar los estudiantes. Revisá permisos o conexión.",
      "error",
    );
  }
}

function obtenerCicloLectivoDelEstudiante(estudiante) {
  const ciclo = Number(estudiante?.cicloLectivo);

  if (Number.isInteger(ciclo) && ciclo >= 2020 && ciclo <= 2100) {
    return ciclo;
  }

  // Un alta sin matrícula no tiene ciclo asignado. No inferir el vigente.
  if (estudianteSinAsignar(estudiante)) return null;

  // Compatibilidad con perfiles creados antes de guardar el ciclo lectivo.
  return cicloLectivoVigenteEstudiantes;
}

function cargarOpcionesFiltroCicloLectivoEstudiantes() {
  if (!filtroCicloLectivoEstudiante) return;

  const anterior = String(filtroCicloLectivoEstudiante.value || "");
  const ciclos = [
    ...new Set([
      cicloLectivoVigenteEstudiantes,
      ...(cicloLectivoVigenteEstudiantes < 2100
        ? [cicloLectivoVigenteEstudiantes + 1]
        : []),
      ...estudiantesCargados.map(obtenerCicloLectivoDelEstudiante),
    ]),
  ]
    .filter((ciclo) => Number.isInteger(ciclo) && ciclo >= 2020 && ciclo <= 2100)
    .sort((a, b) => b - a);

  filtroCicloLectivoEstudiante.replaceChildren(
    new Option("Todos los ciclos", ""),
    ...ciclos.map((ciclo) => new Option(String(ciclo), String(ciclo))),
  );

  const anteriorValido = anterior === "" || ciclos.includes(Number(anterior));
  filtroCicloLectivoEstudiante.value =
    opcionesCicloLectivoEstudiantesInicializadas && anteriorValido
      ? anterior
      : String(cicloLectivoVigenteEstudiantes);

  opcionesCicloLectivoEstudiantesInicializadas = true;
}

function cargarOpcionesFiltroCursosEstudiantes() {
  if (!filtroCursoEstudiante) return;

  const cursoSeleccionadoActual = filtroCursoEstudiante.value;

  const cursosDisponibles = [
    ...new Set(
      estudiantesCargados
        .map((estudiante) => String(estudiante.cursoNombre || "").trim())
        .filter(Boolean),
    ),
  ].sort((a, b) =>
    a.localeCompare(b, "es", {
      numeric: true,
    }),
  );

  filtroCursoEstudiante.replaceChildren(
    new Option("Todos los cursos", ""),
    new Option("Sin asignar", CURSO_SIN_ASIGNAR),
  );

  cursosDisponibles.forEach((cursoNombre) => {
    const opcion = document.createElement("option");

    opcion.value = cursoNombre;
    opcion.textContent = cursoNombre;

    filtroCursoEstudiante.appendChild(opcion);
  });

  if (cursoSeleccionadoActual === CURSO_SIN_ASIGNAR ||
      cursosDisponibles.includes(cursoSeleccionadoActual)) {
    filtroCursoEstudiante.value = cursoSeleccionadoActual;
  }
}

async function registrarUsuario(event) {
  event.preventDefault();

  if (!usuarioSoporte) {
    mostrarMensajeRegistro("Esperando validación de sesión.", "error");
    return;
  }

  const datos = new FormData(formulario);

  const nombreCompleto = String(datos.get("nombreCompleto") || "").trim();
  const correo = normalizarCorreo(datos.get("correo"));
  const rol = String(datos.get("rol") || "")
    .trim()
    .toUpperCase();

  const rolesAdicionales = checksRolesAdicionalesUsuario
    .filter((checkbox) => checkbox.checked && !checkbox.disabled)
    .map((checkbox) =>
      String(checkbox.value || "")
        .trim()
        .toUpperCase(),
    );

  const roles = Array.from(new Set([rol, ...rolesAdicionales])).filter(Boolean);

  const tipoVinculo = String(datos.get("tipoVinculo") || "").trim();
  const fechaFinAcceso = String(datos.get("fechaFinAcceso") || "").trim();
  const dni = String(datos.get("dni") || "")
    .replace(/\D/g, "")
    .trim();
  if (!nombreCompleto || !correo || !rol) {
    mostrarMensajeRegistro(
      "Completá nombre, correo y rol antes de registrar.",
      "error",
    );
    return;
  }
  if (dni && (dni.length < 7 || dni.length > 8)) {
    mostrarMensajeRegistro(
      "El DNI debe tener entre 7 y 8 números, sin puntos.",
      "error",
    );
    return;
  }
  const situacionesRevistaValidas = [
    "TITULAR",
    "INTERINO",
    "REEMPLAZANTE",
    "CURSANDO",
    "CURSADA_COMPLETA",
    "APOYO_EXTERNO",
  ];

  if (!situacionesRevistaValidas.includes(tipoVinculo)) {
    mostrarMensajeRegistro(
      "Seleccioná una Situación de Revista válida.",
      "error",
    );
    return;
  }
  if ((rol === "DOCENTE_APOYO") !== (tipoVinculo === "APOYO_EXTERNO")) {
    mostrarMensajeRegistro("La situación Docente de Apoyo corresponde únicamente al rol DOCENTE DE APOYO.", "error");
    return;
  }
  if (
    ![
      "ALUMNO",
      "DOCENTE",
      "DOCENTE_APOYO",
      "SOPORTE",
      "PRECEPTORIA",
      "SECRETARIA",
      "ASISTENTE_ADMINISTRATIVO",
      "DIRECCION",
    ].includes(rol)
  ) {
    mostrarMensajeRegistro("El rol seleccionado no es válido.", "error");
    return;
  }

  btnRegistrar.disabled = true;
  mostrarMensajeRegistro("Verificando usuario...");

  try {
    const referencia = doc(db, "usuarios", correo);
    const existente = await getDoc(referencia);

    if (existente.exists()) {
      mostrarMensajeRegistro(
        "Ya existe un usuario registrado con ese correo. No se modificó nada.",
        "error",
      );
      return;
    }

    await setDoc(referencia, {
      correo,
      nombreCompleto,
      rol,
      roles,
      estado: "ACTIVO",
      tipoVinculo,
      dni: dni || null,
      fechaFinAcceso: fechaFinAcceso || null,
      fechaAlta: serverTimestamp(),
      actualizadoEn: serverTimestamp(),
      creadoPor: normalizarCorreo(usuarioSoporte.email),
    });

    formulario.reset();

    mostrarMensajeRegistro(
      "Usuario registrado correctamente. Ya puede iniciar sesión con Google.",
      "ok",
    );

    await cargarUsuarios();
  } catch (error) {
    console.error("Error al registrar usuario:", error);

    mostrarMensajeRegistro(
      "No se pudo registrar el usuario. Revisá permisos o conexión.",
      "error",
    );
  } finally {
    btnRegistrar.disabled = false;
  }
}

async function cambiarEstadoUsuario(usuario) {
  const correo = normalizarCorreo(usuario.correo);
  const correoActual = normalizarCorreo(usuarioSoporte?.email);

  if (!correo || correo === correoActual) {
    mostrarMensajeUsuarios(
      "No podés modificar el estado de tu propia cuenta desde aquí.",
      "error",
    );
    return;
  }

  const estadoActual = String(usuario.estado || "")
    .trim()
    .toUpperCase();

  const nuevoEstado = estadoActual === "ACTIVO" ? "INACTIVO" : "ACTIVO";

  const accion = nuevoEstado === "ACTIVO" ? "activar" : "desactivar";

  const resultado = await Swal.fire({
    icon: nuevoEstado === "ACTIVO" ? "question" : "warning",
    title:
      nuevoEstado === "ACTIVO" ? "¿Activar cuenta?" : "¿Desactivar cuenta?",
    html: `
    <p>Vas a ${accion} la cuenta de:</p>
    <strong>${usuario.nombreCompleto || correo}</strong>
    <p style="margin-top: 8px;">${correo}</p>
  `,
    showCancelButton: true,
    confirmButtonText:
      nuevoEstado === "ACTIVO" ? "Sí, activar" : "Sí, desactivar",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
    focusCancel: true,
  });

  if (!resultado.isConfirmed) return;

  let estadoActualizado = false;

  try {
    await updateDoc(doc(db, "usuarios", correo), {
      estado: nuevoEstado,
      actualizadoEn: serverTimestamp(),
      actualizadoPor: correoActual,
    });

    estadoActualizado = true;

    mostrarMensajeUsuarios(
      `Cuenta ${accion === "activar" ? "activada" : "desactivada"}. Sincronizando permisos...`,
    );

    await sincronizarPermisosInformesUsuarioAdmin(correo);

    mostrarMensajeUsuarios(
      `Cuenta ${accion === "activar" ? "activada" : "desactivada"} correctamente. Permisos de Informes Pedagógicos sincronizados.`,
      "ok",
    );

    await cargarUsuarios();
  } catch (error) {
    console.error("Error al cambiar estado o sincronizar permisos:", error);

    if (estadoActualizado) {
      mostrarMensajeUsuarios(
        "El estado de la cuenta se actualizó, pero la sincronización de permisos de Informes Pedagógicos quedó incompleta.",
        "error",
      );

      await cargarUsuarios();

      await Swal.fire({
        title: "Permisos sin sincronizar",
        html: `
          <p>El estado de <strong>${escaparHtml(usuario.nombreCompleto || correo)}</strong> fue actualizado.</p>
          <p>Pero no se pudo completar la sincronización de permisos de Informes Pedagógicos.</p>
          <p><strong>No consideres finalizada la operación hasta corregir este punto.</strong></p>
        `,
        icon: "error",
        confirmButtonText: "Aceptar",
      });
    } else {
      mostrarMensajeUsuarios(
        "No se pudo actualizar el estado del usuario.",
        "error",
      );
    }
  }
}

function mostrarMensajeEdicion(texto, tipo = "") {
  if (!mensajeEditarUsuario) return;

  mensajeEditarUsuario.textContent = texto;
  mensajeEditarUsuario.className = `mensaje-formulario ${tipo}`.trim();
}

function abrirModalEdicion(usuario) {
  const correo = normalizarCorreo(usuario.correo);
  const correoActual = normalizarCorreo(usuarioSoporte?.email);
  const esMiCuenta = correo === correoActual;

  usuarioEnEdicion = usuario;

  editarCorreo.value = correo;
  editarCorreoVisible.value = correo;
  editarNombreCompleto.value = usuario.nombreCompleto || "";
  editarDni.value = String(usuario.dni || "")
    .replace(/\D/g, "")
    .trim();
  editarRol.value = String(usuario.rol || "")
    .trim()
    .toUpperCase();

  const rolesUsuario = obtenerRolesUsuarioAdmin(usuario);

  checksEditarRolesAdicionales.forEach((checkbox) => {
    const rolCheckbox = String(checkbox.value || "")
      .trim()
      .toUpperCase();

    checkbox.checked =
      rolCheckbox !== editarRol.value && rolesUsuario.includes(rolCheckbox);
  });

  editarTipoVinculo.value = usuario.tipoVinculo || "";
  editarFechaFinAcceso.value = usuario.fechaFinAcceso || "";

  editarRol.disabled = esMiCuenta;

  actualizarSelectorRolesEdicion();

  mostrarMensajeEdicion(
    esMiCuenta
      ? "Por seguridad, no podés cambiar los roles de tu propia cuenta."
      : "",
  );

  modalEditar.classList.add("abierta");
  modalEditar.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-abierto");

  setTimeout(() => editarNombreCompleto.focus(), 100);
}

function cerrarModalEdicion() {
  modalEditar.classList.remove("abierta");
  modalEditar.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-abierto");

  usuarioEnEdicion = null;
  formEditar.reset();
  mostrarMensajeEdicion("");
}

function editarUsuario(usuario) {
  abrirModalEdicion(usuario);
}

async function guardarEdicionUsuario(event) {
  event.preventDefault();

  if (!usuarioEnEdicion || !usuarioSoporte) {
    return;
  }

  const correo = normalizarCorreo(editarCorreo.value);
  const correoActual = normalizarCorreo(usuarioSoporte.email);
  const esMiCuenta = correo === correoActual;

  const nombreCompleto = editarNombreCompleto.value.trim();
  const rol = String(editarRol.value || "")
    .trim()
    .toUpperCase();

  const rolesAdicionales = checksEditarRolesAdicionales
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) =>
      String(checkbox.value || "")
        .trim()
        .toUpperCase(),
    );

  const rolesSeleccionados =
    ["ALUMNO", "DOCENTE_APOYO"].includes(rol)
      ? [rol]
      : Array.from(new Set([rol, ...rolesAdicionales]));

  const rolesActuales = obtenerRolesUsuarioAdmin(usuarioEnEdicion);

  const rolesActualesOrdenados = [...rolesActuales].sort();
  const rolesNuevosOrdenados = [...rolesSeleccionados].sort();

  const cambiaronRoles =
    JSON.stringify(rolesActualesOrdenados) !==
    JSON.stringify(rolesNuevosOrdenados);

  const tipoVinculo = editarTipoVinculo.value.trim();
  const situacionesRevistaValidas = [
    "TITULAR",
    "INTERINO",
    "REEMPLAZANTE",
    "CURSANDO",
    "CURSADA_COMPLETA",
    "EGRESADO",
    "APOYO_EXTERNO",
  ];

  if (!situacionesRevistaValidas.includes(tipoVinculo)) {
    mostrarMensajeEdicion(
      "Seleccioná una Situación de Revista válida.",
      "error",
    );
    return;
  }
  if ((rol === "DOCENTE_APOYO") !== (tipoVinculo === "APOYO_EXTERNO")) {
    mostrarMensajeEdicion("La situación Docente de Apoyo corresponde únicamente al rol DOCENTE DE APOYO.", "error");
    return;
  }

  const fechaFinAcceso = editarFechaFinAcceso.value.trim();
  const dni = String(editarDni.value || "")
    .replace(/\D/g, "")
    .trim();

  if (!nombreCompleto || !rol) {
    mostrarMensajeEdicion("Completá nombre y rol antes de guardar.", "error");
    return;
  }

  if (dni && (dni.length < 7 || dni.length > 8)) {
    mostrarMensajeEdicion(
      "El DNI debe tener entre 7 y 8 números, sin puntos.",
      "error",
    );
    return;
  }

  if (
    ![
      "ALUMNO",
      "DOCENTE",
      "DOCENTE_APOYO",
      "SOPORTE",
      "PRECEPTORIA",
      "SECRETARIA",
      "ASISTENTE_ADMINISTRATIVO",
      "DIRECCION",
    ].includes(rol)
  ) {
    mostrarMensajeEdicion("El rol seleccionado no es válido.", "error");
    return;
  }

  const rolesValidos = [
    "ALUMNO",
    "DOCENTE",
    "DOCENTE_APOYO",
    "SOPORTE",
    "PRECEPTORIA",
    "SECRETARIA",
    "ASISTENTE_ADMINISTRATIVO",
    "DIRECCION",
  ];

  if (
    rolesSeleccionados.some(
      (rolSeleccionado) => !rolesValidos.includes(rolSeleccionado),
    )
  ) {
    mostrarMensajeEdicion(
      "La selección de roles contiene un valor no válido.",
      "error",
    );
    return;
  }

  if (rolesSeleccionados.some(r => ["ALUMNO", "DOCENTE_APOYO"].includes(r)) && rolesSeleccionados.length > 1) {
    mostrarMensajeEdicion(
      "El rol ALUMNO no puede combinarse con otros roles.",
      "error",
    );
    return;
  }

  if (esMiCuenta) {
    const rolesSinCambios = !cambiaronRoles;

    if (rol !== "SOPORTE" || !rolesSinCambios) {
      mostrarMensajeEdicion(
        "No podés modificar los roles de tu propia cuenta desde este panel.",
        "error",
      );
      return;
    }
  }

  btnGuardarEdicion.disabled = true;
  mostrarMensajeEdicion("Guardando cambios...");

  let usuarioActualizado = false;

  try {
    await updateDoc(doc(db, "usuarios", correo), {
      nombreCompleto,
      rol,
      roles: rolesSeleccionados,
      tipoVinculo,
      dni: dni || null,
      fechaFinAcceso: fechaFinAcceso || null,
      actualizadoEn: serverTimestamp(),
      actualizadoPor: correoActual,
    });

    usuarioActualizado = true;

    if (cambiaronRoles) {
      mostrarMensajeEdicion(
        "Roles guardados. Sincronizando permisos de Informes Pedagógicos...",
      );

      await sincronizarPermisosInformesUsuarioAdmin(correo);
    }

    cerrarModalEdicion();

    mostrarMensajeUsuarios(
      cambiaronRoles
        ? "Usuario actualizado correctamente. Permisos de Informes Pedagógicos sincronizados."
        : "Usuario actualizado correctamente.",
      "ok",
    );

    await cargarUsuarios();
  } catch (error) {
    console.error("Error al editar usuario o sincronizar permisos:", error);

    if (usuarioActualizado && cambiaronRoles) {
      mostrarMensajeEdicion(
        "Los roles se guardaron, pero la sincronización de permisos de Informes Pedagógicos quedó incompleta. Podés volver a presionar Guardar cambios para reintentar.",
        "error",
      );

      await Swal.fire({
        title: "Permisos sin sincronizar",
        html: `
          <p>Los cambios de roles de <strong>${escaparHtml(nombreCompleto || correo)}</strong> fueron guardados.</p>
          <p>Pero no se pudo completar la sincronización de permisos de Informes Pedagógicos.</p>
          <p>Volvé a presionar <strong>Guardar cambios</strong> para reintentar.</p>
        `,
        icon: "error",
        confirmButtonText: "Aceptar",
      });
    } else {
      mostrarMensajeEdicion("No se pudieron guardar los cambios.", "error");
    }
  } finally {
    btnGuardarEdicion.disabled = false;
  }
}

if (rolPrincipalUsuario) {
  rolPrincipalUsuario.addEventListener(
    "change",
    actualizarSelectorRolesAdicionales,
  );

  actualizarSelectorRolesAdicionales();
}

if (editarRol) {
  editarRol.addEventListener("change", actualizarSelectorRolesEdicion);
}

if (formulario) {
  formulario.addEventListener("submit", registrarUsuario);
}
if (btnImportarPlanEstudios) {
  btnImportarPlanEstudios.addEventListener("click", importarPlanEstudios);
}

if (btnVerEspaciosCurriculares) {
  btnVerEspaciosCurriculares.addEventListener(
    "click",
    cargarEspaciosCurriculares,
  );
}
if (asignacionCurso) {
  asignacionCurso.addEventListener("change", cargarEspaciosAsignacion);
}
if (editarAsignacionCurso) {
  editarAsignacionCurso.addEventListener("change", async () => {
    await cargarEspaciosEnSelect(
      editarAsignacionEspacio,
      editarAsignacionCurso.value,
    );
  });
}

if (formEditarAsignacion) {
  formEditarAsignacion.addEventListener("submit", guardarEdicionAsignacion);
}

if (btnCerrarEdicionAsignacion) {
  btnCerrarEdicionAsignacion.addEventListener(
    "click",
    cerrarModalEditarAsignacion,
  );
}

if (btnCancelarEdicionAsignacion) {
  btnCancelarEdicionAsignacion.addEventListener(
    "click",
    cerrarModalEditarAsignacion,
  );
}

if (modalEditarAsignacion) {
  modalEditarAsignacion.addEventListener("click", (event) => {
    if (event.target === modalEditarAsignacion) {
      cerrarModalEditarAsignacion();
    }
  });
}
if (formRegistroAsignacion) {
  formRegistroAsignacion.addEventListener("submit", registrarAsignacion);
}

if (btnVerAsignaciones) {
  btnVerAsignaciones.addEventListener("click", async () => {
    await prepararFormularioAsignaciones();
    await cargarAsignaciones();
  });
}

if (filtroCicloAsignacion) {
  filtroCicloAsignacion.addEventListener("change", () => {
    cargarCursosFiltroAsignaciones(asignacionesDelCiclo());
    aplicarFiltrosAsignaciones();
  });
}

if (filtroCursoAsignacion) {
  filtroCursoAsignacion.addEventListener("change", aplicarFiltrosAsignaciones);
}

if (buscarDocenteAsignacion) {
  buscarDocenteAsignacion.addEventListener("input", aplicarFiltrosAsignaciones);
}

if (btnRegistrarAsignacion) {
  if (asignacionDocente) {
    limpiarSelect(
      asignacionDocente,
      "Presioná “Ver asignaciones” para cargar docentes",
    );
  }

  if (asignacionCurso) {
    limpiarSelect(
      asignacionCurso,
      "Presioná “Ver asignaciones” para cargar cursos",
    );
  }

  if (asignacionEspacio) {
    limpiarSelect(asignacionEspacio, "Seleccioná primero un curso");
  }
}
if (cursoAnio) {
  cursoAnio.addEventListener("input", actualizarNombreCurso);
}

if (cursoDivision) {
  cursoDivision.addEventListener("input", actualizarNombreCurso);
  cursoDivision.addEventListener("blur", actualizarNombreCurso);
}

if (formRegistroCurso) {
  formRegistroCurso.addEventListener("submit", registrarCurso);
}

if (btnVerCursos) {
  btnVerCursos.addEventListener("click", cargarCursos);
}

if (formMesaExamenAdmin) {
  formMesaExamenAdmin.addEventListener("submit", guardarMesaExamenAdmin);
}

if (btnCancelarMesaExamenAdmin) {
  btnCancelarMesaExamenAdmin.addEventListener(
    "click",
    limpiarFormularioMesaExamenAdmin,
  );
}

if (btnActualizarMesasExamenAdmin) {
  btnActualizarMesasExamenAdmin.addEventListener("click", async () => {
    await prepararFormularioMesasExamenAdmin();
    await cargarMesasExamenAdmin();
  });
}

if (btnLimpiarPeriodoMesasAdmin) {
  btnLimpiarPeriodoMesasAdmin.addEventListener(
    "click",
    limpiarPeriodoMesasExamenAdmin,
  );
}

[
  buscarMesaExamenAdmin,
  filtroMesaExamenAdminEstado,
  filtroMesaExamenAdminPeriodo,
  filtroMesaExamenAdminCurso,
]
  .filter(Boolean)
  .forEach((control) => {
    control.addEventListener("input", aplicarFiltrosMesasExamenAdmin);
    control.addEventListener("change", aplicarFiltrosMesasExamenAdmin);
  });

if (cuerpoTablaMesasExamenAdmin) {
  cuerpoTablaMesasExamenAdmin.addEventListener("click", async (event) => {
    const boton = event.target.closest("button[data-accion-mesa]");

    if (!boton) return;

    const accion = boton.dataset.accionMesa;
    const idMesa = boton.dataset.idMesa;

    if (!idMesa) return;

    if (accion === "editar") {
      editarMesaExamenAdmin(idMesa);
      return;
    }

    if (accion === "estado") {
      await cambiarEstadoMesaExamenAdmin(idMesa);
      return;
    }

    if (accion === "eliminar") {
      await eliminarMesaExamenAdmin(idMesa);
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  cargarHorariosMesasExamenAdmin();
  cargarPeriodosMesasExamenAdmin();
});

if (buscarUsuario) {
  buscarUsuario.addEventListener("input", aplicarFiltrosUsuarios);
}

if (filtroRol) {
  filtroRol.addEventListener("change", aplicarFiltrosUsuarios);
}

if (buscarEstudiante) {
  buscarEstudiante.addEventListener("input", aplicarFiltrosEstudiantes);
}

if (filtroCursoEstudiante) {
  filtroCursoEstudiante.addEventListener("change", aplicarFiltrosEstudiantes);
}

if (filtroCicloLectivoEstudiante) {
  filtroCicloLectivoEstudiante.addEventListener(
    "change",
    aplicarFiltrosEstudiantes,
  );
}

if (filtroEstadoEstudiante) {
  filtroEstadoEstudiante.addEventListener("change", aplicarFiltrosEstudiantes);
}

if (filtroEstado) {
  filtroEstado.addEventListener("change", aplicarFiltrosUsuarios);
}
if (btnVerUsuarios) {
  btnVerUsuarios.addEventListener("click", cargarUsuarios);
}

if (btnVerEstudiantes) {
  btnVerEstudiantes.addEventListener("click", cargarEstudiantes);
}


if (btnImportarCursosAlumnos) {
  btnImportarCursosAlumnos.addEventListener("click", () => {
    archivoImportacionCursosAlumnos.click();
  });
}

function validarFilasImportacionCursosAlumnos(filas) {
  const encabezadosObligatorios = [
    "CORREO_DE_ACCESO",
    "ANIO",
    "DIVISION",
    "GRUPO",
  ];

  const encabezadosArchivo = Object.keys(filas[0] || {});

  const encabezadosFaltantes = encabezadosObligatorios.filter(
    (encabezado) => !encabezadosArchivo.includes(encabezado),
  );

  if (encabezadosFaltantes.length) {
    return {
      correcto: false,
      tipo: "ENCABEZADOS",
      errores: encabezadosFaltantes,
      asignacionesValidas: [],
    };
  }

  const errores = [];
  const asignacionesValidas = [];

  filas.forEach((fila, indice) => {
    const numeroFilaExcel = indice + 2;

    const correo = String(fila.CORREO_DE_ACCESO || "")
      .trim()
      .toLowerCase();

    const anio = Number(fila.ANIO || 0);

    const division = String(fila.DIVISION || "")
      .trim()
      .toUpperCase();

    const grupoTaller = String(fila.GRUPO || "")
      .trim()
      .toUpperCase();

    const erroresFila = [];

    if (!correo) {
      erroresFila.push("falta el correo de acceso");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      erroresFila.push("el correo no tiene un formato válido");
    }

    if (!Number.isInteger(anio) || anio < 1 || anio > 6) {
      erroresFila.push("el año debe ser un número entre 1 y 6");
    }

    if (!division) {
      erroresFila.push("falta la división");
    }

    if (grupoTaller && !["G1", "G2"].includes(grupoTaller)) {
      erroresFila.push("el grupo debe ser G1, G2 o quedar vacío");
    }

    if (erroresFila.length) {
      errores.push({
        fila: numeroFilaExcel,
        detalle: erroresFila.join(", "),
      });

      return;
    }

    asignacionesValidas.push({
      correo,
      anio,
      division,
      grupoTaller: grupoTaller || null,
    });
  });

  return {
    correcto: errores.length === 0,
    tipo: "DATOS",
    errores,
    asignacionesValidas,
  };
}

async function revisarAsignacionesCursosAlumnos(asignaciones) {
  const correosRepetidos = [];
  const correosVistos = new Set();

  asignaciones.forEach((asignacion) => {
    if (correosVistos.has(asignacion.correo)) {
      correosRepetidos.push(asignacion.correo);
    }

    correosVistos.add(asignacion.correo);
  });

  const asignacionesSinDuplicados = asignaciones.filter(
    (asignacion, indice) =>
      asignaciones.findIndex((item) => item.correo === asignacion.correo) ===
      indice,
  );

  const consultaCursos = await getDocs(collection(db, "cursos"));

  const cursosActivos = consultaCursos.docs
    .map((documento) => ({
      id: documento.id,
      ...documento.data(),
    }))
    .filter(
      (curso) =>
        String(curso.estado || "ACTIVO")
          .trim()
          .toUpperCase() === "ACTIVO",
    );

  const resultados = await Promise.all(
    asignacionesSinDuplicados.map(async (asignacion) => {
      const referenciaUsuario = doc(db, "usuarios", asignacion.correo);

      const documentoUsuario = await getDoc(referenciaUsuario);

      if (!documentoUsuario.exists()) {
        return {
          ...asignacion,
          estadoRevision: "NO_EXISTE",
        };
      }

      const usuario = documentoUsuario.data();

      if (
        !activoCursando(usuario)
      ) {
        return {
          ...asignacion,
          nombreCompleto: usuario.nombreCompleto || "",
          estadoRevision: "NO_ES_ALUMNO",
        };
      }

      const curso = cursosActivos.find(
        (item) =>
          Number(item.anio) === asignacion.anio &&
          String(item.division || "")
            .trim()
            .toUpperCase() === asignacion.division,
      );

      if (!curso) {
        return {
          ...asignacion,
          nombreCompleto: usuario.nombreCompleto || "",
          estadoRevision: "CURSO_INEXISTENTE",
        };
      }

      return {
        ...asignacion,
        nombreCompleto: usuario.nombreCompleto || "",
        cursoId: curso.id,
        cursoNombre:
          curso.nombre || `${asignacion.anio}º ${asignacion.division}`,
        cicloLectivo: Number(usuario.cicloLectivo) || null,
        yaTeniaCurso: Boolean(usuario.cursoId),
        perfil: usuario,
        estadoRevision: "CORRECTO",
      };
    }),
  );

  return {
    correctas: resultados.filter((item) => item.estadoRevision === "CORRECTO"),
    correosInexistentes: resultados.filter(
      (item) => item.estadoRevision === "NO_EXISTE",
    ),
    noSonAlumnos: resultados.filter(
      (item) => item.estadoRevision === "NO_ES_ALUMNO",
    ),
    cursosInexistentes: resultados.filter(
      (item) => item.estadoRevision === "CURSO_INEXISTENTE",
    ),
    correosRepetidos: [...new Set(correosRepetidos)],
  };
}

// La elección se toma una vez por archivo, no por estudiante.
async function elegirCicloMatriculaImportacion(vigente) {
  const r=await Swal.fire({title:"Ciclo lectivo de matrícula",icon:"question",
    input:"select",inputOptions:{[vigente]:`${vigente} (vigente)`,[vigente+1]:`${vigente+1} (siguiente)`},
    inputPlaceholder:"Seleccioná el ciclo",showCancelButton:true,confirmButtonText:"Continuar",
    inputValidator:v=>[vigente,vigente+1].includes(Number(v))?undefined:"Seleccioná el ciclo de destino.",
    text:"Las primeras matrículas se registrarán como INGRESANTE (1°) o DE OTRA ESCUELA (2° a 6°). Confirmá que sean incorporaciones reales. Las matrículas anteriores no se cambiarán de año."});
  return r.isConfirmed?Number(r.value):null;
}
async function ejecutarImportacionSegura(filas,operacion) {
  const resultados=[];
  // Cada usuario es atómico; hasta 5 operaciones independientes a la vez.
  for(let i=0;i<filas.length;i+=5) {
    const lote=await Promise.all(filas.slice(i,i+5).map(async fila=>{
      try {return {fila,ok:true,...await operacion(fila)};}
      catch(error){return {fila,ok:false,error:error.message||"No se pudo guardar"};}
    }));
    resultados.push(...lote);
  }
  return resultados;
}
async function mostrarResultadoImportacion(resultados, titulo) {
  const ok=resultados.filter(x=>x.ok), errores=resultados.filter(x=>!x.ok);
  const detalle=errores.slice(0,25).map(x=>`<li>${escaparHtml(x.fila.correo)}: ${escaparHtml(x.error)}</li>`).join("");
  await Swal.fire({title:titulo,icon:errores.length?"warning":"success",html:
    `<p>Operaciones completadas: <strong>${ok.length}</strong>. Pendientes/error: <strong>${errores.length}</strong>.</p>`+
    (resultados.avisos?.length?`<p>Nóminas de Taller conservadas o pendientes: ${resultados.avisos.map(escaparHtml).join(", ")}. Revisá el Registro de Calificaciones cuando corresponda.</p>`:"")+
    (errores.length?`<p>La importación puede reintentarse sin sobrescribir matrículas registradas. ${errores.length>25?"Se muestran los primeros 25 errores.":""}</p><ul style="text-align:left">${detalle}</ul>`:""),
    confirmButtonText:"Aceptar"});
}
async function sincronizarCursosImportados(resultados,ciclo,vigente) {
  if(ciclo!==vigente)return;
  const ids=[...new Set(resultados.filter(x=>x.ok&&x.inicial).map(x=>x.fila.cursoId).filter(Boolean))];
  resultados.avisos=[];
  for(const id of ids) {
    try {
      const r=await sincronizarAlumnosRegistroCalificacionesCursoActual(id,ciclo);
      if(r.motivo==="TRANSICION")resultados.avisos.push(id);
    }
    catch(error){resultados.avisos.push(id);console.warn("Matrícula guardada; nómina de Taller pendiente de sincronización.",error);}
  }
}
async function importarAsignacionesCursosAlumnos(asignaciones,ciclo,vigente) {
  const resultados=await ejecutarImportacionSegura(asignaciones,async a=>{
    const curso={id:a.cursoId,anio:a.anio,division:a.division,nombre:a.cursoNombre,estado:"ACTIVO"};
    const destino=datosMatricula(curso,ciclo,a.grupoTaller);
    const decision=evaluarAsignacion(a.perfil,destino,vigente,{permitirCambios:true});
    if(decision==="SIN_CAMBIOS")return {sinCambios:true};
    if(decision==="INICIAL") {
      await asignarIngresante({db,estudianteId:a.correo,cursoId:a.cursoId,division:a.division,anio:a.anio,grupoTaller:a.grupoTaller,
        cicloDestino:ciclo,cicloEsperado:vigente,tipo:clasificarIngreso(a.anio),sdk:{doc,runTransaction,serverTimestamp}});
      return {inicial:true};
    }
    if(decision==="CAMBIO") {
      await cambiarSeccionEstudiante({db,estudiante:{...a.perfil,correo:a.correo},curso,anio:a.anio,division:a.division,grupoTaller:a.grupoTaller,
        cicloDestino:ciclo,cicloEsperado:vigente,actor:normalizarCorreo(usuarioSoporte.email),sdk:{doc,runTransaction,serverTimestamp}});
      return {cambio:true};
    }
    throw Error("Matrícula no compatible. Usá Cambio de Ciclo o revisá la ficha.");
  });
  await sincronizarCursosImportados(resultados,ciclo,vigente);
  return resultados;
}

if (archivoImportacionCursosAlumnos) {
  archivoImportacionCursosAlumnos.addEventListener("change", async () => {
    const archivo = archivoImportacionCursosAlumnos.files[0];

    if (!archivo) return;

    if (!window.XLSX) {
      await Swal.fire({
        title: "Lector de Excel no disponible",
        text: "Recargá la página e intentá nuevamente.",
        icon: "error",
        confirmButtonText: "Aceptar",
      });

      archivoImportacionCursosAlumnos.value = "";
      return;
    }

    try {
      const datosArchivo = await archivo.arrayBuffer();

      const libro = XLSX.read(datosArchivo, {
        type: "array",
      });

      const nombrePrimeraHoja = libro.SheetNames[0];
      const hoja = libro.Sheets[nombrePrimeraHoja];

      const filas = XLSX.utils.sheet_to_json(hoja, {
        defval: "",
      });

      if (!filas.length) {
        await Swal.fire({
          title: "Archivo sin datos",
          text: "No se encontraron filas con estudiantes en la primera hoja.",
          icon: "warning",
          confirmButtonText: "Aceptar",
        });

        return;
      }

      const validacionCursos = validarFilasImportacionCursosAlumnos(filas);

      if (!validacionCursos.correcto) {
        if (validacionCursos.tipo === "ENCABEZADOS") {
          await Swal.fire({
            title: "Columnas faltantes",
            html: `
        <p>El archivo no tiene todas las columnas necesarias.</p>
        <p><strong>Faltan:</strong></p>
        <p>${validacionCursos.errores.join("<br>")}</p>
      `,
            icon: "error",
            confirmButtonText: "Aceptar",
          });

          return;
        }

        const detalleErrores = validacionCursos.errores
          .slice(0, 8)
          .map(
            (errorFila) =>
              `<li><strong>Fila ${errorFila.fila}:</strong> ${errorFila.detalle}</li>`,
          )
          .join("");

        const textoExtra =
          validacionCursos.errores.length > 8
            ? `<p>Y ${validacionCursos.errores.length - 8} error(es) más.</p>`
            : "";

        await Swal.fire({
          title: "Hay datos para corregir",
          html: `
      <p>No se modificó ningún estudiante.</p>
      <ul style="text-align:left; margin-top:12px;">
        ${detalleErrores}
      </ul>
      ${textoExtra}
    `,
          icon: "warning",
          confirmButtonText: "Aceptar",
        });

        return;
      }

      const revisionCursos = await revisarAsignacionesCursosAlumnos(
        validacionCursos.asignacionesValidas,
      );

      if (!revisionCursos.correctas.length) {
        await Swal.fire({
          title: "No hay asignaciones válidas para importar",
          text: "Revisá los errores informados antes de continuar.",
          icon: "info",
          confirmButtonText: "Aceptar",
        });

        return;
      }

      if(revisionCursos.correosRepetidos.length) {
        await Swal.fire({title:"Correos repetidos",text:"Corregí el archivo antes de importarlo. No se realizaron escrituras.",icon:"warning"});
        return;
      }
      const vigente=await obtenerCicloVigente(db), ciclo=await elegirCicloMatriculaImportacion(vigente);
      if(ciclo===null)return;
      const conDecision=revisionCursos.correctas.map(a=>({...a,decision:evaluarAsignacion(a.perfil,
        datosMatricula({id:a.cursoId,anio:a.anio,division:a.division,nombre:a.cursoNombre,estado:"ACTIVO"},ciclo,a.grupoTaller),vigente,{permitirCambios:true})}));
      const aplicar=conDecision.filter(a=>["INICIAL","CAMBIO"].includes(a.decision));
      const revisar=conDecision.filter(a=>a.decision==="REVISAR");
      const noCambian=conDecision.filter(a=>a.decision==="SIN_CAMBIOS");
      const omitidos=revisionCursos.correosInexistentes.length+revisionCursos.noSonAlumnos.length+revisionCursos.cursosInexistentes.length;
      const detalle=revisar.slice(0,12).map(a=>`<li>${escaparHtml(a.correo)} — matrícula de otro año/ciclo o incompleta</li>`).join("");
      const confirmar=await Swal.fire({title:`Asignar matrículas · ${ciclo}`,icon:"warning",showCancelButton:true,
        html:`<p>Primeras matrículas: <strong>${aplicar.filter(a=>a.decision==="INICIAL").length}</strong>.</p>
          <p>Cambios de sección/grupo del mismo año y ciclo: <strong>${aplicar.filter(a=>a.decision==="CAMBIO").length}</strong>.</p>
          <p>Sin cambios: ${noCambian.length}. Omitidos por datos inválidos: ${omitidos}. Matrículas protegidas: ${revisar.length}.</p>
          ${detalle?`<ul style="text-align:left">${detalle}</ul>`:""}
          <p>Los movimientos académicos anteriores no se reemplazan. Confirmá que las primeras matrículas sean ingresos reales.</p>`,
        confirmButtonText:`Aplicar ${aplicar.length} operaciones`,cancelButtonText:"Cancelar"});
      if(!confirmar.isConfirmed||!aplicar.length)return;
      try {
        Swal.fire({title:"Asignando matrículas…",allowOutsideClick:false,allowEscapeKey:false,didOpen:()=>Swal.showLoading()});
        const resultados=await importarAsignacionesCursosAlumnos(aplicar,ciclo,vigente);
        await mostrarResultadoImportacion(resultados,"Asignación de matrículas");
        await cargarEstudiantes();
      } catch (error) {
        console.error("Error al importar asignaciones de cursos:", error);

        await Swal.fire({
          title: "No se pudo completar la asignación",
          text: "No se pudieron actualizar los estudiantes. Revisá conexión, permisos y volvé a intentarlo.",
          icon: "error",
          confirmButtonText: "Aceptar",
        });
      }
    } catch (error) {
      console.error("Error al leer archivo de cursos de alumnos:", error);

      await Swal.fire({
        title: "No se pudo leer el archivo",
        text: "Verificá que sea un Excel o CSV válido e intentá nuevamente.",
        icon: "error",
        confirmButtonText: "Aceptar",
      });
    } finally {
      archivoImportacionCursosAlumnos.value = "";
    }
  });
}

btnImportarUsuarios.addEventListener("click", () => {
  archivoImportacionUsuarios.click();
});
function validarFilasImportacionUsuarios(filas) {
  const encabezadosObligatorios = [
    "NOMBRE_COMPLETO",
    "CORREO_DE_ACCESO",
    "DNI",
    "ROL",
    "SITUACION_DE_REVISTA",
    "FECHA_FINALIZACION",
    "ANIO",
    "DIVISION",
    "GRUPO",
  ];

  const rolesValidos = [
    "ALUMNO",
    "DOCENTE",
    "DOCENTE_APOYO",
    "SOPORTE",
    "PRECEPTORIA",
    "ASISTENTE_ADMINISTRATIVO",
    "SECRETARIA",
    "DIRECCION",
  ];

  const situacionesValidas = [
    "TITULAR",
    "INTERINO",
    "REEMPLAZANTE",
    "CURSANDO",
    "CURSADA_COMPLETA",
    "APOYO_EXTERNO",
  ];

  const encabezadosArchivo = Object.keys(filas[0] || {});

  const encabezadosFaltantes = encabezadosObligatorios.filter(
    (encabezado) => !encabezadosArchivo.includes(encabezado),
  );

  if (encabezadosFaltantes.length) {
    return {
      correcto: false,
      tipo: "ENCABEZADOS",
      errores: encabezadosFaltantes,
      usuariosValidos: [],
    };
  }

  const errores = [];
  const usuariosValidos = [];

  filas.forEach((fila, indice) => {
    const numeroFilaExcel = indice + 2;

    const nombreCompleto = String(fila.NOMBRE_COMPLETO || "").trim();

    const correo = String(fila.CORREO_DE_ACCESO || "")
      .trim()
      .toLowerCase();

    const dni = String(fila.DNI || "")
      .replace(/\D/g, "")
      .trim();

    const rol = String(fila.ROL || "")
      .trim()
      .toUpperCase();

    const situacionRevista = String(fila.SITUACION_DE_REVISTA || "")
      .trim()
      .toUpperCase();

    const anioTexto = String(fila.ANIO ?? "").trim();
    const anio = anioTexto ? Number(anioTexto) : null;

    const division = String(fila.DIVISION || "")
      .trim()
      .toUpperCase();

    const grupoTaller = String(fila.GRUPO || "")
      .trim()
      .toUpperCase();

    let fechaFinalizacion = fila.FECHA_FINALIZACION || "";

    if (fechaFinalizacion instanceof Date) {
      fechaFinalizacion = fechaFinalizacion.toISOString().slice(0, 10);
    } else if (typeof fechaFinalizacion === "number") {
      const fechaExcel = XLSX.SSF.parse_date_code(fechaFinalizacion);

      fechaFinalizacion = fechaExcel
        ? `${fechaExcel.y}-${String(fechaExcel.m).padStart(2, "0")}-${String(
            fechaExcel.d,
          ).padStart(2, "0")}`
        : "";
    } else {
      fechaFinalizacion = String(fechaFinalizacion).trim();
    }

    const erroresFila = [];

    if (!nombreCompleto) {
      erroresFila.push("falta el nombre completo");
    }

    if (!correo) {
      erroresFila.push("falta el correo de acceso");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      erroresFila.push("el correo no tiene un formato válido");
    }

    if (dni && (dni.length < 7 || dni.length > 8)) {
      erroresFila.push("el DNI debe tener entre 7 y 8 números");
    }

    if (!rolesValidos.includes(rol)) {
      erroresFila.push("el rol no es válido");
    }

    if (!situacionesValidas.includes(situacionRevista)) {
      erroresFila.push("la situación de revista no es válida");
    }
    if ((rol === "DOCENTE_APOYO") !== (situacionRevista === "APOYO_EXTERNO")) {
      erroresFila.push("el rol Docente de Apoyo requiere la situación APOYO_EXTERNO");
    }

    if (fechaFinalizacion && !/^\d{4}-\d{2}-\d{2}$/.test(fechaFinalizacion)) {
      erroresFila.push("la fecha debe tener formato AAAA-MM-DD");
    }

    if (rol === "ALUMNO") {
      const estaCursando = situacionRevista === "CURSANDO";
      const tieneAlgunDatoCurso = anioTexto || division || grupoTaller;

      if (!["CURSANDO","CURSADA_COMPLETA"].includes(situacionRevista)) erroresFila.push("situación de revista incompatible con ALUMNO");
      if (!estaCursando && tieneAlgunDatoCurso) erroresFila.push("una Cursada Completa no se asigna a curso");
      if (tieneAlgunDatoCurso) {
        if (!Number.isInteger(anio) || anio < 1 || anio > 6) {
          erroresFila.push("para ALUMNO, ANIO debe ser un número entre 1 y 6");
        }

        if (!division) {
          erroresFila.push("para ALUMNO, falta DIVISION");
        }
      }

      if (grupoTaller && !["G1", "G2"].includes(grupoTaller)) {
        erroresFila.push("GRUPO debe ser G1, G2 o quedar vacío");
      }
    }

    if (erroresFila.length) {
      errores.push({
        fila: numeroFilaExcel,
        detalle: erroresFila.join(", "),
      });

      return;
    }

    usuariosValidos.push({
      filaExcel: numeroFilaExcel,
      nombreCompleto,
      correo,
      dni: dni || null,
      rol,
      tipoVinculo: situacionRevista,
      fechaFinAcceso: fechaFinalizacion || null,
      anio: rol === "ALUMNO" ? anio : null,
      division: rol === "ALUMNO" ? division : "",
      grupoTaller: rol === "ALUMNO" ? grupoTaller || null : null,
    });
  });

  return {
    correcto: errores.length === 0,
    tipo: "DATOS",
    errores,
    usuariosValidos,
  };
}

async function resolverCursosImportacionUsuarios(usuarios) {
  const resultadoCursos = await getDocs(collection(db, "cursos"));

  const cursosActivos = resultadoCursos.docs
    .map((documento) => ({
      id: documento.id,
      ...documento.data(),
    }))
    .filter(
      (curso) =>
        String(curso.estado || "ACTIVO")
          .trim()
          .toUpperCase() === "ACTIVO",
    );

  const errores = [];
  const usuariosPreparados = usuarios.map((usuario) => {
    if (usuario.rol !== "ALUMNO") {
      return usuario;
    }

    const tieneCurso = Number.isInteger(usuario.anio) && usuario.division;

    if (!tieneCurso) {
      return usuario;
    }

    const curso = cursosActivos.find(
      (item) =>
        Number(item.anio) === usuario.anio &&
        String(item.division || "")
          .trim()
          .toUpperCase() === usuario.division,
    );

    if (!curso) {
      errores.push({
        fila: usuario.filaExcel,
        detalle: `no existe un curso ACTIVO para ${usuario.anio}º ${usuario.division}`,
      });

      return usuario;
    }

    return {
      ...usuario,
      cursoId: curso.id,
      cursoNombre:
        String(curso.nombre || "").trim() ||
        `${usuario.anio}º ${usuario.division}`,
    };
  });

  return {
    correcto: errores.length === 0,
    errores,
    usuariosPreparados,
  };
}

function normalizarTextoComparacion(valor) {
  return String(valor ?? "").trim();
}

function prepararActualizacionUsuarioExistente(usuario) {
  const actual = usuario.datosExistentes || {};
  const cambios = {};

  const nombreActual = normalizarTextoComparacion(actual.nombreCompleto);
  const dniActual = normalizarTextoComparacion(actual.dni).replace(/\D/g, "");
  const rolActual = normalizarTextoComparacion(actual.rol).toUpperCase();
  const tipoVinculoActual = normalizarTextoComparacion(
    actual.tipoVinculo,
  ).toUpperCase();
  const fechaFinActual = normalizarTextoComparacion(actual.fechaFinAcceso);
  const correoActual = normalizarCorreo(actual.correo);
  const estadoActual = normalizarTextoComparacion(actual.estado).toUpperCase();

  if (!correoActual) {
    cambios.correo = usuario.correo;
  }

  if (!estadoActual && usuario.rol !== "ALUMNO") {
    cambios.estado = "ACTIVO";
  }

  if (!nombreActual && usuario.nombreCompleto) {
    cambios.nombreCompleto = usuario.nombreCompleto;
  }

  if (!dniActual && usuario.dni) {
    cambios.dni = usuario.dni;
  }

  if (!rolActual && usuario.rol) {
    cambios.rol = usuario.rol;
  }

  const rolEfectivo = rolActual || usuario.rol;
  const rolesActuales = Array.isArray(actual.roles)
    ? actual.roles
        .map((rol) => normalizarTextoComparacion(rol).toUpperCase())
        .filter(Boolean)
    : [];

  if (!rolesActuales.length && rolEfectivo) {
    cambios.roles = [rolEfectivo];
  }

  if (usuario.rol !== "ALUMNO" && usuario.tipoVinculo && tipoVinculoActual !== usuario.tipoVinculo) {
    cambios.tipoVinculo = usuario.tipoVinculo;
  }

  // Una fecha vacía en el archivo maestro no borra una fecha ya existente.
  // Si el archivo trae una fecha, se considera el dato vigente.
  if (
    usuario.fechaFinAcceso && (usuario.rol!=="ALUMNO" || !fechaFinActual) &&
    fechaFinActual !== normalizarTextoComparacion(usuario.fechaFinAcceso)
  ) {
    cambios.fechaFinAcceso = usuario.fechaFinAcceso;
  }

  // La planilla maestra jamás sobreescribe una matrícula o revista académica existente.

  if (Object.keys(cambios).length) {
    cambios.actualizadoEn = serverTimestamp();
    cambios.actualizadoPor = normalizarCorreo(usuarioSoporte.email);
  }

  return cambios;
}

async function revisarUsuariosExistentes(usuarios) {
  const correosRepetidos = [];
  const correosVistos = new Set();

  usuarios.forEach((usuario) => {
    if (correosVistos.has(usuario.correo)) {
      correosRepetidos.push(usuario.correo);
    }

    correosVistos.add(usuario.correo);
  });

  const usuariosSinDuplicados = usuarios.filter(
    (usuario, indice) =>
      usuarios.findIndex((item) => item.correo === usuario.correo) === indice,
  );

  const listado=await getDocsFromServer(collection(db,"usuarios"));
  const perfiles=listado.docs.map(d=>({id:d.id,...d.data()}));
  const porCorreo=new Map(listado.docs.map(d=>[d.id,d.data()]));
  const conflictosIdentidad=revisarIdentidades(usuarios,perfiles);
  const resultados=usuariosSinDuplicados.map(usuario=>{
    const datosExistentes=porCorreo.get(usuario.correo)||null;
    const rolExistente=normalizarTextoComparacion(datosExistentes?.rol).toUpperCase();
    return {...usuario,existe:Boolean(datosExistentes),datosExistentes,
      conflictoRol:Boolean(datosExistentes&&rolExistente&&rolExistente!==usuario.rol)};
  });

  return {
    conflictosIdentidad,
    nuevos: resultados.filter((usuario) => !usuario.existe),
    existentes: resultados.filter(
      (usuario) => usuario.existe && !usuario.conflictoRol,
    ),
    conflictosRol: resultados.filter((usuario) => usuario.conflictoRol),
    correosRepetidos: [...new Set(correosRepetidos)],
  };
}

function perfilUsuarioNuevo(usuario) {
  return {correo:usuario.correo,nombreCompleto:usuario.nombreCompleto,dni:usuario.dni||null,
    rol:usuario.rol,roles:[usuario.rol],estado:"ACTIVO",tipoVinculo:usuario.tipoVinculo,
    fechaFinAcceso:usuario.fechaFinAcceso||null,fechaAlta:serverTimestamp(),actualizadoEn:serverTimestamp(),
    creadoPor:normalizarCorreo(usuarioSoporte.email)};
}
async function importarUsuariosMaestro(usuarios,ciclo,vigente) {
  const resultados=await ejecutarImportacionSegura(usuarios,async u=>{
    const ref=doc(db,"usuarios",u.correo);
    if(!u.existe && u.rol==="ALUMNO" && u.cursoId) {
      await asignarIngresante({db,estudianteId:u.correo,cursoId:u.cursoId,division:u.division,anio:u.anio,grupoTaller:u.grupoTaller,
        cicloDestino:ciclo,cicloEsperado:vigente,tipo:clasificarIngreso(u.anio),nuevoPerfil:perfilUsuarioNuevo(u),sdk:{doc,runTransaction,serverTimestamp}});
      return {nuevo:true,inicial:true};
    }
    if(u.existe && u.decision==="INICIAL") {
      await asignarIngresante({db,estudianteId:u.correo,cursoId:u.cursoId,division:u.division,anio:u.anio,grupoTaller:u.grupoTaller,
        cicloDestino:ciclo,cicloEsperado:vigente,tipo:clasificarIngreso(u.anio),complemento:{nombreCompleto:u.nombreCompleto,dni:u.dni},sdk:{doc,runTransaction,serverTimestamp}});
      return {inicial:true};
    }
    return runTransaction(db,async tx=>{
      const snap=await tx.get(ref);
      if(!u.existe) {
        if(snap.exists())throw Error("El usuario fue creado durante la revisión. Volvé a importar.");
        tx.set(ref,perfilUsuarioNuevo(u));
        return {nuevo:true};
      }
      if(!snap.exists() || String(snap.data().rol||"").toUpperCase()!==String(u.datosExistentes.rol||"").toUpperCase()) throw Error("El usuario cambió. Volvé a consultar.");
      const cambios=prepararActualizacionUsuarioExistente({...u,datosExistentes:snap.data()});
      if(Object.keys(cambios).length)tx.update(ref,cambios);
      return {sinCambios:!Object.keys(cambios).length};
    });
  });
  await sincronizarCursosImportados(resultados,ciclo,vigente);
  return resultados;
}

archivoImportacionUsuarios.addEventListener("change", async () => {
  const archivo = archivoImportacionUsuarios.files[0];

  if (!archivo) return;

  if (!window.XLSX) {
    await Swal.fire({
      title: "Lector de Excel no disponible",
      text: "No se pudo cargar la herramienta para leer archivos. Recargá la página e intentá nuevamente.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });

    archivoImportacionUsuarios.value = "";
    return;
  }

  try {
    const datosArchivo = await archivo.arrayBuffer();

    const libro = XLSX.read(datosArchivo, {
      type: "array",
    });

    const nombrePrimeraHoja = libro.SheetNames[0];
    const hoja = libro.Sheets[nombrePrimeraHoja];

    const filas = XLSX.utils.sheet_to_json(hoja, {
      defval: "",
    });

    if (!filas.length) {
      await Swal.fire({
        title: "Archivo sin usuarios",
        text: "No se encontraron filas con datos en la primera hoja.",
        icon: "warning",
        confirmButtonText: "Aceptar",
      });

      archivoImportacionUsuarios.value = "";
      return;
    }

    const validacion = validarFilasImportacionUsuarios(filas);

    if (!validacion.correcto) {
      if (validacion.tipo === "ENCABEZADOS") {
        await Swal.fire({
          title: "Columnas faltantes",
          html: `
        <p>El archivo no tiene todas las columnas necesarias.</p>
        <p><strong>Faltan:</strong></p>
        <p>${validacion.errores.join("<br>")}</p>
      `,
          icon: "error",
          confirmButtonText: "Aceptar",
        });

        return;
      }

      const detalleErrores = validacion.errores
        .slice(0, 8)
        .map(
          (errorFila) =>
            `<li><strong>Fila ${errorFila.fila}:</strong> ${errorFila.detalle}</li>`,
        )
        .join("");

      const textoExtra =
        validacion.errores.length > 8
          ? `<p>Y ${validacion.errores.length - 8} error(es) más.</p>`
          : "";

      await Swal.fire({
        title: "Hay datos para corregir",
        html: `
      <p>No se creó ningún usuario.</p>
      <ul style="text-align:left; margin-top:12px;">
        ${detalleErrores}
      </ul>
      ${textoExtra}
    `,
        icon: "warning",
        confirmButtonText: "Aceptar",
      });

      return;
    }

    const resolucionCursos = await resolverCursosImportacionUsuarios(
      validacion.usuariosValidos,
    );

    if (!resolucionCursos.correcto) {
      const detalleErroresCursos = resolucionCursos.errores
        .slice(0, 8)
        .map(
          (errorFila) =>
            `<li><strong>Fila ${errorFila.fila}:</strong> ${errorFila.detalle}</li>`,
        )
        .join("");

      const textoExtraCursos =
        resolucionCursos.errores.length > 8
          ? `<p>Y ${resolucionCursos.errores.length - 8} error(es) más.</p>`
          : "";

      await Swal.fire({
        title: "Hay cursos que no existen",
        html: `
          <p>No se modificó ningún usuario.</p>
          <p>Revisá ANIO y DIVISION en las filas indicadas:</p>
          <ul style="text-align:left; margin-top:12px;">
            ${detalleErroresCursos}
          </ul>
          ${textoExtraCursos}
        `,
        icon: "warning",
        confirmButtonText: "Aceptar",
      });

      return;
    }

    const usuariosPreparados = resolucionCursos.usuariosPreparados;
    const alumnosPreparados = usuariosPreparados.filter(
      (usuario) => usuario.rol === "ALUMNO" && usuario.cursoId,
    );
    const revision = await revisarUsuariosExistentes(usuariosPreparados);

    if(revision.conflictosIdentidad.length) {
      await Swal.fire({title:"Identidades repetidas",icon:"warning",html:`<p>No se modificó ningún usuario.</p><ul style="text-align:left">${revision.conflictosIdentidad.slice(0,20).map(x=>`<li>${escaparHtml(x)}</li>`).join("")}</ul>`});
      return;
    }
    if (revision.conflictosRol.length) {
      const detalleConflictos = revision.conflictosRol
        .slice(0, 8)
        .map((usuario) => {
          const rolActual = normalizarTextoComparacion(
            usuario.datosExistentes?.rol,
          ).toUpperCase();

          return `<li><strong>Fila ${usuario.filaExcel}:</strong> ${usuario.correo} figura como ${rolActual} en Firestore y como ${usuario.rol} en el archivo.</li>`;
        })
        .join("");

      const textoExtraConflictos =
        revision.conflictosRol.length > 8
          ? `<p>Y ${revision.conflictosRol.length - 8} conflicto(s) de rol más.</p>`
          : "";

      await Swal.fire({
        title: "Hay roles que requieren revisión",
        html: `
          <p>No se modificó ningún usuario.</p>
          <p>
            Para evitar cambiar permisos por accidente, el importador no reemplaza
            automáticamente un rol ya existente por otro distinto.
          </p>
          <ul style="text-align:left; margin-top:12px;">
            ${detalleConflictos}
          </ul>
          ${textoExtraConflictos}
        `,
        icon: "warning",
        confirmButtonText: "Aceptar",
      });

      return;
    }

    const vigente=await obtenerCicloVigente(db);
    const ciclo=alumnosPreparados.length?await elegirCicloMatriculaImportacion(vigente):vigente;
    if(ciclo===null)return;
    const existentes=revision.existentes.map(u=>{
      const decision=u.rol==="ALUMNO"&&u.cursoId && u.tipoVinculo==="CURSANDO" ? evaluarAsignacion(u.datosExistentes,
        datosMatricula({id:u.cursoId,anio:u.anio,division:u.division,nombre:u.cursoNombre,estado:"ACTIVO"},ciclo,u.grupoTaller),vigente) : null;
      return {...u,decision};
    });
    const protegidos=existentes.filter(u=>u.decision==="REVISAR");
    const iniciales=[...revision.nuevos.filter(u=>u.rol==="ALUMNO"&&u.cursoId),...existentes.filter(u=>u.decision==="INICIAL")];
    const actualizaciones=existentes.filter(u=>u.decision==="INICIAL"||Object.keys(prepararActualizacionUsuarioExistente(u)).length);
    const aplicar=[...revision.nuevos,...actualizaciones];
    const detalle=protegidos.slice(0,12).map(u=>`<li>${escaparHtml(u.correo)}</li>`).join("");
    const confirmar=await Swal.fire({title:"Importar archivo maestro",icon:"warning",showCancelButton:true,
      html:`<p>Usuarios nuevos: <strong>${revision.nuevos.length}</strong>.</p>
        <p>Usuarios existentes a completar/actualizar: ${actualizaciones.length}.</p>
        <p>Matrículas iniciales del ciclo <strong>${ciclo}</strong>: ${iniciales.length} (${iniciales.filter(x=>x.anio===1).length} ingresantes, ${iniciales.filter(x=>x.anio!==1).length} de otra escuela).</p>
        <p>Usuarios existentes con matrícula protegida: ${protegidos.length}. No cambiaremos su curso, ciclo, grupo ni situación de revista.</p>
        ${detalle?`<ul style="text-align:left">${detalle}</ul>`:""}
        <p>Los datos no académicos de los estudiantes se completan sin reemplazar su matrícula. Para cambiar sección o grupo usá Importar cursos o Asignar curso; para promover o repetir, Cambio de ciclo.</p>`,
      confirmButtonText:"Importar",cancelButtonText:"Cancelar"});
    if(!confirmar.isConfirmed || !aplicar.length)return;
    try {
      Swal.fire({title:"Importando archivo maestro…",allowOutsideClick:false,allowEscapeKey:false,didOpen:()=>Swal.showLoading()});
      const resultados=await importarUsuariosMaestro(aplicar,ciclo,vigente);
      await mostrarResultadoImportacion(resultados,"Importación de usuarios");
      await cargarUsuarios();
      await cargarEstudiantes();
    } catch (error) {
      console.error("Error al importar archivo maestro de usuarios:", error);

      await Swal.fire({
        title: "No se pudo completar la importación",
        text: "La operación quedó incompleta. Revisá conexión y permisos antes de volver a ejecutar el archivo.",
        icon: "error",
        confirmButtonText: "Aceptar",
      });
    }
  } catch (error) {
    console.error("Error al leer archivo de importación:", error);

    await Swal.fire({
      title: "No se pudo leer el archivo",
      text: "Verificá que sea un Excel o CSV válido e intentá nuevamente.",
      icon: "error",
      confirmButtonText: "Aceptar",
    });
  } finally {
    archivoImportacionUsuarios.value = "";
  }
});

if (formEditar) {
  formEditar.addEventListener("submit", guardarEdicionUsuario);
}

if (btnCerrarEdicion) {
  btnCerrarEdicion.addEventListener("click", cerrarModalEdicion);
}

if (btnCancelarEdicion) {
  btnCancelarEdicion.addEventListener("click", cerrarModalEdicion);
}

if (modalEditar) {
  modalEditar.addEventListener("click", (event) => {
    if (event.target === modalEditar) {
      cerrarModalEdicion();
    }
  });
}

if (btnConfigurarPeriodosAsistencia && panelPeriodosAsistencia) {
  btnConfigurarPeriodosAsistencia.addEventListener("click", async () => {
    const estaOculto = panelPeriodosAsistencia.hasAttribute("hidden");

    if (estaOculto) {
      panelPeriodosAsistencia.removeAttribute("hidden");

      if (cicloLectivoPeriodos && !cicloLectivoPeriodos.value) {
        try {
          cicloLectivoPeriodos.value = await obtenerCicloVigente(db);
        } catch (error) {
          mensajePeriodosAsistencia.textContent = error.message;
          mensajePeriodosAsistencia.className = "mensaje-formulario error";
          return;
        }
      }

      await cargarPeriodosAsistencia(cicloLectivoPeriodos.value);

      panelPeriodosAsistencia.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    } else {
      panelPeriodosAsistencia.setAttribute("hidden", "");
    }
  });
}

if (cicloLectivoPeriodos) {
  cicloLectivoPeriodos.addEventListener("change", async () => {
    const cicloLectivo = Number(cicloLectivoPeriodos.value || 0);

    if (!cicloLectivo) return;

    await cargarPeriodosAsistencia(cicloLectivo);
  });
}

if (btnCerrarSesion) {
  btnCerrarSesion.addEventListener("click", async () => {
    const resultado = await Swal.fire({
      icon: "question",
      title: "¿Cerrar sesión?",
      text: "Vas a salir del Portal Institucional.",
      showCancelButton: true,
      confirmButtonText: "Sí, cerrar sesión",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      focusCancel: true,

      customClass: {
        popup: "modal-cierre-sesion-portal",
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      await signOut(auth);

      window.location.replace("../login.html");
    } catch (error) {
      console.error("Error al cerrar sesión:", error);

      Swal.fire({
        icon: "error",
        title: "No se pudo cerrar sesión",
        text: "Intentá nuevamente.",
        confirmButtonText: "Entendido",
      });
    }
  });
}

onAuthStateChanged(auth, async (user) => {
  if (!user) return;

  usuarioSoporte = user;

  try {
    const ciclo = await obtenerCicloVigente(db);
    if (asignacionCicloLectivo) {
      asignacionCicloLectivo.defaultValue = String(ciclo);
      if (!asignacionCicloLectivo.value) {
        asignacionCicloLectivo.value = String(ciclo);
      }
    }
  } catch (error) {
    console.error("Ciclo institucional no disponible:", error);
  }
});
