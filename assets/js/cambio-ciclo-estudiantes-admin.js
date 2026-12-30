import { llamarBackendBajaGlobal } from "./usuarios-inactivos-admin.js?v=baja-definitiva-20261230";
import { obtenerCicloVigente } from "./ciclo-lectivo.js";
import { obtenerCicloSiguiente } from "./ciclo-lectivo-core.mjs";
import {
  identificarReversion,
  esOrigenManualValido,
  analizarReversionMasiva,
  MAX_REVERSION_MASIVA,
  MAX_APLICACION_MOVIMIENTOS,
} from "./cambio-ciclo-movimientos-core.mjs?v=resumen-gestion-20261221";
import {
  COLECCION_MOVIMIENTOS,
  claveAuditoriaMovimiento,
  aplicarMovimientosCambioCiclo,
  revertirMovimientoCambioCiclo,
  revertirMovimientosCambioCiclo,
  sincronizarResumenesMovimientos,
} from "./cambio-ciclo-movimientos-firestore.mjs?v=matricula-20261221";

import { COLECCION_RESUMEN_MOVIMIENTOS, resumenAplicado, mismoResumen, esResumenIngreso, etiquetaMovimiento, ultimoCambioVisible } from "./resumen-movimientos-gestion-core.mjs?v=matricula-20261221";

import {
  getApp,
  getApps,
  initializeApp,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

import {
  collection,
  doc,
  getDocs,
  getDocsFromServer,
  getFirestore,
  query,
  runTransaction,
  serverTimestamp,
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

const btnPrepararCambioCicloAdmin = document.getElementById(
  "btnPrepararCambioCicloAdmin",
);
const cursoOrigenCambioCicloAdmin = document.getElementById(
  "cursoOrigenCambioCicloAdmin",
);
const btnCargarEstudiantesCambioCicloAdmin = document.getElementById(
  "btnCargarEstudiantesCambioCicloAdmin",
);
const herramientasCambioCicloAdmin = document.getElementById(
  "herramientasCambioCicloAdmin",
);
const destinoMasivoCambioCicloAdmin = document.getElementById(
  "destinoMasivoCambioCicloAdmin",
);
const btnAsignarDestinoCambioCicloAdmin = document.getElementById(
  "btnAsignarDestinoCambioCicloAdmin",
);
const btnConfirmarCambioCicloAdmin = document.getElementById(
  "btnConfirmarCambioCicloAdmin",
);
const seleccionarTodosCambioCicloAdmin = document.getElementById(
  "seleccionarTodosCambioCicloAdmin",
);
const cuerpoCambioCicloAdmin = document.getElementById(
  "cuerpoCambioCicloAdmin",
);
const mensajeCambioCicloAdmin = document.getElementById(
  "mensajeCambioCicloAdmin",
);

const btnVerCursadaCompletaAdmin = document.getElementById(
  "btnVerCursadaCompletaAdmin",
);
const seleccionarTodosCursadaCompletaAdmin = document.getElementById(
  "seleccionarTodosCursadaCompletaAdmin",
);
const cuerpoCursadaCompletaAdmin = document.getElementById(
  "cuerpoCursadaCompletaAdmin",
);
const btnMarcarEgresadosAdmin = document.getElementById(
  "btnMarcarEgresadosAdmin",
);
const mensajeCursadaCompletaAdmin = document.getElementById(
  "mensajeCursadaCompletaAdmin",
);

const btnVerMovimientos = document.getElementById("btnVerMovimientosCicloAdmin");
const filtrosMovimientos = document.getElementById("filtrosMovimientosCicloAdmin");
const buscarMovimiento = document.getElementById("buscarMovimientoCicloAdmin");
const cursoDestinoMovimiento = document.getElementById("cursoDestinoMovimientoCicloAdmin");
const cuerpoMovimientos = document.getElementById("cuerpoMovimientosCicloAdmin");
const grupoActualMovimiento = document.getElementById("grupoActualMovimientoCicloAdmin");
const barraReversionMasiva = document.getElementById("barraReversionMasivaCicloAdmin");
const btnRevertirSeleccionados = document.getElementById("btnRevertirSeleccionadosCicloAdmin");
const seleccionarTodosMovimientos = document.getElementById("seleccionarTodosMovimientosCicloAdmin");
const cantidadReversionMasiva = document.getElementById("cantidadReversionMasivaCicloAdmin");
const estadoReversionMasiva = document.getElementById("estadoReversionMasivaCicloAdmin");
const mensajeMovimientos = document.getElementById("mensajeMovimientosCicloAdmin");
let movimientosRealizados = [];
let cursosReversion = [];
let cicloMovimientosRealizados = null;
let consultandoMovimientos = false;
let reversionEnCurso = false;
let cambioCicloEnCurso = false;

let usuarioActual = null;
let cursosActivos = [];
let estudiantesCursoActual = [];
let estudiantesCursadaCompleta = [];
let cicloOrigenCambioCicloAdmin = null;
let cicloDestinoCambioCicloAdmin = null;

function normalizarCorreo(valor) {
  return String(valor || "")
    .trim()
    .toLowerCase();
}

function escaparHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function mostrarMensaje(elemento, texto = "", tipo = "") {
  if (!elemento) return;

  elemento.textContent = texto;
  elemento.className = "mensaje-formulario";

  if (tipo) {
    elemento.classList.add(tipo);
  }
}

function nombreCurso(curso) {
  if (!curso) return "Sin curso";

  return (
    String(curso.nombre || "").trim() ||
    `${Number(curso.anio || 0)}º ${String(curso.division || "").trim()}`.trim()
  );
}

function ordenarCursos(a, b) {
  const diferenciaAnio = Number(a.anio || 0) - Number(b.anio || 0);

  if (diferenciaAnio !== 0) {
    return diferenciaAnio;
  }

  return String(a.division || "").localeCompare(
    String(b.division || ""),
    "es",
    { sensitivity: "base" },
  );
}

function obtenerCursoPorId(cursoId) {
  return cursosActivos.find((curso) => curso.id === cursoId) || null;
}

function opcionesDestinoHtml(cursoOrigen) {
  if (!cursoOrigen) {
    return '<option value="">Seleccionar destino</option>';
  }

  const anioOrigen = Number(cursoOrigen.anio || 0);

  if (anioOrigen === 6) {
    return `
      <option value="">Seleccionar destino</option>
      <option value="__CURSADA_COMPLETA__">Cursada Completa</option>
    `;
  }

  const cursosPermitidos = cursosActivos.filter((curso) => {
    const anioDestino = Number(curso.anio || 0);

    return anioDestino === anioOrigen || anioDestino === anioOrigen + 1;
  });

  return `
    <option value="">Seleccionar destino</option>
    ${cursosPermitidos
      .map(
        (curso) => `
          <option value="${escaparHtml(curso.id)}">
            ${escaparHtml(nombreCurso(curso))}
          </option>
        `,
      )
      .join("")}
  `;
}

function obtenerMovimiento(cursoOrigen, valorDestino) {
  if (!cursoOrigen || !valorDestino) {
    return {
      texto: "Sin definir",
      clase: "",
    };
  }

  const anioOrigen = Number(cursoOrigen.anio || 0);

  if (anioOrigen === 6 && valorDestino === "__CURSADA_COMPLETA__") {
    return {
      texto: "CURSADA COMPLETA",
      clase: "cursada-completa",
    };
  }

  const cursoDestino = obtenerCursoPorId(valorDestino);

  if (!cursoDestino) {
    return {
      texto: "Destino inválido",
      clase: "",
    };
  }

  const anioDestino = Number(cursoDestino.anio || 0);

  if (anioDestino === anioOrigen) {
    return {
      texto: "REPITENCIA",
      clase: "repitencia",
    };
  }

  if (anioDestino === anioOrigen + 1) {
    return {
      texto: "PROMOCIÓN",
      clase: "promocion",
    };
  }

  return {
    texto: "Destino inválido",
    clase: "",
  };
}

function esDestinoValido(cursoOrigen, valorDestino) {
  if (!cursoOrigen || !valorDestino) return false;

  const anioOrigen = Number(cursoOrigen.anio || 0);

  if (anioOrigen === 6) {
    return valorDestino === "__CURSADA_COMPLETA__";
  }

  const cursoDestino = obtenerCursoPorId(valorDestino);

  if (!cursoDestino) return false;

  const anioDestino = Number(cursoDestino.anio || 0);

  return anioDestino === anioOrigen || anioDestino === anioOrigen + 1;
}

function actualizarBotonConfirmarCambioCiclo() {
  if (!btnConfirmarCambioCicloAdmin || !cuerpoCambioCicloAdmin) return;

  const hayMovimientos = Array.from(
    cuerpoCambioCicloAdmin.querySelectorAll("[data-destino-estudiante]"),
  ).some((selector) => {
    const cursoOrigen = obtenerCursoPorId(cursoOrigenCambioCicloAdmin?.value);
    return esDestinoValido(cursoOrigen, selector.value);
  });

  btnConfirmarCambioCicloAdmin.disabled = !hayMovimientos;
}

function actualizarMovimientoFila(fila) {
  if (!fila) return;

  const selectorDestino = fila.querySelector("[data-destino-estudiante]");
  const celdaMovimiento = fila.querySelector("[data-movimiento-estudiante]");

  if (!selectorDestino || !celdaMovimiento) return;

  const cursoOrigen = obtenerCursoPorId(cursoOrigenCambioCicloAdmin?.value);
  const movimiento = obtenerMovimiento(cursoOrigen, selectorDestino.value);

  if (!selectorDestino.value) {
    celdaMovimiento.innerHTML =
      '<span class="texto-secundario">Sin definir</span>';
  } else {
    celdaMovimiento.innerHTML = `
      <span class="movimiento-cambio-ciclo ${escaparHtml(movimiento.clase)}">
        ${escaparHtml(movimiento.texto)}
      </span>
    `;
  }

  actualizarBotonConfirmarCambioCiclo();
}

async function cargarCursosCambioCiclo() {
  if (!btnPrepararCambioCicloAdmin || !cursoOrigenCambioCicloAdmin) return;

  btnPrepararCambioCicloAdmin.disabled = true;
  btnPrepararCambioCicloAdmin.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Cargando cursos...
  `;

  mostrarMensaje(mensajeCambioCicloAdmin, "");

  try {
    const resultado = await getDocs(
      query(collection(db, "cursos"), where("estado", "==", "ACTIVO")),
    );

    cursosActivos = resultado.docs
      .map((documento) => ({
        ...documento.data(),
        id: documento.id,
      }))
      .sort(ordenarCursos);

    if (!cursosActivos.length) {
      throw new Error("No hay cursos activos registrados.");
    }

    cursoOrigenCambioCicloAdmin.innerHTML = `
      <option value="">Seleccionar curso actual</option>
      ${cursosActivos
        .map(
          (curso) => `
            <option value="${escaparHtml(curso.id)}">
              ${escaparHtml(nombreCurso(curso))}
            </option>
          `,
        )
        .join("")}
    `;

    cursoOrigenCambioCicloAdmin.disabled = false;
    btnCargarEstudiantesCambioCicloAdmin.disabled = false;

    mostrarMensaje(
      mensajeCambioCicloAdmin,
      "Cursos cargados. Seleccioná el curso actual y luego cargá sus estudiantes.",
      "ok",
    );
  } catch (error) {
    console.error("Error al preparar el cambio de ciclo:", error);

    cursoOrigenCambioCicloAdmin.innerHTML = `
      <option value="">No se pudieron cargar los cursos</option>
    `;
    cursoOrigenCambioCicloAdmin.disabled = true;
    btnCargarEstudiantesCambioCicloAdmin.disabled = true;

    mostrarMensaje(
      mensajeCambioCicloAdmin,
      error?.message || "No se pudieron cargar los cursos.",
      "error",
    );
  } finally {
    btnPrepararCambioCicloAdmin.disabled = false;
    btnPrepararCambioCicloAdmin.innerHTML = `
      <i class="fa-solid fa-arrows-rotate"></i>
      Preparar cambio de ciclo
    `;
  }
}

function renderizarEstudiantesCambioCiclo() {
  if (!cuerpoCambioCicloAdmin) return;

  const cursoOrigen = obtenerCursoPorId(cursoOrigenCambioCicloAdmin?.value);

  if (!cursoOrigen) {
    cuerpoCambioCicloAdmin.innerHTML = `
      <tr>
        <td colspan="5" class="tabla-vacia">
          Seleccioná un curso actual.
        </td>
      </tr>
    `;
    return;
  }

  if (!estudiantesCursoActual.length) {
    cuerpoCambioCicloAdmin.innerHTML = `
      <tr>
        <td colspan="5" class="tabla-vacia">
          No hay estudiantes activos cursando en ${escaparHtml(nombreCurso(cursoOrigen))}.
        </td>
      </tr>
    `;

    if (herramientasCambioCicloAdmin) {
      herramientasCambioCicloAdmin.hidden = true;
    }

    if (seleccionarTodosCambioCicloAdmin) {
      seleccionarTodosCambioCicloAdmin.checked = false;
      seleccionarTodosCambioCicloAdmin.disabled = true;
    }

    if (btnConfirmarCambioCicloAdmin) {
      btnConfirmarCambioCicloAdmin.disabled = true;
    }

    return;
  }

  const opciones = opcionesDestinoHtml(cursoOrigen);

  cuerpoCambioCicloAdmin.innerHTML = estudiantesCursoActual
    .map(
      (estudiante) => `
        <tr data-estudiante-id="${escaparHtml(estudiante.id)}">
          <td>
            <input
              type="checkbox"
              data-check-estudiante-ciclo
              aria-label="Seleccionar ${escaparHtml(
                estudiante.nombreCompleto || estudiante.correo || estudiante.id,
              )}"
            />
          </td>
          <td>
            <strong>${escaparHtml(
              estudiante.nombreCompleto || "Estudiante sin nombre",
            )}</strong>
            <br />
            <small>${escaparHtml(estudiante.correo || estudiante.id)}</small>
          </td>
          <td>${escaparHtml(nombreCurso(cursoOrigen))}</td>
          <td>
            <select data-destino-estudiante>
              ${opciones}
            </select>
          </td>
          <td data-movimiento-estudiante>
            <span class="texto-secundario">Sin definir</span>
          </td>
        </tr>
      `,
    )
    .join("");

  cuerpoCambioCicloAdmin
    .querySelectorAll("[data-destino-estudiante]")
    .forEach((selector) => {
      selector.addEventListener("change", () => {
        actualizarMovimientoFila(selector.closest("tr"));
      });
    });

  cuerpoCambioCicloAdmin
    .querySelectorAll("[data-check-estudiante-ciclo]")
    .forEach((checkbox) => {
      checkbox.addEventListener("change", () => {
        const checks = Array.from(
          cuerpoCambioCicloAdmin.querySelectorAll(
            "[data-check-estudiante-ciclo]",
          ),
        );

        if (seleccionarTodosCambioCicloAdmin) {
          seleccionarTodosCambioCicloAdmin.checked =
            checks.length > 0 && checks.every((item) => item.checked);
          seleccionarTodosCambioCicloAdmin.indeterminate =
            checks.some((item) => item.checked) &&
            !checks.every((item) => item.checked);
        }
      });
    });

  if (destinoMasivoCambioCicloAdmin) {
    destinoMasivoCambioCicloAdmin.innerHTML = opciones;
  }

  if (herramientasCambioCicloAdmin) {
    herramientasCambioCicloAdmin.hidden = false;
  }

  if (seleccionarTodosCambioCicloAdmin) {
    seleccionarTodosCambioCicloAdmin.checked = false;
    seleccionarTodosCambioCicloAdmin.indeterminate = false;
    seleccionarTodosCambioCicloAdmin.disabled = false;
  }

  actualizarBotonConfirmarCambioCiclo();
}

async function cargarEstudiantesCambioCiclo() {
  const cursoId = String(cursoOrigenCambioCicloAdmin?.value || "").trim();

  if (!cursoId) {
    mostrarMensaje(
      mensajeCambioCicloAdmin,
      "Seleccioná el curso actual.",
      "error",
    );
    return;
  }

  const cursoOrigen = obtenerCursoPorId(cursoId);

  if (!cursoOrigen) {
    mostrarMensaje(
      mensajeCambioCicloAdmin,
      "No se pudo identificar el curso seleccionado.",
      "error",
    );
    return;
  }

  btnCargarEstudiantesCambioCicloAdmin.disabled = true;
  btnCargarEstudiantesCambioCicloAdmin.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Cargando...
  `;

  mostrarMensaje(mensajeCambioCicloAdmin, "");

  if (herramientasCambioCicloAdmin) {
    herramientasCambioCicloAdmin.hidden = true;
  }

  if (seleccionarTodosCambioCicloAdmin) {
    seleccionarTodosCambioCicloAdmin.checked = false;
    seleccionarTodosCambioCicloAdmin.disabled = true;
  }

  if (cuerpoCambioCicloAdmin) {
    cuerpoCambioCicloAdmin.innerHTML = `
      <tr>
        <td colspan="5" class="tabla-vacia">
          Cargando estudiantes...
        </td>
      </tr>
    `;
  }

  try {
    const cicloVigente = await obtenerCicloVigente(db);
    const cicloSiguiente = obtenerCicloSiguiente(cicloVigente);
    cicloOrigenCambioCicloAdmin = cicloVigente;
    cicloDestinoCambioCicloAdmin = cicloSiguiente;

    const resultado = await getDocs(
      query(
        collection(db, "usuarios"),
        where("rol", "==", "ALUMNO"),
        where("cursoId", "==", cursoId),
      ),
    );

    estudiantesCursoActual = resultado.docs
      .map((documento) => ({
        ...documento.data(),
        id: documento.id,
      }))
      .filter(
        (estudiante) =>
          String(estudiante.estado || "").toUpperCase() === "ACTIVO" &&
          String(estudiante.tipoVinculo || "").toUpperCase() === "CURSANDO" &&
          (Number(estudiante.cicloLectivo) || cicloVigente) === cicloVigente,
      )
      .sort((a, b) =>
        String(a.nombreCompleto || a.correo || a.id).localeCompare(
          String(b.nombreCompleto || b.correo || b.id),
          "es",
          { sensitivity: "base" },
        ),
      );

    renderizarEstudiantesCambioCiclo();

    mostrarMensaje(
      mensajeCambioCicloAdmin,
      estudiantesCursoActual.length
        ? `Se cargaron ${estudiantesCursoActual.length} estudiantes de ${nombreCurso(
            cursoOrigen,
          )} del ciclo ${cicloVigente}. Los ya asignados a ${cicloSiguiente} quedan excluidos.`
        : `No hay estudiantes activos de ${cicloVigente} cursando en ${nombreCurso(cursoOrigen)}.`,
      estudiantesCursoActual.length ? "ok" : "",
    );
  } catch (error) {
    console.error("Error al cargar estudiantes para cambio de ciclo:", error);

    estudiantesCursoActual = [];

    if (cuerpoCambioCicloAdmin) {
      cuerpoCambioCicloAdmin.innerHTML = `
        <tr>
          <td colspan="5" class="tabla-vacia">
            No se pudieron cargar los estudiantes.
          </td>
        </tr>
      `;
    }

    mostrarMensaje(
      mensajeCambioCicloAdmin,
      error?.message || "No se pudieron cargar los estudiantes.",
      "error",
    );
  } finally {
    btnCargarEstudiantesCambioCicloAdmin.disabled = false;
    btnCargarEstudiantesCambioCicloAdmin.innerHTML = `
      <i class="fa-solid fa-users"></i>
      Cargar estudiantes
    `;
  }
}

function asignarDestinoASeleccionados() {
  const valorDestino = String(
    destinoMasivoCambioCicloAdmin?.value || "",
  ).trim();
  const cursoOrigen = obtenerCursoPorId(cursoOrigenCambioCicloAdmin?.value);

  if (!cursoOrigen || !esDestinoValido(cursoOrigen, valorDestino)) {
    mostrarMensaje(
      mensajeCambioCicloAdmin,
      "Seleccioná un destino válido.",
      "error",
    );
    return;
  }

  const filasSeleccionadas = Array.from(
    cuerpoCambioCicloAdmin?.querySelectorAll("tr[data-estudiante-id]") || [],
  ).filter(
    (fila) => fila.querySelector("[data-check-estudiante-ciclo]")?.checked,
  );

  if (!filasSeleccionadas.length) {
    mostrarMensaje(
      mensajeCambioCicloAdmin,
      "Seleccioná al menos un estudiante.",
      "error",
    );
    return;
  }

  filasSeleccionadas.forEach((fila) => {
    const selector = fila.querySelector("[data-destino-estudiante]");

    if (!selector) return;

    selector.value = valorDestino;
    actualizarMovimientoFila(fila);
  });

  mostrarMensaje(
    mensajeCambioCicloAdmin,
    `Destino asignado a ${filasSeleccionadas.length} ${
      filasSeleccionadas.length === 1 ? "estudiante" : "estudiantes"
    }.`,
    "ok",
  );
}

function obtenerMovimientosPreparados() {
  const cursoOrigen = obtenerCursoPorId(cursoOrigenCambioCicloAdmin?.value);

  if (!cursoOrigen || !cuerpoCambioCicloAdmin) return [];

  return Array.from(
    cuerpoCambioCicloAdmin.querySelectorAll("tr[data-estudiante-id]"),
  )
    .map((fila) => {
      const estudianteId = fila.dataset.estudianteId || "";
      const selector = fila.querySelector("[data-destino-estudiante]");
      const valorDestino = String(selector?.value || "").trim();

      if (!esDestinoValido(cursoOrigen, valorDestino)) {
        return null;
      }

      const estudiante = estudiantesCursoActual.find(
        (item) => item.id === estudianteId,
      );

      if (!estudiante) return null;

      const movimiento = obtenerMovimiento(cursoOrigen, valorDestino);
      const cursoDestino =
        valorDestino === "__CURSADA_COMPLETA__"
          ? null
          : obtenerCursoPorId(valorDestino);

      return {
        estudiante,
        cursoOrigen,
        cursoDestino,
        valorDestino,
        movimiento,
      };
    })
    .filter(Boolean);
}

async function confirmarConSweetAlert(configuracion) {
  if (window.Swal?.fire) {
    const resultado = await window.Swal.fire(configuracion);
    return Boolean(resultado.isConfirmed);
  }

  return window.confirm(
    String(configuracion?.text || configuracion?.title || "¿Confirmar?"),
  );
}

function resumenMovimientosHtml(movimientos) {
  const conteos = new Map();

  movimientos.forEach((item) => {
    const destino =
      item.valorDestino === "__CURSADA_COMPLETA__"
        ? "Cursada Completa"
        : nombreCurso(item.cursoDestino);

    const clave = `${item.movimiento.texto} → ${destino}`;
    conteos.set(clave, (conteos.get(clave) || 0) + 1);
  });

  return `
    <div style="text-align:left">
      <p>Se aplicarán <strong>${movimientos.length}</strong> cambios:</p>
      <ul>
        ${Array.from(conteos.entries())
          .map(
            ([etiqueta, cantidad]) =>
              `<li><strong>${escaparHtml(etiqueta)}:</strong> ${cantidad}</li>`,
          )
          .join("")}
      </ul>
      <p style="margin-top:12px">
        La matrícula quedará asignada al ciclo lectivo
        <strong>${escaparHtml(cicloDestinoCambioCicloAdmin || "")}</strong>.
      </p>
    </div>
  `;
}

async function confirmarCambioCiclo() {
  if (cambioCicloEnCurso || reversionEnCurso) return;
  if (!usuarioActual) {
    mostrarMensaje(
      mensajeCambioCicloAdmin,
      "Esperando validación de la sesión.",
      "error",
    );
    return;
  }

  const movimientos = obtenerMovimientosPreparados();

  if (!movimientos.length) {
    mostrarMensaje(
      mensajeCambioCicloAdmin,
      "No hay cambios preparados para confirmar.",
      "error",
    );
    return;
  }

  cambioCicloEnCurso = true;
  actualizarControlesReversion();
  let confirmado = false;
  try {
    confirmado = await confirmarConSweetAlert({
    icon: "warning",
    title: "Confirmar cambio de ciclo",
    html: resumenMovimientosHtml(movimientos),
    showCancelButton: true,
    confirmButtonText: "Sí, confirmar cambios",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
    });
  } catch (error) {
    mostrarMensaje(mensajeCambioCicloAdmin, error?.message || "No se pudo abrir la confirmación.", "error");
  }

  if (!confirmado) {
    cambioCicloEnCurso = false;
    actualizarControlesReversion();
    return;
  }

  btnConfirmarCambioCicloAdmin.disabled = true;
  btnConfirmarCambioCicloAdmin.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Guardando...
  `;

  mostrarMensaje(mensajeCambioCicloAdmin, "Aplicando cambios...");

  try {
    const cicloVigente = await obtenerCicloVigente(db);
    const cicloSiguiente = obtenerCicloSiguiente(cicloVigente);

    if (cicloOrigenCambioCicloAdmin !== cicloVigente) {
      throw new Error(
        "El ciclo lectivo vigente cambió. Volvé a cargar los estudiantes antes de confirmar.",
      );
    }

    if (movimientos.length > MAX_APLICACION_MOVIMIENTOS) {
      throw new Error(
        `La cantidad de estudiantes supera el máximo de ${MAX_APLICACION_MOVIMIENTOS} por operación.`,
      );
    }

    const correoSoporte = normalizarCorreo(usuarioActual.email);
    await aplicarMovimientosCambioCiclo({
      db,
      movimientos: movimientos.map(item => ({ ...item, idMovimiento: crearIdMovimientoCiclo() })),
      ciclo: cicloVigente,
      actor: correoSoporte,
      sdk: { doc, runTransaction, serverTimestamp },
    });

    await confirmarConSweetAlert({
      icon: "success",
      title: "Cambio de ciclo aplicado",
      text: `Se actualizaron ${movimientos.length} estudiantes correctamente.`,
      confirmButtonText: "Aceptar",
    });

    await cargarEstudiantesCambioCiclo();
    if (cicloMovimientosRealizados !== null) await cargarMovimientosRealizados();
  } catch (error) {
    console.error("Error al confirmar el cambio de ciclo:", error);

    mostrarMensaje(
      mensajeCambioCicloAdmin,
      error?.message || "No se pudieron aplicar los cambios.",
      "error",
    );
  } finally {
    cambioCicloEnCurso = false;
    actualizarControlesReversion();
    btnConfirmarCambioCicloAdmin.innerHTML = `
      <i class="fa-solid fa-circle-check"></i>
      Confirmar cambios
    `;

    actualizarBotonConfirmarCambioCiclo();
  }
}

function renderizarCursadaCompleta() {
  if (!cuerpoCursadaCompletaAdmin) return;

  if (!estudiantesCursadaCompleta.length) {
    cuerpoCursadaCompletaAdmin.innerHTML = `
      <tr>
        <td colspan="4" class="tabla-vacia">
          No hay estudiantes activos con Cursada Completa.
        </td>
      </tr>
    `;

    if (seleccionarTodosCursadaCompletaAdmin) {
      seleccionarTodosCursadaCompletaAdmin.checked = false;
      seleccionarTodosCursadaCompletaAdmin.disabled = true;
    }

    if (btnMarcarEgresadosAdmin) {
      btnMarcarEgresadosAdmin.disabled = true;
    }

    return;
  }

  cuerpoCursadaCompletaAdmin.innerHTML = estudiantesCursadaCompleta
    .map(
      (estudiante) => `
        <tr data-cursada-completa-id="${escaparHtml(estudiante.id)}">
          <td>
            <input
              type="checkbox"
              data-check-cursada-completa
              aria-label="Seleccionar ${escaparHtml(
                estudiante.nombreCompleto || estudiante.correo || estudiante.id,
              )}"
            />
          </td>
          <td>
            <strong>${escaparHtml(
              estudiante.nombreCompleto || "Estudiante sin nombre",
            )}</strong>
            <br />
            <small>${escaparHtml(estudiante.correo || estudiante.id)}</small>
          </td>
          <td>${escaparHtml(
            estudiante.cursoNombre ||
              `${estudiante.cursoAnio || ""}º ${estudiante.cursoDivision || ""}`.trim() ||
              "Sin curso",
          )}</td>
          <td>
            <span class="movimiento-cambio-ciclo cursada-completa">
              CURSADA COMPLETA
            </span>
          </td>
        </tr>
      `,
    )
    .join("");

  if (seleccionarTodosCursadaCompletaAdmin) {
    seleccionarTodosCursadaCompletaAdmin.checked = false;
    seleccionarTodosCursadaCompletaAdmin.indeterminate = false;
    seleccionarTodosCursadaCompletaAdmin.disabled = false;
  }

  cuerpoCursadaCompletaAdmin
    .querySelectorAll("[data-check-cursada-completa]")
    .forEach((checkbox) => {
      checkbox.addEventListener("change", () => {
        const checks = Array.from(
          cuerpoCursadaCompletaAdmin.querySelectorAll(
            "[data-check-cursada-completa]",
          ),
        );

        if (seleccionarTodosCursadaCompletaAdmin) {
          seleccionarTodosCursadaCompletaAdmin.checked =
            checks.length > 0 && checks.every((item) => item.checked);
          seleccionarTodosCursadaCompletaAdmin.indeterminate =
            checks.some((item) => item.checked) &&
            !checks.every((item) => item.checked);
        }

        btnMarcarEgresadosAdmin.disabled = !checks.some((item) => item.checked);
      });
    });

  btnMarcarEgresadosAdmin.disabled = true;
}

async function cargarCursadaCompleta() {
  if (!btnVerCursadaCompletaAdmin) return;

  btnVerCursadaCompletaAdmin.disabled = true;
  btnVerCursadaCompletaAdmin.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Consultando...
  `;

  mostrarMensaje(mensajeCursadaCompletaAdmin, "");

  if (cuerpoCursadaCompletaAdmin) {
    cuerpoCursadaCompletaAdmin.innerHTML = `
      <tr>
        <td colspan="4" class="tabla-vacia">
          Consultando estudiantes...
        </td>
      </tr>
    `;
  }

  try {
    const resultado = await getDocsFromServer(
      query(
        collection(db, "usuarios"),
        where("rol", "==", "ALUMNO"),
        where("tipoVinculo", "==", "CURSADA_COMPLETA"),
      ),
    );

    estudiantesCursadaCompleta = resultado.docs
      .map((documento) => ({
        ...documento.data(),
        id: documento.id,
      }))
      .filter(
        (estudiante) =>
          String(estudiante.estado || "").toUpperCase() === "ACTIVO",
      )
      .sort((a, b) =>
        String(a.nombreCompleto || a.correo || a.id).localeCompare(
          String(b.nombreCompleto || b.correo || b.id),
          "es",
          { sensitivity: "base" },
        ),
      );

    renderizarCursadaCompleta();

    mostrarMensaje(
      mensajeCursadaCompletaAdmin,
      estudiantesCursadaCompleta.length
        ? `Se encontraron ${estudiantesCursadaCompleta.length} estudiantes con Cursada Completa.`
        : "No hay estudiantes activos con Cursada Completa.",
      estudiantesCursadaCompleta.length ? "ok" : "",
    );
  } catch (error) {
    console.error("Error al consultar Cursada Completa:", error);

    estudiantesCursadaCompleta = [];

    if (cuerpoCursadaCompletaAdmin) {
      cuerpoCursadaCompletaAdmin.innerHTML = `
        <tr>
          <td colspan="4" class="tabla-vacia">
            No se pudieron consultar los estudiantes.
          </td>
        </tr>
      `;
    }

    mostrarMensaje(
      mensajeCursadaCompletaAdmin,
      error?.message || "No se pudieron consultar los estudiantes.",
      "error",
    );
  } finally {
    btnVerCursadaCompletaAdmin.disabled = false;
    btnVerCursadaCompletaAdmin.innerHTML = `
      <i class="fa-solid fa-graduation-cap"></i>
      Ver Cursada Completa
    `;
  }
}

async function marcarSeleccionadosComoEgresados() {
  if (!usuarioActual) {
    mostrarMensaje(
      mensajeCursadaCompletaAdmin,
      "Esperando validación de la sesión.",
      "error",
    );
    return;
  }

  const idsSeleccionados = Array.from(
    cuerpoCursadaCompletaAdmin?.querySelectorAll(
      "[data-check-cursada-completa]:checked",
    ) || [],
  )
    .map((checkbox) => checkbox.closest("tr")?.dataset.cursadaCompletaId || "")
    .filter(Boolean);

  if (!idsSeleccionados.length) {
    mostrarMensaje(
      mensajeCursadaCompletaAdmin,
      "Seleccioná al menos un estudiante.",
      "error",
    );
    return;
  }

  if (idsSeleccionados.length > 225) {
    mostrarMensaje(mensajeCursadaCompletaAdmin,"Seleccioná hasta 225 estudiantes por operación.","error");
    return;
  }

  const confirmado = await confirmarConSweetAlert({
    icon: "warning",
    title: "Marcar estudiantes como EGRESADOS",
    html: `
      <div style="text-align:left">
        <p>
          Se marcarán <strong>${idsSeleccionados.length}</strong>
          ${idsSeleccionados.length === 1 ? "estudiante" : "estudiantes"}
          como EGRESADOS.
        </p>
        <p style="margin-top:12px">
          Perderán el acceso al Portal Alumno y quedarán disponibles para una
          futura Baja Global.
        </p>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: "Sí, marcar como EGRESADOS",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
  });

  if (!confirmado) return;

  btnMarcarEgresadosAdmin.disabled = true;
  btnMarcarEgresadosAdmin.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Actualizando...
  `;

  try {
    const estudiantes = idsSeleccionados.map(id => {
      const p = estudiantesCursadaCompleta.find(a => a.id === id);
      if (!p) throw new Error("Volvé a consultar Cursada Completa.");
      return { correo:normalizarCorreo(p.correo || p.id), cicloLectivo:p.cicloLectivo ?? null,
        matricula:Object.fromEntries(CAMPOS_EGRESO.map(k=>[k,p[k] == null || p[k] === "" ? null : p[k]])) };
    });
    const respuesta = await solicitarEgreso({accion:"registrar_egresos", estudiantes,
      confirmacion:"EGRESAR "+estudiantes.length});
    if (respuesta.cantidad !== estudiantes.length) throw new Error("No se confirmó el egreso. Volvé a consultar sin reintentar automáticamente.");

    await confirmarConSweetAlert({
      icon: "success",
      title: "Egreso registrado",
      text: `Se actualizaron ${idsSeleccionados.length} estudiantes correctamente.`,
      confirmButtonText: "Aceptar",
    });

    await cargarCursadaCompleta();
    if (egresadosConsultados) await cargarEgresados();
  } catch (error) {
    console.error("Error al marcar estudiantes como egresados:", error);

    mostrarMensaje(
      mensajeCursadaCompletaAdmin,
      (error?.message || "No se pudieron actualizar los estudiantes.") + " Volvé a consultar antes de intentar nuevamente.",
      "error",
    );
  } finally {
    btnMarcarEgresadosAdmin.innerHTML = `
      <i class="fa-solid fa-user-graduate"></i>
      Marcar como Egresados
    `;
  }
}

if (btnPrepararCambioCicloAdmin) {
  btnPrepararCambioCicloAdmin.addEventListener(
    "click",
    cargarCursosCambioCiclo,
  );
}

if (cursoOrigenCambioCicloAdmin) {
  cursoOrigenCambioCicloAdmin.addEventListener("change", () => {
    estudiantesCursoActual = [];

    if (herramientasCambioCicloAdmin) {
      herramientasCambioCicloAdmin.hidden = true;
    }

    if (seleccionarTodosCambioCicloAdmin) {
      seleccionarTodosCambioCicloAdmin.checked = false;
      seleccionarTodosCambioCicloAdmin.disabled = true;
    }

    if (btnConfirmarCambioCicloAdmin) {
      btnConfirmarCambioCicloAdmin.disabled = true;
    }

    if (cuerpoCambioCicloAdmin) {
      cuerpoCambioCicloAdmin.innerHTML = `
        <tr>
          <td colspan="5" class="tabla-vacia">
            Presioná “Cargar estudiantes” para consultar el curso seleccionado.
          </td>
        </tr>
      `;
    }

    mostrarMensaje(mensajeCambioCicloAdmin, "");
  });
}

if (btnCargarEstudiantesCambioCicloAdmin) {
  btnCargarEstudiantesCambioCicloAdmin.addEventListener(
    "click",
    cargarEstudiantesCambioCiclo,
  );
}

if (seleccionarTodosCambioCicloAdmin) {
  seleccionarTodosCambioCicloAdmin.addEventListener("change", () => {
    cuerpoCambioCicloAdmin
      ?.querySelectorAll("[data-check-estudiante-ciclo]")
      .forEach((checkbox) => {
        checkbox.checked = seleccionarTodosCambioCicloAdmin.checked;
      });

    seleccionarTodosCambioCicloAdmin.indeterminate = false;
  });
}

if (btnAsignarDestinoCambioCicloAdmin) {
  btnAsignarDestinoCambioCicloAdmin.addEventListener(
    "click",
    asignarDestinoASeleccionados,
  );
}

if (btnConfirmarCambioCicloAdmin) {
  btnConfirmarCambioCicloAdmin.addEventListener("click", confirmarCambioCiclo);
}

if (btnVerCursadaCompletaAdmin) {
  btnVerCursadaCompletaAdmin.addEventListener("click", cargarCursadaCompleta);
}

if (seleccionarTodosCursadaCompletaAdmin) {
  seleccionarTodosCursadaCompletaAdmin.addEventListener("change", () => {
    cuerpoCursadaCompletaAdmin
      ?.querySelectorAll("[data-check-cursada-completa]")
      .forEach((checkbox) => {
        checkbox.checked = seleccionarTodosCursadaCompletaAdmin.checked;
      });

    seleccionarTodosCursadaCompletaAdmin.indeterminate = false;

    if (btnMarcarEgresadosAdmin) {
      btnMarcarEgresadosAdmin.disabled =
        !seleccionarTodosCursadaCompletaAdmin.checked;
    }
  });
}

if (btnMarcarEgresadosAdmin) {
  btnMarcarEgresadosAdmin.addEventListener(
    "click",
    marcarSeleccionadosComoEgresados,
  );
}

onAuthStateChanged(auth, (usuario) => {
  usuarioActual = usuario || null;
});

/* =====================================================
   REVERSIÓN DE PROMOCIÓN / REPITENCIA ANTES DEL CAMBIO DE CICLO
===================================================== */
function crearIdMovimientoCiclo() {
  return window.crypto.randomUUID();
}

function actualizarControlesReversion() {
  const ocupado = reversionEnCurso || consultandoMovimientos || cambioCicloEnCurso;
  if (btnVerMovimientos) btnVerMovimientos.disabled = ocupado;
  if (buscarMovimiento) buscarMovimiento.disabled = ocupado;
  if (cursoDestinoMovimiento) cursoDestinoMovimiento.disabled = ocupado;
  if (grupoActualMovimiento) grupoActualMovimiento.disabled = ocupado;
  cuerpoMovimientos?.querySelectorAll("[data-seleccionar-reversion]").forEach(check=>{
    check.disabled = ocupado || check.dataset.bloqueado === "true";
  });
  cuerpoMovimientos?.querySelectorAll("[data-revertir-movimiento]").forEach(boton => {
    boton.disabled = ocupado || boton.dataset.bloqueado === "true";
  });
  actualizarSeleccionReversionMasiva();
}

function normalizarBusquedaMovimiento(valor) {
  return String(valor || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
}

function nombreEstudianteMovimiento(perfil) {
  return perfil.nombreCompleto || perfil.correo || perfil.id;
}

function etiquetaMatriculaMovimiento(datos) {
  return datos?.cursoNombre || (datos?.cursoAnio && datos?.cursoDivision
    ? `${datos.cursoAnio}° ${datos.cursoDivision}` : "Sin curso");
}

function etiquetaGrupoMovimiento(valor) {
  return valor || "Sin grupo asignado";
}

function renderizarMovimientosRealizados() {
  if (!cuerpoMovimientos) return;
  const texto = normalizarBusquedaMovimiento(buscarMovimiento?.value);
  const destino = cursoDestinoMovimiento?.value || "";
  const grupoActual = grupoActualMovimiento?.value || "";
  const visibles = movimientosRealizados.filter(({perfil}) =>
    (!destino || perfil.cursoId === destino) &&
    (!grupoActual || (perfil.grupoTaller || "SIN_GRUPO") === grupoActual) &&
    (!texto || normalizarBusquedaMovimiento(`${nombreEstudianteMovimiento(perfil)} ${perfil.correo || perfil.id}`).includes(texto))
  );
  cuerpoMovimientos.innerHTML = visibles.length ? visibles.map(({perfil,candidato,motivo,ingresante,tipoIngreso}) => {
    const movimiento = candidato?.movimiento;
    const registrado = candidato?.modo === "REGISTRADO";
    const origen = registrado
      ? `<strong>${escaparHtml(etiquetaMatriculaMovimiento(movimiento.origen))}</strong><br><small>${escaparHtml(movimiento.origen.cicloLectivo)} · ${escaparHtml(etiquetaGrupoMovimiento(movimiento.origen.grupoTaller))}</small>`
      : ingresante ? '<span class="texto-secundario">Primera matrícula</span>' : '<span class="texto-secundario">Origen sin registrar</span>';
    const badge = ingresante ? `<strong>${escaparHtml(etiquetaMovimiento(tipoIngreso || "INGRESANTE"))}</strong>` : registrado
      ? `<span class="movimiento-cambio-ciclo ${movimiento.tipo === "PROMOCION" ? "promocion" : "repitencia"}">${movimiento.tipo === "PROMOCION" ? "PROMOCIÓN" : "REPITENCIA"}</span>`
      : `<span class="texto-secundario">${motivo ? "Requiere revisión" : "Sin registro"}</span>`;
    return `<tr>
      <td class="col-seleccion-reversion"><input type="checkbox" data-seleccionar-reversion="${escaparHtml(perfil.id)}" data-bloqueado="${String(!candidato)}" aria-label="Seleccionar ${escaparHtml(nombreEstudianteMovimiento(perfil))}" ${candidato ? "" : "disabled"}></td>
      <td><strong>${escaparHtml(nombreEstudianteMovimiento(perfil))}</strong><br><small>${escaparHtml(perfil.correo || perfil.id)}</small></td>
      <td>${origen}</td>
      <td><strong>${escaparHtml(etiquetaMatriculaMovimiento(perfil))}</strong><br><small>${escaparHtml(perfil.cicloLectivo)} · ${escaparHtml(etiquetaGrupoMovimiento(perfil.grupoTaller))}</small></td>
      <td>${badge}${perfil.ultimoCambioCiclo ? `<br><small>${escaparHtml(etiquetaMovimiento(perfil.ultimoCambioCiclo))}</small>` : ""}${motivo ? `<br><small>${escaparHtml(motivo)}</small>` : ""}</td>
      <td><button type="button" class="btn-tabla btn-revertir-ciclo" data-revertir-movimiento="${escaparHtml(perfil.id)}" data-bloqueado="${String(!candidato)}" ${candidato ? "" : "disabled"}>
        <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Revertir movimiento
      </button></td>
    </tr>`;
  }).join("") : '<tr><td colspan="6" class="tabla-vacia">No hay movimientos que coincidan con la consulta.</td></tr>';
  cuerpoMovimientos.querySelectorAll("[data-seleccionar-reversion]").forEach(check => {
    check.addEventListener("change",actualizarSeleccionReversionMasiva);
  });
  cuerpoMovimientos.querySelectorAll("[data-revertir-movimiento]").forEach(boton => {
    boton.addEventListener("click", () => confirmarReversionMovimiento(boton.dataset.revertirMovimiento));
  });
  actualizarControlesReversion();
  if (cicloMovimientosRealizados !== null) mostrarMensaje(mensajeMovimientos,
    `${visibles.length} de ${movimientosRealizados.length} matrículas asignadas a ${obtenerCicloSiguiente(cicloMovimientosRealizados)}. Solo revertí movimientos que hayas verificado.`);
}

async function cargarMovimientosRealizados() {
  if (!btnVerMovimientos || !cuerpoMovimientos || consultandoMovimientos || reversionEnCurso) return;
  if (!usuarioActual) {
    mostrarMensaje(mensajeMovimientos,"Esperando validación de la sesión.","error");
    return;
  }
  consultandoMovimientos = true;
  if (barraReversionMasiva) barraReversionMasiva.hidden = true;
  actualizarControlesReversion();
  mostrarMensaje(mensajeMovimientos,"Consultando movimientos...");
  const textoAnterior = btnVerMovimientos.innerHTML;
  btnVerMovimientos.textContent = "Consultando...";
  try {
    const ciclo = await obtenerCicloVigente(db);
    const siguiente = obtenerCicloSiguiente(ciclo);
    const [usuarios,cursos,auditorias,resumenes] = await Promise.all([
      getDocsFromServer(query(collection(db,"usuarios"),where("cicloLectivo","==",siguiente),where("rol","==","ALUMNO"))),
      getDocsFromServer(query(collection(db,"cursos"),where("estado","==","ACTIVO"))),
      getDocsFromServer(query(collection(db,COLECCION_MOVIMIENTOS),where("cicloOrigen","==",ciclo))),
      getDocsFromServer(query(collection(db,COLECCION_RESUMEN_MOVIMIENTOS),where("cicloDestino","==",siguiente))),
    ]);
    // Si el ciclo se activó durante la consulta, no mostrar candidatos obsoletos.
    if (await obtenerCicloVigente(db) !== ciclo) throw new Error("El ciclo lectivo cambió. Volvé a consultar.");
    cursosReversion = cursos.docs.map(d=>({...d.data(),id:d.id})).sort(ordenarCursos);
    cicloMovimientosRealizados = ciclo;
    const auditoriaPorClave = new Map(auditorias.docs.map(d=>[d.id,d.data()]));
    const porClave=new Map(resumenes.docs.map(d=>[d.id,d.data()]));
    const candidatos = usuarios.docs.map(d=>({...d.data(),id:d.id}))
      .filter(p=>p.estado === "ACTIVO" && p.tipoVinculo === "CURSANDO" && p.cursoId);
    movimientosRealizados = (await Promise.all(candidatos.map(async perfil=>{
      const clave = await claveAuditoriaMovimiento(perfil.id,ciclo);
      const audit = auditoriaPorClave.get(clave);
      return {...perfil,historialMovimientosCiclo:audit?.historialMovimientosCiclo,tipoIngresoCiclo:esResumenIngreso(porClave.get(clave),siguiente)?porClave.get(clave).tipo:null,ultimoCambioCiclo:ultimoCambioVisible(perfil,siguiente,porClave.get(clave))};
    }))).map(perfil=>{
        if(perfil.tipoIngresoCiclo) return {perfil,candidato:null,ingresante:true,tipoIngreso:perfil.tipoIngresoCiclo,motivo:"No corresponde revertir un ingreso."};
        try {
          const candidato = identificarReversion(perfil,ciclo);
          if (!candidato) return {perfil,candidato:null,motivo:"La ficha no cumple los requisitos."};
          const origenDisponible = candidato.modo === "REGISTRADO"
            ? cursosReversion.some(c=>c.id===candidato.movimiento.origen.cursoId)
            : cursosReversion.some(c=>esOrigenManualValido(c,candidato.actual.cursoAnio));
          if (!origenDisponible) return {perfil,candidato:null,motivo:"No hay un curso de origen activo válido."};
          return {perfil,candidato};
        } catch (error) {
          return {perfil,candidato:null,motivo:error.message};
        }
      }).sort((a,b)=>nombreEstudianteMovimiento(a.perfil).localeCompare(nombreEstudianteMovimiento(b.perfil),"es",{sensitivity:"base"}));
    if (cursoDestinoMovimiento) {
      const anterior = cursoDestinoMovimiento.value;
      cursoDestinoMovimiento.innerHTML = '<option value="">Todos los cursos</option>' +
        cursosReversion.map(c=>`<option value="${escaparHtml(c.id)}">${escaparHtml(nombreCurso(c))}</option>`).join("");
      if (cursosReversion.some(c=>c.id === anterior)) cursoDestinoMovimiento.value = anterior;
    }
    if (filtrosMovimientos) filtrosMovimientos.hidden = false;
    if (barraReversionMasiva) barraReversionMasiva.hidden = false;
    renderizarMovimientosRealizados();
    // Reparación bajo confirmación de resúmenes de movimientos ya auditados.
    // Un fallo aquí no invalida el listado ni bloquea la reversión.
    try {
      const pendientes=(await Promise.all(movimientosRealizados.filter(x=>x.candidato?.modo==="REGISTRADO").map(async x=>{
        const clave=await claveAuditoriaMovimiento(x.perfil.id,ciclo);
        return mismoResumen(porClave.get(clave),resumenAplicado(x.candidato.movimiento)) ? null : x.perfil.id;
      }))).filter(Boolean);
      if (pendientes.length && window.Swal?.fire) {
        const respuesta=await window.Swal.fire({
          icon:"question",title:"Actualizar consulta de Gestión",
          text:`${pendientes.length} movimientos registrados todavía no están sincronizados con Gestión. ¿Actualizar sus resúmenes? No cambia la matrícula ni la auditoría.`,
          showCancelButton:true,confirmButtonText:"Actualizar",cancelButtonText:"Ahora no"
        });
        if (respuesta.isConfirmed) {
          let total=0;
          for(let i=0;i<pendientes.length;i+=150) {
            total+=await sincronizarResumenesMovimientos({db,estudiantes:pendientes.slice(i,i+150),ciclo,sdk:{doc,runTransaction}});
          }
          await window.Swal.fire({icon:"success",title:"Consulta de Gestión actualizada",text:`${total} resúmenes sincronizados.`,confirmButtonText:"Aceptar"});
        }
      }
    } catch(error) {
      console.error("No se pudieron sincronizar los resúmenes de Gestión:",error);
      mostrarMensaje(mensajeMovimientos,"No se pudieron sincronizar los resúmenes de Gestión. Podés volver a consultar para reintentar.","error");
    }
  } catch (error) {
    movimientosRealizados = [];
    cicloMovimientosRealizados = null;
    if (filtrosMovimientos) filtrosMovimientos.hidden = true;
    if (barraReversionMasiva) barraReversionMasiva.hidden = true;
    cuerpoMovimientos.innerHTML = '<tr><td colspan="6" class="tabla-vacia">No se pudieron consultar los movimientos.</td></tr>';
    mostrarMensaje(mensajeMovimientos,error?.message || "No se pudieron consultar los movimientos.","error");
  } finally {
    consultandoMovimientos = false;
    btnVerMovimientos.innerHTML = textoAnterior;
    actualizarControlesReversion();
  }
}

async function confirmarReversionMovimiento(idEstudiante) {
  if (reversionEnCurso || consultandoMovimientos || cambioCicloEnCurso || !usuarioActual || !window.Swal?.fire) return;
  const item = movimientosRealizados.find(x=>x.perfil.id === idEstudiante);
  if (!item?.candidato || cicloMovimientosRealizados === null) return;
  const {perfil,candidato} = item;
  const ciclo = cicloMovimientosRealizados;
  const actor = normalizarCorreo(usuarioActual.email);
  let cursoOrigenId = candidato.movimiento?.origen.cursoId;
  let grupoManual;
  let confirmadoManual = false;
  let aplicado = false;
  reversionEnCurso = true;
  actualizarControlesReversion();
  try {
    if (candidato.modo === "MANUAL") {
      const opciones = cursosReversion.filter(c=>esOrigenManualValido(c,candidato.actual.cursoAnio));
      const respuesta = await window.Swal.fire({
        title:"Indicar origen del movimiento",
        icon:"warning",
        html:`<div class="formulario-reversion-manual">
          <p><strong>${escaparHtml(nombreEstudianteMovimiento(perfil))}</strong> figura en ${escaparHtml(etiquetaMatriculaMovimiento(perfil))}, ciclo ${escaparHtml(candidato.actual.cicloLectivo)}.</p>
          <p>No se guardó el curso anterior. Seleccioná el curso y grupo reales de ${escaparHtml(ciclo)}. No utilices esta acción para una asignación inicial.</p>
          <label for="origenManualMovimiento">Curso de origen</label>
          <select id="origenManualMovimiento" class="swal2-select"><option value="">Seleccionar curso</option>${opciones.map(c=>`<option value="${escaparHtml(c.id)}">${escaparHtml(nombreCurso(c))}</option>`).join("")}</select>
          <label for="grupoManualMovimiento">Grupo de Taller de origen</label>
          <select id="grupoManualMovimiento" class="swal2-select">
            <option value="">Seleccionar grupo</option><option value="G1">G1</option><option value="G2">G2</option><option value="SIN_GRUPO">Sin grupo asignado</option>
          </select>
        </div>`,
        showCancelButton:true,confirmButtonText:"Continuar",cancelButtonText:"Cancelar",
        reverseButtons:true,focusCancel:true,allowOutsideClick:false,
        preConfirm:()=>{
          const origen = document.getElementById("origenManualMovimiento")?.value;
          const g = document.getElementById("grupoManualMovimiento")?.value;
          if (!opciones.some(c=>c.id===origen) || !["G1","G2","SIN_GRUPO"].includes(g)) {
            window.Swal.showValidationMessage("Seleccioná el curso y grupo de origen.");
            return false;
          }
          return {origen,grupo:g==="SIN_GRUPO"?null:g};
        }
      });
      if (!respuesta.isConfirmed || !respuesta.value) return;
      cursoOrigenId = respuesta.value.origen;
      grupoManual = respuesta.value.grupo;
    }
    const curso = cursosReversion.find(c=>c.id === cursoOrigenId);
    if (!curso) throw new Error("El curso de origen no está disponible.");
    const origen = candidato.movimiento?.origen;
    const grupoRestaurado = origen ? origen.grupoTaller : grupoManual;
    const confirmado = await confirmarConSweetAlert({
      title:"Revertir movimiento",
      icon:"warning",
      html:`<p><strong>${escaparHtml(nombreEstudianteMovimiento(perfil))}</strong></p>
        <p>De <strong>${escaparHtml(etiquetaMatriculaMovimiento(perfil))} · ${escaparHtml(candidato.actual.cicloLectivo)}</strong></p>
        <p>A <strong>${escaparHtml(origen ? etiquetaMatriculaMovimiento(origen) : nombreCurso(curso))} · ${escaparHtml(ciclo)}</strong> (${escaparHtml(etiquetaGrupoMovimiento(grupoRestaurado))})</p>
        <p>Volverá a estar disponible para un nuevo movimiento. No se modificarán calificaciones, asistencias ni informes pedagógicos.</p>
        ${candidato.modo==="MANUAL" ? "<p>Confirmá que este era efectivamente su curso y grupo de origen.</p>" : ""}`,
      showCancelButton:true,confirmButtonText:"Sí, revertir movimiento",cancelButtonText:"Cancelar",
      reverseButtons:true,focusCancel:true,allowOutsideClick:false,confirmButtonColor:"#b42318",
    });
    if (!confirmado) return;
    confirmadoManual = candidato.modo === "MANUAL";
    if (!auth.currentUser || normalizarCorreo(auth.currentUser.email) !== actor) throw new Error("La sesión cambió. Volvé a consultar.");
    mostrarMensaje(mensajeMovimientos,"Revirtiendo movimiento...");
    await revertirMovimientoCambioCiclo({
      db,estudianteId:idEstudiante,esperado:candidato,cursoOrigenId,grupoManual,confirmadoManual,
      id:crearIdMovimientoCiclo(),ciclo,actor,sdk:{doc,runTransaction,serverTimestamp},
    });
    aplicado = true;
    await window.Swal.fire({title:"Movimiento revertido",icon:"success",
      text:"El estudiante volvió al ciclo vigente. Podés cargar nuevamente su curso de origen para preparar otro movimiento.",
      confirmButtonText:"Aceptar"});
  } catch (error) {
    mostrarMensaje(mensajeMovimientos,error?.message || "No se pudo revertir el movimiento.","error");
    await window.Swal.fire({title:"No se pudo revertir",icon:"error",
      text:error?.message || "Volvé a consultar los movimientos.",confirmButtonText:"Aceptar"});
  } finally {
    reversionEnCurso = false;
    actualizarControlesReversion();
    if (aplicado) await cargarMovimientosRealizados();
  }
}

btnVerMovimientos?.addEventListener("click",cargarMovimientosRealizados);
buscarMovimiento?.addEventListener("input",renderizarMovimientosRealizados);
cursoDestinoMovimiento?.addEventListener("change",renderizarMovimientosRealizados);

/* Selección y confirmación masiva. Los filtros regeneran la tabla y
   descartan la selección anterior: nunca se incluyen filas ocultas. */
function checksReversionMasiva() {
  return Array.from(cuerpoMovimientos?.querySelectorAll('[data-seleccionar-reversion][data-bloqueado="false"]') || []);
}
function seleccionReversionMasiva() {
  const ids=new Set(checksReversionMasiva().filter(c=>c.checked).map(c=>c.dataset.seleccionarReversion));
  return movimientosRealizados.filter(item=>item.candidato && ids.has(item.perfil.id));
}
function actualizarSeleccionReversionMasiva() {
  const checks=checksReversionMasiva();
  const seleccion=seleccionReversionMasiva();
  const ocupado=reversionEnCurso || consultandoMovimientos || cambioCicloEnCurso;
  if (seleccionarTodosMovimientos) {
    seleccionarTodosMovimientos.checked=checks.length>0 && checks.every(c=>c.checked);
    seleccionarTodosMovimientos.indeterminate=checks.some(c=>c.checked) && !seleccionarTodosMovimientos.checked;
    seleccionarTodosMovimientos.disabled=ocupado || !checks.length;
  }
  if (cantidadReversionMasiva) cantidadReversionMasiva.textContent=`${seleccion.length} ${seleccion.length===1?"seleccionado":"seleccionados"}`;
  let valido=false;
  let estado="Seleccioná al menos dos movimientos del mismo curso y grupo de origen.";
  if (seleccion.length>=2) {
    try {
      const comun=analizarReversionMasiva(seleccion.map(m=>m.candidato),cursosReversion);
      valido=true;
      estado=comun.origen
        ? `Regresarán a ${etiquetaMatriculaMovimiento(comun.origen)} · ${etiquetaGrupoMovimiento(comun.origen.grupoTaller)}.${comun.manuales?" Confirmá el origen de los movimientos sin registro.":""}`
        : "Indicá una sola vez el curso y grupo de origen de toda la selección.";
    } catch (error) { estado=error.message; }
  }
  if (estadoReversionMasiva) estadoReversionMasiva.textContent=estado;
  if (btnRevertirSeleccionados) btnRevertirSeleccionados.disabled=ocupado || !valido || cicloMovimientosRealizados===null;
}
function listadoConfirmacionMasiva(seleccion) {
  return `<ul class="lista-reversion-masiva">${seleccion.map(({perfil,candidato})=>
    `<li><strong>${escaparHtml(nombreEstudianteMovimiento(perfil))}</strong><small>${escaparHtml(etiquetaMatriculaMovimiento(candidato.actual))} · ${escaparHtml(etiquetaGrupoMovimiento(candidato.actual.grupoTaller))}${candidato.modo==="MANUAL"?" · Origen sin registrar":""}</small></li>`
  ).join("")}</ul>`;
}

async function confirmarReversionMasiva() {
  if (reversionEnCurso || consultandoMovimientos || cambioCicloEnCurso || !usuarioActual || !window.Swal?.fire) return;
  const seleccion=seleccionReversionMasiva();
  const ciclo=cicloMovimientosRealizados;
  if (ciclo===null || seleccion.length<2 || seleccion.length>MAX_REVERSION_MASIVA) return;
  const actor=normalizarCorreo(usuarioActual.email);
  let recargar=false;
  reversionEnCurso=true;
  actualizarControlesReversion();
  try {
    const comun=analizarReversionMasiva(seleccion.map(m=>m.candidato),cursosReversion);
    let cursoOrigenId=comun.origen?.cursoId;
    let grupoOrigen=comun.origen?.grupoTaller;
    if (!comun.origen) {
      const respuesta=await window.Swal.fire({
        title:"Indicar origen común",
        icon:"warning",
        html:`<div class="formulario-reversion-manual">
          <p>Los ${seleccion.length} estudiantes seleccionados no tienen el origen registrado. Indicá el curso y grupo de origen real que comparten en ${escaparHtml(ciclo)}. No incluyas asignaciones iniciales.</p>
          <label for="origenReversionMasiva">Curso de origen</label>
          <select id="origenReversionMasiva" class="swal2-select"><option value="">Seleccionar curso</option>${comun.opciones.map(c=>`<option value="${escaparHtml(c.id)}">${escaparHtml(nombreCurso(c))}</option>`).join("")}</select>
          <label for="grupoReversionMasiva">Grupo de Taller de origen</label>
          <select id="grupoReversionMasiva" class="swal2-select"><option value="">Seleccionar grupo</option><option value="G1">G1</option><option value="G2">G2</option><option value="SIN_GRUPO">Sin grupo asignado</option></select>
        </div>`,
        showCancelButton:true,confirmButtonText:"Continuar",cancelButtonText:"Cancelar",
        reverseButtons:true,focusCancel:true,allowOutsideClick:false,
        preConfirm:()=>{
          const origen=document.getElementById("origenReversionMasiva")?.value;
          const g=document.getElementById("grupoReversionMasiva")?.value;
          if (!comun.opciones.some(c=>c.id===origen) || !["G1","G2","SIN_GRUPO"].includes(g)) {
            window.Swal.showValidationMessage("Seleccioná el curso y grupo reales de origen.");
            return false;
          }
          return {origen,grupo:g==="SIN_GRUPO"?null:g};
        }
      });
      if (!respuesta.isConfirmed || !respuesta.value) return;
      cursoOrigenId=respuesta.value.origen;
      grupoOrigen=respuesta.value.grupo;
    }
    const curso=comun.opciones.find(c=>c.id===cursoOrigenId);
    if (!curso) throw new Error("El curso de origen no está disponible.");
    const confirmado=await window.Swal.fire({
      title:`Revertir ${seleccion.length} movimientos`,
      icon:"warning",
      html:`<div class="formulario-reversion-manual">
        <p>Todos los estudiantes de la lista regresarán a <strong>${escaparHtml(nombreCurso(curso))} · ${escaparHtml(ciclo)} · ${escaparHtml(etiquetaGrupoMovimiento(grupoOrigen))}</strong>.</p>
        ${listadoConfirmacionMasiva(seleccion)}
        ${comun.manuales?`<label class="confirmacion-origen-masivo"><input type="checkbox" id="confirmarOrigenMasivo"> Confirmo que los ${comun.manuales} movimientos sin registro pertenecían realmente a ese curso y grupo de origen y no son asignaciones iniciales.</label>`:""}
        <p>Volverán a estar disponibles para un nuevo movimiento. No se modificarán calificaciones, asistencias ni informes pedagógicos.</p>
      </div>`,
      showCancelButton:true,confirmButtonText:`Sí, revertir ${seleccion.length} movimientos`,
      cancelButtonText:"Cancelar",reverseButtons:true,focusCancel:true,allowOutsideClick:false,confirmButtonColor:"#b42318",
      preConfirm:()=>{
        if (comun.manuales && !document.getElementById("confirmarOrigenMasivo")?.checked) {
          window.Swal.showValidationMessage("Confirmá el origen real de los movimientos sin registro.");
          return false;
        }
        return true;
      }
    });
    if (!confirmado.isConfirmed) return;
    if (!auth.currentUser || normalizarCorreo(auth.currentUser.email)!==actor) throw new Error("La sesión cambió. Volvé a consultar.");
    mostrarMensaje(mensajeMovimientos,`Revirtiendo ${seleccion.length} movimientos...`);
    recargar=true;
    const cantidad=await revertirMovimientosCambioCiclo({
      db,movimientos:seleccion.map(({perfil,candidato})=>({estudianteId:perfil.id,esperado:candidato,id:crearIdMovimientoCiclo()})),
      cursoOrigenId,grupoOrigen,confirmadoManual:comun.manuales>0,ciclo,actor,sdk:{doc,runTransaction,serverTimestamp}
    });
    await window.Swal.fire({title:"Movimientos revertidos",icon:"success",
      text:`Se revirtieron ${cantidad} movimientos correctamente. Los estudiantes volvieron al ciclo vigente.`,confirmButtonText:"Aceptar"});
  } catch (error) {
    mostrarMensaje(mensajeMovimientos,error?.message || "No se pudo confirmar la reversión masiva.","error");
    await window.Swal.fire({title:"No se pudo confirmar la reversión masiva",icon:"error",
      text:`${error?.message || "Error de comunicación."} Volvé a consultar los movimientos antes de reintentar.`,confirmButtonText:"Aceptar"});
  } finally {
    reversionEnCurso=false;
    actualizarControlesReversion();
    if (recargar) await cargarMovimientosRealizados();
  }
}

grupoActualMovimiento?.addEventListener("change",renderizarMovimientosRealizados);
seleccionarTodosMovimientos?.addEventListener("change",()=>{
  if (reversionEnCurso || consultandoMovimientos || cambioCicloEnCurso) return;
  checksReversionMasiva().forEach(c=>{c.checked=seleccionarTodosMovimientos.checked;});
  actualizarSeleccionReversionMasiva();
});
btnRevertirSeleccionados?.addEventListener("click",confirmarReversionMasiva);

/* =====================================================
   REVERSIÓN INDIVIDUAL DE EGRESO (EXCLUSIVA SOPORTE)
===================================================== */
const CAMPOS_EGRESO = ["cursoId","cursoAnio","cursoDivision","cursoNombre","grupoTaller"];
const botonEgresados = document.getElementById("btnVerEgresadosAdmin");
const tablaEgresados = document.getElementById("cuerpoEgresadosAdmin");
const mensajeEgresados = document.getElementById("mensajeEgresadosAdmin");
const filtroEgresados = document.getElementById("buscarEgresadoAdmin");
let egresados = [], egresadosConsultados = false, egresoOcupado = false;

async function solicitarEgreso(datos) {
  const u = auth.currentUser;
  if (!u || !usuarioActual || u.uid !== usuarioActual.uid) throw new Error("La sesión de Soporte cambió. Volvé a ingresar.");
  const idToken = await u.getIdToken(true);
  if (auth.currentUser?.uid !== u.uid) throw new Error("La sesión cambió.");
  return llamarBackendBajaGlobal({...datos,idToken});
}
function normalizarBusquedaEgreso(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase(); }
function fechaEgresoVisible(p) {
  const f = p.fechaEgreso?.toDate?.();
  return f instanceof Date && !isNaN(f) ? f.toLocaleDateString("es-AR",{timeZone:"America/Argentina/Buenos_Aires"}) : "Sin fecha registrada";
}
function renderizarEgresados() {
  if (!tablaEgresados) return;
  const q = normalizarBusquedaEgreso(filtroEgresados?.value).trim();
  const visibles = egresados.filter(p=>normalizarBusquedaEgreso((p.nombreCompleto||"")+" "+(p.correo||p.id)).includes(q));
  tablaEgresados.innerHTML = visibles.length ? visibles.map(p=>`
    <tr><td><strong>${escaparHtml(p.nombreCompleto || "Estudiante sin nombre")}</strong><br><small>${escaparHtml(p.correo||p.id)}</small></td>
      <td>${escaparHtml(fechaEgresoVisible(p))}</td><td>EGRESADO</td>
      <td><button type="button" class="btn-tabla btn-revertir-ciclo" data-revertir-egreso="${escaparHtml(p.id)}" ${egresoOcupado?"disabled":""}>
        <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Revertir egreso</button></td></tr>`).join("") :
    '<tr><td colspan="4" class="tabla-vacia">No hay egresados que coincidan con la consulta.</td></tr>';
  tablaEgresados.querySelectorAll("[data-revertir-egreso]").forEach(b=>b.addEventListener("click",()=>confirmarReversionEgreso(b.dataset.revertirEgreso)));
}
function bloquearEgresados(ocupado) {
  egresoOcupado=ocupado;
  if (botonEgresados) botonEgresados.disabled=ocupado;
  if (filtroEgresados) filtroEgresados.disabled=ocupado || !egresadosConsultados;
  tablaEgresados?.querySelectorAll("[data-revertir-egreso]").forEach(b=>b.disabled=ocupado);
}
async function cargarEgresados() {
  if (egresoOcupado || !botonEgresados || !tablaEgresados) return;
  bloquearEgresados(true);
  mostrarMensaje(mensajeEgresados,"Consultando egresados...");
  try {
    const r=await getDocsFromServer(query(collection(db,"usuarios"),where("rol","==","ALUMNO"),where("tipoVinculo","==","EGRESADO")));
    egresados=r.docs.map(d=>({...d.data(),id:d.id})).filter(p=>p.estado==="INACTIVO" &&
      normalizarCorreo(p.correo)===normalizarCorreo(p.id) &&
      (!Array.isArray(p.roles)||p.roles.every(r=>r==="ALUMNO")))
      .sort((a,b)=>String(a.nombreCompleto||a.id).localeCompare(String(b.nombreCompleto||b.id),"es"));
    egresadosConsultados=true;
    renderizarEgresados();
    mostrarMensaje(mensajeEgresados,`Se encontraron ${egresados.length} egresados.`,"ok");
  } catch(error) {
    egresados=[]; egresadosConsultados=false;
    tablaEgresados.innerHTML='<tr><td colspan="4" class="tabla-vacia">No se pudo consultar el listado.</td></tr>';
    mostrarMensaje(mensajeEgresados,error?.message||"No se pudieron consultar los egresados.","error");
  } finally { bloquearEgresados(false); }
}
async function confirmarReversionEgreso(id) {
  if (egresoOcupado || !window.Swal?.fire) return;
  const p=egresados.find(a=>a.id===id);
  if (!p) return;
  const correo=normalizarCorreo(p.correo||id);
  bloquearEgresados(true);
  let realizado=false;
  try {
    mostrarMensaje(mensajeEgresados,"Verificando identidad y egreso...");
    const previa=await solicitarEgreso({accion:"prevalidar_reversion_egreso",correoObjetivo:correo});
    if (previa.correo!==correo || !previa.ticket) throw new Error("La vista previa no coincide con el estudiante.");
    let opciones="";
    if (!previa.registrado) {
      const r=await getDocsFromServer(query(collection(db,"cursos"),where("estado","==","ACTIVO")));
      const cursos=r.docs.map(d=>({...d.data(),id:d.id})).filter(c=>Number(c.anio)===6).sort(ordenarCursos);
      opciones=`<div class="egreso-matricula-campos">
          <div class="egreso-campo"><label for="origenEgreso">Último curso comprobado</label>
            <select id="origenEgreso" class="swal2-select"><option value="">Seleccionar curso</option>
              ${cursos.map(c=>`<option value="${escaparHtml(c.id)}">${escaparHtml(nombreCurso(c))}</option>`).join("")}
              <option value="__SIN_CURSO__">Sin curso (solo si no tenía asignación)</option></select></div>
          <div class="egreso-campo"><label for="grupoEgreso">Último grupo comprobado</label>
            <select id="grupoEgreso" class="swal2-select"><option value="">Seleccionar grupo</option>
              <option>G1</option><option>G2</option><option value="__SIN_GRUPO__">Sin grupo</option></select></div>
        </div>
        <label class="egreso-confirmacion"><input id="origenEgresoComprobado" type="checkbox"><span>Verifiqué la matrícula anterior en los registros institucionales.</span></label>`;
    }
    const detalle=previa.registrado? `<dl class="egreso-matricula-campos egreso-matricula-registrada">
      <div><dt>Último curso</dt><dd>${escaparHtml(previa.matricula?.cursoNombre||"Sin curso")}</dd></div>
      <div><dt>Grupo</dt><dd>${escaparHtml(previa.matricula?.grupoTaller||"Sin grupo")}</dd></div></dl>` :
      '<p>No existe una copia de la matrícula anterior. Seleccioná únicamente datos comprobados; no se infiere el curso.</p>'+opciones;
    const r=await window.Swal.fire({title:"Revertir egreso",icon:"warning",
      customClass:{popup:"modal-reversion-egreso-admin"},
      focusConfirm:false,
      didOpen:popup=>{ popup.focus({preventScroll:true}); popup.scrollTop=0; },
      html:`<div class="egreso-contenido">
        <div class="egreso-bloque egreso-identidad">
          <div class="egreso-persona"><strong>${escaparHtml(p.nombreCompleto||correo)}</strong><span>${escaparHtml(correo)}</span></div>
          <div class="egreso-transicion">EGRESADO → <strong>CURSADA COMPLETA</strong></div>
          <p>Ciclo registrado: ${escaparHtml(previa.cicloLectivo??"Sin dato")}</p>
        </div>
        <div class="egreso-bloque">
          <h3>Matrícula anterior</h3>
          ${detalle}
        </div>
        <div class="egreso-bloque">
          <p>El estudiante recuperará su condición <strong>ACTIVO</strong>, sin volver a CURSANDO. No se modificará el historial académico.</p>
          <label class="egreso-confirmacion"><input id="sinBajaPreviaEgreso" type="checkbox"><span>Confirmo que no se inició una Baja Global sobre esta cuenta.</span></label>
        </div>
      </div>`,
      showCancelButton:true,confirmButtonText:"Sí, revertir egreso",cancelButtonText:"Cancelar",reverseButtons:true,
      preConfirm:()=>{
        const sinBajaPrevia=document.getElementById("sinBajaPreviaEgreso")?.checked===true;
        const cursoId=document.getElementById("origenEgreso")?.value||"";
        const grupo=document.getElementById("grupoEgreso")?.value||"";
        const origenComprobado=document.getElementById("origenEgresoComprobado")?.checked===true;
        if (!sinBajaPrevia || (!previa.registrado && (!cursoId||!grupo||!origenComprobado ||
          (cursoId==="__SIN_CURSO__" && grupo!=="__SIN_GRUPO__")))) {
          window.Swal.showValidationMessage("Confirmá que no se inició Baja Global y verificá todos los datos requeridos."); return false;
        }
        return {sinBajaPrevia,cursoId,grupo,origenComprobado};
      }});
    if (!r.isConfirmed) { mostrarMensaje(mensajeEgresados,"Operación cancelada."); return; }
    const resultado=await solicitarEgreso({accion:"revertir_egreso",correoObjetivo:correo,confirmacionCorreo:correo,ticket:previa.ticket,...r.value});
    if (resultado.correo!==correo || resultado.estado!=="ACTIVO" || resultado.tipoVinculo!=="CURSADA_COMPLETA")
      throw new Error("No se confirmó la reversión. Volvé a consultar.");
    realizado=true;
    await window.Swal.fire({title:"Egreso revertido",icon:"success",text:"El estudiante volvió a Cursada Completa."});
  } catch(error) {
    mostrarMensaje(mensajeEgresados,(error?.message||"No se pudo revertir el egreso.")+" Volvé a consultar antes de reintentar.","error");
    await window.Swal.fire({title:"No se pudo completar",icon:"error",text:error?.message||"Revisá el estado del estudiante."});
  } finally { bloquearEgresados(false); }
  if (realizado) { await cargarEgresados(); await cargarCursadaCompleta(); }
}
botonEgresados?.addEventListener("click",cargarEgresados);
filtroEgresados?.addEventListener("input",renderizarEgresados);
