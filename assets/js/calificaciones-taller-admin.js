import { hayMovimientosDeSalida } from "./matricula-proteccion-registro.mjs";
import { cicloMatricula } from "./matricula-estudiantes-core.mjs";
import { prepararBaseRecuperatorios, gestionarRecuperatorios, certificarMatriculaRecuperatorios } from "./recuperatorios-ui.mjs?v=rec-09";
import { cursantes } from "./recuperatorios-core.mjs?v=rec-09";
import { obtenerCicloVigente } from "./ciclo-lectivo.js";

import {
  getApps,
  getApp,
  initializeApp,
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
  getDocsFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
  FieldPath,
  query,
  where,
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

const formInicializar = document.getElementById(
  "formInicializarCalificacionesTaller",
);
const cicloCalificaciones = document.getElementById(
  "cicloCalificacionesTaller",
);
const cursoCalificaciones = document.getElementById(
  "cursoCalificacionesTaller",
);
const btnInicializar = document.getElementById(
  "btnInicializarCalificacionesTaller",
);
const mensajeCalificaciones = document.getElementById(
  "mensajeCalificacionesTallerAdmin",
);
const btnVerRegistrosCalificaciones = document.getElementById(
  "btnVerRegistrosCalificacionesTaller",
);
const panelRegistrosCalificaciones = document.getElementById(
  "panelRegistrosCalificacionesTaller",
);
const cuerpoRegistrosCalificaciones = document.getElementById(
  "cuerpoRegistrosCalificacionesTaller",
);
const mensajeRegistrosCalificaciones = document.getElementById(
  "mensajeRegistrosCalificacionesTaller",
);

let usuarioSoporteCalificaciones = null;
let cursosCalificaciones = [];
let registrosCalificacionesTaller = [];

function normalizarCorreo(correo) {
  return String(correo || "")
    .trim()
    .toLowerCase();
}

function normalizarMayusculas(valor) {
  return String(valor || "")
    .trim()
    .toUpperCase();
}

function escaparHtml(texto) {
  return String(texto ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function mostrarMensaje(texto, tipo = "") {
  if (!mensajeCalificaciones) return;

  mensajeCalificaciones.textContent = texto;
  mensajeCalificaciones.className = `mensaje-formulario ${tipo}`.trim();
}

function mostrarMensajeRegistros(texto = "", tipo = "") {
  if (!mensajeRegistrosCalificaciones) return;

  mensajeRegistrosCalificaciones.textContent = texto;
  mensajeRegistrosCalificaciones.className =
    `mensaje-formulario ${tipo}`.trim();
}

function limpiarSelectorCursos(mensaje = "Seleccionar curso") {
  if (!cursoCalificaciones) return;

  cursoCalificaciones.innerHTML = `<option value="">${escaparHtml(
    mensaje,
  )}</option>`;
}

function obtenerNombreCurso(curso) {
  return String(
    curso?.nombre || `${curso?.anio || ""}º ${curso?.division || ""}`,
  ).trim();
}

function usuarioTieneRolAlumno(usuario) {
  const rolPrincipal = normalizarMayusculas(usuario?.rol);
  const roles = Array.isArray(usuario?.roles)
    ? usuario.roles.map((rol) => normalizarMayusculas(rol))
    : [];

  return rolPrincipal === "ALUMNO" || roles.includes("ALUMNO");
}

function usuarioEstaCursando(usuario) {
  const tipoVinculo = normalizarMayusculas(usuario?.tipoVinculo);
  const situacionRevista = normalizarMayusculas(usuario?.situacionRevista);

  return tipoVinculo === "CURSANDO" || situacionRevista === "CURSANDO";
}

function fechaLocalISO() {
  const hoy = new Date();

  return [
    hoy.getFullYear(),
    String(hoy.getMonth() + 1).padStart(2, "0"),
    String(hoy.getDate()).padStart(2, "0"),
  ].join("-");
}

async function cargarCursosCalificaciones() {
  if (!cursoCalificaciones || !usuarioSoporteCalificaciones) return;

  limpiarSelectorCursos("Cargando cursos...");
  cursoCalificaciones.disabled = true;

  try {
    const resultado = await getDocs(collection(db, "cursos"));

    cursosCalificaciones = resultado.docs
      .map((documento) => ({
        ...documento.data(),
        id: documento.id,
      }))
      .filter((curso) => {
        const estado = normalizarMayusculas(curso.estado);
        const anio = Number(curso.anio || 0);

        return estado === "ACTIVO" && [1, 2].includes(anio);
      })
      .sort((a, b) => {
        const diferenciaAnio = Number(a.anio || 0) - Number(b.anio || 0);

        if (diferenciaAnio !== 0) return diferenciaAnio;

        return String(a.division || "").localeCompare(
          String(b.division || ""),
          "es",
          {
            numeric: true,
            sensitivity: "base",
          },
        );
      });

    if (!cursosCalificaciones.length) {
      limpiarSelectorCursos("No hay cursos activos de 1º o 2º año");
      return;
    }

    limpiarSelectorCursos("Seleccionar curso");

    cursosCalificaciones.forEach((curso) => {
      const opcion = document.createElement("option");

      opcion.value = curso.id;
      opcion.textContent = obtenerNombreCurso(curso);

      cursoCalificaciones.appendChild(opcion);
    });

    cursoCalificaciones.disabled = false;
  } catch (error) {
    console.error("Error al cargar cursos para calificaciones:", error);
    limpiarSelectorCursos("No se pudieron cargar los cursos");
    mostrarMensaje("No se pudieron cargar los cursos de 1º y 2º año.", "error");
  }
}

async function validarPeriodosConfigurados(cicloLectivo) {
  const referencia = doc(db, "configuracion_periodos", String(cicloLectivo));

  const documento = await getDoc(referencia);

  if (!documento.exists()) {
    throw new Error(
      `No están configurados los períodos del ciclo lectivo ${cicloLectivo}.`,
    );
  }

  const datos = documento.data();

  const campos = [
    "trimestre1Inicio",
    "trimestre1Fin",
    "trimestre2Inicio",
    "trimestre2Fin",
    "trimestre3Inicio",
    "trimestre3Fin",
  ];

  const incompleto = campos.some(
    (campo) => !String(datos?.[campo] || "").trim(),
  );

  if (incompleto) {
    throw new Error(
      `La configuración de períodos de ${cicloLectivo} está incompleta.`,
    );
  }
}

async function obtenerAsignacionesTaller(cursoId, cicloLectivo) {
  const consulta = query(
    collection(db, "asignaciones_docentes"),
    where("cursoId", "==", cursoId),
  );

  const resultado = await getDocs(consulta);

  const asignaciones = resultado.docs
    .map((documento) => ({
      ...documento.data(),
      id: documento.id,
    }))
    .filter((asignacion) => {
      const estado = normalizarMayusculas(asignacion.estado);
      const tipo = normalizarMayusculas(
        asignacion.espacioTipo ||
          asignacion.tipoEspacio ||
          asignacion.tipoHorario,
      );

      return (
        ["ACTIVA", "ACTIVO"].includes(estado) &&
        tipo === "TALLER" &&
        Number(asignacion.cicloLectivo || 0) === Number(cicloLectivo)
      );
    });

  const porEspacio = new Map();

  asignaciones.forEach((asignacion) => {
    const espacioId = String(asignacion.espacioId || "").trim();

    if (!espacioId) return;

    if (!porEspacio.has(espacioId)) {
      porEspacio.set(espacioId, []);
    }

    porEspacio.get(espacioId).push(asignacion);
  });

  const espaciosDuplicados = Array.from(porEspacio.values()).filter(
    (grupo) => grupo.length > 1,
  );

  if (espaciosDuplicados.length) {
    const nombres = espaciosDuplicados
      .map(
        (grupo) => grupo[0]?.espacioNombre || grupo[0]?.espacioId || "Taller",
      )
      .join(", ");

    throw new Error(
      `Hay más de una asignación activa para el mismo Taller: ${nombres}. Revisá las asignaciones antes de inicializar.`,
    );
  }

  const unicas = Array.from(porEspacio.values())
    .map((grupo) => grupo[0])
    .sort((a, b) =>
      String(a.espacioNombre || "").localeCompare(
        String(b.espacioNombre || ""),
        "es",
        {
          sensitivity: "base",
        },
      ),
    );

  if (unicas.length !== 3) {
    throw new Error(
      `El curso debe tener exactamente 3 espacios de Taller activos para ${cicloLectivo}. Actualmente tiene ${unicas.length}.`,
    );
  }

  unicas.forEach((asignacion) => {
    if (
      !String(asignacion.espacioId || "").trim() ||
      !String(asignacion.espacioNombre || "").trim() ||
      !normalizarCorreo(asignacion.docenteCorreo)
    ) {
      throw new Error(
        "Hay una asignación de Taller incompleta. Revisá espacio curricular y docente.",
      );
    }
  });

  return unicas;
}

async function obtenerEstudiantesCurso(cursoId,cicloLectivo) {
  const vigente=await obtenerCicloVigente(db);
  if(cicloLectivo!==vigente)throw Error("Sólo se puede actualizar la nómina del ciclo vigente.");
  if(await hayMovimientosDeSalida(db,vigente,{collection,query,where,getDocsFromServer}))throw Error("La transición al ciclo siguiente ya comenzó. Se conserva el Registro de Calificaciones del ciclo de origen; no se reconstruirá su nómina.");

  const consulta = query(
    collection(db, "usuarios"),
    where("cursoId", "==", cursoId),
  );

  const resultado = await getDocsFromServer(consulta);

  const estudiantes = resultado.docs
    .map((documento) => ({
      ...documento.data(),
      id: documento.id,
    }))
    .filter((usuario) => {
      const estado = normalizarMayusculas(usuario.estado);

      return (
        estado === "ACTIVO" &&
        usuarioTieneRolAlumno(usuario) &&
        usuarioEstaCursando(usuario) && cicloMatricula(usuario,vigente)===cicloLectivo
      );
    })
    .sort((a, b) =>
      String(a.nombreCompleto || "").localeCompare(
        String(b.nombreCompleto || ""),
        "es",
        {
          sensitivity: "base",
        },
      ),
    );

  if (!estudiantes.length) {
    throw new Error(
      "El curso no tiene estudiantes activos con situación CURSANDO.",
    );
  }

  /*
   * Un estudiante sin G1/G2 sigue perteneciendo al curso. En este sistema
   * esa condición indica que está exceptuado de cursar Taller, por lo que
   * no debe impedir la inicialización del Registro de Calificaciones.
   * Se conserva igualmente dentro de `alumnos` para que aparezca en la
   * vista "Todos" y continúe formando parte del listado institucional.
   */
  return estudiantes;
}

function elegirReemplazoParaCorreo(reemplazos) {
  const hoy = fechaLocalISO();

  return [...reemplazos].sort((a, b) => {
    const aDesde = String(a.fechaDesde || "");
    const aHasta = String(a.fechaHasta || "");
    const bDesde = String(b.fechaDesde || "");
    const bHasta = String(b.fechaHasta || "");

    const aVigente = aDesde <= hoy && hoy <= aHasta;
    const bVigente = bDesde <= hoy && hoy <= bHasta;

    if (aVigente !== bVigente) {
      return aVigente ? -1 : 1;
    }

    const aFuturo = aDesde > hoy;
    const bFuturo = bDesde > hoy;

    if (aFuturo !== bFuturo) {
      return aFuturo ? -1 : 1;
    }

    if (aFuturo && bFuturo) {
      return aDesde.localeCompare(bDesde);
    }

    return bHasta.localeCompare(aHasta);
  })[0];
}

async function obtenerMapasReemplazos(cursoId, cicloLectivo, asignaciones) {
  const consulta = query(
    collection(db, "reemplazos_docentes"),
    where("cursoId", "==", cursoId),
  );

  const resultado = await getDocs(consulta);

  const reemplazos = resultado.docs
    .map((documento) => ({
      id: documento.id,
      ...documento.data(),
    }))
    .filter((reemplazo) => {
      return (
        normalizarMayusculas(reemplazo.estado) === "ACTIVO" &&
        normalizarMayusculas(reemplazo.tipoHorario) === "TALLER" &&
        Number(reemplazo.cicloLectivo || 0) === Number(cicloLectivo)
      );
    });

  return asignaciones.map((asignacion) => {
    const candidatos = reemplazos.filter(
      (reemplazo) =>
        String(reemplazo.asignacionTitularId || "").trim() === asignacion.id,
    );

    const porCorreo = new Map();

    candidatos.forEach((reemplazo) => {
      const correo = normalizarCorreo(reemplazo.reemplazanteCorreo);

      if (!correo) return;

      if (!porCorreo.has(correo)) {
        porCorreo.set(correo, []);
      }

      porCorreo.get(correo).push(reemplazo);
    });

    const mapa = {};

    porCorreo.forEach((grupo, correo) => {
      const elegido = elegirReemplazoParaCorreo(grupo);

      if (elegido?.id) {
        mapa[correo] = elegido.id;
      }
    });

    return mapa;
  });
}

function crearMapaAlumnos(estudiantes) {
  const alumnos = {};

  estudiantes.forEach((estudiante) => {
    alumnos[estudiante.id] = {
      id: estudiante.id,
      correo: normalizarCorreo(estudiante.correo || estudiante.id),
      dni: String(estudiante.dni || "").trim(),
      nombre: String(
        estudiante.nombreCompleto || estudiante.nombre || estudiante.id,
      ).trim(),
      grupoTaller: normalizarMayusculas(estudiante.grupoTaller),
    };
  });

  return alumnos;
}

function crearDatosRegistro({
  cicloLectivo,
  curso,
  asignaciones,
  reemplazos,
  estudiantes,
}) {
  const correoSoporte = normalizarCorreo(usuarioSoporteCalificaciones?.email);
  const alumnos = crearMapaAlumnos(estudiantes);
  const obligatorios = cursantes({alumnos}).map(a=>a.id).sort();

  return {
    cicloLectivo,
    cicloLectivoDocId: String(cicloLectivo),

    cursoId: curso.id,
    cursoNombre: obtenerNombreCurso(curso),
    cursoAnio: Number(curso.anio || 0),
    cursoDivision: String(curso.division || "").trim(),

    espacio1Id: String(asignaciones[0].espacioId || "").trim(),
    espacio1Nombre: String(asignaciones[0].espacioNombre || "").trim(),
    espacio1DocenteCorreo: normalizarCorreo(asignaciones[0].docenteCorreo),
    espacio1AsignacionId: asignaciones[0].id,

    espacio2Id: String(asignaciones[1].espacioId || "").trim(),
    espacio2Nombre: String(asignaciones[1].espacioNombre || "").trim(),
    espacio2DocenteCorreo: normalizarCorreo(asignaciones[1].docenteCorreo),
    espacio2AsignacionId: asignaciones[1].id,

    espacio3Id: String(asignaciones[2].espacioId || "").trim(),
    espacio3Nombre: String(asignaciones[2].espacioNombre || "").trim(),
    espacio3DocenteCorreo: normalizarCorreo(asignaciones[2].docenteCorreo),
    espacio3AsignacionId: asignaciones[2].id,

    reemplazosEspacio1: reemplazos[0] || {},
    reemplazosEspacio2: reemplazos[1] || {},
    reemplazosEspacio3: reemplazos[2] || {},

    alumnos,
    alumnosObligatorios: obligatorios,
    alumnosExceptuados: Object.keys(alumnos).filter(id=>!obligatorios.includes(id)).sort(),

    trim1Espacio1: {},
    trim1Espacio2: {},
    trim1Espacio3: {},
    trim1Resultado: {},

    trim2Espacio1: {},
    trim2Espacio2: {},
    trim2Espacio3: {},
    trim2Resultado: {},

    trim3Espacio1: {},
    trim3Espacio2: {},
    trim3Espacio3: {},
    trim3Resultado: {},

    calificacionFinal: {},
    cierresTrimestres: {},

    ultimaOperacion: {},

    creadoEn: serverTimestamp(),
    creadoPor: correoSoporte,
    actualizadoEn: serverTimestamp(),
    actualizadoPor: correoSoporte,
  };
}

async function sincronizarRegistroCalificacionesExistente({
  referenciaRegistro,
  registroActual,
  curso,
  cursoId,
  cicloLectivo,
}) {
  await validarPeriodosConfigurados(cicloLectivo);

  const [asignaciones, estudiantes] = await Promise.all([
    obtenerAsignacionesTaller(cursoId, cicloLectivo),
    obtenerEstudiantesCurso(cursoId,cicloLectivo),
  ]);

  const reemplazos = await obtenerMapasReemplazos(
    cursoId,
    cicloLectivo,
    asignaciones,
  );

  const porEspacio = new Map();

  asignaciones.forEach((asignacion, indice) => {
    const espacioId = String(asignacion.espacioId || "").trim();

    if (!espacioId) return;

    porEspacio.set(espacioId, {
      asignacion,
      reemplazos: reemplazos[indice] || {},
    });
  });

  const alumnos = crearMapaAlumnos(estudiantes);
  const obligatorios = cursantes({alumnos}).map(a=>a.id).sort();
  const cambios = {
    alumnos,
    alumnosObligatorios: obligatorios,
    alumnosExceptuados: Object.keys(alumnos).filter(id=>!obligatorios.includes(id)).sort(),
    actualizadoEn: serverTimestamp(),
    actualizadoPor: normalizarCorreo(usuarioSoporteCalificaciones?.email),
  };

  for (let numero = 1; numero <= 3; numero += 1) {
    const espacioId = String(
      registroActual[`espacio${numero}Id`] || "",
    ).trim();

    const actual = porEspacio.get(espacioId);

    if (!actual) {
      throw new Error(
        `No se encontró una asignación activa para ${
          registroActual[`espacio${numero}Nombre`] || espacioId || `Taller ${numero}`
        }. Revisá las asignaciones antes de actualizar el registro.`,
      );
    }

    cambios[`espacio${numero}Nombre`] = String(
      actual.asignacion.espacioNombre ||
        registroActual[`espacio${numero}Nombre`] ||
        "",
    ).trim();

    cambios[`espacio${numero}DocenteCorreo`] = normalizarCorreo(
      actual.asignacion.docenteCorreo,
    );

    cambios[`espacio${numero}AsignacionId`] = actual.asignacion.id;
    cambios[`reemplazosEspacio${numero}`] = actual.reemplazos;
  }

  const cantidadG1 = estudiantes.filter(
    (estudiante) => normalizarMayusculas(estudiante.grupoTaller) === "G1",
  ).length;

  const cantidadG2 = estudiantes.filter(
    (estudiante) => normalizarMayusculas(estudiante.grupoTaller) === "G2",
  ).length;

  const cantidadExceptuados = estudiantes.length - cantidadG1 - cantidadG2;

  const confirmacion = await Swal.fire({
    icon: "question",
    title: "Actualizar registro existente",
    html: `
      <div style="text-align:left">
        <p>
          Ya existe el Registro de Calificaciones de
          <strong>${escaparHtml(obtenerNombreCurso(curso))}</strong>.
        </p>
        <p>
          Se actualizarán solamente docentes/asignaciones, reemplazos y
          estudiantes del curso. <strong>Las calificaciones no se modifican.</strong>
        </p>
        <p>
          Estudiantes actuales: <strong>${estudiantes.length}</strong>
          (G1: ${cantidadG1} · G2: ${cantidadG2} · Exceptuados: ${cantidadExceptuados})
        </p>
      </div>
    `,
    showCancelButton: true,
    confirmButtonText: "Sí, actualizar",
    cancelButtonText: "Cancelar",
    reverseButtons: true,
    focusCancel: true,
  });

  if (!confirmacion.isConfirmed) {
    mostrarMensaje("Actualización cancelada.");
    return false;
  }

  mostrarMensaje("Actualizando estructura del registro...");

  await updateDoc(referenciaRegistro, cambios);

  await Swal.fire({
    icon: "success",
    title: "Registro actualizado",
    html: `
      <p>
        Se sincronizó correctamente el Registro de Calificaciones de
        <strong>${escaparHtml(obtenerNombreCurso(curso))}</strong>.
      </p>
      <p>Las calificaciones existentes fueron conservadas.</p>
    `,
    confirmButtonText: "Aceptar",
  });

  mostrarMensaje(
    `Registro actualizado con ${estudiantes.length} estudiante(s).`,
    "ok",
  );

  if (panelRegistrosCalificaciones && !panelRegistrosCalificaciones.hidden) {
    await cargarRegistrosCalificacionesTaller();
  }

  return true;
}

async function inicializarRegistroCalificaciones(evento) {
  evento.preventDefault();

  if (
    !usuarioSoporteCalificaciones ||
    !cicloCalificaciones ||
    !cursoCalificaciones ||
    !btnInicializar
  ) {
    mostrarMensaje("Esperando validación de sesión.", "error");
    return;
  }

  const cicloLectivo = Number(cicloCalificaciones.value || 0);
  const cursoId = String(cursoCalificaciones.value || "").trim();

  if (
    !Number.isInteger(cicloLectivo) ||
    cicloLectivo < 2020 ||
    cicloLectivo > 2100
  ) {
    mostrarMensaje("Ingresá un ciclo lectivo válido.", "error");
    return;
  }

  if (!cursoId) {
    mostrarMensaje("Seleccioná un curso.", "error");
    return;
  }

  const curso = cursosCalificaciones.find((item) => item.id === cursoId);

  if (!curso) {
    mostrarMensaje("El curso seleccionado ya no está disponible.", "error");
    return;
  }

  if (![1, 2].includes(Number(curso.anio || 0))) {
    mostrarMensaje(
      "El Registro de Calificaciones de Taller se utiliza solamente en 1º y 2º año.",
      "error",
    );
    return;
  }

  const registroId = `${cicloLectivo}__${cursoId}`;
  const referenciaRegistro = doc(db, "calificaciones_taller", registroId);

  btnInicializar.disabled = true;
  mostrarMensaje("Verificando datos del curso...");

  try {
    if(cicloLectivo!==await obtenerCicloVigente(db)) throw Error("Sólo se puede inicializar o actualizar el ciclo vigente.");
    const existente = await getDoc(referenciaRegistro);

    if (existente.exists()) {
      await sincronizarRegistroCalificacionesExistente({
        referenciaRegistro,
        registroActual: existente.data(),
        curso,
        cursoId,
        cicloLectivo,
      });
      return;
    }

    await validarPeriodosConfigurados(cicloLectivo);

    const [asignaciones, estudiantes] = await Promise.all([
      obtenerAsignacionesTaller(cursoId, cicloLectivo),
      obtenerEstudiantesCurso(cursoId,cicloLectivo),
    ]);

    const reemplazos = await obtenerMapasReemplazos(
      cursoId,
      cicloLectivo,
      asignaciones,
    );

    const cantidadG1 = estudiantes.filter(
      (estudiante) => normalizarMayusculas(estudiante.grupoTaller) === "G1",
    ).length;

    const cantidadG2 = estudiantes.filter(
      (estudiante) => normalizarMayusculas(estudiante.grupoTaller) === "G2",
    ).length;

    const cantidadExceptuados = estudiantes.length - cantidadG1 - cantidadG2;

    const detalleTalleres = asignaciones
      .map(
        (asignacion) => `
          <li>
            <strong>${escaparHtml(asignacion.espacioNombre)}</strong>
            — ${escaparHtml(
              asignacion.docenteNombre || asignacion.docenteCorreo,
            )}
          </li>
        `,
      )
      .join("");

    const confirmacion = await Swal.fire({
      icon: "question",
      title: "¿Inicializar registro?",
      html: `
        <div style="text-align:left">
          <p>
            Curso:
            <strong>${escaparHtml(obtenerNombreCurso(curso))}</strong>
          </p>
          <p>
            Ciclo lectivo:
            <strong>${cicloLectivo}</strong>
          </p>
          <p>
            Estudiantes:
            <strong>${estudiantes.length}</strong>
            (G1: ${cantidadG1} · G2: ${cantidadG2} · Exceptuados: ${cantidadExceptuados})
          </p>
          <p><strong>Talleres:</strong></p>
          <ul>${detalleTalleres}</ul>
          <p>
            El registro se creará sin calificaciones.
          </p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Sí, inicializar",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      focusCancel: true,
    });

    if (!confirmacion.isConfirmed) {
      mostrarMensaje("Inicialización cancelada.");
      return;
    }

    mostrarMensaje("Creando registro de calificaciones...");

    const datosRegistro = crearDatosRegistro({
      cicloLectivo,
      curso,
      asignaciones,
      reemplazos,
      estudiantes,
    });

    await setDoc(referenciaRegistro, datosRegistro);

    const verificacion = await getDoc(referenciaRegistro);

    if (!verificacion.exists()) {
      throw new Error("Firestore no confirmó la creación del registro.");
    }

    await Swal.fire({
      icon: "success",
      title: "Registro inicializado",
      html: `
        <p>
          Se creó correctamente el Registro de Calificaciones de
          <strong>${escaparHtml(obtenerNombreCurso(curso))}</strong>.
        </p>
        <p>
          Documento:
          <code>${escaparHtml(registroId)}</code>
        </p>
      `,
      confirmButtonText: "Aceptar",
    });

    mostrarMensaje(
      `Registro ${registroId} creado correctamente con ${estudiantes.length} estudiante(s).`,
      "ok",
    );

    if (panelRegistrosCalificaciones && !panelRegistrosCalificaciones.hidden) {
      await cargarRegistrosCalificacionesTaller();
    }
  } catch (error) {
    console.error("Error al inicializar calificaciones de Taller:", error);

    mostrarMensaje(
      error?.message || "No se pudo inicializar el registro de calificaciones.",
      "error",
    );

    await Swal.fire({
      icon: "error",
      title: "No se pudo inicializar",
      text:
        error?.message ||
        "Revisá las asignaciones, estudiantes, períodos y permisos.",
      confirmButtonText: "Aceptar",
    });
  } finally {
    btnInicializar.disabled = false;
  }
}

function nombreTrimestreAdmin(trimestre) {
  if (trimestre === 1) return "1° trimestre";
  if (trimestre === 2) return "2° trimestre";
  if (trimestre === 3) return "3° trimestre";
  return "";
}

function obtenerCierreTrimestreRegistro(registro, trimestre) {
  return (
    registro?.cierresTrimestres?.[String(trimestre)] ||
    registro?.cierresTrimestres?.[trimestre] ||
    null
  );
}

function trimestreEstaCerrado(registro, trimestre) {
  const cierre = obtenerCierreTrimestreRegistro(registro, trimestre);
  return normalizarMayusculas(cierre?.estado) === "CERRADO";
}

function ordenarRegistrosCalificaciones(a, b) {
  const diferenciaCiclo =
    Number(b.cicloLectivo || b.cicloLectivoDocId || 0) -
    Number(a.cicloLectivo || a.cicloLectivoDocId || 0);

  if (diferenciaCiclo !== 0) return diferenciaCiclo;

  const diferenciaAnio = Number(a.cursoAnio || 0) - Number(b.cursoAnio || 0);

  if (diferenciaAnio !== 0) return diferenciaAnio;

  const diferenciaDivision = String(a.cursoDivision || "").localeCompare(
    String(b.cursoDivision || ""),
    "es",
    { numeric: true, sensitivity: "base" },
  );

  if (diferenciaDivision !== 0) return diferenciaDivision;

  return String(a.cursoNombre || a.cursoId || a.id).localeCompare(
    String(b.cursoNombre || b.cursoId || b.id),
    "es",
    { sensitivity: "base" },
  );
}

function htmlEstadoTrimestreRegistro(registro, trimestre) {
  if (!trimestreEstaCerrado(registro, trimestre)) {
    return `
      <div class="estado-trimestre-registro-calificaciones">
        <span class="estado estado-activo">Abierto</span>
      </div>
    `;
  }

  return `
    <div class="estado-trimestre-registro-calificaciones">
      <span class="estado estado-inactivo">Cerrado</span>
      <button
        type="button"
        class="btn-tabla btn-editar btn-reabrir-registro-calificaciones"
        data-registro-id="${escaparHtml(registro.id)}"
        data-trimestre="${trimestre}"
      >
        <i class="fa-solid fa-lock-open"></i>
        Reabrir
      </button>
    </div>
  `;
}

function renderizarRegistrosCalificacionesTaller() {
  if (!cuerpoRegistrosCalificaciones) return;

  if (!registrosCalificacionesTaller.length) {
    cuerpoRegistrosCalificaciones.innerHTML = `
      <tr>
        <td colspan="7" class="tabla-vacia">
          No hay registros de Calificaciones de Taller inicializados.
        </td>
      </tr>
    `;
    return;
  }

  cuerpoRegistrosCalificaciones.innerHTML = registrosCalificacionesTaller
    .map((registro) => {
      const cicloLectivo = Number(
        registro.cicloLectivo || registro.cicloLectivoDocId || 0,
      );
      const cursoNombre = String(
        registro.cursoNombre || registro.cursoId || "Curso sin identificar",
      ).trim();
      const cantidadAlumnos = Object.keys(registro.alumnos || {}).length;

      return `
        <tr>
          <td><strong>${escaparHtml(cicloLectivo || "—")}</strong></td>
          <td>${escaparHtml(cursoNombre)}</td>
          <td>${cantidadAlumnos}</td>
          <td>${htmlEstadoTrimestreRegistro(registro, 1)}</td>
          <td>${htmlEstadoTrimestreRegistro(registro, 2)}</td>
          <td>${htmlEstadoTrimestreRegistro(registro, 3)}</td>
          <td>
            <div class="acciones-tabla acciones-registro-calificaciones rec-acciones-compactas">
               <button type="button" class="btn-tabla btn-editar btn-icono-tabla btn-rec-base" data-registro-id="${escaparHtml(registro.id)}" title="Preparar recuperatorios" aria-label="Preparar recuperatorios"><i class="fa-solid fa-clipboard-list" aria-hidden="true"></i></button>
               <button type="button" class="btn-tabla btn-editar btn-icono-tabla btn-rec-gestionar" data-registro-id="${escaparHtml(registro.id)}" title="Gestionar recuperatorios" aria-label="Gestionar recuperatorios"><i class="fa-solid fa-users" aria-hidden="true"></i></button>
               <button type="button" class="btn-tabla btn-editar btn-icono-tabla btn-rec-matricula" data-registro-id="${escaparHtml(registro.id)}" title="Validar matrícula para cierre" aria-label="Validar matrícula para cierre"><i class="fa-solid fa-clipboard-check" aria-hidden="true"></i></button>
              <button
                type="button"
                class="btn-tabla btn-desactivar btn-icono-tabla btn-eliminar-registro-calificaciones-tabla"
                data-registro-id="${escaparHtml(registro.id)}"
                title="Eliminar registro completo"
                aria-label="Eliminar registro de ${escaparHtml(cursoNombre)} · ${escaparHtml(cicloLectivo)}"
              >
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  for (const b of cuerpoRegistrosCalificaciones.querySelectorAll('.btn-rec-base,.btn-rec-gestionar,.btn-rec-matricula')) b.addEventListener('click',async()=>{
    const registroId=b.dataset.registroId, correo=normalizarCorreo(usuarioSoporteCalificaciones?.email);
    b.disabled=true;
    try {
      if (b.classList.contains('btn-rec-base')) {
        const x=await Swal.fire({title:'Preparar recuperatorios',text:'Se fijarán los estudiantes obligatorios según las notas actuales. Una vez confirmada la convocatoria, sólo podrán editarse las notas habilitadas del 3° trimestre. No modifica notas ni asistencias.',showCancelButton:true,confirmButtonText:'Preparar',cancelButtonText:'Cancelar'});
        if(x.isConfirmed){const cambio=await prepararBaseRecuperatorios(db,registroId,correo);await Swal.fire({icon:'success',title:cambio?'Nómina base preparada':'Ya estaba preparada'});}
      } else if(b.classList.contains('btn-rec-matricula')) {
        const ref=doc(db,'calificaciones_taller',registroId),s=await getDoc(ref);
        if(!s.exists())throw Error('Registro inexistente.');
        const r=s.data(), ids=cursantes(r).map(a=>a.id).sort();
        if(Number(r.cicloLectivo)!==await obtenerCicloVigente(db))throw Error('La validación nueva sólo se habilita para el ciclo vigente.');
        const x=await Swal.fire({title:'Validar matrícula',text:`Se certificarán ${ids.length} estudiantes de G1/G2 para el control de cierre. Verificá previamente la matrícula del curso.`,showCancelButton:true,confirmButtonText:'Validar',cancelButtonText:'Cancelar'});
        if(x.isConfirmed){await certificarMatriculaRecuperatorios(db,registroId,correo,ids);await Swal.fire({icon:'success',title:'Matrícula validada'});}
      } else await gestionarRecuperatorios({db,registroId,correo,soporte:true});
    } catch(e) { await Swal.fire({icon:'error',title:'Operación rechazada',text:e.message}); } finally {b.disabled=false;}
  });
  cuerpoRegistrosCalificaciones
    .querySelectorAll(".btn-reabrir-registro-calificaciones")
    .forEach((boton) => {
      boton.addEventListener("click", () => {
        reabrirTrimestreCalificacionesTaller(
          String(boton.dataset.registroId || "").trim(),
          Number(boton.dataset.trimestre || 0),
        );
      });
    });

  cuerpoRegistrosCalificaciones
    .querySelectorAll(".btn-eliminar-registro-calificaciones-tabla")
    .forEach((boton) => {
      boton.addEventListener("click", () => {
        eliminarRegistroCalificacionesTaller(
          String(boton.dataset.registroId || "").trim(),
        );
      });
    });
}

async function cargarRegistrosCalificacionesTaller() {
  if (
    !usuarioSoporteCalificaciones ||
    !btnVerRegistrosCalificaciones ||
    !panelRegistrosCalificaciones ||
    !cuerpoRegistrosCalificaciones
  ) {
    return;
  }

  panelRegistrosCalificaciones.hidden = false;
  btnVerRegistrosCalificaciones.disabled = true;
  btnVerRegistrosCalificaciones.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    Cargando...
  `;

  cuerpoRegistrosCalificaciones.innerHTML = `
    <tr>
      <td colspan="7" class="tabla-vacia">
        Consultando registros...
      </td>
    </tr>
  `;
  mostrarMensajeRegistros("");

  try {
    const resultado = await getDocs(collection(db, "calificaciones_taller"));

    registrosCalificacionesTaller = resultado.docs
      .map((documento) => ({
        id: documento.id,
        ...documento.data(),
      }))
      .sort(ordenarRegistrosCalificaciones);

    renderizarRegistrosCalificacionesTaller();

    mostrarMensajeRegistros(
      registrosCalificacionesTaller.length
        ? `Se encontraron ${registrosCalificacionesTaller.length} registro(s) inicializado(s).`
        : "No hay registros inicializados.",
      registrosCalificacionesTaller.length ? "ok" : "",
    );
  } catch (error) {
    console.error("Error al listar Registros de Calificaciones:", error);

    registrosCalificacionesTaller = [];
    cuerpoRegistrosCalificaciones.innerHTML = `
      <tr>
        <td colspan="7" class="tabla-vacia">
          No se pudieron consultar los registros.
        </td>
      </tr>
    `;

    mostrarMensajeRegistros(
      error?.code === "permission-denied"
        ? "Firebase rechazó la consulta. Verificá que la cuenta tenga rol SOPORTE."
        : error?.message || "No se pudieron consultar los registros.",
      "error",
    );
  } finally {
    btnVerRegistrosCalificaciones.disabled = false;
    btnVerRegistrosCalificaciones.innerHTML = `
      <i class="fa-solid fa-list"></i>
      Ver registros
    `;
  }
}

async function reabrirTrimestreCalificacionesTaller(registroId, trimestre) {
  const id = String(registroId || "").trim();

  if (
    !usuarioSoporteCalificaciones ||
    !id ||
    ![1, 2, 3].includes(Number(trimestre))
  ) {
    return;
  }

  const referencia = doc(db, "calificaciones_taller", id);

  try {
    const documento = await getDoc(referencia);

    if (!documento.exists()) {
      throw new Error("El registro ya no existe.");
    }

    const registro = documento.data();
    const cierre = obtenerCierreTrimestreRegistro(registro, trimestre);
    const cursoNombre = String(
      registro.cursoNombre || registro.cursoId || "Curso sin identificar",
    ).trim();
    const cicloLectivo = Number(
      registro.cicloLectivo || registro.cicloLectivoDocId || 0,
    );

    if (!cierre || normalizarMayusculas(cierre.estado) !== "CERRADO") {
      await Swal.fire({
        icon: "info",
        title: "Trimestre ya abierto",
        text: `${nombreTrimestreAdmin(trimestre)} no se encuentra cerrado.`,
        confirmButtonText: "Aceptar",
      });

      await cargarRegistrosCalificacionesTaller();
      return;
    }

    const confirmacion = await Swal.fire({
      icon: "warning",
      title: `Reabrir ${nombreTrimestreAdmin(trimestre)}`,
      html: `
        <div style="text-align:left">
          <p>
            Registro: <strong>${escaparHtml(cursoNombre)}</strong> · ciclo
            <strong>${escaparHtml(cicloLectivo || "")}</strong>.
          </p>
          <p>
            Si el período correspondiente todavía está vigente, los docentes
            volverán a poder modificar las calificaciones de ese trimestre.
          </p>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: "Sí, reabrir",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      focusCancel: true,
    });

    if (!confirmacion.isConfirmed) return;

    const correo = normalizarCorreo(usuarioSoporteCalificaciones.email);
    const marcaTiempo = serverTimestamp();

    const cierreReabierto = {
      estado: "ABIERTO",
      cerradoPor: cierre.cerradoPor || "",
      cerradoEn: cierre.cerradoEn || null,
      pendientesAlCerrar: Number(cierre.pendientesAlCerrar || 0),
      reabiertoPor: correo,
      reabiertoEn: marcaTiempo,
    };

    const operacion = {
      tipo: "REABRIR_TRIMESTRE",
      trimestre,
      por: correo,
      en: marcaTiempo,
    };

    await updateDoc(
      referencia,
      new FieldPath("cierresTrimestres", String(trimestre)),
      cierreReabierto,
      "ultimaOperacion",
      operacion,
      "actualizadoEn",
      marcaTiempo,
      "actualizadoPor",
      correo,
    );

    await Swal.fire({
      icon: "success",
      title: "Trimestre reabierto",
      text: `${nombreTrimestreAdmin(trimestre)} de ${cursoNombre} fue reabierto correctamente.`,
      confirmButtonText: "Aceptar",
    });

    await cargarRegistrosCalificacionesTaller();
  } catch (error) {
    console.error("Error al reabrir trimestre de Taller:", error);

    await Swal.fire({
      icon: "error",
      title: "No se pudo reabrir",
      text:
        error?.code === "permission-denied"
          ? "Firebase rechazó la reapertura. Verificá los permisos de SOPORTE."
          : error?.message || "Ocurrió un error al intentar reabrir el trimestre.",
      confirmButtonText: "Aceptar",
    });
  }
}

async function eliminarRegistroCalificacionesTaller(registroId) {
  const id = String(registroId || "").trim();

  if (!usuarioSoporteCalificaciones || !id) return;

  const referencia = doc(db, "calificaciones_taller", id);

  try {
    const documento = await getDoc(referencia);

    if (!documento.exists()) {
      await Swal.fire({
        icon: "info",
        title: "No existe el registro",
        text: "El Registro de Calificaciones seleccionado ya no existe.",
        confirmButtonText: "Aceptar",
      });
      await cargarRegistrosCalificacionesTaller();
      return;
    }

    const registro = documento.data();
    const nombreCurso = String(
      registro.cursoNombre || registro.cursoId || "Curso sin identificar",
    ).trim();
    const cicloLectivo = Number(
      registro.cicloLectivo || registro.cicloLectivoDocId || 0,
    );

    const confirmacion = await Swal.fire({
      icon: "warning",
      title: "Eliminar Registro de Calificaciones",
      html: `
        <div style="text-align:left">
          <p>
            Vas a eliminar definitivamente el registro de
            <strong>${escaparHtml(nombreCurso)}</strong> · ciclo
            <strong>${escaparHtml(cicloLectivo || "")}</strong>.
          </p>
          <p>
            Se eliminarán las notas, TRIM, cierres y datos anuales contenidos
            en este documento. Esta acción <strong>no se puede deshacer</strong>.
          </p>
          <p>
            Los PDF no se almacenan en el sistema. Si necesitás conservarlos,
            generálos y descargálos antes de eliminar el registro.
          </p>
          <p>Escribí <strong>ELIMINAR</strong> para confirmar.</p>
        </div>
      `,
      input: "text",
      inputPlaceholder: "ELIMINAR",
      showCancelButton: true,
      confirmButtonText: "Eliminar definitivamente",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#8f1d14",
      reverseButtons: true,
      focusCancel: true,
      preConfirm: (valor) => {
        if (String(valor || "").trim().toUpperCase() !== "ELIMINAR") {
          Swal.showValidationMessage('Escribí "ELIMINAR" para confirmar.');
          return false;
        }

        return true;
      },
    });

    if (!confirmacion.isConfirmed) return;

    await deleteDoc(referencia);

    mostrarMensaje(`Registro ${id} eliminado definitivamente.`, "ok");

    await Swal.fire({
      icon: "success",
      title: "Registro eliminado",
      text: `Se eliminó el Registro de Calificaciones de ${nombreCurso} · ${cicloLectivo}.`,
      confirmButtonText: "Aceptar",
    });

    await cargarRegistrosCalificacionesTaller();
  } catch (error) {
    console.error("Error al eliminar Registro de Calificaciones:", error);

    await Swal.fire({
      icon: "error",
      title: "No se pudo eliminar",
      text:
        error?.code === "permission-denied"
          ? "Firebase rechazó la eliminación. Verificá que la cuenta tenga rol SOPORTE."
          : error?.message || "Ocurrió un error al eliminar el registro.",
      confirmButtonText: "Aceptar",
    });
  }
}

if (formInicializar) {
  formInicializar.addEventListener("submit", inicializarRegistroCalificaciones);
}

if (btnVerRegistrosCalificaciones) {
  btnVerRegistrosCalificaciones.addEventListener(
    "click",
    cargarRegistrosCalificacionesTaller,
  );
}

onAuthStateChanged(auth, async (usuario) => {
  if (!usuario) return;

  usuarioSoporteCalificaciones = usuario;

  if (cicloCalificaciones && !cicloCalificaciones.value) {
    try {
      cicloCalificaciones.value = String(await obtenerCicloVigente(db));
    } catch (error) {
      mostrarMensaje(error.message, "error");
      return;
    }
  }

  await cargarCursosCalificaciones();
});
