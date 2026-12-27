import { gestorSesionPortal } from "./sesion-portal.mjs?v=1";
import * as localSira from "./sira-offline-core.mjs?v=1";
import { cicloMatricula } from "./matricula-estudiantes-core.mjs";
import { obtenerCicloVigente as obtenerCicloVigenteRec } from "./ciclo-lectivo.js";
import { fase as faseRec, hoyArgentina as hoyRec, filtrarNomina, cursantes, validarCantidadRec, ordenarNominaRecVisible, ordenarRegistrosRecPersistencia } from "./recuperatorios-core.mjs?v=rec-09";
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
  getDocsFromServer,
  query,
  where,
  doc,
  getDocFromServer,
  setDoc,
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

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const fechaSiraDocente = document.getElementById("fechaSiraDocente");
const claseSiraDocente = document.getElementById("claseSiraDocente");
const btnCargarAsistenciaSira = document.getElementById(
  "btnCargarAsistenciaSira",
);
const infoClaseSiraDocente = document.getElementById("infoClaseSiraDocente");
const vistaAsistenciaSiraDocente = document.getElementById(
  "vistaAsistenciaSiraDocente",
);
const btnRegistrarAsistenciaSira = document.getElementById(
  "btnRegistrarAsistenciaSira",
);
const mensajeSiraDocente = document.getElementById("mensajeSiraDocente");

let usuarioSiraActual = null;
let clasesSiraDisponibles = [];
let claseSiraSeleccionada = null;
let estudiantesSiraActuales = [];
let faseSiraRec = "NORMAL";
let fechaCargaSiraRec = "";
let asistenciaSiraActual = null;

const DIAS_SIRA = [
  "DOMINGO",
  "LUNES",
  "MARTES",
  "MIERCOLES",
  "JUEVES",
  "VIERNES",
  "SABADO",
];

function normalizarCorreoSira(correo) {
  return String(correo || "")
    .trim()
    .toLowerCase();
}

function obtenerDiaSiraDesdeFecha(fechaTexto) {
  if (!fechaTexto) return "";

  const partes = fechaTexto.split("-");

  const fecha = new Date(
    Number(partes[0]),
    Number(partes[1]) - 1,
    Number(partes[2]),
  );

  return DIAS_SIRA[fecha.getDay()] || "";
}

function obtenerCicloLectivoSiraDesdeFecha(fechaTexto) {
  if (!fechaTexto) return 0;

  const anio = Number(String(fechaTexto).split("-")[0] || 0);

  return Number.isInteger(anio) && anio >= 2020 && anio <= 2100 ? anio : 0;
}

function mostrarMensajeSira(texto, tipo = "") {
  if (!mensajeSiraDocente) return;

  mensajeSiraDocente.innerHTML = texto
    ? `
      <span class="${tipo === "error" ? "mensaje-error" : ""}">
        ${texto}
      </span>
    `
    : "";
}

function limpiarVistaSira() {
  if (claseSiraDocente) {
    claseSiraDocente.innerHTML = `
      <option value="">Primero seleccioná una fecha</option>
    `;
    claseSiraDocente.disabled = true;
  }

  if (vistaAsistenciaSiraDocente) {
    vistaAsistenciaSiraDocente.innerHTML = `
      <p class="mensaje-formulario">
        Todavía no se cargó ninguna clase para registrar asistencia.
      </p>
    `;
  }

  if (btnRegistrarAsistenciaSira) {
    btnRegistrarAsistenciaSira.hidden = true;
  }

  clasesSiraDisponibles = [];
  claseSiraSeleccionada = null;
  estudiantesSiraActuales = [];
}

function obtenerEtiquetaTipoSira(tipoHorario) {
  const tipo = String(tipoHorario || "")
    .trim()
    .toUpperCase();

  if (tipo === "TALLER") return "Taller";
  if (tipo === "EDUCACION_FISICA") return "Educación Física";

  return tipo || "";
}

function armarTextoClaseSira(clase) {
  const tipo = String(clase.tipoHorario || "")
    .trim()
    .toUpperCase();

  const partes = [
    clase.cursoNombre ||
      `${clase.cursoAnio || ""}º ${clase.cursoDivision || ""}`,
  ];

  if (tipo === "TALLER") {
    partes.push(clase.grupoTaller || "Grupo sin definir");
  }

  partes.push(clase.espacioCurricular || obtenerEtiquetaTipoSira(tipo));

  if (clase.horaInicio || clase.horaFin) {
    partes.push(`${clase.horaInicio || "-"} a ${clase.horaFin || "-"}`);
  }

  return partes.filter(Boolean).join(" · ");
}

function renderizarClasesSira(clases) {
  if (!claseSiraDocente) return;

  if (!clases.length) {
    claseSiraDocente.innerHTML = `
      <option value="">Sin clases disponibles</option>
    `;
    claseSiraDocente.disabled = true;

    if (infoClaseSiraDocente) {
      infoClaseSiraDocente.innerHTML = `
        No tenés clases de Taller o Educación Física asignadas para la fecha seleccionada.
      `;
    }

    return;
  }

  claseSiraDocente.innerHTML = `
    <option value="">Seleccionar clase</option>
    ${clases
      .map(
        (clase, index) => `
          <option value="${index}">
            ${armarTextoClaseSira(clase)}
          </option>
        `,
      )
      .join("")}
  `;

  claseSiraDocente.disabled = false;

  if (infoClaseSiraDocente) {
    infoClaseSiraDocente.innerHTML = `
      Se encontraron ${clases.length} clase(s) disponible(s) para registrar asistencia.
    `;
  }
}

function reemplazoSiraEstaVigenteEnFecha(reemplazo, fechaSeleccionada) {
  const estado = String(reemplazo.estado || "")
    .trim()
    .toUpperCase();

  const tipo = String(reemplazo.tipoHorario || "")
    .trim()
    .toUpperCase();

  const fechaDesde = String(reemplazo.fechaDesde || "").trim();
  const fechaHasta = String(reemplazo.fechaHasta || "").trim();

  return (
    estado === "ACTIVO" &&
    (tipo === "TALLER" || tipo === "EDUCACION_FISICA") &&
    fechaDesde &&
    fechaHasta &&
    fechaSeleccionada >= fechaDesde &&
    fechaSeleccionada <= fechaHasta
  );
}

function bloqueSiraPerteneceAReemplazo(bloque, reemplazo) {
  const asignacionBloque = String(bloque.asignacionId || "").trim();

  const asignacionReemplazo = String(
    reemplazo.asignacionTitularId || "",
  ).trim();

  if (asignacionBloque && asignacionReemplazo) {
    return asignacionBloque === asignacionReemplazo;
  }

  return (
    normalizarCorreoSira(bloque.docenteCorreo) ===
      normalizarCorreoSira(reemplazo.titularCorreo) &&
    String(bloque.cursoId || "").trim() ===
      String(reemplazo.cursoId || "").trim() &&
    String(bloque.espacioId || "").trim() ===
      String(reemplazo.espacioId || "").trim()
  );
}

async function obtenerReemplazosSiraDocente(
  correoDocente,
  fechaSeleccionada,
  cicloLectivo,
) {
  const consultaTitular = query(
    collection(db, "reemplazos_docentes"),
    where("titularCorreo", "==", correoDocente),
  );

  const consultaReemplazante = query(
    collection(db, "reemplazos_docentes"),
    where("reemplazanteCorreo", "==", correoDocente),
  );

  const [resultadoTitular, resultadoReemplazante] = await Promise.all([
    getDocsFromServer(consultaTitular),
    getDocsFromServer(consultaReemplazante),
  ]);

  const comoTitular = [];
  const comoReemplazante = [];

  resultadoTitular.forEach((documento) => {
    const reemplazo = {
      id: documento.id,
      ...documento.data(),
    };

    const cicloReemplazo = Number(
      reemplazo.cicloLectivo ||
        obtenerCicloLectivoSiraDesdeFecha(reemplazo.fechaDesde),
    );

    if (
      cicloReemplazo === cicloLectivo &&
      reemplazoSiraEstaVigenteEnFecha(reemplazo, fechaSeleccionada)
    ) {
      comoTitular.push(reemplazo);
    }
  });

  resultadoReemplazante.forEach((documento) => {
    const reemplazo = {
      id: documento.id,
      ...documento.data(),
    };

    const cicloReemplazo = Number(
      reemplazo.cicloLectivo ||
        obtenerCicloLectivoSiraDesdeFecha(reemplazo.fechaDesde),
    );

    if (
      cicloReemplazo === cicloLectivo &&
      reemplazoSiraEstaVigenteEnFecha(reemplazo, fechaSeleccionada)
    ) {
      comoReemplazante.push(reemplazo);
    }
  });

  return {
    comoTitular,
    comoReemplazante,
  };
}

async function consultarClasesSira(fechaSeleccionada, correoDocente) {
  const diaSeleccionado = obtenerDiaSiraDesdeFecha(fechaSeleccionada);
  const cicloLectivo = obtenerCicloLectivoSiraDesdeFecha(fechaSeleccionada);
    const consultaHorariosPropios = query(
      collection(db, "horarios"),
      where("estado", "==", "ACTIVO"),
      where("docenteCorreo", "==", correoDocente),
    );

    const [resultadoPropios, reemplazos] = await Promise.all([
      getDocsFromServer(consultaHorariosPropios),

      obtenerReemplazosSiraDocente(
        correoDocente,
        fechaSeleccionada,
        cicloLectivo,
      ),
    ]);

    const clasesPropias = [];

    resultadoPropios.forEach((documento) => {
      const datos = documento.data();

      const tipoHorario = String(datos.tipoHorario || "")
        .trim()
        .toUpperCase();

      const diaHorario = String(datos.dia || "")
        .trim()
        .toUpperCase();

      const esSira =
        tipoHorario === "TALLER" || tipoHorario === "EDUCACION_FISICA";

      const cicloHorario = Number(datos.cicloLectivo || 0);

      if (!esSira) return;
      if (diaHorario !== diaSeleccionado) return;
      if (cicloHorario !== cicloLectivo) return;

      const bloquePropio = {
        id: documento.id,
        ...datos,
      };

      /*
       * En Taller conservamos, además, el ID del reemplazo vigente de la
       * asignación. De esta manera, si el titular registra o edita una
       * asistencia durante el reemplazo, el documento queda vinculado al
       * mismo reemplazo y ambos docentes pueden trabajar sobre el mismo
       * registro.
       */
      const reemplazoTallerVigente =
        tipoHorario === "TALLER"
          ? reemplazos.comoTitular.find((reemplazo) =>
              bloqueSiraPerteneceAReemplazo(bloquePropio, reemplazo),
            )
          : null;

      clasesPropias.push({
        ...bloquePropio,
        ...(reemplazoTallerVigente
          ? {
              reemplazoId: reemplazoTallerVigente.id,
              reemplazanteCorreo:
                reemplazoTallerVigente.reemplazanteCorreo || "",
              reemplazanteNombre:
                reemplazoTallerVigente.reemplazanteNombre || "",
            }
          : {}),
      });
    });

    /*
     * En TALLER el titular conserva siempre su clase aunque exista
     * un reemplazo vigente. Así titular y reemplazante pueden trabajar
     * sobre el mismo curso durante el período del reemplazo.
     *
     * Educación Física mantiene el comportamiento existente: cuando
     * hay un reemplazo vigente, la clase deja de mostrarse al titular.
     */
    const clases = clasesPropias.filter((clase) => {
      const tipoClase = String(clase.tipoHorario || "")
        .trim()
        .toUpperCase();

      if (tipoClase === "TALLER") {
        return true;
      }

      return !reemplazos.comoTitular.some((reemplazo) =>
        bloqueSiraPerteneceAReemplazo(clase, reemplazo),
      );
    });

    /*
     * Agregamos las clases que el docente está
     * cubriendo como reemplazante.
     */
    for (const reemplazo of reemplazos.comoReemplazante) {
      const titularCorreo = normalizarCorreoSira(reemplazo.titularCorreo);

      const consultaHorariosTitular = query(
        collection(db, "horarios"),
        where("estado", "==", "ACTIVO"),
        where("docenteCorreo", "==", titularCorreo),
      );

      const resultadoTitular = await getDocsFromServer(consultaHorariosTitular);

      resultadoTitular.forEach((documento) => {
        const datos = documento.data();

        const tipoHorario = String(datos.tipoHorario || "")
          .trim()
          .toUpperCase();

        const diaHorario = String(datos.dia || "")
          .trim()
          .toUpperCase();

        if (tipoHorario !== "TALLER" && tipoHorario !== "EDUCACION_FISICA") {
          return;
        }

        if (diaHorario !== diaSeleccionado) {
          return;
        }

        if (Number(datos.cicloLectivo || 0) !== cicloLectivo) {
          return;
        }

        const bloque = {
          id: documento.id,
          ...datos,
        };

        if (!bloqueSiraPerteneceAReemplazo(bloque, reemplazo)) {
          return;
        }

        /*
         * Guardamos estos datos para usarlos
         * más adelante al registrar la asistencia.
         */
        clases.push({
          ...bloque,

          esReemplazoTemporal: true,
          reemplazoId: reemplazo.id,

          docenteTitularCorreo: reemplazo.titularCorreo || "",

          docenteTitularNombre: reemplazo.titularNombre || "",

          reemplazanteCorreo: reemplazo.reemplazanteCorreo || "",

          reemplazanteNombre: reemplazo.reemplazanteNombre || "",
        });
      });
    }

    /*
     * Evitamos que eventualmente se repita
     * el mismo bloque.
     */
    const clasesSinDuplicados = Array.from(
      new Map(clases.map((clase) => [clase.id, clase])).values(),
    );

    clasesSinDuplicados.sort((a, b) => {
      const horaA = String(a.horaInicio || "");
      const horaB = String(b.horaInicio || "");

      if (horaA !== horaB) {
        return horaA.localeCompare(horaB);
      }

      return String(a.cursoNombre || "").localeCompare(
        String(b.cursoNombre || ""),
        "es",
      );
    });

  return clasesSinDuplicados;
}

async function cargarClasesSiraPorFecha() {
  limpiarVistaSira();

  if (!usuarioSiraActual) {
    mostrarMensajeSira(
      "No se detectó una sesión activa. Volvé a iniciar sesión.",
      "error",
    );
    return;
  }

  const fechaSeleccionada = fechaSiraDocente?.value || "";

  if (!fechaSeleccionada) {
    if (infoClaseSiraDocente) {
      infoClaseSiraDocente.innerHTML =
        "Seleccioná una fecha para consultar tus clases disponibles.";
    }

    return;
  }

  const diaSeleccionado = obtenerDiaSiraDesdeFecha(fechaSeleccionada);
  const cicloLectivo = obtenerCicloLectivoSiraDesdeFecha(fechaSeleccionada);

  if (!cicloLectivo) {
    mostrarMensajeSira(
      "La fecha seleccionada no permite determinar el ciclo lectivo.",
      "error",
    );
    return;
  }

  const correoDocente = normalizarCorreoSira(usuarioSiraActual.email);

  if (infoClaseSiraDocente) {
    infoClaseSiraDocente.innerHTML = "Consultando clases disponibles...";
  }

  mostrarMensajeSira("");

  try {
    const clasesSinDuplicados = await consultarClasesSira(fechaSeleccionada, correoDocente);
    if (fechaSiraDocente?.value !== fechaSeleccionada || normalizarCorreoSira(auth.currentUser?.email) !== correoDocente) return;
    clasesSiraDisponibles = clasesSinDuplicados;

    renderizarClasesSira(clasesSinDuplicados);
  } catch (error) {
    console.error("Error al cargar clases Si.R.A.:", error);

    if (infoClaseSiraDocente) {
      infoClaseSiraDocente.innerHTML = `
        No se pudieron consultar las clases disponibles.
      `;
    }

    mostrarMensajeSira(
      error.message || "No se pudieron cargar tus clases disponibles.",
      "error",
    );
  }
}

function obtenerClaseSeleccionadaSira() {
  const indice = claseSiraDocente?.value;

  if (indice === "") return null;

  return clasesSiraDisponibles[Number(indice)] || null;
}

function renderizarEncabezadoClaseSira(clase) {
  const tipo = String(clase.tipoHorario || "")
    .trim()
    .toUpperCase();

  return `
    <div class="sira-clase-seleccionada">
      <h3>${armarTextoClaseSira(clase)}</h3>

      <p>
        <strong>Docente:</strong>
        ${clase.docenteNombre || usuarioSiraActual?.displayName || "-"}
      </p>

      <p>
        <strong>Tipo:</strong>
        ${obtenerEtiquetaTipoSira(clase.tipoHorario)}
        ${
          tipo === "TALLER"
            ? ` · <strong>Grupo:</strong> ${clase.grupoTaller || "-"}`
            : " · <strong>Curso completo</strong>"
        }
      </p>
    </div>
  `;
}

function normalizarObservacionLluviaSira(observacion, estado, modoLluvia) {
  const texto = String(observacion || "").trim();
  const partes = texto.split(/\s+[-–—]\s+/).filter(parte => !/^d[ií]a de lluvia$/i.test(parte.trim()));
  let resto = partes.join(" - ").trim();
  // Reconoce también la leyenda histórica aislada o pegada a un separador.
  resto = resto.replace(/^(?:d[ií]a de lluvia\s*[-–—:;]\s*)+/i, "").replace(/(?:\s*[-–—:;]\s*d[ií]a de lluvia)+$/i, "").trim();
  if (/^d[ií]a de lluvia$/i.test(resto)) resto = "";
  return modoLluvia && estado === "AUSENTE"
    ? "Día de lluvia" + (resto ? " - " + resto : "")
    : resto;
}

function renderizarListaEstudiantesSira(clase, estudiantes) {
  if (!vistaAsistenciaSiraDocente) return;

  const tipo = String(clase.tipoHorario || "")
    .trim()
    .toUpperCase();

  if (!estudiantes.length) {
    vistaAsistenciaSiraDocente.innerHTML = `
      ${renderizarEncabezadoClaseSira(clase)}

      <p class="mensaje-formulario mensaje-error">
        ${faseSiraRec === "RECUPERATORIOS" ? "No hay estudiantes convocados a recuperatorio." : "No se encontraron estudiantes para esta clase."}
      </p>
    `;

    if (btnRegistrarAsistenciaSira) {
      btnRegistrarAsistenciaSira.hidden = true;
    }

    return;
  }

  const htmlModoLluvia =
    (tipo === "EDUCACION_FISICA" || tipo === "TALLER")
      ? `
        <div class="sira-modo-lluvia">
          <label>
            <input type="checkbox" id="modoLluviaSiraDocente" ${asistenciaSiraActual?.modoLluvia === true ? "checked" : ""} />
            🌧️ <strong>Activar Modo Lluvia</strong>
            <span>
              Agrega “Día de lluvia” a estudiantes ausentes y conserva las demás observaciones.
            </span>
          </label>
        </div>
      `
      : "";

  const htmlEstudiantes = estudiantes
    .map((estudiante, index) => {
      const registroGuardado = obtenerEstadoGuardadoAlumnoSira(
        asistenciaSiraActual,
        estudiante,
      );

      const estadoGuardado = registroGuardado?.estado || "PRESENTE";
      const observacionGuardada = String(registroGuardado?.observacion || "")
        .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

      return `
      <div class="sira-estudiante" data-indice="${index}">
        <div class="sira-estudiante-nombre">
          <strong>${estudiante.nombreCompleto || "-"}</strong>
          ${
            estudiante.grupoTaller
              ? `<small>${estudiante.grupoTaller}</small>`
              : ""
          }
        </div>

        <div class="sira-estudiante-controles">
          <select id="estadoSira-${index}">
            <option value="PRESENTE" ${
              estadoGuardado === "PRESENTE" ? "selected" : ""
            }>P</option>

            <option value="AUSENTE" ${
              estadoGuardado === "AUSENTE" ? "selected" : ""
            }>A</option>

            <option value="TARDE" ${
              estadoGuardado === "TARDE" ? "selected" : ""
            }>T</option>
          </select>

          <input
            id="observacionSira-${index}"
            type="text"
            placeholder="Observación"
            value="${observacionGuardada}"
          />
        </div>
      </div>
    `;
    })
    .join("");

  vistaAsistenciaSiraDocente.innerHTML = `
  ${renderizarEncabezadoClaseSira(clase)}

  ${
    asistenciaSiraActual
      ? `
        <div class="mensaje-formulario">
          ⚠️ Esta asistencia ya estaba registrada. Podés editarla y volver a guardar.
        </div>
      `
      : ""
  }

  ${htmlModoLluvia}

  <div class="sira-lista-estudiantes">
    ${htmlEstudiantes}
  </div>
`;

  const controlLluvia = document.getElementById("modoLluviaSiraDocente");
  if (controlLluvia) {
    const actualizarObservacion = (index) => {
      const estado = document.getElementById(`estadoSira-${index}`);
      const observacion = document.getElementById(`observacionSira-${index}`);
      if (estado && observacion) {
        observacion.value = normalizarObservacionLluviaSira(
          observacion.value, estado.value, controlLluvia.checked,
        );
      }
    };
    controlLluvia.addEventListener("change", () => estudiantes.forEach((_, index) => actualizarObservacion(index)));
    estudiantes.forEach((_, index) => {
      document.getElementById(`estadoSira-${index}`)?.addEventListener("change", () => actualizarObservacion(index));
      if (controlLluvia.checked) actualizarObservacion(index);
    });
  }

  if (btnRegistrarAsistenciaSira) {
    btnRegistrarAsistenciaSira.hidden = false;
  }
}

async function consultarNominaSira(clase, fechaRec, cicloCompartido, periodosCompartidos) {
    const tipo = String(clase.tipoHorario || "").trim().toUpperCase();
    const asistencia = await obtenerAsistenciaExistenteSira(clase, fechaRec);
    const cicloRec = obtenerCicloLectivoSiraDesdeFecha(fechaRec);
    const vigente = cicloCompartido ?? (asistencia ? cicloRec : await obtenerCicloVigenteRec(db));
    if (!asistencia && cicloRec !== vigente) throw Error('Sólo se pueden registrar nuevas clases del ciclo lectivo vigente.');
    const p = periodosCompartidos ?? (await getDocFromServer(doc(db,'configuracion_periodos',String(cicloRec)))).data();
    const fase = faseRec(p, fechaRec);
    if (fase === 'SIN_CONFIG') throw Error('Períodos de asistencia sin configuración válida.');
    if (fase === 'FINALIZADO' || (!asistencia && faseRec(p,hoyRec()) === 'FINALIZADO')) throw Error('El ciclo lectivo finalizó. No se pueden registrar nuevas clases.');
    if (asistencia && Array.isArray(asistencia.registros)) {
      let estudiantes = asistencia.registros.map(a=>({id:a.alumnoId,correo:a.alumnoCorreo,nombreCompleto:a.alumnoNombre,dni:a.alumnoDni,grupoTaller:a.grupoTaller}));
      if(fase==='RECUPERATORIOS'&&tipo==='TALLER'&&[1,2].includes(Number(clase.cursoAnio))) estudiantes=ordenarNominaRecVisible(estudiantes);
      return {asistencia,fase,estudiantes};
    }
    if(fase==='RECUPERATORIOS'&&tipo==='TALLER'&&[1,2].includes(Number(clase.cursoAnio))) {
      const rs=await getDocFromServer(doc(db,'calificaciones_taller',`${cicloRec}__${clase.cursoId}`));
      if(!rs.exists())throw Error('Registro de calificaciones no inicializado.');
      const r=rs.data();const grupo=String(clase.grupoTaller||'').toUpperCase();
      const candidatos=cursantes(r).filter(a=>String(a.grupoTaller).toUpperCase()===grupo).map(a=>({...a,nombreCompleto:a.nombre||a.nombreCompleto||a.id}));
      const estudiantes=ordenarNominaRecVisible(filtrarNomina(r,clase,p,candidatos));
      validarCantidadRec(estudiantes);
      return {asistencia,fase,estudiantes};
    }
    let consultaEstudiantes = null;

    if (tipo === "TALLER") {
      consultaEstudiantes = query(
        collection(db, "usuarios"),
        where("rol", "==", "ALUMNO"),
        where("estado", "==", "ACTIVO"),
        where("tipoVinculo", "==", "CURSANDO"),
        where("cursoId", "==", clase.cursoId),
        where("grupoTaller", "==", clase.grupoTaller),
      );
    }

    if (tipo === "EDUCACION_FISICA") {
      consultaEstudiantes = query(
        collection(db, "usuarios"),
        where("rol", "==", "ALUMNO"),
        where("estado", "==", "ACTIVO"),
        where("tipoVinculo", "==", "CURSANDO"),
        where("cursoId", "==", clase.cursoId),
      );
    }

    if (!consultaEstudiantes) {
      throw new Error(
        "El tipo de clase seleccionado no es válido para Si.R.A.",
      );
    }

    console.log("Si.R.A. - Antes de consultar estudiantes", {
      tipo,
      cursoId: clase.cursoId,
      grupoTaller: clase.grupoTaller,
    });

    const resultado = await getDocsFromServer(consultaEstudiantes);


    if(cicloRec!==vigente || (cicloCompartido==null && cicloRec!==await obtenerCicloVigenteRec(db)))throw Error("El ciclo cambió. Volvé a consultar la clase.");
    const estudiantes = resultado.docs.map(documento=>({id:documento.id,...documento.data()}))
      .filter(alumno=>cicloMatricula(alumno,vigente)===cicloRec);

    estudiantes.sort((a, b) =>
      String(a.nombreCompleto || "").localeCompare(
        String(b.nombreCompleto || ""),
        "es",
      ),
    );

    return {asistencia,fase,estudiantes};
}

async function cargarEstudiantesParaClaseSira() {
  const clase = obtenerClaseSeleccionadaSira();

  if (!clase) {
    if (vistaAsistenciaSiraDocente) {
      vistaAsistenciaSiraDocente.innerHTML = `
        <p class="mensaje-formulario">
          Seleccioná una clase disponible para continuar.
        </p>
      `;
    }

    if (btnRegistrarAsistenciaSira) {
      btnRegistrarAsistenciaSira.hidden = true;
    }

    return;
  }

  claseSiraSeleccionada = clase;
  estudiantesSiraActuales = [];
  asistenciaSiraActual = null;

  const tipo = String(clase.tipoHorario || "")
    .trim()
    .toUpperCase();

  if (vistaAsistenciaSiraDocente) {
    vistaAsistenciaSiraDocente.innerHTML = `
      ${renderizarEncabezadoClaseSira(clase)}

      <p class="mensaje-formulario">
        Cargando estudiantes...
      </p>
    `;
  }

  mostrarMensajeSira("");

  try {
    const fechaRec = String(fechaSiraDocente?.value || "");
    const contexto = await consultarNominaSira(clase, fechaRec);
    if (fechaSiraDocente?.value !== fechaRec || claseSiraSeleccionada?.id !== clase.id) return;
    asistenciaSiraActual = contexto.asistencia;
    faseSiraRec = contexto.fase;
    fechaCargaSiraRec = fechaRec;
    estudiantesSiraActuales = contexto.estudiantes;
    renderizarListaEstudiantesSira(clase, estudiantesSiraActuales);
    mostrarMensajeSira(contexto.asistencia ? 'Asistencia existente: se conserva la nómina original.' :
      contexto.fase === 'RECUPERATORIOS' ? (estudiantesSiraActuales.length ? 'Nómina de recuperatorios cargada.' : 'No hay estudiantes convocados a recuperatorio.') : 'Estudiantes cargados correctamente.');
    prepararClaseCargada(clase, fechaRec, contexto).then(()=>estadoLocalSira()).catch(() => {});
  } catch (error) {
    console.error("Error al cargar estudiantes Si.R.A.:", error);

    if (vistaAsistenciaSiraDocente) {
      vistaAsistenciaSiraDocente.innerHTML = `
        ${renderizarEncabezadoClaseSira(clase)}

        <p class="mensaje-formulario mensaje-error">
          No se pudieron cargar los estudiantes.
        </p>
      `;
    }

    if (btnRegistrarAsistenciaSira) {
      btnRegistrarAsistenciaSira.hidden = true;
    }

    mostrarMensajeSira(
      error.message || "No se pudieron cargar los estudiantes.",
      "error",
    );
  }
}

function limpiarTextoIdSira(texto) {
  return String(texto || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function obtenerIdAsistenciaSira(clase, fecha = fechaSiraDocente?.value || "") {

  const partes = [
    fecha,
    clase.tipoHorario,
    clase.cursoId,
    clase.grupoTaller || "curso-completo",
    clase.id,
  ];

  return partes.map(limpiarTextoIdSira).filter(Boolean).join("_");
}

async function obtenerAsistenciaExistenteSira(clase, fecha = String(fechaSiraDocente?.value || "").trim()) {
  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("No se detectó una sesión activa.");
  }

  if (!fecha) {
    return null;
  }

  const correoDocente = normalizarCorreoSira(usuario.email);
  const tipo = String(clase.tipoHorario || "")
    .trim()
    .toUpperCase();

  /*
   * Taller tiene un único registro de asistencia por clase + fecha y su ID
   * es determinístico. Lo consultamos directamente por documento en lugar de
   * hacer una consulta de colección. Esto permite que el titular actual y el
   * reemplazante vigente trabajen sobre el mismo registro, incluso si fue
   * creado por otro docente, y evita que Firestore rechace una consulta LIST
   * que no puede demostrar de antemano quién creó cada asistencia.
   *
   * Educación Física conserva la búsqueda anterior para no modificar el
   * comportamiento que ya está funcionando.
   */
  if (tipo === "TALLER") {
    const idAsistencia = obtenerIdAsistenciaSira(clase, fecha);

    if (!idAsistencia) {
      return null;
    }

    const referencia = doc(db, "asistencias_clases", idAsistencia);
    const documento = await getDocFromServer(referencia);

    if (!documento.exists()) {
      return null;
    }

    return {
      id: documento.id,
      ...documento.data(),
    };
  }

  const consulta = query(
    collection(db, "asistencias_clases"),
    where("docenteCorreo", "==", correoDocente),
    where("fecha", "==", fecha),
    where("horarioId", "==", clase.id),
  );

  const resultado = await getDocsFromServer(consulta);

  if (resultado.empty) {
    return null;
  }

  const documento = resultado.docs[0];

  return {
    id: documento.id,
    ...documento.data(),
  };
}

function obtenerEstadoGuardadoAlumnoSira(asistencia, estudiante) {
  if (!asistencia || !Array.isArray(asistencia.registros)) {
    return null;
  }

  return asistencia.registros.find((registro) => {
    return (
      String(registro.alumnoCorreo || "").toLowerCase() ===
      String(estudiante.correo || "").toLowerCase()
    );
  });
}

function crearDatosSira(clase, fecha, usuario, registros, modoLluvia) {
  const tipo = String(clase.tipoHorario || "").trim().toUpperCase();
  const datosAsistencia = {
    fecha,
    dia: obtenerDiaSiraDesdeFecha(fecha),
    cicloLectivo: Number(
      clase.cicloLectivo ||
        obtenerCicloLectivoSiraDesdeFecha(fecha),
    ),

    tipoHorario: tipo,
    espacioCurricular: clase.espacioCurricular || "",
    espacioId: clase.espacioId || "",

    cursoId: clase.cursoId || "",
    cursoAnio: clase.cursoAnio || "",
    cursoDivision: clase.cursoDivision || "",
    cursoNombre: clase.cursoNombre || "",

    grupoTaller: clase.grupoTaller || "",
    horarioId: clase.id || "",
    horarioTexto:
      clase.horarioTexto ||
      `${clase.horaInicio || "-"} a ${
        clase.horaFin || "-"
      }`,
    horaInicio: clase.horaInicio || "",
    horaFin: clase.horaFin || "",

    docenteCorreo: normalizarCorreoSira(usuario.email),

    docenteNombre: clase.esReemplazoTemporal
      ? clase.reemplazanteNombre ||
        usuario.displayName ||
        ""
      : clase.docenteNombre ||
        usuario.displayName ||
        "",

    docenteTitularCorreo: clase.esReemplazoTemporal
      ? normalizarCorreoSira(clase.docenteTitularCorreo)
      : normalizarCorreoSira(usuario.email),

    docenteTitularNombre: clase.esReemplazoTemporal
      ? clase.docenteTitularNombre || ""
      : clase.docenteNombre ||
        usuario.displayName ||
        "",

    reemplazoId: clase.reemplazoId || "",

    asignacionId: clase.asignacionId || "",

    modoLluvia,
    estado: "ACTIVA",
    registros,

  };
  return datosAsistencia;
}

const estadoOffline = document.getElementById("estadoSiraOffline");
const prepararOffline = document.getElementById("prepararSiraOffline");
let autorizacionOffline = null, sincronizando = false, preparando = false;

function usuarioVerificadoSira() {
  const u = auth.currentUser, p = window.portalUsuario;
  if (!u || !p || window.siraAutorizadoOffline!==true || document.body.dataset.sesionBloqueada === "true" || p.rol !== "DOCENTE" || p.accesoDocenteLimitado ||
      p.roles?.length !== 1 || p.roles[0] !== "DOCENTE" ||
      p.correo !== normalizarCorreoSira(u.email) ||
      gestorSesionPortal.consultar(u).estado !== "vigente") return null;
  return u;
}
async function estadoLocalSira(texto) {
  if (!estadoOffline) return;
  const u = usuarioVerificadoSira();
  if (!u) { estadoOffline.textContent = "Modo sin conexión no disponible para esta sesión."; return; }
  try {
    const items = await localSira.listarClases(u.uid);
    const n = items.filter(x=>x.pendiente).length;
    const aviso=document.getElementById("avisoPendientesSira");
    if(aviso){aviso.hidden=!n;aviso.textContent=n ? n+" asistencia(s) Si.R.A. pendiente(s) de sincronización. Ver registros." : "";}
    const preparadas = items.filter(x=>x.fecha===localSira.hoySira()&&!x.pendiente&&x.inicio===autorizacionOffline?.inicio&&x.modo===autorizacionOffline?.modo).length;
    estadoOffline.textContent = (texto ? texto+" · " : "") +
      preparadas+" clase(s) preparadas para hoy · "+n+" asistencia(s) pendiente(s)."+(items.some(x=>x.error)?" Hay registros que requieren revisión con Soporte.":"");
  } catch { estadoOffline.textContent = "Almacenamiento local no disponible; el registro en línea sigue habilitado."; }
}
async function verificarShellSira() {
    if (!navigator.serviceWorker?.controller) throw Error("Actualizá o reabrí la PWA antes de preparar Si.R.A.");
    const registro=await navigator.serviceWorker.getRegistration();
    if(registro?.waiting||registro?.installing) throw Error("Hay una actualización de la PWA. Actualizá antes de preparar Si.R.A.");
    const base=new URL("../",location.href);
    const recursos=["sira-offline/index.html","assets/js/sira-offline-ui.mjs?v=2","assets/js/sira-offline-core.mjs?v=1","assets/js/sesion-portal.mjs?v=1","assets/css/sira-offline.css?v=2"].map(x=>new URL(x,base).href)
      .concat(["firebase-app.js","firebase-auth.js"].map(x=>"https://www.gstatic.com/firebasejs/12.15.0/"+x));
    if(!(await Promise.all(recursos.map(x=>caches.match(x)))).every(Boolean)) throw Error("La pantalla sin conexión aún no está preparada. Actualizá la PWA y reintentá.");
}
async function renovarAutorizacionOffline() {
  const u = usuarioVerificadoSira();
  if (!u || navigator.onLine===false) return null;
  const sesion=gestorSesionPortal.consultar(u);
  try{await verificarShellSira();}catch{autorizacionOffline=null;return null;}
  if(sesion.modo!=="personal" && sessionStorage.getItem("siraOfflineAutorizado")!==u.uid){autorizacionOffline=null;return null;}
  const lease = {uid:u.uid,inicio:String(u.metadata?.lastSignInTime||""),correo:normalizarCorreoSira(u.email),
    modo:sesion.modo,en:Date.now(),fecha:localSira.hoySira(),fin:window.portalUsuario.fechaFinAcceso||""};
  if (!lease.inicio) return null;
  await localSira.guardarSesion(lease);
  await localSira.limpiarVencidas(u.uid,lease.fecha,lease.inicio,lease.modo);
  autorizacionOffline=lease;
  return lease;
}
function registrosBaseSira(contexto) {
  return contexto.estudiantes.map(a=>{
    const r=obtenerEstadoGuardadoAlumnoSira(contexto.asistencia,a);
    return {alumnoId:a.id||"",alumnoCorreo:a.correo||"",alumnoNombre:a.nombreCompleto||"",
      grupoTaller:a.grupoTaller||"",
      estado:r?.estado||"PRESENTE",observacion:r?.observacion||""};
  });
}
async function prepararClaseCargada(clase,fecha,contexto) {
  const u=usuarioVerificadoSira();
  const lease=autorizacionOffline;
  if (!u || !localSira.sesionHabilitada(lease,u,gestorSesionPortal.consultar(u)) ||
      fecha!==lease.fecha || !contexto.estudiantes.length) return null;
  const id=contexto.asistencia?.id||obtenerIdAsistenciaSira(clase,fecha);
  const key=localSira.scopeKey(u.uid,fecha,id);
  const registros=registrosBaseSira(contexto);
  const datos=crearDatosSira(clase,fecha,u,registros,contexto.asistencia?.modoLluvia===true);
  const base=await localSira.baseAsistencia(contexto.asistencia);
  if (auth.currentUser?.uid!==u.uid || !localSira.sesionHabilitada(lease,auth.currentUser,gestorSesionPortal.consultar(auth.currentUser))) return null;
  const item={key,uid:u.uid,inicio:lease.inicio,modo:lease.modo,fecha,id,base,fase:contexto.fase,datos,en:Date.now()};
  return localSira.mutarClase(key, anterior=>anterior?.pendiente||(anterior?.borrador&&anterior.inicio===lease.inicio&&anterior.modo===lease.modo)?anterior:item);
}
async function prepararDiaSira() {
  if (preparando) return;
  preparando=true; prepararOffline.disabled=true;
  try {
    const u=usuarioVerificadoSira();
    if (!u || navigator.onLine===false) throw Error("Conectate e ingresá con tu cuenta docente.");
    await verificarShellSira();
    if(!window.Swal?.fire) throw Error("No se pudo abrir la confirmación institucional. Actualizá la página y reintentá.");
    const respuesta=await window.Swal.fire({
      icon:"question",
      title:"Preparar clases sin conexión",
      text:"Prepará las listas de hoy únicamente en un dispositivo personal protegido. No elimines los datos del sitio mientras haya asistencias pendientes.",
      showCancelButton:true,
      confirmButtonText:"Preparar clases",
      cancelButtonText:"Cancelar",
      confirmButtonColor:"#1b5fae",
      cancelButtonColor:"#52677c",
      reverseButtons:true,
      focusCancel:true,
      allowOutsideClick:false,
      customClass:{popup:"sira-confirmacion-preparar"}
    });
    if(!respuesta.isConfirmed)return;
    const actual=usuarioVerificadoSira();
    if(!actual||actual.uid!==u.uid||actual.metadata?.lastSignInTime!==u.metadata?.lastSignInTime||navigator.onLine===false)
      throw Error("La sesión o la conexión cambió. Volvé a ingresar para preparar las clases.");
    sessionStorage.setItem("siraOfflineAutorizado",u.uid);
    const lease=await renovarAutorizacionOffline();
    if (!lease) throw Error("No se pudo verificar tu sesión.");
    // El docente confirma que es un dispositivo protegido antes de guardar listas.
    if (navigator.storage?.persist) navigator.storage.persist().catch(()=>{});
    const clases=await consultarClasesSira(lease.fecha,lease.correo);
    const ciclo=await obtenerCicloVigenteRec(db);
    const periodos=(await getDocFromServer(doc(db,"configuracion_periodos",lease.fecha.slice(0,4)))).data();
    let ok=0, fallos=0;
    for(const clase of clases){
      if(auth.currentUser?.uid!==u.uid||navigator.onLine===false) break;
      try {const contexto=await consultarNominaSira(clase,lease.fecha,ciclo,periodos);
        if(await prepararClaseCargada(clase,lease.fecha,contexto)) ok++;
      } catch {fallos++;}
    }
    await estadoLocalSira(ok+" de "+clases.length+" clases preparadas"+(fallos?" · "+fallos+" no disponibles":""));
  } catch(e){await estadoLocalSira(e.message||"No se pudo preparar.");}
  finally {preparando=false;prepararOffline.disabled=false;}
}
async function sincronizarSira({reintentar=false} = {}) {
  if (sincronizando || navigator.onLine===false) return;
  const u=usuarioVerificadoSira(); if(!u)return;
  sincronizando=true;
  try {
    const items=(await localSira.listarClases(u.uid)).filter(x=>x.pendiente&&(reintentar||!x.error));
    const clasesFecha=new Map();
    for(const item of items){
      if(!usuarioVerificadoSira()||auth.currentUser?.uid!==u.uid||navigator.onLine===false) break;
      try{
        if(item.pendiente.datos.docenteCorreo!==normalizarCorreoSira(u.email))throw Error("Identidad diferente.");
        const ref=doc(db,"asistencias_clases",item.id);
        const previo=await getDocFromServer(ref);
        const actual=previo.exists()?{id:previo.id,...previo.data()}:null;
        if(actual?.siraOfflineOperacionId!==item.pendiente.id){
          if(localSira.decisionSync(item,actual,await localSira.baseAsistencia(actual))!=="escribir")throw Error("Conflicto: la asistencia cambió en el servidor.");
          if(!clasesFecha.has(item.fecha))clasesFecha.set(item.fecha,await consultarClasesSira(item.fecha,normalizarCorreoSira(u.email)));
          const clase=clasesFecha.get(item.fecha).find(c=>c.id===item.datos.horarioId);
          if(!clase)throw Error("La clase o el reemplazo ya no está autorizado.");
          const contexto=await consultarNominaSira(clase,item.fecha);
          if((contexto.asistencia?.id||obtenerIdAsistenciaSira(clase,item.fecha))!==item.id)throw Error("Cambió el identificador de la asistencia.");
          if(contexto.fase!==item.fase || localSira.nominaFirma(registrosBaseSira(contexto))!==localSira.nominaFirma(item.datos.registros))throw Error("Cambió la nómina o el período.");
          let registros=item.pendiente.datos.registros.map(r=>({...r,...(contexto.asistencia?{alumnoDni:contexto.estudiantes.find(a=>a.id===r.alumnoId)?.dni||""}:{})}));
          if(contexto.fase==="RECUPERATORIOS"&&String(clase.tipoHorario).toUpperCase()==="TALLER"&&[1,2].includes(Number(clase.cursoAnio)))registros=ordenarRegistrosRecPersistencia(registros,contexto.asistencia?.registros);
          const nuevos=crearDatosSira(clase,item.fecha,u,registros,item.pendiente.datos.modoLluvia);
          for(const campo of ["fecha","cicloLectivo","tipoHorario","cursoId","grupoTaller","horarioId","espacioId","asignacionId","reemplazoId","docenteTitularCorreo","horaInicio","horaFin"]){
            if(nuevos[campo]!==item.datos[campo])throw Error("Cambió la asignación o el horario.");
          }
          if (!usuarioVerificadoSira()||auth.currentUser?.uid!==u.uid) throw Error("Sesión finalizada.");
          await runTransaction(db,async tx=>{
            if (!usuarioVerificadoSira()||auth.currentUser?.uid!==u.uid) throw Error("Sesión finalizada.");
            const snap=await tx.get(ref), vigente=snap.exists()?{id:snap.id,...snap.data()}:null;
            const decision=localSira.decisionSync(item,vigente,await localSira.baseAsistencia(vigente));
            if(decision==="confirmada")return;
            if(decision!=="escribir")throw Error("Conflicto: la asistencia cambió en el servidor.");
            tx.set(ref,{...nuevos,actualizadoEn:serverTimestamp(),...(vigente?{}:{creadoEn:serverTimestamp()}),
              siraOfflineOperacionId:item.pendiente.id,siraOfflineRegistradoEn:new Date(item.pendiente.en).toISOString()},{merge:true});
          });
        }
        await localSira.mutarClase(item.key,x=>x?.pendiente?.id===item.pendiente.id?null:x);
      }catch(e){
        const red=navigator.onLine===false||["unavailable","deadline-exceeded","cancelled","auth/network-request-failed","resource-exhausted","aborted"].includes(e.code);
        if(red)break;
        await localSira.mutarClase(item.key,x=>x?.pendiente?.id===item.pendiente.id?{...x,error:"No se pudo sincronizar. Revisá la asistencia con Soporte antes de descartar."}:x);
      }
    }
  }finally{sincronizando=false;await estadoLocalSira();}
}
window.siraLimpiarAlCerrar = async u=>{
  if(!u?.uid)return;
  autorizacionOffline=null;
  try{
    for(const x of await localSira.listarClases(u.uid))
      if(!x.pendiente)await localSira.mutarClase(x.key,y=>y?.pendiente?y:null);
  }catch{}
};
prepararOffline?.addEventListener("click",prepararDiaSira);
document.getElementById("sincronizarSiraOffline")?.addEventListener("click",()=>sincronizarSira({reintentar:true}));
window.addEventListener("siraAutorizacionVerificada",async()=>{
  try{await renovarAutorizacionOffline();await estadoLocalSira();await sincronizarSira();}catch{await estadoLocalSira();}
});
window.addEventListener("offline", async()=>{
  // Conservar borrador editable si la conectividad cae durante una toma en curso.
  if(!claseSiraSeleccionada||!estudiantesSiraActuales.length||!autorizacionOffline)return;
  const u=auth.currentUser, fecha=fechaSiraDocente?.value;
  if(!u||fecha!==fechaCargaSiraRec||!localSira.sesionHabilitada(autorizacionOffline,u,gestorSesionPortal.consultar(u)))return;
  const id=asistenciaSiraActual?.id||obtenerIdAsistenciaSira(claseSiraSeleccionada,fecha);
  const key=localSira.scopeKey(u.uid,fecha,id);
  const cambios=estudiantesSiraActuales.map((_,i)=>({estado:document.getElementById("estadoSira-"+i)?.value||"PRESENTE",observacion:document.getElementById("observacionSira-"+i)?.value||""}));
  const modo=document.getElementById("modoLluviaSiraDocente")?.checked===true;
  try{await localSira.mutarClase(key,x=>x&&!x.pendiente?{...x,borrador:{cambios,modo}}:x);}catch{}
});
async function guardarAsistenciaSira() {
  if (btnRegistrarAsistenciaSira?.disabled) return;
  if (!claseSiraSeleccionada) {
    mostrarMensajeSira("Primero seleccioná y cargá una clase.", "error");
    return;
  }

  if (!estudiantesSiraActuales.length) {
    mostrarMensajeSira("No hay estudiantes cargados para guardar.", "error");
    return;
  }

  const fecha = fechaSiraDocente?.value || "";

  if (!fecha) {
    mostrarMensajeSira("Seleccioná una fecha válida.", "error");
    return;
  }

  const tipo = String(claseSiraSeleccionada.tipoHorario || "")
    .trim()
    .toUpperCase();

  if(fecha!==fechaCargaSiraRec){mostrarMensajeSira('La fecha cambió. Volvé a cargar la clase.','error');return;}
  const modoLluvia =
    (tipo === "EDUCACION_FISICA" || tipo === "TALLER") &&
    document.getElementById("modoLluviaSiraDocente")?.checked === true;

  const registros = estudiantesSiraActuales.map((estudiante, index) => {
    const estado =
      document.getElementById(`estadoSira-${index}`)?.value || "PRESENTE";

    let observacion =
      document.getElementById(`observacionSira-${index}`)?.value || "";

    observacion = normalizarObservacionLluviaSira(observacion, estado, modoLluvia);

    return {
      alumnoCorreo: estudiante.correo || "",
      alumnoNombre: estudiante.nombreCompleto || "",
      alumnoId: estudiante.id || "",
      ...(asistenciaSiraActual ? { alumnoDni: estudiante.dni || "" } : {}),
      grupoTaller: estudiante.grupoTaller || "",
      estado,
      observacion,
    };
  });

  if(faseSiraRec==='RECUPERATORIOS'&&tipo==='TALLER'&&[1,2].includes(Number(claseSiraSeleccionada.cursoAnio))) {
    registros.splice(0,registros.length,...ordenarRegistrosRecPersistencia(registros,asistenciaSiraActual?.registros));
  }
  const idAsistencia =
    asistenciaSiraActual?.id || obtenerIdAsistenciaSira(claseSiraSeleccionada);
  const referencia = doc(db, "asistencias_clases", idAsistencia);

  const datosAsistencia = crearDatosSira(claseSiraSeleccionada, fecha, usuarioSiraActual, registros, modoLluvia);
  datosAsistencia.actualizadoEn = serverTimestamp();
  if (!asistenciaSiraActual) datosAsistencia.creadoEn = serverTimestamp();

  if (btnRegistrarAsistenciaSira) {
    btnRegistrarAsistenciaSira.disabled = true;
    btnRegistrarAsistenciaSira.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin"></i>
      Guardando...
    `;
  }

  try {
    const u=auth.currentUser;
    const key=u&&localSira.scopeKey(u.uid,fecha,idAsistencia);
    let local=null;
    try{if(key)local=await localSira.leerClase(key);}catch{}
    if(local?.pendiente) throw Error("Ya hay una asistencia pendiente para esta clase. Sincronizala o revisala antes de guardar nuevamente.");
    // Mantener la ruta tradicional si no hay una preparación local válida.
    if(local && local.inicio===autorizacionOffline?.inicio && local.modo===autorizacionOffline?.modo && autorizacionOffline && localSira.sesionHabilitada(autorizacionOffline,u,gestorSesionPortal.consultar(u)) &&
        local.base===await localSira.baseAsistencia(asistenciaSiraActual)){
      const pendiente=await localSira.mutarClase(key,x=>{
        if(auth.currentUser?.uid!==u.uid||!localSira.mismaPreparacion(x,local))throw Error("Cambió la preparación de esta clase. Volvé a cargarla.");
        return localSira.nuevaOperacion(x,registros.map(({alumnoDni,...r})=>r),modoLluvia);
      });
      let confirmado=false;
      if(navigator.onLine!==false && usuarioVerificadoSira()){
        try{
          await runTransaction(db,async tx=>{
            if (!usuarioVerificadoSira()||auth.currentUser?.uid!==u.uid) throw Error("Sesión finalizada.");
            const snap=await tx.get(referencia), actual=snap.exists()?{id:snap.id,...snap.data()}:null;
            const decision=localSira.decisionSync(pendiente,actual,await localSira.baseAsistencia(actual));
            if(decision==="confirmada")return;
            if(decision!=="escribir")throw Error("Conflicto: la asistencia cambió en el servidor.");
            tx.set(referencia,{...datosAsistencia,siraOfflineOperacionId:pendiente.pendiente.id,
              siraOfflineRegistradoEn:new Date(pendiente.pendiente.en).toISOString()},{merge:true});
          });
          confirmado=true;
          await localSira.mutarClase(key,x=>x?.pendiente?.id===pendiente.pendiente.id?null:x);
        }catch{ /* La cola queda durable hasta una nueva comprobación. */ }
      }
      await estadoLocalSira();
      if(!confirmado){
        const vigente=await localSira.leerClase(key);
        mostrarMensajeSira(vigente?.pendiente?.id===pendiente.pendiente.id?
          "Guardada en este dispositivo. Pendiente de sincronización; no repitas el registro.":
          "No se recibió confirmación oficial. Volvé a consultar la asistencia antes de repetirla.");
        btnRegistrarAsistenciaSira.hidden=true;
        return;
      }
    } else {
      await setDoc(referencia, datosAsistencia, { merge: true });
    }

    asistenciaSiraActual = {
      id: idAsistencia,
      ...datosAsistencia,
    };

    mostrarMensajeSira("Asistencia registrada correctamente.");

    if (window.Swal) {
      await Swal.fire({
        icon: "success",
        title: "Asistencia registrada",
        text: "El registro de asistencia se guardó correctamente.",
        confirmButtonText: "Aceptar",
        returnFocus: false,
      });
    }

    claseSiraSeleccionada = null;
    estudiantesSiraActuales = [];
    asistenciaSiraActual = null;

    if (claseSiraDocente) {
      claseSiraDocente.value = "";
    }

    if (vistaAsistenciaSiraDocente) {
      vistaAsistenciaSiraDocente.innerHTML = `
        <p class="mensaje-formulario">
          Asistencia registrada correctamente. Seleccioná otra clase disponible
          para continuar.
        </p>
      `;
    }

    if (btnRegistrarAsistenciaSira) {
      btnRegistrarAsistenciaSira.hidden = true;
    }
    const seccionSiraDocente = document.getElementById("sira-docente");

    if (seccionSiraDocente) {
      /*
       * Esperamos a que el navegador termine de
       * recalcular la página después de ocultar
       * la lista de estudiantes.
       */
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const margenSuperior = 115;

          const posicion =
            seccionSiraDocente.getBoundingClientRect().top +
            window.scrollY -
            margenSuperior;

          window.scrollTo({
            top: Math.max(0, posicion),
            behavior: "smooth",
          });
        });
      });
    }
  } catch (error) {
    console.error("Error al guardar asistencia Si.R.A.:", error);

    mostrarMensajeSira(
      error.message || "No se pudo guardar la asistencia.",
      "error",
    );
  } finally {
    if (btnRegistrarAsistenciaSira) {
      btnRegistrarAsistenciaSira.disabled = false;
      btnRegistrarAsistenciaSira.innerHTML = `
        <i class="fa-solid fa-floppy-disk"></i>
        Registrar asistencia
      `;
    }
  }
}

if (fechaSiraDocente) {
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm = String(hoy.getMonth() + 1).padStart(2, "0");
  const dd = String(hoy.getDate()).padStart(2, "0");

  fechaSiraDocente.value = `${yyyy}-${mm}-${dd}`;

  fechaSiraDocente.addEventListener("change", cargarClasesSiraPorFecha);
}

if (claseSiraDocente) {
  claseSiraDocente.addEventListener("change", () => {
    claseSiraSeleccionada = null;
    estudiantesSiraActuales = [];
    asistenciaSiraActual = null;

    if (vistaAsistenciaSiraDocente) {
      vistaAsistenciaSiraDocente.innerHTML = `
        <p class="mensaje-formulario">
          Seleccioná “Cargar estudiantes” para continuar.
        </p>
      `;
    }

    if (btnRegistrarAsistenciaSira) {
      btnRegistrarAsistenciaSira.hidden = true;
    }

    mostrarMensajeSira("");
  });
}

if (btnCargarAsistenciaSira) {
  btnCargarAsistenciaSira.addEventListener(
    "click",
    cargarEstudiantesParaClaseSira,
  );
}

if (btnRegistrarAsistenciaSira) {
  btnRegistrarAsistenciaSira.addEventListener("click", guardarAsistenciaSira);
}

onAuthStateChanged(auth, (usuario) => {
  if (!usuario) return;

  usuarioSiraActual = usuario;

  if (infoClaseSiraDocente) {
    infoClaseSiraDocente.innerHTML =
      "Seleccioná una fecha para consultar tus clases disponibles.";
  }

  cargarClasesSiraPorFecha();
});
