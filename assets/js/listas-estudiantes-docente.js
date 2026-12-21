import { obtenerCicloVigente } from "./ciclo-lectivo.js";
import { alumnosListaPorCiclo, hayMatriculaSiguienteAsignada, cicloMatriculaLista, claveCursoLista } from "./listas-estudiantes-ciclo-core.mjs?v=20261221";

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
  getDocs,
  query,
  where,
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

const btnVerListasEstudiantesDocente = document.getElementById(
  "btnVerListasEstudiantesDocente",
);

const vistaListasEstudiantesDocente = document.getElementById(
  "vistaListasEstudiantesDocente",
);

let usuarioListasDocenteActual = null;
let listasEstudiantesDocenteActuales = new Map();

function normalizarTextoListas(texto) {
  return String(texto || "")
    .trim()
    .toUpperCase();
}

function normalizarCorreoListas(correo) {
  return String(correo || "")
    .trim()
    .toLowerCase();
}

function escaparHtmlListas(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function obtenerNombreAlumno(alumno) {
  return (
    String(alumno.nombreCompleto || "").trim() ||
    String(alumno.apellidoNombre || "").trim() ||
    String(alumno.nombre || "").trim() ||
    String(alumno.email || "").trim() ||
    "Estudiante sin nombre"
  );
}

function obtenerClaveCurso(curso) {
  return claveCursoLista(curso);
}

function obtenerClaveCursoAlumno(alumno) {
  return claveCursoLista(alumno);
}

function obtenerNombreCurso(curso) {
  return (
    String(curso.cursoNombre || "").trim() ||
    String(curso.curso || "").trim() ||
    `${curso.cursoAnio || ""}º ${curso.cursoDivision || ""}`.trim()
  );
}

function mostrarMensajeListasEstudiantes(texto, tipo = "") {
  if (!vistaListasEstudiantesDocente) return;

  vistaListasEstudiantesDocente.innerHTML = `
    <p class="mensaje-formulario ${tipo === "error" ? "mensaje-error" : ""}">
      ${texto}
    </p>
  `;
}

async function obtenerCursosAsignadosDocente(correoDocente,cicloConsulta,cicloInstitucional) {
  const cursosPorClave = new Map();

  const consultasAsignaciones = [
    query(
      collection(db, "asignaciones_docentes"),
      where("cicloLectivo", "==", cicloConsulta),
      where("docenteCorreo", "==", correoDocente),
      where("estado", "==", "ACTIVA"),
    ),
    query(
      collection(db, "asignaciones_docentes"),
      where("cicloLectivo", "==", cicloConsulta),
      where("docenteCorreo", "==", correoDocente),
      where("estado", "==", "ACTIVO"),
    ),
  ];

  for (const consultaAsignaciones of consultasAsignaciones) {
    const resultado = await getDocs(consultaAsignaciones);

    resultado.forEach((documento) => {
      const datos = documento.data();

      const curso = {
        cursoId: String(datos.cursoId || "").trim(),
        cursoAnio: Number(datos.cursoAnio || 0),
        cursoDivision: normalizarTextoListas(datos.cursoDivision),
        cursoNombre: String(datos.cursoNombre || "").trim(),
        curso: String(datos.curso || "").trim(),
      };

      const claveCurso = obtenerClaveCurso(curso);

      if (!claveCurso || claveCurso === "0_") return;

      if (!cursosPorClave.has(claveCurso)) {
        cursosPorClave.set(claveCurso, curso);
      }
    });
  }

  const consultaReemplazos = query(
    collection(db, "reemplazos_docentes"),
    where("reemplazanteCorreo", "==", correoDocente),
  );

  const resultadoReemplazos = await getDocs(consultaReemplazos);

  const hoy = new Date();

  const fechaHoy = [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, "0"),
    String(hoy.getDate()).padStart(2, "0"),
  ].join("-");

  resultadoReemplazos.forEach((documento) => {
    const reemplazo = documento.data();

    const estado = String(reemplazo.estado || "")
      .trim()
      .toUpperCase();

    const tipoHorario = String(reemplazo.tipoHorario || "")
      .trim()
      .toUpperCase();

    const fechaDesde = String(reemplazo.fechaDesde || "").trim();

    const fechaHasta = String(reemplazo.fechaHasta || "").trim();

    const vigente =
      estado === "ACTIVO" &&
      cicloMatriculaLista(reemplazo,cicloInstitucional) === cicloConsulta &&
      (tipoHorario === "TALLER" || tipoHorario === "EDUCACION_FISICA") &&
      fechaDesde &&
      fechaHasta &&
      fechaHoy >= fechaDesde &&
      fechaHoy <= fechaHasta;

    if (!vigente) return;

    const curso = {
      cursoId: String(reemplazo.cursoId || "").trim(),

      cursoAnio: Number(reemplazo.cursoAnio || 0),

      cursoDivision: normalizarTextoListas(reemplazo.cursoDivision),

      cursoNombre: String(reemplazo.cursoNombre || "").trim(),

      curso: String(reemplazo.cursoNombre || "").trim(),
    };

    const claveCurso = obtenerClaveCurso(curso);

    if (!claveCurso || claveCurso === "0_") return;

    if (!cursosPorClave.has(claveCurso)) {
      cursosPorClave.set(claveCurso, curso);
    }
  });

  return Array.from(cursosPorClave.values()).sort((a, b) => {
    if (Number(a.cursoAnio || 0) !== Number(b.cursoAnio || 0)) {
      return Number(a.cursoAnio || 0) - Number(b.cursoAnio || 0);
    }

    return String(a.cursoDivision || "").localeCompare(
      String(b.cursoDivision || ""),
      "es",
    );
  });
}

async function obtenerAlumnosCursando() {
  const alumnosPorId = new Map();

  const consultasAlumnos = [
    query(
      collection(db, "usuarios"),
      where("rol", "==", "ALUMNO"),
      where("estado", "==", "ACTIVO"),
      where("tipoVinculo", "==", "CURSANDO"),
    ),
    query(
      collection(db, "usuarios"),
      where("rol", "==", "ALUMNO"),
      where("estado", "==", "ACTIVO"),
      where("situacionRevista", "==", "CURSANDO"),
    ),
  ];

  for (const consultaAlumnos of consultasAlumnos) {
    const resultado = await getDocs(consultaAlumnos);

    resultado.forEach((documento) => {
      if (alumnosPorId.has(documento.id)) return;

      alumnosPorId.set(documento.id, {
        id: documento.id,
        ...documento.data(),
      });
    });
  }

  return Array.from(alumnosPorId.values());
}

async function obtenerPreceptorasActivas() {
  const preceptorasPorCurso = new Map();

  const consultaPreceptoras = query(
    collection(db, "referentes_institucionales"),
    where("cargo", "==", "PRECEPTOR"),
    where("estado", "==", "ACTIVO"),
  );

  const resultado = await getDocs(consultaPreceptoras);

  resultado.forEach((documento) => {
    const datos = documento.data();

    const curso = {
      cursoId: String(datos.cursoId || "").trim(),
      cursoAnio: Number(datos.cursoAnio || 0),
      cursoDivision: normalizarTextoListas(datos.cursoDivision),
    };

    const claveCurso = obtenerClaveCurso(curso);
    const nombreCompleto = String(datos.nombreCompleto || "").trim();

    if (!claveCurso || claveCurso === "0_" || !nombreCompleto) return;

    preceptorasPorCurso.set(claveCurso, nombreCompleto);
  });

  return preceptorasPorCurso;
}

function renderizarListasEstudiantes(
  cursosAsignados,
  alumnos,
  preceptorasPorCurso,
  cicloConsulta,
) {
  if (!vistaListasEstudiantesDocente) return;

  if (!cursosAsignados.length) {
    mostrarMensajeListasEstudiantes(
      `No tenés cursos asignados para consultar listas de estudiantes del ciclo lectivo ${cicloConsulta}.`,
      "error",
    );
    return;
  }

  const alumnosPorCurso = new Map();

  cursosAsignados.forEach((curso) => {
    const claveCurso = obtenerClaveCurso(curso);

    alumnosPorCurso.set(claveCurso, {
      curso,
      alumnos: [],
    });
  });

  alumnos.forEach((alumno) => {
    const claveCursoAlumno = obtenerClaveCursoAlumno(alumno);

    if (!alumnosPorCurso.has(claveCursoAlumno)) return;

    alumnosPorCurso.get(claveCursoAlumno).alumnos.push(alumno);
  });

  listasEstudiantesDocenteActuales = alumnosPorCurso;

  const columnas = Array.from(alumnosPorCurso.entries());

  const htmlColumnas = columnas
    .map(([claveCurso, { curso, alumnos: alumnosCurso }]) => {
      const alumnosOrdenados = alumnosCurso.sort((a, b) =>
        obtenerNombreAlumno(a).localeCompare(obtenerNombreAlumno(b), "es", {
          sensitivity: "base",
        }),
      );
      const nombrePreceptora = String(
        preceptorasPorCurso.get(claveCurso) || "",
      ).trim();

      return `
        <article class="tarjeta-lista-estudiantes-docente">
          <div class="encabezado-lista-estudiantes-docente">
            <div>
              <h3>${escaparHtmlListas(obtenerNombreCurso(curso))}</h3>

${
  nombrePreceptora
    ? `
      <span class="dato-preceptora-lista">
  <strong>Preceptora:</strong>
  <span>${escaparHtmlListas(nombrePreceptora)}</span>
</span>
    `
    : ""
}

<span>
  ${alumnosOrdenados.length}
  estudiante${alumnosOrdenados.length === 1 ? "" : "s"}
</span>
            </div>

            <button
              class="btn-copiar-lista-estudiantes"
              type="button"
              data-clave-curso="${escaparHtmlListas(claveCurso)}"
              title="Copiar listado"
              aria-label="Copiar listado"
            >
              <i class="fa-solid fa-copy"></i>
              Copiar
            </button>
          </div>

          ${
            alumnosOrdenados.length
              ? `
                <ol>
                  ${alumnosOrdenados
                    .map(
                      (alumno) => `
                        <li>${escaparHtmlListas(obtenerNombreAlumno(alumno))}</li>
                      `,
                    )
                    .join("")}
                </ol>
              `
              : `
                <p class="mensaje-formulario">
                  No hay estudiantes cursando registrados para este curso.
                </p>
              `
          }
        </article>
      `;
    })
    .join("");

  vistaListasEstudiantesDocente.innerHTML = `
    <p class="mensaje-formulario"><strong>Ciclo lectivo ${escaparHtmlListas(cicloConsulta)}</strong></p>
    <div class="grilla-listas-estudiantes-docente">
      ${htmlColumnas}
    </div>
  `;
}

async function copiarListaEstudiantesDocente(claveCurso) {
  const datosCurso = listasEstudiantesDocenteActuales.get(claveCurso);

  if (!datosCurso) {
    throw new Error("No se pudo encontrar el listado seleccionado.");
  }

  const nombreCurso = obtenerNombreCurso(datosCurso.curso);

  const alumnosOrdenados = [...datosCurso.alumnos].sort((a, b) =>
    obtenerNombreAlumno(a).localeCompare(obtenerNombreAlumno(b), "es", {
      sensitivity: "base",
    }),
  );

  const textoListado = [
    nombreCurso,
    "",
    ...alumnosOrdenados.map((alumno) => obtenerNombreAlumno(alumno)),
  ].join("\n");

  await navigator.clipboard.writeText(textoListado);

  return nombreCurso;
}

async function cargarListasEstudiantesDocente() {
  if (!usuarioListasDocenteActual) {
    mostrarMensajeListasEstudiantes(
      "No se detectó una sesión activa. Volvé a iniciar sesión.",
      "error",
    );
    return;
  }

  listasEstudiantesDocenteActuales = new Map();
  mostrarMensajeListasEstudiantes("Cargando listas de estudiantes...");

  try {
    const correoDocente = normalizarCorreoListas(
      usuarioListasDocenteActual.email,
    );

    const cicloVigente = await obtenerCicloVigente(db);
    const alumnosCursando = await obtenerAlumnosCursando();
    let cicloConsulta = cicloVigente;
    let cursosAsignados;
    // Solo consultar las asignaciones del siguiente ciclo si ya existen
    // matrículas de ese ciclo. Si al menos una corresponde a un curso
    // propio, todas las listas utilizan exclusivamente ese ciclo.
    if (cicloVigente < 2100 && alumnosListaPorCiclo(alumnosCursando,cicloVigente+1,cicloVigente).length) {
      const cursosSiguientes = await obtenerCursosAsignadosDocente(correoDocente,cicloVigente+1,cicloVigente);
      if (hayMatriculaSiguienteAsignada(alumnosCursando,cursosSiguientes,cicloVigente)) {
        cicloConsulta = cicloVigente + 1;
        cursosAsignados = cursosSiguientes;
      }
      // Si no hay un curso propio con matrícula siguiente, continúa la
      // consulta vigente. No se reutilizan asignaciones de un ciclo en otro.
    }
    if (!cursosAsignados) cursosAsignados = await obtenerCursosAsignadosDocente(correoDocente,cicloVigente,cicloVigente);
    const alumnosDelCiclo = alumnosListaPorCiclo(alumnosCursando,cicloConsulta,cicloVigente);
    const preceptorasPorCurso = await obtenerPreceptorasActivas();
    if (await obtenerCicloVigente(db) !== cicloVigente) {
      throw new Error("El ciclo institucional cambió durante la consulta. Volvé a cargar las listas.");
    }

    renderizarListasEstudiantes(
      cursosAsignados,
      alumnosDelCiclo,
      preceptorasPorCurso,
      cicloConsulta,
    );
  } catch (error) {
    console.error("Error al cargar listas de estudiantes:", error);

    mostrarMensajeListasEstudiantes(
      error.message || "No se pudieron cargar las listas de estudiantes.",
      "error",
    );
  }
}

if (vistaListasEstudiantesDocente) {
  vistaListasEstudiantesDocente.addEventListener("click", async (event) => {
    const botonCopiar = event.target.closest(".btn-copiar-lista-estudiantes");

    if (!botonCopiar) return;

    const claveCurso = String(botonCopiar.dataset.claveCurso || "").trim();

    if (!claveCurso) {
      mostrarMensajeListasEstudiantes(
        "No se pudo identificar el curso seleccionado.",
        "error",
      );
      return;
    }

    botonCopiar.disabled = true;

    const textoOriginal = botonCopiar.innerHTML;

    botonCopiar.innerHTML = `
      <i class="fa-solid fa-check"></i>
      Copiado
    `;

    try {
      await copiarListaEstudiantesDocente(claveCurso);
    } catch (error) {
      console.error("Error al copiar listado:", error);

      botonCopiar.innerHTML = `
        <i class="fa-solid fa-triangle-exclamation"></i>
        Error
      `;
    } finally {
      setTimeout(() => {
        botonCopiar.disabled = false;
        botonCopiar.innerHTML = textoOriginal;
      }, 1200);
    }
  });
}

if (btnVerListasEstudiantesDocente) {
  btnVerListasEstudiantesDocente.addEventListener("click", async () => {
    btnVerListasEstudiantesDocente.disabled = true;

    const textoOriginal = btnVerListasEstudiantesDocente.innerHTML;

    btnVerListasEstudiantesDocente.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin"></i>
      Cargando...
    `;

    try {
      await cargarListasEstudiantesDocente();
    } finally {
      btnVerListasEstudiantesDocente.disabled = false;
      btnVerListasEstudiantesDocente.innerHTML = textoOriginal;
    }
  });
}

onAuthStateChanged(auth, (usuario) => {
  if (!usuario) return;

  usuarioListasDocenteActual = usuario;

  mostrarMensajeListasEstudiantes(
    "Todavía no se consultaron las listas de estudiantes. Presioná “Ver listas de estudiantes” para cargarlas.",
  );
});
