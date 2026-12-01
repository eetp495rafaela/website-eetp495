import { gestionarRecuperatorios } from "./recuperatorios-ui.mjs?v=rec-08";
import { trimestreEditable as trimestreEditableRec, cierrePermitido, trimestreCierre, fase as faseRec, hoyArgentina as hoyRec, cursantes, nota, notaRecuperable, notaRecuperacionValida, finalEditable } from "./recuperatorios-core.mjs?v=rec-08";
import { obtenerCicloVigente } from "./ciclo-lectivo.js";

import {
  initializeApp,
  getApp,
  getApps,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  runTransaction,
  serverTimestamp,
  FieldPath,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAARktrOpu-Rz683q4RxTK2h1nmkUaUbuA",
  authDomain: "portal-institucional-eet-fa5c7.firebaseapp.com",
  projectId: "portal-institucional-eet-fa5c7",
  storageBucket: "portal-institucional-eet-fa5c7.firebasestorage.app",
  messagingSenderId: "658183549494",
  appId: "1:658183549494:web:84fe7da91b1ea8990f1e97",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const HASH_CALIFICACIONES_TALLER_DOCENTE = "#calificaciones-taller-docente";

const tarjetaCalificacionesTallerDocente = document.getElementById(
  "tarjetaCalificacionesTallerDocente",
);

const seccionCalificacionesTallerDocente = document.getElementById(
  "calificaciones-taller-docente",
);

const cicloCalificacionesTallerDocente = document.getElementById(
  "cicloCalificacionesTallerDocente",
);

const cursoCalificacionesTallerDocente = document.getElementById(
  "cursoCalificacionesTallerDocente",
);

const grupoCalificacionesTallerDocente = document.getElementById(
  "grupoCalificacionesTallerDocente",
);

const resumenCalificacionesTallerDocente = document.getElementById(
  "resumenCalificacionesTallerDocente",
);

const vistaCalificacionesTallerDocente = document.getElementById(
  "vistaCalificacionesTallerDocente",
);

const mensajeCalificacionesTallerDocente = document.getElementById(
  "mensajeCalificacionesTallerDocente",
);

let accesosCalificacionesTallerDocente = [];
let registroCalificacionesTallerDocente = null;
let usuarioCalificacionesTallerDocente = null;
let configuracionPeriodosCalificacionesTallerDocente = null;
let trimestreEditableCalificacionesTallerDocente = 0;
let accesoEditableCalificacionesTallerDocente = null;
let espacioEditableNumeroCalificacionesTallerDocente = 0;
let cambiosPendientesCalificacionesTallerDocente = new Map();
let cambiosPendientesTrimCalificacionesTallerDocente = new Map();
let guardandoCalificacionesTallerDocente = false;

function normalizarCorreo(correo) {
  return String(correo || "")
    .trim()
    .toLowerCase();
}

function normalizarTexto(texto) {
  return String(texto || "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "_")
    .replace(/-/g, "_");
}

function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function mostrarMensaje(texto = "", tipo = "") {
  if (!mensajeCalificacionesTallerDocente) return;

  mensajeCalificacionesTallerDocente.textContent = texto;
  mensajeCalificacionesTallerDocente.className = "mensaje-formulario";

  if (tipo) {
    mensajeCalificacionesTallerDocente.classList.add(tipo);
  }
}

function mostrarVistaInformativa(texto) {
  if (!vistaCalificacionesTallerDocente) return;

  vistaCalificacionesTallerDocente.innerHTML = `
    <p class="mensaje-formulario">
      ${escaparHtml(texto)}
    </p>
  `;
}

function esAsignacionTallerPrimerCiclo(asignacion, cicloInstitucional) {
  const tipo = normalizarTexto(
    asignacion.espacioTipo ||
      asignacion.tipoEspacio ||
      asignacion.tipoHorario ||
      "",
  );

  const anio = Number(asignacion.cursoAnio || asignacion.anioCurso || 0);
  const cicloLectivo = Number(asignacion.cicloLectivo || 0);

  return (
    tipo === "TALLER" &&
    (anio === 1 || anio === 2) &&
    cicloLectivo === cicloInstitucional
  );
}

function estaReemplazoVigente(reemplazo, cicloInstitucional) {
  const estado = normalizarTexto(reemplazo.estado);
  const tipo = normalizarTexto(reemplazo.tipoHorario || reemplazo.espacioTipo);
  const fechaDesde = String(reemplazo.fechaDesde || "").trim();
  const fechaHasta = String(reemplazo.fechaHasta || "").trim();

  const hoy = new Date();
  const fechaHoy = [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, "0"),
    String(hoy.getDate()).padStart(2, "0"),
  ].join("-");

  const cicloLectivo = Number(reemplazo.cicloLectivo || 0);

  return (
    estado === "ACTIVO" &&
    tipo === "TALLER" &&
    cicloLectivo === cicloInstitucional &&
    fechaDesde &&
    fechaHasta &&
    fechaHoy >= fechaDesde &&
    fechaHoy <= fechaHasta
  );
}

function crearAccesoDesdeAsignacion(asignacion, origen = "TITULAR") {
  return {
    origen,
    asignacionId: asignacion.id || "",
    reemplazoId: asignacion.reemplazoId || "",
    cicloLectivo: Number(asignacion.cicloLectivo || 0),
    cursoId: String(asignacion.cursoId || "").trim(),
    cursoNombre:
      String(asignacion.cursoNombre || "").trim() ||
      `${Number(asignacion.cursoAnio || 0)}º ${String(
        asignacion.cursoDivision || "",
      ).trim()}`.trim(),
    cursoAnio: Number(asignacion.cursoAnio || 0),
    cursoDivision: String(asignacion.cursoDivision || "").trim(),
    espacioId: String(asignacion.espacioId || "").trim(),
    espacioNombre: String(
      asignacion.espacioNombre || asignacion.espacioCurricular || "",
    ).trim(),
  };
}

async function obtenerAccesosTitular(correoDocente, cicloInstitucional) {
  const porId = new Map();

  const consultas = [
    query(
      collection(db, "asignaciones_docentes"),
      where("docenteCorreo", "==", correoDocente),
      where("estado", "==", "ACTIVA"),
    ),
    query(
      collection(db, "asignaciones_docentes"),
      where("docenteCorreo", "==", correoDocente),
      where("estado", "==", "ACTIVO"),
    ),
  ];

  for (const consultaAsignaciones of consultas) {
    const resultado = await getDocs(consultaAsignaciones);

    resultado.forEach((documento) => {
      const datos = {
        id: documento.id,
        ...documento.data(),
      };

      if (!esAsignacionTallerPrimerCiclo(datos, cicloInstitucional)) return;

      porId.set(documento.id, crearAccesoDesdeAsignacion(datos, "TITULAR"));
    });
  }

  return Array.from(porId.values());
}

async function obtenerAccesosReemplazo(correoDocente, cicloInstitucional) {
  const consultaReemplazos = query(
    collection(db, "reemplazos_docentes"),
    where("reemplazanteCorreo", "==", correoDocente),
  );

  const resultado = await getDocs(consultaReemplazos);
  const accesos = [];

  resultado.forEach((documento) => {
    const reemplazo = {
      id: documento.id,
      ...documento.data(),
    };

    if (!estaReemplazoVigente(reemplazo, cicloInstitucional)) return;

    const anio = Number(reemplazo.cursoAnio || 0);

    if (anio !== 1 && anio !== 2) return;

    accesos.push(
      crearAccesoDesdeAsignacion(
        {
          ...reemplazo,
          id: reemplazo.asignacionTitularId || "",
          reemplazoId: documento.id,
          espacioTipo: reemplazo.tipoHorario || "TALLER",
        },
        "REEMPLAZO",
      ),
    );
  });

  return accesos;
}

function deduplicarAccesos(accesos) {
  const porClave = new Map();

  accesos.forEach((acceso) => {
    if (
      !acceso.cicloLectivo ||
      !acceso.cursoId ||
      !acceso.espacioId ||
      (acceso.cursoAnio !== 1 && acceso.cursoAnio !== 2)
    ) {
      return;
    }

    const clave = [
      acceso.cicloLectivo,
      acceso.cursoId,
      acceso.espacioId,
      acceso.origen,
      acceso.reemplazoId || acceso.asignacionId,
    ].join("__");

    if (!porClave.has(clave)) {
      porClave.set(clave, acceso);
    }
  });

  return Array.from(porClave.values());
}

function ordenarCursos(a, b) {
  const anio = Number(a.cursoAnio || 0) - Number(b.cursoAnio || 0);

  if (anio !== 0) return anio;

  const division = String(a.cursoDivision || "").localeCompare(
    String(b.cursoDivision || ""),
    "es",
    { numeric: true, sensitivity: "base" },
  );

  if (division !== 0) return division;

  return String(a.cursoNombre || "").localeCompare(
    String(b.cursoNombre || ""),
    "es",
    { numeric: true, sensitivity: "base" },
  );
}

function cargarCiclosDisponibles() {
  if (!cicloCalificacionesTallerDocente) return;

  const ciclos = Array.from(
    new Set(
      accesosCalificacionesTallerDocente
        .map((acceso) => Number(acceso.cicloLectivo || 0))
        .filter(Boolean),
    ),
  ).sort((a, b) => b - a);

  cicloCalificacionesTallerDocente.innerHTML = `
    <option value="">Seleccionar ciclo</option>
    ${ciclos
      .map(
        (ciclo) => `
          <option value="${ciclo}">
            ${ciclo}
          </option>
        `,
      )
      .join("")}
  `;

  cicloCalificacionesTallerDocente.disabled = ciclos.length === 0;
}

function cargarCursosDisponibles() {
  if (
    !cicloCalificacionesTallerDocente ||
    !cursoCalificacionesTallerDocente ||
    !grupoCalificacionesTallerDocente
  ) {
    return;
  }

  registroCalificacionesTallerDocente = null;
  configuracionPeriodosCalificacionesTallerDocente = null;
  trimestreEditableCalificacionesTallerDocente = 0;
  accesoEditableCalificacionesTallerDocente = null;
  espacioEditableNumeroCalificacionesTallerDocente = 0;
  cambiosPendientesCalificacionesTallerDocente.clear();
  cambiosPendientesTrimCalificacionesTallerDocente.clear();
  resumenCalificacionesTallerDocente.hidden = true;
  resumenCalificacionesTallerDocente.innerHTML = "";
  grupoCalificacionesTallerDocente.value = "";
  grupoCalificacionesTallerDocente.disabled = true;
  actualizarEstadoVisualEdicion();

  const ciclo = Number(cicloCalificacionesTallerDocente.value || 0);

  if (!ciclo) {
    cursoCalificacionesTallerDocente.innerHTML =
      '<option value="">Seleccioná primero un ciclo</option>';
    cursoCalificacionesTallerDocente.disabled = true;
    mostrarVistaInformativa(
      "Seleccioná un ciclo lectivo y un curso para consultar el registro.",
    );
    mostrarMensaje("");
    return;
  }

  const cursosPorId = new Map();

  accesosCalificacionesTallerDocente
    .filter((acceso) => acceso.cicloLectivo === ciclo)
    .forEach((acceso) => {
      if (!cursosPorId.has(acceso.cursoId)) {
        cursosPorId.set(acceso.cursoId, acceso);
      }
    });

  const cursos = Array.from(cursosPorId.values()).sort(ordenarCursos);

  cursoCalificacionesTallerDocente.innerHTML = `
    <option value="">Seleccionar curso</option>
    ${cursos
      .map(
        (curso) => `
          <option value="${escaparHtml(curso.cursoId)}">
            ${escaparHtml(curso.cursoNombre)}
          </option>
        `,
      )
      .join("")}
  `;

  cursoCalificacionesTallerDocente.disabled = cursos.length === 0;

  mostrarVistaInformativa(
    cursos.length
      ? "Seleccioná un curso para consultar el Registro de Calificaciones."
      : "No tenés cursos de Taller de 1.º o 2.º año para el ciclo seleccionado.",
  );

  mostrarMensaje("");
}

function prepararSeleccionGrupo() {
  if (
    !cicloCalificacionesTallerDocente ||
    !cursoCalificacionesTallerDocente ||
    !grupoCalificacionesTallerDocente
  ) {
    return;
  }

  registroCalificacionesTallerDocente = null;
  configuracionPeriodosCalificacionesTallerDocente = null;
  trimestreEditableCalificacionesTallerDocente = 0;
  accesoEditableCalificacionesTallerDocente = null;
  espacioEditableNumeroCalificacionesTallerDocente = 0;
  cambiosPendientesCalificacionesTallerDocente.clear();
  cambiosPendientesTrimCalificacionesTallerDocente.clear();
  resumenCalificacionesTallerDocente.hidden = true;
  resumenCalificacionesTallerDocente.innerHTML = "";
  grupoCalificacionesTallerDocente.value = "";
  actualizarEstadoVisualEdicion();

  const ciclo = Number(cicloCalificacionesTallerDocente.value || 0);
  const cursoId = String(cursoCalificacionesTallerDocente.value || "").trim();

  if (!ciclo || !cursoId) {
    grupoCalificacionesTallerDocente.disabled = true;
    mostrarVistaInformativa(
      "Seleccioná un ciclo lectivo y un curso para consultar el registro.",
    );
    mostrarMensaje("");
    return;
  }

  grupoCalificacionesTallerDocente.disabled = false;
  mostrarVistaInformativa(
    "Seleccioná G1, G2 o Todos para consultar el Registro de Calificaciones.",
  );
  mostrarMensaje("");
}

function obtenerValorMapa(mapa, alumnoId) {
  if (!mapa || typeof mapa !== "object") return "";

  const dato = mapa[alumnoId];

  if (dato === undefined || dato === null || dato === "") return "";

  if (typeof dato === "object" && !Array.isArray(dato)) {
    if (dato.valor !== undefined && dato.valor !== null) {
      return dato.valor;
    }

    if (dato.nota !== undefined && dato.nota !== null) {
      return dato.nota;
    }

    return "";
  }

  return dato;
}

function formatearNota(valor) {
  if (valor === undefined || valor === null || valor === "") {
    return '<span class="nota-sin-cargar">—</span>';
  }

  return escaparHtml(valor);
}

function ordenarAlumnos(a, b) {
  return String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", {
    sensitivity: "base",
  });
}

function estudianteCursaTaller(alumno) {
  const grupo = String(alumno?.grupoTaller || "")
    .trim()
    .toUpperCase();

  return grupo === "G1" || grupo === "G2";
}

function alumnoCursaTaller(registro, alumnoId) {
  return estudianteCursaTaller(registro?.alumnos?.[alumnoId]);
}

function alumnosFiltrados(registro) {
  const alumnos = Object.entries(registro.alumnos || {}).map(([id, datos]) => ({
    id,
    ...datos,
  }));

  const grupo = String(grupoCalificacionesTallerDocente?.value || "TODOS")
    .trim()
    .toUpperCase();

  return alumnos
    .filter((alumno) => {
      if (grupo === "TODOS") return true;

      return (
        String(alumno.grupoTaller || "")
          .trim()
          .toUpperCase() === grupo
      );
    })
    .sort(ordenarAlumnos);
}

function fechaArgentinaISO() {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Cordoba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const valores = Object.fromEntries(
    partes
      .filter((parte) => parte.type !== "literal")
      .map((parte) => [parte.type, parte.value]),
  );

  return `${valores.year}-${valores.month}-${valores.day}`;
}

function determinarTrimestreEditable(configuracion) {
  return trimestreEditableRec(configuracion,fechaArgentinaISO());
}

function obtenerNumeroEspacioRegistro(registro, espacioId) {
  const id = String(espacioId || "").trim();

  if (!id) return 0;
  if (String(registro.espacio1Id || "").trim() === id) return 1;
  if (String(registro.espacio2Id || "").trim() === id) return 2;
  if (String(registro.espacio3Id || "").trim() === id) return 3;

  return 0;
}

function obtenerAccesoEditableRegistro(registro) {
  const ciclo = Number(registro.cicloLectivo || 0);
  const cursoId = String(registro.cursoId || "").trim();

  const candidatos = accesosCalificacionesTallerDocente
    .filter(
      (acceso) =>
        acceso.cicloLectivo === ciclo &&
        acceso.cursoId === cursoId &&
        obtenerNumeroEspacioRegistro(registro, acceso.espacioId) > 0,
    )
    .map((acceso) => ({
      ...acceso,
      espacioNumero: obtenerNumeroEspacioRegistro(registro, acceso.espacioId),
    }))
    .filter((acceso) => {
      const asignacionRegistro = String(
        registro[`espacio${acceso.espacioNumero}AsignacionId`] || "",
      ).trim();

      return !asignacionRegistro || asignacionRegistro === acceso.asignacionId;
    })
    .sort((a, b) => {
      if (a.origen === b.origen) return 0;
      return a.origen === "TITULAR" ? -1 : 1;
    });

  return candidatos[0] || null;
}

function nombreTrimestre(trimestre) {
  if (trimestre === 1) return "1ER TRIMESTRE";
  if (trimestre === 2) return "2DO TRIMESTRE";
  if (trimestre === 3) return "3ER TRIMESTRE";
  return "";
}

function campoNotaTrimestre(trimestre, espacioNumero) {
  if (![1, 2, 3].includes(trimestre)) return "";
  if (![1, 2, 3].includes(espacioNumero)) return "";

  return `trim${trimestre}Espacio${espacioNumero}`;
}

function campoResultadoTrimestre(trimestre) {
  if (![1, 2, 3].includes(trimestre)) return "";
  return `trim${trimestre}Resultado`;
}

function trimestreCerradoCalificacionesTaller(registro, trimestre) {
  if (!registro || ![1, 2, 3].includes(trimestre)) return false;

  const cierre =
    registro.cierresTrimestres?.[String(trimestre)] ||
    registro.cierresTrimestres?.[trimestre] ||
    null;

  return String(cierre?.estado || "").toUpperCase() === "CERRADO";
}

function alumnosParaPdfCalificacionesTaller(registro) {
  return Object.entries(registro?.alumnos || {})
    .map(([id, datos]) => ({
      id,
      ...datos,
    }))
    .sort(ordenarAlumnos);
}

function valorPdfCalificacionesTaller(registro, campo, alumnoId) {
  const valor = obtenerValorMapa(registro?.[campo], alumnoId);

  if (valor === undefined || valor === null || valor === "") {
    return "-";
  }

  return String(valor);
}

function grupoPdfCalificacionesTaller(alumno) {
  return estudianteCursaTaller(alumno)
    ? String(alumno.grupoTaller || "").trim().toUpperCase()
    : "Exceptuado";
}

function nombreArchivoPdfCalificacionesTaller(texto) {
  return String(texto || "calificaciones-taller")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function obtenerDocumentoPdfCalificacionesTaller() {
  const JsPdf = window.jspdf?.jsPDF;

  if (!JsPdf) {
    throw new Error("No se pudo cargar el generador de PDF.");
  }

  const documento = new JsPdf({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  if (typeof documento.autoTable !== "function") {
    throw new Error("No se pudo cargar el generador de tablas PDF.");
  }

  return documento;
}

function dibujarEncabezadoPdfCalificacionesTaller(
  documento,
  registro,
  titulo,
  subtitulo = "",
) {
  const anchoPagina = documento.internal.pageSize.getWidth();

  documento.setFont("helvetica", "bold");
  documento.setFontSize(15);
  documento.text('E.E.T.P. N° 495 "Malvinas Argentinas"', 14, 14);

  documento.setFontSize(13);
  documento.text(titulo, anchoPagina - 14, 14, { align: "right" });

  documento.setDrawColor(70);
  documento.setLineWidth(0.35);
  documento.line(14, 18, anchoPagina - 14, 18);

  documento.setFont("helvetica", "normal");
  documento.setFontSize(9.5);
  documento.text(
    `Curso: ${registro.cursoNombre || "-"}    Ciclo lectivo: ${registro.cicloLectivo || "-"}`,
    14,
    24,
  );

  if (subtitulo) {
    documento.text(subtitulo, 14, 29);
  }
}

function piePaginaPdfCalificacionesTaller(documento) {
  const paginas = documento.internal.getNumberOfPages();

  for (let pagina = 1; pagina <= paginas; pagina += 1) {
    documento.setPage(pagina);

    const ancho = documento.internal.pageSize.getWidth();
    const alto = documento.internal.pageSize.getHeight();

    documento.setFont("helvetica", "normal");
    documento.setFontSize(8);
    documento.setTextColor(90);
    documento.text(
      `Generado: ${new Intl.DateTimeFormat("es-AR", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date())}`,
      14,
      alto - 7,
    );
    documento.text(`Página ${pagina} de ${paginas}`, ancho - 14, alto - 7, {
      align: "right",
    });
  }
}

function abrirPdfCalificacionesTaller(documento, nombreArchivo) {
  const nombre = `${nombreArchivoPdfCalificacionesTaller(nombreArchivo)}.pdf`;

  try {
    const url = documento.output("bloburl");
    const ventana = window.open(url, "_blank");

    if (ventana) {
      ventana.opener = null;
    } else {
      documento.save(nombre);
    }
  } catch (error) {
    console.warn("No se pudo abrir el PDF en una pestaña nueva:", error);
    documento.save(nombre);
  }
}

async function generarPdfTrimestreCalificacionesTaller(trimestre) {
  const registro = registroCalificacionesTallerDocente;

  if (!registro || ![1, 2, 3].includes(trimestre)) return;

  if (!trimestreCerradoCalificacionesTaller(registro, trimestre)) {
    await Swal.fire({
      icon: "info",
      title: "Trimestre todavía abierto",
      text: "El PDF trimestral se habilita cuando el trimestre queda cerrado.",
      confirmButtonText: "Aceptar",
    });
    return;
  }

  try {
    const documento = obtenerDocumentoPdfCalificacionesTaller();
    const alumnos = alumnosParaPdfCalificacionesTaller(registro);
    const campoResultado = campoResultadoTrimestre(trimestre);
    const taller1 = abreviarNombreTaller(registro.espacio1Nombre || "Taller 1");
    const taller2 = abreviarNombreTaller(registro.espacio2Nombre || "Taller 2");
    const taller3 = abreviarNombreTaller(registro.espacio3Nombre || "Taller 3");

    dibujarEncabezadoPdfCalificacionesTaller(
      documento,
      registro,
      "REGISTRO DE CALIFICACIONES DE TALLER",
      `${nombreTrimestre(trimestre)} · ${registro.espacio1Nombre || "Taller 1"} · ${registro.espacio2Nombre || "Taller 2"} · ${registro.espacio3Nombre || "Taller 3"}`,
    );

    documento.autoTable({
      startY: 34,
      margin: { left: 14, right: 14, bottom: 13 },
      head: [["N°", "DNI", "Estudiante", "Grupo", taller1, taller2, taller3, "TRIM"]],
      body: alumnos.map((alumno, indice) => [
        indice + 1,
        alumno.dni || "-",
        alumno.nombre || alumno.correo || alumno.id,
        grupoPdfCalificacionesTaller(alumno),
        valorPdfCalificacionesTaller(
          registro,
          campoNotaTrimestre(trimestre, 1),
          alumno.id,
        ),
        valorPdfCalificacionesTaller(
          registro,
          campoNotaTrimestre(trimestre, 2),
          alumno.id,
        ),
        valorPdfCalificacionesTaller(
          registro,
          campoNotaTrimestre(trimestre, 3),
          alumno.id,
        ),
        valorPdfCalificacionesTaller(registro, campoResultado, alumno.id),
      ]),
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 8,
        cellPadding: 1.6,
        textColor: [35, 35, 35],
        lineColor: [160, 160, 160],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [127, 56, 45],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 24, halign: "center" },
        2: { cellWidth: 78 },
        3: { cellWidth: 24, halign: "center" },
        4: { cellWidth: 24, halign: "center" },
        5: { cellWidth: 24, halign: "center" },
        6: { cellWidth: 24, halign: "center" },
        7: { cellWidth: 24, halign: "center", fontStyle: "bold" },
      },
    });

    piePaginaPdfCalificacionesTaller(documento);

    abrirPdfCalificacionesTaller(
      documento,
      `${registro.cicloLectivo}-${registro.cursoNombre}-${nombreTrimestre(trimestre)}-taller`,
    );
  } catch (error) {
    console.error("No se pudo generar el PDF trimestral:", error);
    await Swal.fire({
      icon: "error",
      title: "No se pudo generar el PDF",
      text: error?.message || "Ocurrió un error al preparar el archivo.",
      confirmButtonText: "Aceptar",
    });
  }
}

async function generarPdfAnualCalificacionesTaller() {
  const registro = registroCalificacionesTallerDocente;

  if (!registro) return;

  const todosCerrados = [1, 2, 3].every((trimestre) =>
    trimestreCerradoCalificacionesTaller(registro, trimestre),
  );

  if (!todosCerrados) {
    await Swal.fire({
      icon: "info",
      title: "Ciclo todavía abierto",
      text: "El PDF anual se habilita cuando los tres trimestres están cerrados.",
      confirmButtonText: "Aceptar",
    });
    return;
  }

  try {
    const documento = obtenerDocumentoPdfCalificacionesTaller();
    const alumnos = alumnosParaPdfCalificacionesTaller(registro);

    dibujarEncabezadoPdfCalificacionesTaller(
      documento,
      registro,
      "RESUMEN ANUAL DE CALIFICACIONES DE TALLER",
      `${registro.espacio1Nombre || "Taller 1"} · ${registro.espacio2Nombre || "Taller 2"} · ${registro.espacio3Nombre || "Taller 3"}`,
    );

    documento.autoTable({
      startY: 34,
      margin: { left: 14, right: 14, bottom: 13 },
      head: [[
        "N°",
        "DNI",
        "Estudiante",
        "Grupo",
        "1° TRIM",
        "2° TRIM",
        "3° TRIM",
        "Final",
      ]],
      body: alumnos.map((alumno, indice) => [
        indice + 1,
        alumno.dni || "-",
        alumno.nombre || alumno.correo || alumno.id,
        grupoPdfCalificacionesTaller(alumno),
        valorPdfCalificacionesTaller(registro, "trim1Resultado", alumno.id),
        valorPdfCalificacionesTaller(registro, "trim2Resultado", alumno.id),
        valorPdfCalificacionesTaller(registro, "trim3Resultado", alumno.id),
        valorPdfCalificacionesTaller(registro, "calificacionFinal", alumno.id),
      ]),
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 7.7,
        cellPadding: 1.5,
        textColor: [35, 35, 35],
        lineColor: [160, 160, 160],
        lineWidth: 0.15,
      },
      headStyles: {
        fillColor: [127, 56, 45],
        textColor: [255, 255, 255],
        fontStyle: "bold",
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: 9, halign: "center" },
        1: { cellWidth: 22, halign: "center" },
        2: { cellWidth: 72 },
        3: { cellWidth: 22, halign: "center" },
        4: { cellWidth: 23, halign: "center" },
        5: { cellWidth: 23, halign: "center" },
        6: { cellWidth: 23, halign: "center" },
        7: { cellWidth: 22, halign: "center", fontStyle: "bold" },
      },
    });

    piePaginaPdfCalificacionesTaller(documento);

    abrirPdfCalificacionesTaller(
      documento,
      `${registro.cicloLectivo}-${registro.cursoNombre}-resumen-anual-taller`,
    );
  } catch (error) {
    console.error("No se pudo generar el PDF anual:", error);
    await Swal.fire({
      icon: "error",
      title: "No se pudo generar el PDF",
      text: error?.message || "Ocurrió un error al preparar el archivo.",
      confirmButtonText: "Aceptar",
    });
  }
}

function controlesPdfCalificacionesTaller(registro) {
  const cerrados = [1, 2, 3].filter((trimestre) =>
    trimestreCerradoCalificacionesTaller(registro, trimestre),
  );

  if (!cerrados.length) return "";

  const botonesTrimestre = cerrados
    .map(
      (trimestre) => `
        <button
          type="button"
          class="btn-pdf-calificaciones-taller-docente"
          data-pdf-trimestre="${trimestre}"
        >
          <i class="fa-solid fa-file-pdf"></i>
          PDF ${trimestre}° trimestre
        </button>
      `,
    )
    .join("");

  const botonAnual =
    cerrados.length === 3
      ? `
        <button
          type="button"
          id="btnPdfAnualCalificacionesTallerDocente"
          class="btn-pdf-calificaciones-taller-docente"
        >
          <i class="fa-solid fa-file-pdf"></i>
          PDF anual
        </button>
      `
      : "";

  return `
    <div class="acciones-pdf-calificaciones-taller-docente">
      <div class="texto-pdf-calificaciones">
        <i class="fa-solid fa-print"></i>
        Informes disponibles para imprimir o descargar
      </div>
      <div class="botones-pdf-calificaciones-taller-docente">
        ${botonesTrimestre}
        ${botonAnual}
      </div>
    </div>
  `;
}

function actualizarBotonCerrarTrimestre() {
  const boton = document.getElementById(
    "btnCerrarTrimestreCalificacionesTallerDocente",
  );

  if (!boton) return;

  const trimestre = trimestreCierre(configuracionPeriodosCalificacionesTallerDocente,registroCalificacionesTallerDocente,fechaArgentinaISO());
  const esAsignacionDirecta =
    accesoEditableCalificacionesTallerDocente?.origen !== "REEMPLAZO";

  const puedeCerrar =
    trimestre > 0 &&
    accesoEditableCalificacionesTallerDocente &&
    esAsignacionDirecta &&
    espacioEditableNumeroCalificacionesTallerDocente > 0 &&
    registroCalificacionesTallerDocente &&
    !trimestreCerradoCalificacionesTaller(
      registroCalificacionesTallerDocente,
      trimestre,
    );

  boton.disabled = !puedeCerrar;

  boton.title = puedeCerrar
    ? `Cerrar ${nombreTrimestre(trimestre)}`
    : "No hay un trimestre habilitado para cerrar.";
}

async function gestionarFinalTaller() {
  const registro = registroCalificacionesTallerDocente;
  const periodos = configuracionPeriodosCalificacionesTallerDocente;
  if (accesoEditableCalificacionesTallerDocente?.origen !== "TITULAR" ||
      !finalEditable(registro, periodos, fechaArgentinaISO())) return;
  const alumnos = cursantes(registro);
  const opciones = Object.fromEntries(alumnos.map((alumno, indice) =>
    [indice, alumno.nombre || alumno.nombreCompleto || "Estudiante"]));
  const referencia = doc(db, "calificaciones_taller", registro.id);
  const correo = normalizarCorreo(usuarioCalificacionesTallerDocente.email);
  try {
    const accion = await Swal.fire({
      title: "Calificación final", showCancelButton: true, showDenyButton: true,
      confirmButtonText: "Cargar nota", denyButtonText: "Cerrar Final", cancelButtonText: "Cancelar",
    });
    if (accion.isDenied) {
      const confirmar = await Swal.fire({
        title: "¿Cerrar la calificación Final?", text: "Deben estar cargadas todas las notas finales.",
        icon: "warning", showCancelButton: true, confirmButtonText: "Cerrar Final",
      });
      if (!confirmar.isConfirmed) return;
      await runTransaction(db, async tx => {
        const actual = (await tx.get(referencia)).data();
        if (!finalEditable(actual, periodos, fechaArgentinaISO()) ||
            cursantes(actual).some(({id}) => !obtenerValorMapa(actual.calificacionFinal, id))) {
          throw Error("Completá las calificaciones finales antes de cerrar.");
        }
        const en = serverTimestamp();
        tx.update(referencia, {
          cierreFinal: {estado: "CERRADO", por: correo, en},
          ultimaOperacion: {tipo: "CERRAR_FINAL", por: correo, en},
          actualizadoEn: en, actualizadoPor: correo,
        });
      });
    } else if (accion.isConfirmed) {
      const seleccion = await Swal.fire({title: "Estudiante", input: "select",
        inputOptions: opciones, inputPlaceholder: "Elegí un estudiante", showCancelButton: true,
        inputValidator: value => value === "" ? "Elegí un estudiante." : undefined,
      });
      if (!seleccion.isConfirmed) return;
      const alumno = alumnos[Number(seleccion.value)];
      if (!alumno) return;
      const resultado = await Swal.fire({title: "Nota final", input: "number", showCancelButton: true,
        inputAttributes: {min: "1", max: "10", step: "1"},
        inputValue: obtenerValorMapa(registro.calificacionFinal, alumno.id) ?? "",
        inputValidator: value => !Number.isInteger(Number(value)) || Number(value)<1 || Number(value)>10
          ? "Ingresá una nota entera de 1 a 10." : undefined,
      });
      if (!resultado.isConfirmed) return;
      const en = serverTimestamp();
      await updateDoc(referencia, new FieldPath("calificacionFinal", alumno.id),
        {valor: Number(resultado.value), por: correo, en}, "ultimaOperacion",
        {tipo: "FINAL", alumnoId: alumno.id, trimestre: 0, espacioId: "", reemplazoId: "", por: correo, en},
        "actualizadoEn", en, "actualizadoPor", correo);
    } else return;
    await cargarRegistroSeleccionado();
  } catch (error) {
    await Swal.fire({icon: "error", title: "No se pudo guardar la calificación final", text: error.message});
  }
}

async function solicitarCierreTrimestre() {
  if (
    !registroCalificacionesTallerDocente ||
    !usuarioCalificacionesTallerDocente ||
    !accesoEditableCalificacionesTallerDocente ||
    accesoEditableCalificacionesTallerDocente.origen === "REEMPLAZO"
  ) {
    return;
  }

  const trimestre = trimestreCierre(configuracionPeriodosCalificacionesTallerDocente,registroCalificacionesTallerDocente,fechaArgentinaISO());

  if (![1, 2, 3].includes(trimestre)) return;

  /*
   * Las notas de los tres Talleres sí deben estar guardadas antes del cierre.
   * Un cambio pendiente de TRIM puede quedar en pantalla: al confirmar el
   * cierre se consolidará exactamente ese valor manual. Si no hay corrección
   * manual, se guardará el TRIM calculado con las tres notas persistidas.
   */
  if (cambiosPendientesCalificacionesTallerDocente.size > 0) {
    if (window.Swal) {
      await Swal.fire({
        icon: "info",
        title: "Hay calificaciones sin guardar",
        text: "Guardá primero las notas de Taller pendientes y luego cerrá el trimestre.",
        confirmButtonText: "Aceptar",
        returnFocus: false,
      });
    }

    return;
  }

  const correo = normalizarCorreo(usuarioCalificacionesTallerDocente.email);

  const referencia = doc(
    db,
    "calificaciones_taller",
    registroCalificacionesTallerDocente.id,
  );

  try {
    /*
     * Volvemos a leer Firestore para trabajar sobre el estado real
     * más reciente, ya que cualquiera de los docentes puede cerrar.
     */
    const documentoActual = await getDoc(referencia);

    if (!documentoActual.exists()) {
      throw new Error("El registro ya no existe.");
    }

    const registroActual = {
      id: documentoActual.id,
      ...documentoActual.data(),
    };

    if (trimestreCerradoCalificacionesTaller(registroActual, trimestre)) {
      await Swal.fire({
        icon: "info",
        title: "Trimestre ya cerrado",
        text: `${nombreTrimestre(trimestre)} ya fue cerrado por otro docente.`,
        confirmButtonText: "Aceptar",
        returnFocus: false,
      });

      await cargarRegistroSeleccionado();

      if (seccionCalificacionesTallerDocente) {
        seccionCalificacionesTallerDocente.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
      return;
    }

    /*
     * Se cuentan todas las calificaciones individuales faltantes:
     * alumnos × tres Talleres.
     */
    let pendientes = 0;

    const alumnosIds = Object.keys(registroActual.alumnos || {}).filter(
      (alumnoId) => alumnoCursaTaller(registroActual, alumnoId),
    );

    alumnosIds.forEach((alumnoId) => {
      [1, 2, 3].forEach((espacioNumero) => {
        if (
          notaNumericaDesdeRegistro(
            registroActual,
            trimestre,
            espacioNumero,
            alumnoId,
          ) === null
        ) {
          pendientes += 1;
        }
      });
    });

    const cursoNombre = escaparHtml(registroActual.cursoNombre || "este curso");

    const motivoRec = cierrePermitido(registroActual,trimestre,configuracionPeriodosCalificacionesTallerDocente,fechaArgentinaISO());
    const idsRequeridos = cursantes(registroActual).map(a=>a.id).sort();
    const idsCertificados = registroActual.alumnosObligatorios;
    if (!Array.isArray(idsCertificados) || JSON.stringify([...idsCertificados].sort())!==JSON.stringify(idsRequeridos)) {
      await Swal.fire({icon:'warning',title:'Matrícula sin validar',text:'Solicitá a Soporte que valide la matrícula del curso antes de cerrar.'});return;
    }
    if (pendientes>0 || motivoRec) {await Swal.fire({icon:'warning',title:'No se puede cerrar el trimestre',text:pendientes>0?`Faltan ${pendientes} calificaciones de las tres áreas.`:motivoRec});return;}

    const resultado = await Swal.fire({
      icon: "question",
      title: "Confirmar cierre del trimestre",
      html: `
              <p>
                Vas a cerrar el
                <strong>${nombreTrimestre(trimestre)}</strong>
                de <strong>${cursoNombre}</strong>.
              </p>

              <p>
                Todas las calificaciones de Taller están cargadas.
              </p>

              <p>
                Al confirmar, se guardará para cada estudiante el TRIM que
                corresponda: el calculado automáticamente o el valor que haya
                sido corregido manualmente.
              </p>

              <p>
                Una vez cerrado, ningún docente de Taller podrá
                modificar las calificaciones de este trimestre.
              </p>
            `,
      showCancelButton: true,
      confirmButtonText: "Cerrar trimestre",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#7f382d",
      reverseButtons: true,
      focusCancel: true,
      returnFocus: false,
    });

    if (!resultado.isConfirmed) return;

    const boton = document.getElementById(
      "btnCerrarTrimestreCalificacionesTallerDocente",
    );

    if (boton) {
      boton.disabled = true;
      boton.innerHTML =
        '<i class="fa-solid fa-spinner fa-spin"></i> Cerrando...';
    }

    /*
     * TRIM se consolida recién al cerrar el trimestre. Para cada alumno:
     * - una corrección manual pendiente tiene prioridad;
     * - un TRIM MANUAL ya guardado se conserva;
     * - en cualquier otro caso se usa el cálculo automático actual;
     * - si faltan notas, cualquier TRIM previo se limpia.
     *
     * El cierre se ejecuta sólo después de que todas estas escrituras hayan
     * terminado correctamente.
     */
    for (const alumnoId of alumnosIds) {
      const campoResultado = campoResultadoTrimestre(trimestre);
      const resultadoAutomatico = resultadoAutomaticoGuardado(
        registroActual,
        trimestre,
        alumnoId,
      );
      const entradaExistente = entradaResultadoExistente(
        registroActual,
        trimestre,
        alumnoId,
      );
      const valorExistente = Number(
        obtenerValorMapa(registroActual[campoResultado], alumnoId),
      );
      const tieneCambioPendiente =
        cambiosPendientesTrimCalificacionesTallerDocente.has(alumnoId);
      const valorPendiente = tieneCambioPendiente
        ? cambiosPendientesTrimCalificacionesTallerDocente.get(alumnoId)
        : null;

      let valorFinal = null;
      let modoFinal = "AUTO";

      if (resultadoAutomatico !== null) {
        if (tieneCambioPendiente && valorPendiente !== "AUTO") {
          valorFinal = Number(valorPendiente);
          modoFinal = "MANUAL";
        } else if (
          !tieneCambioPendiente &&
          entradaExistente &&
          typeof entradaExistente === "object" &&
          String(entradaExistente.modo || "").toUpperCase() === "MANUAL" &&
          Number.isInteger(valorExistente) &&
          valorExistente >= 1 &&
          valorExistente <= 10
        ) {
          valorFinal = valorExistente;
          modoFinal = "MANUAL";
        } else {
          valorFinal = resultadoAutomatico;
          modoFinal = "AUTO";
        }
      }

      if (
        valorFinal !== null &&
        (!Number.isInteger(valorFinal) || valorFinal < 1 || valorFinal > 10)
      ) {
        throw new Error(
          "Se encontró un resultado TRIM fuera del rango 1 a 10.",
        );
      }

      const entradaYaCoincide =
        valorFinal === null
          ? entradaExistente === null
          : entradaExistente &&
            typeof entradaExistente === "object" &&
            valorExistente === valorFinal &&
            String(entradaExistente.modo || "AUTO").toUpperCase() === modoFinal;

      if (!entradaYaCoincide) {
        if (faseRec(configuracionPeriodosCalificacionesTallerDocente,fechaArgentinaISO())==='RECUPERATORIOS' && trimestre===3) throw Error('El resultado TRIM aún no está consolidado. Cerrá después del período de recuperatorios.');
        const marcaTiempoTrim = serverTimestamp();

        await updateDoc(
          referencia,
          new FieldPath(campoResultado, alumnoId),
          valorFinal === null
            ? null
            : {
                valor: valorFinal,
                modo: modoFinal,
                por: correo,
                en: marcaTiempoTrim,
              },
          "ultimaOperacion",
          {
            tipo: "TRIM",
            alumnoId,
            trimestre,
            espacioId: "",
            reemplazoId: "",
            por: correo,
            en: marcaTiempoTrim,
          },
          "actualizadoEn",
          marcaTiempoTrim,
          "actualizadoPor",
          correo,
        );

        registroActual[campoResultado] ||= {};
        registroActual[campoResultado][alumnoId] =
          valorFinal === null
            ? null
            : {
                valor: valorFinal,
                modo: modoFinal,
                por: correo,
                en: new Date(),
              };
      }

      cambiosPendientesTrimCalificacionesTallerDocente.delete(alumnoId);
    }

    const marcaTiempo = serverTimestamp();

    const cierre = {
      estado: "CERRADO",
      cerradoPor: correo,
      cerradoEn: marcaTiempo,
      pendientesAlCerrar: pendientes,
      reabiertoPor: "",
      reabiertoEn: null,
    };

    const operacion = {
      tipo: "CERRAR_TRIMESTRE",
      trimestre,
      reemplazoId: "",
      pendientes,
      por: correo,
      en: marcaTiempo,
    };

    await runTransaction(db, async tx => {
      const actual=await tx.get(referencia);
      const ps=await tx.get(doc(db,"configuracion_periodos",String(registroActual.cicloLectivo)));
      if(!actual.exists()||!ps.exists())throw Error('El registro o la configuración dejaron de estar disponibles.');
      const r=actual.data(), p=ps.data(), ids=cursantes(r).map(a=>a.id).sort();
      if(trimestreCierre(p,r,fechaArgentinaISO())!==trimestre || cierrePermitido(r,trimestre,p,fechaArgentinaISO()) || JSON.stringify(ids)!==JSON.stringify(idsRequeridos))throw Error('Los datos cambiaron. Revisá las calificaciones antes de cerrar.');
      const campos=[1,2,3].map(e=>campoNotaTrimestre(trimestre,e)).concat(campoResultadoTrimestre(trimestre));
      if(ids.some(id=>campos.some(c=>obtenerValorMapa(r[c],id)!==obtenerValorMapa(registroActual[c],id)||String(r[c]?.[id]?.modo||'')!==String(registroActual[c]?.[id]?.modo||''))))throw Error('Otro docente modificó las notas. Volvé a consultar el registro.');
      tx.update(
      referencia,
      new FieldPath("cierresTrimestres", String(trimestre)),
      cierre,
      "ultimaOperacion",
      operacion,
      "actualizadoEn",
      marcaTiempo,
      "actualizadoPor",
      correo,
      );
    });

    await Swal.fire({
      icon: "success",
      title: "Trimestre cerrado",
      text: `${nombreTrimestre(trimestre)} fue cerrado correctamente.`,
      confirmButtonText: "Aceptar",
      returnFocus: false,
    });

    /*
     * Recargamos desde Firestore.
     * prepararEdicionRegistro() detectará ahora el cierre y dejará
     * el trimestre en modo consulta.
     */
    await cargarRegistroSeleccionado();

    requestAnimationFrame(() => {
      const destino = document.getElementById("calificaciones-taller-docente");

      if (!destino) return;

      const encabezadoFijo = 110; // Ajustar según la altura del encabezado fijo en píxeles

      const posicion =
        destino.getBoundingClientRect().top + window.scrollY - encabezadoFijo;

      window.scrollTo({
        top: posicion,
        behavior: "smooth",
      });
    });
  } catch (error) {
    console.error("No se pudo cerrar el trimestre:", error);

    if (window.Swal) {
      await Swal.fire({
        icon: "error",
        title: "No se pudo cerrar el trimestre",
        text:
          error?.code === "permission-denied"
            ? "Firebase rechazó el cierre. El trimestre pudo haber sido cerrado por otro docente o el período ya no está habilitado."
            : "Ocurrió un error al intentar cerrar el trimestre.",
        confirmButtonText: "Aceptar",
        returnFocus: false,
      });
    }

    await cargarRegistroSeleccionado();
  }
}

function actualizarEstadoVisualEdicion() {
  if (!seccionCalificacionesTallerDocente) return;

  const estado = seccionCalificacionesTallerDocente.querySelector(
    ".estado-calificaciones-solo-lectura",
  );

  const descripcion = seccionCalificacionesTallerDocente.querySelector(
    ".encabezado-listado p",
  );

  const puedeEditar =
    trimestreEditableCalificacionesTallerDocente > 0 &&
    accesoEditableCalificacionesTallerDocente &&
    espacioEditableNumeroCalificacionesTallerDocente > 0;

  if (estado) {
    estado.classList.toggle("edicion-habilitada", Boolean(puedeEditar));
    estado.innerHTML = puedeEditar
      ? '<i class="fa-solid fa-pen-to-square"></i> Carga habilitada'
      : '<i class="fa-solid fa-eye"></i> Sólo lectura';
  }

  if (descripcion) {
    descripcion.textContent = puedeEditar
      ? `Podés consultar el registro completo y cargar las notas de tu Taller durante el ${nombreTrimestre(
          trimestreEditableCalificacionesTallerDocente,
        )}. Las demás columnas permanecen en modo lectura.`
      : "Consultá las calificaciones de los cursos de Taller que tenés asignados. Fuera del período habilitado, la información se muestra sólo en modo lectura.";
  }
}

async function prepararEdicionRegistro(registro) {
  configuracionPeriodosCalificacionesTallerDocente = null;
  trimestreEditableCalificacionesTallerDocente = 0;
  accesoEditableCalificacionesTallerDocente = null;
  espacioEditableNumeroCalificacionesTallerDocente = 0;
  cambiosPendientesCalificacionesTallerDocente.clear();
  cambiosPendientesTrimCalificacionesTallerDocente.clear();

  const cicloId = String(
    registro.cicloLectivoDocId || registro.cicloLectivo || "",
  ).trim();

  if (!cicloId) {
    actualizarEstadoVisualEdicion();
    return;
  }

  try {
    const documentoPeriodos = await getDoc(
      doc(db, "configuracion_periodos", cicloId),
    );

    if (documentoPeriodos.exists()) {
      configuracionPeriodosCalificacionesTallerDocente =
        documentoPeriodos.data();

      const periodos = configuracionPeriodosCalificacionesTallerDocente;
      const trimestreVigente = registro.recuperatoriosBase?.version === 8 &&
        faseRec(periodos, fechaArgentinaISO()) === "RECUPERATORIOS"
        ? 3 : determinarTrimestreEditable(periodos);

      trimestreEditableCalificacionesTallerDocente =
        trimestreCerradoCalificacionesTaller(registro, trimestreVigente)
          ? 0
          : trimestreVigente;
    }
  } catch (error) {
    console.error(
      "No se pudo consultar la configuración de períodos para calificaciones:",
      error,
    );
  }

  accesoEditableCalificacionesTallerDocente =
    obtenerAccesoEditableRegistro(registro);

  espacioEditableNumeroCalificacionesTallerDocente =
    accesoEditableCalificacionesTallerDocente?.espacioNumero || 0;

  actualizarEstadoVisualEdicion();
}

function renderizarResumen(registro, cantidadVisible) {
  if (!resumenCalificacionesTallerDocente) return;

  const totalAlumnos = Object.keys(registro.alumnos || {}).length;
  const puedeEditar =
    trimestreEditableCalificacionesTallerDocente > 0 &&
    accesoEditableCalificacionesTallerDocente &&
    espacioEditableNumeroCalificacionesTallerDocente > 0;

  const nombreEspacioEditable = puedeEditar
    ? registro[
        `espacio${espacioEditableNumeroCalificacionesTallerDocente}Nombre`
      ] || "Taller"
    : "";

  resumenCalificacionesTallerDocente.innerHTML = `
    <span class="chip-calificaciones-taller-docente">
      <strong>Curso:</strong>
      ${escaparHtml(registro.cursoNombre || "-")}
    </span>

    <span class="chip-calificaciones-taller-docente">
      <strong>Ciclo:</strong>
      ${escaparHtml(registro.cicloLectivo || "-")}
    </span>

    <span class="chip-calificaciones-taller-docente">
      <strong>Estudiantes:</strong>
      ${cantidadVisible} de ${totalAlumnos}
    </span>

    <span class="chip-calificaciones-taller-docente">
      <strong>Talleres:</strong>
      ${escaparHtml(registro.espacio1Nombre || "-")} ·
      ${escaparHtml(registro.espacio2Nombre || "-")} ·
      ${escaparHtml(registro.espacio3Nombre || "-")}
    </span>

    ${
      puedeEditar
        ? `
          <span class="chip-calificaciones-taller-docente chip-edicion-calificaciones-taller">
            <strong>Carga:</strong>
            ${escaparHtml(nombreTrimestre(trimestreEditableCalificacionesTallerDocente))} ·
            ${escaparHtml(abreviarNombreTaller(nombreEspacioEditable))}
          </span>
        `
        : ""
    }
  `;

  resumenCalificacionesTallerDocente.hidden = false;
}

function abreviarNombreTaller(nombre) {
  const original = String(nombre || "").trim();

  if (!original) return "—";

  const normalizado = original
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (normalizado.includes("DOCUMENTOS COMERCIALES")) return "DOC";
  if (normalizado.includes("ORGANIZACION DE LA EMPRESA")) return "ORG";
  if (normalizado.includes("ELECTRONICA")) return "ELK";
  if (normalizado.includes("ELECTRICIDAD")) return "ELE";
  if (normalizado.includes("INFORMATICA")) return "INF";

  return original.toUpperCase();
}

function valorPendienteAlumno(alumnoId, valorOriginal) {
  if (!cambiosPendientesCalificacionesTallerDocente.has(alumnoId)) {
    return valorOriginal;
  }

  return cambiosPendientesCalificacionesTallerDocente.get(alumnoId);
}

function opcionesNota(valorSeleccionado, admitida = () => true) {
  const valor = String(valorSeleccionado ?? "");

  return ["", ...Array.from({ length: 10 }, (_, indice) => String(indice + 1))]
    .filter(admitida)
    .map(
      (opcion) => `
        <option value="${opcion}" ${opcion === valor ? "selected" : ""}>
          ${opcion || "—"}
        </option>
      `,
    )
    .join("");
}

function modoRecuperacion(registro, trimestre) {
  return trimestre === 3 && registro?.recuperatoriosBase?.version === 8;
}

function permiteEditarNota(registro, trimestre, espacio, id) {
  if (trimestre !== trimestreEditableCalificacionesTallerDocente ||
      espacio !== espacioEditableNumeroCalificacionesTallerDocente ||
      !accesoEditableCalificacionesTallerDocente) return false;
  if (modoRecuperacion(registro, trimestre)) {
    return notaRecuperable(registro, espacio, id,
      configuracionPeriodosCalificacionesTallerDocente, fechaArgentinaISO());
  }
  return !(trimestre === 3 && registro.recuperatoriosBase?.fin &&
    fechaArgentinaISO() <= registro.recuperatoriosBase.fin);
}

function celdaNota(registro, trimestre, espacioNumero, alumnoId) {
  const campo = campoNotaTrimestre(trimestre, espacioNumero);
  const valorOriginal = obtenerValorMapa(registro[campo], alumnoId);

  if (!alumnoCursaTaller(registro, alumnoId)) {
    return '<td><span class="nota-sin-cargar">—</span></td>';
  }

  const editable = permiteEditarNota(registro, trimestre, espacioNumero, alumnoId);
  const recuperacion = modoRecuperacion(registro, trimestre);
  const anterior = nota(registro, trimestre, espacioNumero, alumnoId);

  if (!editable) {
    return `<td>${formatearNota(valorOriginal)}</td>`;
  }

  const valorVisible = valorPendienteAlumno(alumnoId, valorOriginal);

  return `
    <td class="celda-nota-editable-taller">
      <select
        class="select-nota-taller-docente"
        data-alumno-id="${escaparHtml(alumnoId)}"
        aria-label="Calificación de Taller"
      >
        ${opcionesNota(valorVisible, op => !recuperacion ||
          (op === "" ? anterior === null : notaRecuperacionValida(Number(op), anterior)))}
      </select>
      ${recuperacion && anterior !== null ? `<button type="button" data-confirmar-nota-rec="${escaparHtml(alumnoId)}">Confirmar nota</button>` : ""}
    </td>
  `;
}

function claseEncabezadoTaller(trimestre, espacioNumero) {
  const editable =
    trimestre === trimestreEditableCalificacionesTallerDocente &&
    espacioNumero === espacioEditableNumeroCalificacionesTallerDocente &&
    accesoEditableCalificacionesTallerDocente;

  return editable
    ? "encabezado-taller encabezado-taller-editable"
    : "encabezado-taller";
}

function cantidadCambiosPendientes() {
  return (
    cambiosPendientesCalificacionesTallerDocente.size +
    cambiosPendientesTrimCalificacionesTallerDocente.size
  );
}

function actualizarBotonGuardar() {
  const boton = document.getElementById(
    "btnGuardarCalificacionesTallerDocente",
  );

  if (!boton) return;

  const cantidad = cantidadCambiosPendientes();

  boton.disabled = guardandoCalificacionesTallerDocente || cantidad === 0;
  boton.innerHTML = guardandoCalificacionesTallerDocente
    ? '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...'
    : `<i class="fa-solid fa-floppy-disk"></i> Guardar cambios${
        cantidad ? ` (${cantidad})` : ""
      }`;
}

function registrarCambioNota(evento) {
  const select = evento.currentTarget;
  const alumnoId = String(select.dataset.alumnoId || "");

  if (!alumnoId || !registroCalificacionesTallerDocente) return;

  const campo = campoNotaTrimestre(
    trimestreEditableCalificacionesTallerDocente,
    espacioEditableNumeroCalificacionesTallerDocente,
  );

  const original = obtenerValorMapa(
    registroCalificacionesTallerDocente[campo],
    alumnoId,
  );

  const nuevo = String(select.value || "");
  const originalNormalizado = String(original ?? "");

  if (nuevo === originalNormalizado) {
    cambiosPendientesCalificacionesTallerDocente.delete(alumnoId);
  } else {
    cambiosPendientesCalificacionesTallerDocente.set(
      alumnoId,
      nuevo === "" ? "" : Number(nuevo),
    );
  }

  select.classList.toggle(
    "nota-modificada",
    cambiosPendientesCalificacionesTallerDocente.has(alumnoId),
  );

  /*
   * El TRIM no se recalcula en pantalla mientras la nota está pendiente.
   * Primero se guarda la calificación y recién entonces se sincroniza el
   * resultado automático. Así cada escritura de Firestore queda simple y
   * el TRIM que ve el docente siempre corresponde a notas ya persistidas.
   */
  actualizarBotonGuardar();
}

function registrarCambioTrim(evento) {
  const select = evento.currentTarget;
  const alumnoId = String(select.dataset.alumnoId || "");
  const trimestre = Number(select.dataset.trimestre || 0);

  if (
    !alumnoId ||
    !registroCalificacionesTallerDocente ||
    trimestre !== trimestreEditableCalificacionesTallerDocente ||
    faseRec(configuracionPeriodosCalificacionesTallerDocente, fechaArgentinaISO()) === "RECUPERATORIOS"
  ) {
    return;
  }

  const entradaOriginal = entradaResultadoExistente(
    registroCalificacionesTallerDocente,
    trimestre,
    alumnoId,
  );

  const modoOriginal =
    entradaOriginal &&
    typeof entradaOriginal === "object" &&
    entradaOriginal.modo === "MANUAL"
      ? "MANUAL"
      : "AUTO";

  const valorOriginal = Number(
    obtenerValorMapa(
      registroCalificacionesTallerDocente[campoResultadoTrimestre(trimestre)],
      alumnoId,
    ),
  );

  const nuevo = String(select.value || "AUTO");
  const vuelveAuto = nuevo === "AUTO";

  const sinCambio = vuelveAuto
    ? modoOriginal === "AUTO"
    : modoOriginal === "MANUAL" &&
      Number.isInteger(valorOriginal) &&
      Number(nuevo) === valorOriginal;

  if (sinCambio) {
    cambiosPendientesTrimCalificacionesTallerDocente.delete(alumnoId);
  } else {
    cambiosPendientesTrimCalificacionesTallerDocente.set(
      alumnoId,
      vuelveAuto ? "AUTO" : Number(nuevo),
    );
  }

  select.classList.toggle(
    "nota-modificada",
    cambiosPendientesTrimCalificacionesTallerDocente.has(alumnoId),
  );

  actualizarBotonGuardar();
}

function conectarSelectTrim(select) {
  if (!select) return;

  select.addEventListener("change", registrarCambioTrim);

  const alumnoId = String(select.dataset.alumnoId || "");
  select.classList.toggle(
    "nota-modificada",
    cambiosPendientesTrimCalificacionesTallerDocente.has(alumnoId),
  );
}

function conectarControlesEdicion() {
  document.querySelectorAll("[data-confirmar-nota-rec]").forEach(button => {
    button.addEventListener("click", () => {
      const id = button.dataset.confirmarNotaRec;
      const registro = registroCalificacionesTallerDocente;
      const area = espacioEditableNumeroCalificacionesTallerDocente;
      if (!permiteEditarNota(registro, 3, area, id)) return;
      const valor = nota(registro, 3, area, id);
      if (valor === null) return;
      cambiosPendientesCalificacionesTallerDocente.set(id, valor);
      button.disabled = true;
      actualizarBotonGuardar();
    });
  });
  document.getElementById("btnFinalTaller")?.addEventListener("click", gestionarFinalTaller);

  document
    .querySelectorAll(
      ".select-nota-taller-docente:not(.select-trim-taller-docente)",
    )
    .forEach((select) => {
      select.addEventListener("change", registrarCambioNota);

      const alumnoId = String(select.dataset.alumnoId || "");
      select.classList.toggle(
        "nota-modificada",
        cambiosPendientesCalificacionesTallerDocente.has(alumnoId),
      );
    });

  document
    .querySelectorAll(".select-trim-taller-docente")
    .forEach(conectarSelectTrim);

  const boton = document.getElementById(
    "btnGuardarCalificacionesTallerDocente",
  );

  if (boton) {
    boton.addEventListener("click", guardarCambiosPendientes);
  }

  document.getElementById('btnGestionarRecuperatorios')?.addEventListener('click',async()=>{
    if(cambiosPendientesCalificacionesTallerDocente.size||cambiosPendientesTrimCalificacionesTallerDocente.size){await Swal.fire({icon:'warning',title:'Guardá primero los cambios pendientes'});return;}
    const cambio=await gestionarRecuperatorios({db,registroId:registroCalificacionesTallerDocente.id,correo:normalizarCorreo(usuarioCalificacionesTallerDocente.email),area:espacioEditableNumeroCalificacionesTallerDocente,reemplazoId:accesoEditableCalificacionesTallerDocente.origen==='REEMPLAZO'?accesoEditableCalificacionesTallerDocente.reemplazoId||'':''});
    if(cambio)await cargarRegistroSeleccionado();
  });
  const botonCerrarTrimestre = document.getElementById(
    "btnCerrarTrimestreCalificacionesTallerDocente",
  );

  if (botonCerrarTrimestre) {
    botonCerrarTrimestre.addEventListener("click", solicitarCierreTrimestre);
  }

  document
    .querySelectorAll("[data-pdf-trimestre]")
    .forEach((botonPdf) => {
      botonPdf.addEventListener("click", () => {
        generarPdfTrimestreCalificacionesTaller(
          Number(botonPdf.dataset.pdfTrimestre || 0),
        );
      });
    });

  const botonPdfAnual = document.getElementById(
    "btnPdfAnualCalificacionesTallerDocente",
  );

  if (botonPdfAnual) {
    botonPdfAnual.addEventListener(
      "click",
      generarPdfAnualCalificacionesTaller,
    );
  }

  actualizarBotonGuardar();
  actualizarBotonCerrarTrimestre();
}

function notaNumericaDesdeRegistro(
  registro,
  trimestre,
  espacioNumero,
  alumnoId,
) {
  const campo = campoNotaTrimestre(trimestre, espacioNumero);
  const valor = obtenerValorMapa(registro[campo], alumnoId);
  const numero = Number(valor);

  return Number.isInteger(numero) && numero >= 1 && numero <= 10
    ? numero
    : null;
}

function calcularResultadoAutomatico(valores) {
  if (valores.some((valor) => valor === null)) return null;

  if (valores.some((valor) => valor < 6)) {
    return Math.min(...valores.filter((valor) => valor < 6));
  }

  const promedio = valores.reduce((suma, valor) => suma + valor, 0) / 3;
  const parteDecimal = promedio - Math.floor(promedio);

  return parteDecimal > 0.5 ? Math.ceil(promedio) : Math.floor(promedio);
}

function resultadoAutomaticoGuardado(registro, trimestre, alumnoId) {
  const valores = [1, 2, 3].map((espacioNumero) =>
    notaNumericaDesdeRegistro(registro, trimestre, espacioNumero, alumnoId),
  );

  return calcularResultadoAutomatico(valores);
}

function opcionTrimSeleccionada(registro, trimestre, alumnoId) {
  if (cambiosPendientesTrimCalificacionesTallerDocente.has(alumnoId)) {
    return String(
      cambiosPendientesTrimCalificacionesTallerDocente.get(alumnoId),
    );
  }

  const entrada = entradaResultadoExistente(registro, trimestre, alumnoId);

  if (entrada && typeof entrada === "object" && entrada.modo === "MANUAL") {
    return String(
      obtenerValorMapa(registro[campoResultadoTrimestre(trimestre)], alumnoId),
    );
  }

  return "AUTO";
}

function opcionesTrim(valorSeleccionado, resultadoAutomatico) {
  const resultadoAuto = String(resultadoAutomatico);
  const valorOriginal = String(valorSeleccionado ?? "AUTO");

  // Si existiera un MANUAL igual al resultado automático,
  // lo tratamos visualmente como AUTO para evitar duplicados.
  const valorSeleccionadoNormalizado =
    valorOriginal === resultadoAuto ? "AUTO" : valorOriginal;

  return Array.from({ length: 10 }, (_, indice) => String(indice + 1))
    .map((opcion) => {
      if (opcion === resultadoAuto) {
        return `
          <option
            value="AUTO"
            ${valorSeleccionadoNormalizado === "AUTO" ? "selected" : ""}
          >
            ${opcion}
          </option>
        `;
      }

      return `
        <option
          value="${opcion}"
          ${opcion === valorSeleccionadoNormalizado ? "selected" : ""}
        >
          ${opcion}
        </option>
      `;
    })
    .join("");
}

function contenidoCeldaTrim(registro, trimestre, alumnoId) {
  const valorGuardado = obtenerValorMapa(
    registro[campoResultadoTrimestre(trimestre)],
    alumnoId,
  );

  const editable =
    trimestre === trimestreEditableCalificacionesTallerDocente &&
    accesoEditableCalificacionesTallerDocente &&
    faseRec(configuracionPeriodosCalificacionesTallerDocente, fechaArgentinaISO()) !== "RECUPERATORIOS";

  if (!editable) {
    return formatearNota(valorGuardado);
  }

  const resultadoAutomatico = resultadoAutomaticoGuardado(
    registro,
    trimestre,
    alumnoId,
  );

  if (resultadoAutomatico === null) {
    cambiosPendientesTrimCalificacionesTallerDocente.delete(alumnoId);
    return '<span class="nota-sin-cargar">—</span>';
  }

  const valorSeleccionado = opcionTrimSeleccionada(
    registro,
    trimestre,
    alumnoId,
  );

  return `
    <select
      class="select-nota-taller-docente select-trim-taller-docente"
      data-alumno-id="${escaparHtml(alumnoId)}"
      data-trimestre="${trimestre}"
      aria-label="Resultado del trimestre"
    >
      ${opcionesTrim(valorSeleccionado, resultadoAutomatico)}
    </select>
  `;
}

function celdaTrim(registro, trimestre, alumnoId) {
  if (!alumnoCursaTaller(registro, alumnoId)) {
    return '<td class="nota-trim"><span class="nota-sin-cargar">—</span></td>';
  }

  return `
    <td
      class="nota-trim"
      data-trim-alumno-id="${escaparHtml(alumnoId)}"
      data-trimestre="${trimestre}"
    >
      ${contenidoCeldaTrim(registro, trimestre, alumnoId)}
    </td>
  `;
}

function actualizarCeldaTrimAlumno(alumnoId) {
  if (
    !registroCalificacionesTallerDocente ||
    !trimestreEditableCalificacionesTallerDocente
  ) {
    return;
  }

  const celda = Array.from(
    document.querySelectorAll("[data-trim-alumno-id]"),
  ).find(
    (elemento) =>
      String(elemento.dataset.trimAlumnoId || "") === alumnoId &&
      Number(elemento.dataset.trimestre || 0) ===
        trimestreEditableCalificacionesTallerDocente,
  );

  if (!celda) return;

  celda.innerHTML = contenidoCeldaTrim(
    registroCalificacionesTallerDocente,
    trimestreEditableCalificacionesTallerDocente,
    alumnoId,
  );

  conectarSelectTrim(celda.querySelector(".select-trim-taller-docente"));
}

function entradaResultadoExistente(registro, trimestre, alumnoId) {
  const campo = campoResultadoTrimestre(trimestre);
  const mapa = registro[campo] || {};
  return mapa[alumnoId] ?? null;
}

function actualizarRegistroLocalNotaDespuesDeGuardar(
  registro,
  alumnoId,
  valor,
  correo,
) {
  const trimestre = trimestreEditableCalificacionesTallerDocente;
  const campoNota = campoNotaTrimestre(
    trimestre,
    espacioEditableNumeroCalificacionesTallerDocente,
  );

  registro[campoNota] ||= {};
  registro[campoNota][alumnoId] =
    valor === ""
      ? null
      : {
          valor: Number(valor),
          por: correo,
          en: new Date(),
        };
}

function actualizarRegistroLocalTrimDespuesDeGuardar(
  registro,
  alumnoId,
  valor,
  modo,
  correo,
) {
  const campoResultado = campoResultadoTrimestre(
    trimestreEditableCalificacionesTallerDocente,
  );

  registro[campoResultado] ||= {};
  registro[campoResultado][alumnoId] =
    valor === null
      ? null
      : {
          valor,
          modo,
          por: correo,
          en: new Date(),
        };
}

async function guardarCambiosPendientes() {
  if (
    guardandoCalificacionesTallerDocente ||
    !registroCalificacionesTallerDocente ||
    !usuarioCalificacionesTallerDocente ||
    !accesoEditableCalificacionesTallerDocente ||
    !trimestreEditableCalificacionesTallerDocente ||
    !espacioEditableNumeroCalificacionesTallerDocente ||
    cantidadCambiosPendientes() === 0
  ) {
    return;
  }

  guardandoCalificacionesTallerDocente = true;
  actualizarBotonGuardar();
  mostrarMensaje("Guardando calificaciones...");

  const correo = normalizarCorreo(usuarioCalificacionesTallerDocente.email);
  const referencia = doc(
    db,
    "calificaciones_taller",
    registroCalificacionesTallerDocente.id,
  );

  let notasGuardadas = 0;
  let trimGuardados = 0;

  try {
    const documentoActual = await getDoc(referencia);

    if (!documentoActual.exists()) {
      throw new Error("El registro ya no existe.");
    }

    registroCalificacionesTallerDocente = {
      id: documentoActual.id,
      ...documentoActual.data(),
    };

    /*
     * Primero se guarda cada nota del Taller propio, sin tocar TRIM en esa
     * misma escritura. Si la nota completa las tres áreas, inmediatamente
     * después se sincroniza TRIM en una segunda escritura independiente.
     * Esto evita mezclar NOTA_ESPACIO + TRIM en una única evaluación de
     * Firestore Rules y mantiene el resultado editable hasta el cierre.
     */
    const notasPendientes = Array.from(
      cambiosPendientesCalificacionesTallerDocente.entries(),
    );

    for (const [alumnoId, valorPendiente] of notasPendientes) {
      const trimestre = trimestreEditableCalificacionesTallerDocente;
      const espacioNumero = espacioEditableNumeroCalificacionesTallerDocente;
      const campoNota = campoNotaTrimestre(trimestre, espacioNumero);
      const espacioId = String(
        registroCalificacionesTallerDocente[`espacio${espacioNumero}Id`] || "",
      ).trim();

      const valor = valorPendiente === "" ? "" : Number(valorPendiente);

      if (
        valor !== "" &&
        (!Number.isInteger(valor) || valor < 1 || valor > 10)
      ) {
        throw new Error("Se encontró una calificación fuera del rango 1 a 10.");
      }

      if (!permiteEditarNota(registroCalificacionesTallerDocente, trimestre, espacioNumero, alumnoId) ||
          (modoRecuperacion(registroCalificacionesTallerDocente, trimestre) &&
            !notaRecuperacionValida(valor, nota(registroCalificacionesTallerDocente, trimestre, espacioNumero, alumnoId)))) {
        throw Error("La calificación ya no está habilitada para esta convocatoria.");
      }

      const marcaTiempo = serverTimestamp();
      const reemplazoId =
        accesoEditableCalificacionesTallerDocente.origen === "REEMPLAZO"
          ? String(accesoEditableCalificacionesTallerDocente.reemplazoId || "")
          : "";

      const entradaNota =
        valor === ""
          ? null
          : {
              valor,
              por: correo,
              en: marcaTiempo,
            };

      await updateDoc(
        referencia,
        new FieldPath(campoNota, alumnoId),
        entradaNota,
        "ultimaOperacion",
        {
          tipo: modoRecuperacion(registroCalificacionesTallerDocente, trimestre) ? "NOTA_RECUPERATORIO" : "NOTA_ESPACIO",
          alumnoId,
          trimestre,
          espacioId,
          reemplazoId,
          por: correo,
          en: marcaTiempo,
        },
        "actualizadoEn",
        marcaTiempo,
        "actualizadoPor",
        correo,
      );

      actualizarRegistroLocalNotaDespuesDeGuardar(
        registroCalificacionesTallerDocente,
        alumnoId,
        valor,
        correo,
      );

      notasGuardadas += 1;

      /*
       * TRIM ya no se persiste automáticamente al guardar la tercera nota.
       * Sólo se recalcula la celda en pantalla con las notas ya guardadas.
       * El valor definitivo se consolida cuando se cierra el trimestre.
       */
      const resultadoAutomatico = resultadoAutomaticoGuardado(
        registroCalificacionesTallerDocente,
        trimestre,
        alumnoId,
      );

      if (resultadoAutomatico === null) {
        cambiosPendientesTrimCalificacionesTallerDocente.delete(alumnoId);
      }

      cambiosPendientesCalificacionesTallerDocente.delete(alumnoId);
      actualizarCeldaTrimAlumno(alumnoId);
    }

    /*
     * Los cambios explícitos de TRIM pueden seguir guardándose manualmente
     * durante el trimestre. Lo que se elimina es sólo el guardado automático
     * disparado por la tercera nota. Al cerrar, el sistema vuelve a consolidar
     * el valor definitivo visible para cada alumno.
     */
    const trimPendientes = faseRec(configuracionPeriodosCalificacionesTallerDocente, fechaArgentinaISO()) === "RECUPERATORIOS"
      ? [] : Array.from(cambiosPendientesTrimCalificacionesTallerDocente.entries());

    for (const [alumnoId, valorPendiente] of trimPendientes) {
      const trimestre = trimestreEditableCalificacionesTallerDocente;
      const campoResultado = campoResultadoTrimestre(trimestre);
      const resultadoAutomatico = resultadoAutomaticoGuardado(
        registroCalificacionesTallerDocente,
        trimestre,
        alumnoId,
      );

      if (resultadoAutomatico === null) {
        cambiosPendientesTrimCalificacionesTallerDocente.delete(alumnoId);
        continue;
      }

      const vuelveAuto = valorPendiente === "AUTO";
      const valor = vuelveAuto ? resultadoAutomatico : Number(valorPendiente);

      if (!Number.isInteger(valor) || valor < 1 || valor > 10) {
        throw new Error(
          "Se encontró un resultado TRIM fuera del rango 1 a 10.",
        );
      }

      const modo = vuelveAuto ? "AUTO" : "MANUAL";
      const marcaTiempo = serverTimestamp();

      const operacion = {
        tipo: "TRIM",
        alumnoId,
        trimestre,
        espacioId: "",
        reemplazoId:
          accesoEditableCalificacionesTallerDocente.origen === "REEMPLAZO"
            ? String(
                accesoEditableCalificacionesTallerDocente.reemplazoId || "",
              )
            : "",
        por: correo,
        en: marcaTiempo,
      };

      await updateDoc(
        referencia,
        new FieldPath(campoResultado, alumnoId),
        {
          valor,
          modo,
          por: correo,
          en: marcaTiempo,
        },
        "ultimaOperacion",
        operacion,
        "actualizadoEn",
        marcaTiempo,
        "actualizadoPor",
        correo,
      );

      actualizarRegistroLocalTrimDespuesDeGuardar(
        registroCalificacionesTallerDocente,
        alumnoId,
        valor,
        modo,
        correo,
      );

      cambiosPendientesTrimCalificacionesTallerDocente.delete(alumnoId);
      trimGuardados += 1;
    }

    renderizarTabla(registroCalificacionesTallerDocente);

    const totalGuardados = notasGuardadas + trimGuardados;

    if (notasGuardadas > 0 && trimGuardados === 0) {
      mostrarMensaje(
        `${notasGuardadas} calificación${
          notasGuardadas === 1 ? "" : "es"
        } guardada${notasGuardadas === 1 ? "" : "s"} correctamente.`,
        "ok",
      );
    } else if (trimGuardados > 0 && notasGuardadas === 0) {
      mostrarMensaje(
        `${trimGuardados} resultado${
          trimGuardados === 1 ? "" : "s"
        } TRIM guardado${trimGuardados === 1 ? "" : "s"} correctamente.`,
        "ok",
      );
    } else {
      mostrarMensaje(
        `${totalGuardados} cambios guardados correctamente.`,
        "ok",
      );
    }
  } catch (error) {
    console.error("Error al guardar calificaciones de Taller:", error);

    renderizarTabla(registroCalificacionesTallerDocente);

    const totalGuardados = notasGuardadas + trimGuardados;

    if (error?.code === "permission-denied") {
      mostrarMensaje(
        totalGuardados
          ? `Se guardaron ${totalGuardados} cambios antes de que Firebase rechazara la siguiente operación. Revisá el período o la autorización del docente.`
          : "Firebase rechazó la escritura. Revisá que el período esté vigente y que el docente tenga autorización sobre el registro.",
        "error",
      );
    } else {
      mostrarMensaje(
        totalGuardados
          ? `Se guardaron ${totalGuardados} cambios antes de producirse un error. Los restantes quedaron pendientes.`
          : error?.message || "No se pudieron guardar las calificaciones.",
        "error",
      );
    }
  } finally {
    guardandoCalificacionesTallerDocente = false;
    actualizarBotonGuardar();
  }
}

function renderizarTabla(registro) {
  if (!vistaCalificacionesTallerDocente) return;

  const alumnos = alumnosFiltrados(registro);

  renderizarResumen(registro, alumnos.length);

  if (!alumnos.length) {
    mostrarVistaInformativa("No hay estudiantes para el grupo seleccionado.");
    return;
  }

  const e1Completo = registro.espacio1Nombre || "Taller 1";
  const e2Completo = registro.espacio2Nombre || "Taller 2";
  const e3Completo = registro.espacio3Nombre || "Taller 3";

  const e1 = escaparHtml(abreviarNombreTaller(e1Completo));
  const e2 = escaparHtml(abreviarNombreTaller(e2Completo));
  const e3 = escaparHtml(abreviarNombreTaller(e3Completo));

  const e1Titulo = escaparHtml(e1Completo);
  const e2Titulo = escaparHtml(e2Completo);
  const e3Titulo = escaparHtml(e3Completo);

  const filas = alumnos
    .map((alumno, indice) => {
      const id = alumno.id;

      return `
        <tr>
          <td>${indice + 1}</td>
          <td class="col-dni">${escaparHtml(alumno.dni || "—")}</td>
          <td class="col-estudiante">${escaparHtml(
            alumno.nombre || alumno.correo || id,
          )}</td>
          <td class="col-grupo">${escaparHtml(
            estudianteCursaTaller(alumno) ? alumno.grupoTaller : "Exceptuado",
          )}</td>

          ${celdaNota(registro, 1, 1, id)}
          ${celdaNota(registro, 1, 2, id)}
          ${celdaNota(registro, 1, 3, id)}
          ${celdaTrim(registro, 1, id)}

          ${celdaNota(registro, 2, 1, id)}
          ${celdaNota(registro, 2, 2, id)}
          ${celdaNota(registro, 2, 3, id)}
          ${celdaTrim(registro, 2, id)}

          ${celdaNota(registro, 3, 1, id)}
          ${celdaNota(registro, 3, 2, id)}
          ${celdaNota(registro, 3, 3, id)}
          ${celdaTrim(registro, 3, id)}

          <td class="nota-anual">${formatearNota(
            obtenerValorMapa(registro.calificacionFinal, id),
          )}</td>
        </tr>
      `;
    })
    .join("");

  const puedeEditar =
    trimestreEditableCalificacionesTallerDocente > 0 &&
    accesoEditableCalificacionesTallerDocente &&
    espacioEditableNumeroCalificacionesTallerDocente > 0;

  const puedeCerrarTrimestre =
    !!accesoEditableCalificacionesTallerDocente && accesoEditableCalificacionesTallerDocente.origen !== "REEMPLAZO" && trimestreCierre(configuracionPeriodosCalificacionesTallerDocente,registro,fechaArgentinaISO())>0;

  vistaCalificacionesTallerDocente.innerHTML = `
    <div class="tabla-calificaciones-taller-contenedor">
      <table class="tabla-calificaciones-taller-docente">
        <thead>
          <tr>
            <th rowspan="2">N°</th>
            <th rowspan="2">DNI</th>
            <th rowspan="2">Estudiante</th>
            <th rowspan="2">Grupo</th>
            <th colspan="4">1ER TRIMESTRE</th>
            <th colspan="4">2DO TRIMESTRE</th>
            <th colspan="4">3ER TRIMESTRE</th>
            <th rowspan="2">Calif. Final</th>
          </tr>
          <tr>
            <th class="${claseEncabezadoTaller(1, 1)}" title="${e1Titulo}">${e1}</th>
            <th class="${claseEncabezadoTaller(1, 2)}" title="${e2Titulo}">${e2}</th>
            <th class="${claseEncabezadoTaller(1, 3)}" title="${e3Titulo}">${e3}</th>
            <th>1°TRIM</th>

<th class="${claseEncabezadoTaller(2, 1)}" title="${e1Titulo}">${e1}</th>
<th class="${claseEncabezadoTaller(2, 2)}" title="${e2Titulo}">${e2}</th>
<th class="${claseEncabezadoTaller(2, 3)}" title="${e3Titulo}">${e3}</th>
<th>2°TRIM</th>

<th class="${claseEncabezadoTaller(3, 1)}" title="${e1Titulo}">${e1}</th>
<th class="${claseEncabezadoTaller(3, 2)}" title="${e2Titulo}">${e2}</th>
<th class="${claseEncabezadoTaller(3, 3)}" title="${e3Titulo}">${e3}</th>
<th>3°TRIM</th>
          </tr>
        </thead>

        <tbody>
          ${filas}
        </tbody>
      </table>
    </div>

    ${controlesPdfCalificacionesTaller(registro)}
    ${registro.cierreFinal?.estado === "CERRADO" ? '<p class="mensaje-formulario">Calificación final cerrada.</p>' : ""}
    ${accesoEditableCalificacionesTallerDocente?.origen === "TITULAR" &&
      finalEditable(registro, configuracionPeriodosCalificacionesTallerDocente, fechaArgentinaISO())
      ? '<button type="button" id="btnFinalTaller" class="btn-guardar-calificaciones-taller-docente">Gestionar calificación final</button>' : ""}

    ${!puedeEditar && puedeCerrarTrimestre ? `<div class="acciones-calificaciones-taller-docente"><button id="btnCerrarTrimestreCalificacionesTallerDocente" class="btn-cerrar-trimestre-calificaciones-taller-docente" type="button">Cerrar trimestre</button></div>` : ''}
    ${accesoEditableCalificacionesTallerDocente && espacioEditableNumeroCalificacionesTallerDocente>0 && configuracionPeriodosCalificacionesTallerDocente?.recuperatoriosInicio ? `<div class="acciones-calificaciones-taller-docente"><button type="button" id="btnGestionarRecuperatorios" class="btn-guardar-calificaciones-taller-docente">Gestionar recuperatorios</button></div>` : ''}

    ${
      puedeEditar
        ? `
          <div class="acciones-calificaciones-taller-docente">
            <div class="ayuda-edicion-calificaciones-taller">
              <i class="fa-solid fa-circle-info"></i>
              Podés cargar tu Taller. TRIM se calcula al completar las tres notas, puede ajustarse manualmente y se consolida al cerrar el trimestre.
            </div>

            <div class="botones-acciones-calificaciones-taller-docente">
  <button
    id="btnGuardarCalificacionesTallerDocente"
    class="btn-guardar-calificaciones-taller-docente"
    type="button"
    disabled
  >
    <i class="fa-solid fa-floppy-disk"></i>
    Guardar cambios
  </button>

  ${
    puedeCerrarTrimestre
      ? `
        <button
          id="btnCerrarTrimestreCalificacionesTallerDocente"
          class="btn-cerrar-trimestre-calificaciones-taller-docente"
          type="button"
          disabled
        >
          <i class="fa-solid fa-lock"></i>
          Cerrar trimestre
        </button>
      `
      : ""
  }
</div>
          </div>
        `
        : ""
    }
  `;

  conectarControlesEdicion();
}

async function cargarRegistroSeleccionado() {
  if (
    !cicloCalificacionesTallerDocente ||
    !cursoCalificacionesTallerDocente ||
    !grupoCalificacionesTallerDocente
  ) {
    return;
  }

  const ciclo = Number(cicloCalificacionesTallerDocente.value || 0);
  const cursoId = String(cursoCalificacionesTallerDocente.value || "").trim();
  const grupo = String(grupoCalificacionesTallerDocente.value || "")
    .trim()
    .toUpperCase();

  registroCalificacionesTallerDocente = null;
  configuracionPeriodosCalificacionesTallerDocente = null;
  trimestreEditableCalificacionesTallerDocente = 0;
  accesoEditableCalificacionesTallerDocente = null;
  espacioEditableNumeroCalificacionesTallerDocente = 0;
  cambiosPendientesCalificacionesTallerDocente.clear();
  cambiosPendientesTrimCalificacionesTallerDocente.clear();
  resumenCalificacionesTallerDocente.hidden = true;
  resumenCalificacionesTallerDocente.innerHTML = "";
  actualizarEstadoVisualEdicion();

  if (!ciclo || !cursoId) {
    grupoCalificacionesTallerDocente.disabled = true;
    mostrarVistaInformativa(
      "Seleccioná un ciclo lectivo y un curso para consultar el registro.",
    );
    mostrarMensaje("");
    return;
  }

  grupoCalificacionesTallerDocente.disabled = false;

  if (!grupo) {
    mostrarVistaInformativa(
      "Seleccioná G1, G2 o Todos para consultar el Registro de Calificaciones.",
    );
    mostrarMensaje("");
    return;
  }

  mostrarVistaInformativa("Cargando Registro de Calificaciones...");
  mostrarMensaje("");

  const registroId = `${ciclo}__${cursoId}`;

  try {
    const referencia = doc(db, "calificaciones_taller", registroId);
    const documento = await getDoc(referencia);

    if (!documento.exists()) {
      mostrarVistaInformativa(
        "Este curso todavía no tiene inicializado su Registro de Calificaciones.",
      );
      mostrarMensaje(
        "El registro debe ser inicializado previamente desde el Portal de Soporte.",
      );
      return;
    }

    registroCalificacionesTallerDocente = {
      id: documento.id,
      ...documento.data(),
    };

    await prepararEdicionRegistro(registroCalificacionesTallerDocente);

    grupoCalificacionesTallerDocente.disabled = false;
    renderizarTabla(registroCalificacionesTallerDocente);

    if (
      trimestreEditableCalificacionesTallerDocente > 0 &&
      accesoEditableCalificacionesTallerDocente &&
      espacioEditableNumeroCalificacionesTallerDocente > 0
    ) {
      const nombreEspacio =
        registroCalificacionesTallerDocente[
          `espacio${espacioEditableNumeroCalificacionesTallerDocente}Nombre`
        ] || "tu Taller";

      mostrarMensaje(
        `Registro cargado correctamente. Podés cargar ${abreviarNombreTaller(
          nombreEspacio,
        )} durante el ${nombreTrimestre(
          trimestreEditableCalificacionesTallerDocente,
        )}.`,
        "ok",
      );
    } else {
      mostrarMensaje(
        "Registro cargado correctamente. Actualmente se encuentra en modo consulta.",
        "ok",
      );
    }
  } catch (error) {
    console.error(
      "Error al cargar Registro de Calificaciones de Taller:",
      error,
    );

    mostrarVistaInformativa(
      "No se pudo consultar el Registro de Calificaciones.",
    );

    if (error?.code === "permission-denied") {
      mostrarMensaje(
        "Es posible que no se haya inicializado el registro de calificaciones. Consulta con el Administrador del Portal.",
        "error",
      );
      return;
    }

    mostrarMensaje(
      "No se pudo cargar el registro. Revisá conexión y volvé a intentar.",
      "error",
    );
  }
}

function establecerVisibilidadModuloCalificaciones(puedeVer) {
  if (tarjetaCalificacionesTallerDocente) {
    tarjetaCalificacionesTallerDocente.hidden = !puedeVer;

    if (puedeVer) {
      tarjetaCalificacionesTallerDocente.style.removeProperty("display");
    } else {
      tarjetaCalificacionesTallerDocente.style.setProperty(
        "display",
        "none",
        "important",
      );
    }
  }

  if (seccionCalificacionesTallerDocente) {
    seccionCalificacionesTallerDocente.hidden = !puedeVer;

    if (puedeVer) {
      seccionCalificacionesTallerDocente.style.removeProperty("display");
    } else {
      seccionCalificacionesTallerDocente.style.setProperty(
        "display",
        "none",
        "important",
      );
    }
  }
}

function controlarAccesoModuloCalificaciones(puedeVer) {
  if (puedeVer) return;

  const hashActual = String(window.location.hash || "").trim();

  if (hashActual === HASH_CALIFICACIONES_TALLER_DOCENTE) {
    window.location.replace("#inicio");
  }
}

async function prepararModulo(correoDocente) {
  try {
    const cicloInstitucional = await obtenerCicloVigente(db);
    const [titulares, reemplazos] = await Promise.all([
      obtenerAccesosTitular(correoDocente, cicloInstitucional),
      obtenerAccesosReemplazo(correoDocente, cicloInstitucional),
    ]);

    accesosCalificacionesTallerDocente = deduplicarAccesos([
      ...titulares,
      ...reemplazos,
    ]);

    const puedeVerModulo = accesosCalificacionesTallerDocente.length > 0;

    establecerVisibilidadModuloCalificaciones(puedeVerModulo);
    controlarAccesoModuloCalificaciones(puedeVerModulo);

    if (!puedeVerModulo) {
      return;
    }

    cargarCiclosDisponibles();
  } catch (error) {
    console.error(
      "Error al preparar Registro de Calificaciones de Taller:",
      error,
    );

    establecerVisibilidadModuloCalificaciones(false);
    controlarAccesoModuloCalificaciones(false);
  }
}

actualizarEstadoVisualEdicion();
establecerVisibilidadModuloCalificaciones(false);

if (cicloCalificacionesTallerDocente) {
  cicloCalificacionesTallerDocente.addEventListener(
    "change",
    cargarCursosDisponibles,
  );
}

if (cursoCalificacionesTallerDocente) {
  cursoCalificacionesTallerDocente.addEventListener(
    "change",
    prepararSeleccionGrupo,
  );
}

if (grupoCalificacionesTallerDocente) {
  grupoCalificacionesTallerDocente.addEventListener("change", async () => {
    const grupo = String(grupoCalificacionesTallerDocente.value || "")
      .trim()
      .toUpperCase();

    if (!grupo) {
      mostrarVistaInformativa(
        "Seleccioná G1, G2 o Todos para consultar el Registro de Calificaciones.",
      );
      mostrarMensaje("");
      return;
    }

    if (registroCalificacionesTallerDocente) {
      renderizarTabla(registroCalificacionesTallerDocente);
      return;
    }

    await cargarRegistroSeleccionado();
  });
}

onAuthStateChanged(auth, (user) => {
  if (!user) {
    usuarioCalificacionesTallerDocente = null;
    accesosCalificacionesTallerDocente = [];
    establecerVisibilidadModuloCalificaciones(false);
    controlarAccesoModuloCalificaciones(false);
    return;
  }

  usuarioCalificacionesTallerDocente = user;
  prepararModulo(normalizarCorreo(user.email));
});

window.addEventListener("hashchange", () => {
  controlarAccesoModuloCalificaciones(
    accesosCalificacionesTallerDocente.length > 0,
  );
});
