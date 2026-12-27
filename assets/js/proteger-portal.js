import { gestorSesionPortal, permiteSesionPersonal, identidadSesion, CLAVE_PERSONAL, esErrorConexion } from "./sesion-portal.mjs?v=1";
import { obtenerCicloVigente } from "./ciclo-lectivo.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";

import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  getToken,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app-check.js";

import {
  getAuth,
  onAuthStateChanged,
  signOut,
  setPersistence,
  browserSessionPersistence,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  query,
  where,
  setDoc,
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

const app = initializeApp(firebaseConfig);

const appCheck = initializeAppCheck(app, {
  provider: new ReCaptchaEnterpriseProvider(
    "6Ld7BmwtAAAAADhZkCRmdmMaJtodHEzLsr4Ep2O8",
  ),
  isTokenAutoRefreshEnabled: true,
});

/*
 * Los módulos que consumen backends propios (Apps Script) necesitan enviar
 * también un token de App Check. Se expone una única función para reutilizar
 * la misma instancia ya inicializada y evitar inicializaciones duplicadas.
 */
window.obtenerTokenAppCheckPortal = async function () {
  const resultado = await getToken(appCheck, false);

  const token = String(resultado?.token || "").trim();

  if (!token) {
    throw new Error(
      "No se pudo verificar la seguridad de la aplicación. Recargá la página e intentá nuevamente.",
    );
  }

  return token;
};

const auth = getAuth(app);
const db = getFirestore(app);
window.portalDb = db;

const CLAVE_ROL_ACTIVO = "rolActivoPortal";

const ROLES_VALIDOS = new Set([
  "ALUMNO",
  "DOCENTE",
  "DOCENTE_APOYO",
  "SOPORTE",
  "PRECEPTORIA",
  "SECRETARIA",
  "ASISTENTE_ADMINISTRATIVO",
  "DIRECCION",
]);


function normalizarRol(rol) {
  return String(rol || "")
    .trim()
    .toUpperCase();
}

function obtenerRolesPerfil(perfil) {
  const rolPrincipal = normalizarRol(perfil.rol);

  const rolesAdicionales = Array.isArray(perfil.roles)
    ? perfil.roles.map(normalizarRol)
    : [];

  return Array.from(new Set([rolPrincipal, ...rolesAdicionales])).filter(
    (rol) => ROLES_VALIDOS.has(rol),
  );
}

async function tienePreceptoriaTemporal(correo) {
  try {
    const vinculo = await getDocFromServer(doc(db, "accesos_preceptoria_temporales", correo));
    if (!vinculo.exists() || !vinculo.data().reemplazoId) return { vigente: false, verificada: true };
    const reemplazo = await getDocFromServer(doc(db, "reemplazos_docentes", vinculo.data().reemplazoId));
    if (!reemplazo.exists()) return { vigente: false, verificada: true };
    const r = reemplazo.data();
    const hoy = fechaActualLocalIso();
    return { vigente: r.tipoHorario === "PRECEPTORIA" && r.estado === "ACTIVO"
      && normalizarCorreo(r.reemplazanteCorreo) === correo
      && r.fechaDesde <= hoy && hoy <= r.fechaHasta, verificada: true };
  } catch (error) {
    console.warn("No se pudo validar Preceptoría temporal:", error.code || error);
    return { vigente: false, verificada: false };
  }
}

function obtenerRolActivoSesion() {
  try {
    return normalizarRol(sessionStorage.getItem(CLAVE_ROL_ACTIVO));
  } catch (error) {
    console.warn("No se pudo consultar el rol activo de la sesión:", error);

    return "";
  }
}

function guardarRolActivoSesion(rol) {
  try {
    sessionStorage.setItem(CLAVE_ROL_ACTIVO, normalizarRol(rol));
  } catch (error) {
    console.warn("No se pudo guardar el rol activo de la sesión:", error);
  }
}

function eliminarRolActivoSesion() {
  try {
    sessionStorage.removeItem(CLAVE_ROL_ACTIVO);
  } catch (error) {
    console.warn("No se pudo eliminar el rol activo de la sesión:", error);
  }
}

const EVENTOS_ACTIVIDAD = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click"];
let temporizadorInactividad = null;
let controlInactividadActivo = false;
let ultimaActualizacionActividad = 0;
let usuarioControl = null;
let autorizacionActual = null;
let validando = false;
let cerrandoSesion = false;
let revisionPendiente = false;
const VENTANA_REVALIDACION_ORDINARIA = 5 * 60 * 1000;
let instantePerdidaFoco = null;
let ultimaVerificacionServidor = null;
let ultimaFechaVerificada = "";
let generacionConexion = 0;
let usarConsultaAsignacionesSeparada = false;

const pantallaSesion = document.getElementById("estadoSesionPortal");
const mensajeSesion = document.getElementById("mensajeEstadoSesionPortal");
const detalleSesion = document.getElementById("detalleEstadoSesionPortal");
const reintentarSesion = document.getElementById("btnReintentarSesionPortal");
const elementosBloqueados = new Map();

function bloquearVista(mensaje = "Verificando acceso institucional…", detalle = "Aguardá un momento.", reintentar = false) {
  document.body.dataset.sesionBloqueada = "true";
  if (pantallaSesion) pantallaSesion.hidden = false;
  if (mensajeSesion) mensajeSesion.textContent = mensaje;
  if (detalleSesion) detalleSesion.textContent = detalle;
  if (reintentarSesion) reintentarSesion.hidden = !reintentar;
  const accesoSiraOffline = document.getElementById("accesoSiraOffline");
  if (accesoSiraOffline) accesoSiraOffline.hidden = !reintentar;
  for (const elemento of document.body.children) {
    if (elemento === pantallaSesion || ["SCRIPT", "STYLE"].includes(elemento.tagName)) continue;
    if (!elementosBloqueados.has(elemento)) elementosBloqueados.set(elemento, elemento.inert);
    elemento.inert = true;
  }
}

function desbloquearVista() {
  for (const [elemento, inertAnterior] of elementosBloqueados) elemento.inert = inertAnterior;
  elementosBloqueados.clear();
  delete document.body.dataset.sesionBloqueada;
  if (pantallaSesion) pantallaSesion.hidden = true;
}

function detenerInactividad() {
  controlInactividadActivo = false;
  clearTimeout(temporizadorInactividad);
  temporizadorInactividad = null;
  EVENTOS_ACTIVIDAD.forEach((evento) => window.removeEventListener(evento, registrarActividadUsuario));
}

function volverAlLogin(mensaje = "") {
  cerrandoSesion = true;
  detenerInactividad();
  bloquearVista("Finalizando sesión…", "Aguardá un momento.");
  delete window.portalUsuario;
  eliminarRolActivoSesion();
  const url = new URL("../login.html", window.location.href);
  if (mensaje) url.searchParams.set("mensaje", mensaje);
  window.location.replace(url.toString());
}

async function cerrarSesionPortal(mensaje = "") {
  if (cerrandoSesion) return;
  cerrandoSesion = true;
  detenerInactividad();
  bloquearVista("Finalizando sesión…", "Aguardá un momento.");
  gestorSesionPortal.cerrar(usuarioControl || auth.currentUser);
  try { await window.siraLimpiarAlCerrar?.(usuarioControl || auth.currentUser); } catch {}
  delete window.portalUsuario;
  try { await signOut(auth); }
  catch (error) { console.error("Error al cerrar sesión:", error); }
  volverAlLogin(mensaje);
}

function cerrarSesionPorInactividad() {
  return cerrarSesionPortal("Tu sesión finalizó por inactividad. Ingresá nuevamente.");
}

function reiniciarTemporizadorInactividad() {
  if (!controlInactividadActivo || cerrandoSesion) return;
  clearTimeout(temporizadorInactividad);
  const sesion = gestorSesionPortal.consultar(usuarioControl);
  if (sesion.estado !== "vigente") {
    cerrarSesionPorInactividad();
    return;
  }
  // La fecha real se vuelve a comprobar antes de cada actividad y al retomar.
  temporizadorInactividad = setTimeout(reiniciarTemporizadorInactividad, sesion.restante);
}

function registrarActividadUsuario(evento) {
  if (!controlInactividadActivo || document.visibilityState === "hidden" ||
      document.body.hasAttribute("data-sesion-bloqueada") || evento?.isTrusted !== true) return;
  const actual = gestorSesionPortal.consultar(usuarioControl);
  if (actual.estado !== "vigente") { cerrarSesionPorInactividad(); return; }
  const ahora = Date.now();
  if (ahora - ultimaActualizacionActividad < 1000) return;
  ultimaActualizacionActividad = ahora;
  if (gestorSesionPortal.actividad(usuarioControl).estado !== "vigente") {
    cerrarSesionPorInactividad();
    return;
  }
  reiniciarTemporizadorInactividad();
}

function iniciarControlInactividad() {
  if (controlInactividadActivo) return;
  controlInactividadActivo = true;
  EVENTOS_ACTIVIDAD.forEach((evento) => window.addEventListener(evento, registrarActividadUsuario, { passive: true }));
  reiniciarTemporizadorInactividad();
}

function normalizarCorreo(correo) {
  return String(correo || "")
    .trim()
    .toLowerCase();
}

function fechaActualLocalIso() {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

function reemplazoDocenteVigente(reemplazo, fechaActual) {
  const estado = normalizarValorComparacion(reemplazo?.estado);
  const fechaDesde = String(reemplazo?.fechaDesde || "").trim();
  const fechaHasta = String(reemplazo?.fechaHasta || "").trim();

  return (
    estado === "ACTIVO" &&
    fechaDesde &&
    fechaHasta &&
    fechaActual >= fechaDesde &&
    fechaActual <= fechaHasta
  );
}

function firmaVinculo(id, datos) {
  // Solo en memoria, para detectar cambios de autorización entre reanudaciones.
  const campos = ["estado", "cicloLectivo", "docenteCorreo", "titularCorreo", "reemplazanteCorreo",
    "cursoId", "cursoAnio", "cursoDivision", "cursoIds", "espacioId", "grupoTaller",
    "tipoHorario", "asignacionTitularId", "horarioId", "fechaDesde", "fechaHasta",
    "estudianteCorreo", "estudianteId", "alumnoCorreo", "alumnoId"];
  return [id, ...campos.map((campo) => Array.isArray(datos[campo]) ?
    [...datos[campo]].sort() : (datos[campo] ?? null))];
}

async function obtenerVinculosDocenteReemplazante(correo, verificarCicloServidor = false) {
  let cicloInstitucional;
  if (verificarCicloServidor) {
    const ciclo = await getDocFromServer(doc(db, "configuracion_institucional", "ciclo_lectivo"));
    cicloInstitucional = ciclo.data()?.cicloVigente;
    if (!ciclo.exists() || !Number.isInteger(cicloInstitucional)) {
      throw new Error("No se pudo verificar el ciclo lectivo vigente.");
    }
  } else cicloInstitucional = await obtenerCicloVigente(db);

  const asignacionesPorId = new Map();

  const restricciones = [
    where("cicloLectivo", "==", cicloInstitucional),
    where("docenteCorreo", "==", correo),
  ];
  const agregarAsignaciones = (resultado) => resultado.forEach((documento) =>
    asignacionesPorId.set(documento.id, documento.data()));
  // La regla de asignaciones admite exactamente ACTIVA y ACTIVO.
  // Conservar el método anterior si el entorno no admite la consulta combinada.
  if (!usarConsultaAsignacionesSeparada) {
    try {
      agregarAsignaciones(await getDocsFromServer(query(
        collection(db, "asignaciones_docentes"), ...restricciones,
        where("estado", "in", ["ACTIVA", "ACTIVO"]),
      )));
    } catch (error) {
      if (!["failed-precondition", "invalid-argument", "permission-denied"].includes(error?.code)) throw error;
      usarConsultaAsignacionesSeparada = true;
    }
  }
  if (usarConsultaAsignacionesSeparada) {
    for (const estado of ["ACTIVA", "ACTIVO"]) {
      agregarAsignaciones(await getDocsFromServer(query(
        collection(db, "asignaciones_docentes"), ...restricciones,
        where("estado", "==", estado),
      )));
    }
  }

  const resultadoReemplazos = await getDocsFromServer(
    query(
      collection(db, "reemplazos_docentes"),
      where("reemplazanteCorreo", "==", correo),
    ),
  );

  const fechaActual = fechaActualLocalIso();
  const reemplazosVigentes = [];

  resultadoReemplazos.forEach((documento) => {
    if (reemplazoDocenteVigente(documento.data(), fechaActual)) {
      reemplazosVigentes.push(firmaVinculo(documento.id, documento.data()));
    }
  });

  return {
    tieneAsignacionDirecta: asignacionesPorId.size > 0,
    tieneReemplazoVigente: reemplazosVigentes.length > 0,
    firma: [
      cicloInstitucional,
      [...asignacionesPorId].map(([id, datos]) => firmaVinculo(id, datos)).sort((a, b) => a[0].localeCompare(b[0])),
      reemplazosVigentes.sort((a, b) => a[0].localeCompare(b[0])),
    ],
  };
}

function instalarVistaDocenteLimitada() {
  document.body.dataset.docenteAccesoLimitado = "true";

  if (!document.getElementById("estilosAccesoDocenteLimitado")) {
    const estilos = document.createElement("style");

    estilos.id = "estilosAccesoDocenteLimitado";
    estilos.textContent = `
      body[data-docente-acceso-limitado="true"]
        [data-panel-docente-principal]
        .grid-docente-principal
        > :not([data-acceso-docente-limitado]) {
        display: none !important;
      }

      body[data-docente-acceso-limitado="true"]
        main#inicio
        > section:not([data-panel-docente-principal]):not([data-acceso-docente-limitado]) {
        display: none !important;
      }
    `;

    document.head.appendChild(estilos);
  }

  const hashesPermitidos = new Set([
    "",
    "#inicio",
    "#enlaces-institucionales-docente",
  ]);

  const controlarHashLimitado = () => {
    const hashActual = String(window.location.hash || "").trim();

    if (!hashesPermitidos.has(hashActual)) {
      window.location.replace("#inicio");
    }
  };

  controlarHashLimitado();
  window.addEventListener("hashchange", controlarHashLimitado);
}

async function registrarUltimoIngreso(user, perfil, correo, rolUsuario) {
  const marcaSesion = String(user.metadata?.lastSignInTime || "").trim();
  const claveRegistro = `portal_ultimo_ingreso_${user.uid}`;

  try {
    const sesionYaRegistrada =
      marcaSesion && localStorage.getItem(claveRegistro) === marcaSesion;

    if (sesionYaRegistrada) {
      return;
    }
  } catch (error) {
    console.warn(
      "No se pudo comprobar el registro local del último ingreso:",
      error,
    );
  }

  try {
    const referenciaAcceso = doc(db, "accesos_recientes", user.uid);

    await setDoc(
      referenciaAcceso,
      {
        uid: user.uid,
        nombreCompleto: perfil.nombreCompleto || user.displayName || correo,
        correo,
        rol: rolUsuario,
        ultimoIngreso: serverTimestamp(),
      },
      {
        merge: true,
      },
    );

    if (marcaSesion) {
      try {
        localStorage.setItem(claveRegistro, marcaSesion);
      } catch (error) {
        console.warn(
          "No se pudo guardar localmente la sesión registrada:",
          error,
        );
      }
    }

    console.log("Último ingreso registrado:", correo);
  } catch (error) {
    /*
     * El registro de actividad es complementario.
     * Si falla, el usuario igualmente puede utilizar el portal.
     */
    console.warn("No se pudo registrar el último ingreso:", error);
  }
}

function obtenerRolesPermitidos() {
  const rolUnico = String(document.body.dataset.rolPermitido || "")
    .trim()
    .toUpperCase();

  const rolesMultiples = String(document.body.dataset.rolesPermitidos || "")
    .split(",")
    .map((rol) => rol.trim().toUpperCase())
    .filter(Boolean);

  if (rolesMultiples.length) {
    return rolesMultiples;
  }

  return rolUnico ? [rolUnico] : [];
}

function normalizarValorComparacion(texto) {
  return String(texto || "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function ocultarElementoPortalAlumno(selector) {
  const elemento = document.querySelector(selector);

  if (!elemento) return;

  elemento.style.display = "none";
  elemento.setAttribute("hidden", "true");
}

function ajustarVistaPortalAlumno(perfil, rolUsuario) {
  if (rolUsuario !== "ALUMNO") return;

  const situacionRevista = normalizarValorComparacion(perfil.situacionRevista);

  const tipoVinculo = normalizarValorComparacion(perfil.tipoVinculo);

  const esCursadaCompleta =
    situacionRevista === "CURSADA COMPLETA" ||
    tipoVinculo === "CURSADA COMPLETA";

  if (!esCursadaCompleta) return;

  /* Horarios */
  ocultarElementoPortalAlumno("#tarjetaHorariosAlumno");
  ocultarElementoPortalAlumno('a[href="#horarios"]');
  ocultarElementoPortalAlumno("#horarios");

  /* Mis docentes */
  ocultarElementoPortalAlumno("#tarjetaMisDocentesAlumno");
  ocultarElementoPortalAlumno('a[href="#mis-docentes-alumno"]');
  ocultarElementoPortalAlumno("#mis-docentes-alumno");

  /* Mis compañeros */
  ocultarElementoPortalAlumno("#tarjetaMisCompanerosAlumno");
  ocultarElementoPortalAlumno('a[href="#mis-companeros-alumno"]');
  ocultarElementoPortalAlumno("#mis-companeros-alumno");

  console.log("Vista del Portal Alumno ajustada para Cursada Completa.");
}

function mostrarDatosUsuario(perfil, user, correo, rolUsuario) {
  const elementoNombre = document.querySelector("[data-nombre-usuario]");
  const elementoRol = document.querySelector("[data-rol-usuario]");

  const nombreVisible = perfil.nombreCompleto || user.displayName || correo;

  const rolesLegibles = {
    ALUMNO: "Estudiante",
    DOCENTE: "Docente",
    DOCENTE_APOYO: "Docente de Apoyo",
    SOPORTE: "Soporte Institucional",
    PRECEPTORIA: "Preceptoría",
    SECRETARIA: "Secretaría",
    ASISTENTE_ADMINISTRATIVO: "Asistente Administrativo",
    DIRECCION: "Dirección",
  };

  if (elementoNombre) {
    elementoNombre.textContent = nombreVisible;
  }

  if (elementoRol) {
    elementoRol.textContent = rolesLegibles[rolUsuario] || rolUsuario;
  }
}

function cargarEstilosModalCierreSesion() {
  if (document.getElementById("estilosModalCierreSesionPortal")) {
    return;
  }

  const estilos = document.createElement("style");

  estilos.id = "estilosModalCierreSesionPortal";

  estilos.textContent = `
  /*
   * El contenedor se convierte en flex únicamente para este SweetAlert.
   * Así el ancho del popup depende del viewport real y no de las columnas
   * internas de la grilla de SweetAlert2 ni del ancho del documento.
   */
  .swal2-container.contenedor-cierre-sesion-portal {
    position: fixed !important;
    inset: 0 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 100vw !important;
    max-width: 100vw !important;
    height: 100vh !important;
    height: 100dvh !important;
    padding: 12px !important;
    overflow-x: hidden !important;
    box-sizing: border-box !important;
  }

  .swal2-container.contenedor-cierre-sesion-portal
    .swal2-popup.modal-cierre-sesion-portal {
    flex: 0 1 420px !important;
    width: min(420px, calc(100vw - 24px)) !important;
    min-width: 0 !important;
    max-width: calc(100vw - 24px) !important;
    height: auto !important;
    max-height: calc(100dvh - 24px) !important;
    margin: 0 !important;
    overflow-x: hidden !important;
    overflow-y: auto !important;
    box-sizing: border-box !important;
    border-radius: 16px !important;
  }

  .contenedor-cierre-sesion-portal
    .modal-cierre-sesion-portal .swal2-actions {
    max-width: 100% !important;
    box-sizing: border-box !important;
  }

  @media (max-width: 600px) {
    .swal2-container.contenedor-cierre-sesion-portal {
      padding: 10px !important;
    }

    .swal2-container.contenedor-cierre-sesion-portal
      .swal2-popup.modal-cierre-sesion-portal {
      flex-basis: auto !important;
      width: calc(100vw - 20px) !important;
      min-width: 0 !important;
      max-width: calc(100vw - 20px) !important;
      padding: 12px 14px 14px !important;
    }

    .modal-cierre-sesion-portal .swal2-icon {
      width: 52px !important;
      height: 52px !important;
      margin: 2px auto 7px !important;
    }

    .modal-cierre-sesion-portal .swal2-icon-content {
      font-size: 34px !important;
    }

    .modal-cierre-sesion-portal .swal2-title {
      margin: 0 !important;
      padding: 0 !important;
      font-size: 1.25rem !important;
      line-height: 1.2 !important;
    }

    .modal-cierre-sesion-portal .swal2-html-container {
      width: 100% !important;
      margin: 7px 0 0 !important;
      padding: 0 !important;
      font-size: 0.95rem !important;
      line-height: 1.3 !important;
    }

    .modal-cierre-sesion-portal .swal2-actions {
      display: flex !important;
      flex-direction: column !important;
      align-items: stretch !important;
      gap: 8px !important;
      width: 100% !important;
      margin: 10px 0 0 !important;
      padding: 0 !important;
    }

    .modal-cierre-sesion-portal .swal2-actions button {
      width: 100% !important;
      min-width: 0 !important;
      max-width: 100% !important;
      min-height: 40px !important;
      margin: 0 !important;
      padding: 7px 13px !important;
      font-size: 0.92rem !important;
      white-space: normal !important;
    }
  }
`;

  document.head.appendChild(estilos);
}

cargarEstilosModalCierreSesion();

const btnCerrarSesionPortal = document.getElementById("btnCerrarSesionPortal");

if (btnCerrarSesionPortal) {
  btnCerrarSesionPortal.addEventListener("click", async () => {
    const resultado = await Swal.fire({
      icon: "question",
      title: "¿Cerrar sesión?",
      text: document.getElementById("avisoPendientesSira")?.hidden === false ? "Hay asistencias pendientes de sincronización. Se conservarán en este dispositivo y solo tu cuenta podrá recuperarlas. No borres los datos del sitio." : "Vas a salir del Portal Institucional.",
      showCancelButton: true,
      confirmButtonText: "Sí, cerrar sesión",
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      focusCancel: true,

      customClass: {
        container: "contenedor-cierre-sesion-portal",
        popup: "modal-cierre-sesion-portal",
      },
    });

    if (!resultado.isConfirmed) return;

    await cerrarSesionPortal();
  });
}
function accesoVencido(fechaFinAcceso) {
  if (!fechaFinAcceso) {
    return false;
  }

  const fechaTexto = String(fechaFinAcceso).trim();

  if (!fechaTexto) {
    return false;
  }

  // Se interpreta como válido hasta las 23:59:59 del día indicado.
  const fechaVencimiento = new Date(`${fechaTexto}T23:59:59`);
  const ahora = new Date();

  if (Number.isNaN(fechaVencimiento.getTime())) {
    console.warn(
      "Fecha de finalización inválida en el perfil:",
      fechaFinAcceso,
    );

    return false;
  }

  return ahora > fechaVencimiento;
}

class AccesoPortalError extends Error {
  constructor(mensaje, requiereCerrar = true) {
    super(mensaje);
    this.requiereCerrar = requiereCerrar;
  }
}

async function obtenerAutorizacionServidor(user) {
  const rolesPermitidos = obtenerRolesPermitidos();
  const correo = normalizarCorreo(user.email);
  if (!correo || !rolesPermitidos.length) throw new AccesoPortalError("No se pudo validar esta cuenta.");
  const documento = await getDocFromServer(doc(db, "usuarios", correo));
  if (!documento.exists()) throw new AccesoPortalError("Tu cuenta no está autorizada.");
  const perfil = documento.data();
  const estado = normalizarRol(perfil.estado);
  if (estado !== "ACTIVO") throw new AccesoPortalError("Tu cuenta no se encuentra activa.");

  const rolesUsuario = obtenerRolesPerfil(perfil);
  let temporalVerificada = true;
  if (rolesUsuario.includes("DOCENTE") && !rolesUsuario.includes("PRECEPTORIA")) {
    const temporal = await tienePreceptoriaTemporal(correo);
    temporalVerificada = temporal.verificada;
    if (temporal.vigente) rolesUsuario.push("PRECEPTORIA");
  }
  if (!rolesUsuario.length) throw new AccesoPortalError("Tu cuenta no tiene roles válidos configurados.");
  if (rolesUsuario.some((rol) => ["ALUMNO", "DOCENTE_APOYO"].includes(rol)) && rolesUsuario.length > 1) {
    throw new AccesoPortalError("La configuración de roles de esta cuenta no es válida.");
  }
  const sesion = gestorSesionPortal.consultar(user);
  if (sesion.estado !== "vigente") throw new AccesoPortalError("Tu sesión finalizó. Ingresá nuevamente.");
  const perfilOrdinarioVerificado = permiteSesionPersonal(perfil, rolesUsuario, temporalVerificada);
  if (sesion.modo === "personal" && !perfilOrdinarioVerificado) {
    throw new AccesoPortalError("Tu cuenta requiere volver a ingresar por seguridad.");
  }

  let rolUsuario = obtenerRolActivoSesion();
  if (!rolUsuario && rolesUsuario.length === 1) {
    rolUsuario = rolesUsuario[0];
    guardarRolActivoSesion(rolUsuario);
  }
  if (!rolUsuario) throw new AccesoPortalError("Elegí el rol con el que querés ingresar.", false);
  if (!rolesUsuario.includes(rolUsuario)) throw new AccesoPortalError("El rol seleccionado no está autorizado para esta cuenta.", false);
  if (!rolesPermitidos.includes(rolUsuario)) throw new AccesoPortalError("El rol seleccionado no tiene permiso para este portal.", false);

  const tipoVinculoNormalizado = normalizarValorComparacion(perfil.tipoVinculo || perfil.situacionRevista);
  const esDocenteReemplazante = rolUsuario === "DOCENTE" && tipoVinculoNormalizado === "REEMPLAZANTE";
  let accesoDocenteLimitado = false;
  if (accesoVencido(perfil.fechaFinAcceso)) {
    if (!esDocenteReemplazante) throw new AccesoPortalError("Tu acceso al portal ha finalizado.");
    accesoDocenteLimitado = true;
  }
  // Para una sesión extendida, comparar también las asignaciones vigentes.
  // Esto no amplía lecturas ni permisos: son las mismas consultas autorizadas
  // para el docente y sus vínculos. Las sesiones tradicionales conservan el
  // control de reemplazantes ya existente.
  let firmaAsignaciones = null;
  if (!accesoDocenteLimitado && (esDocenteReemplazante || (rolUsuario === "DOCENTE" && sesion.modo === "personal"))) {
    const vinculos = await obtenerVinculosDocenteReemplazante(correo, sesion.modo === "personal");
    if (esDocenteReemplazante) accesoDocenteLimitado = !vinculos.tieneAsignacionDirecta && !vinculos.tieneReemplazoVigente;
    firmaAsignaciones = vinculos.firma;
  }
  if (rolUsuario === "DOCENTE_APOYO" && sesion.modo === "personal") {
    const resultado = await getDocsFromServer(query(collection(db, "apoyos_estudiantes"),
      where("docenteCorreo", "==", correo), where("estado", "==", "ACTIVO")));
    const links = [];
    resultado.forEach((documento) => links.push(firmaVinculo(documento.id, documento.data())));
    firmaAsignaciones = links.sort((a, b) => a[0].localeCompare(b[0]));
  }
  // Si cambia el perfil que determina qué información puede ver, no dejar en
  // pantalla los datos de la autorización anterior. No se escriben matrículas.
  const huella = JSON.stringify([
    correo, estado, [...rolesUsuario].sort(), rolUsuario, accesoDocenteLimitado,
    perfil.tipoVinculo || "", perfil.situacionRevista || "", perfil.fechaFinAcceso || "",
    perfil.cursoId || "", perfil.cursoAnio || "", perfil.cursoDivision || "",
    perfil.cicloLectivo || "", perfil.grupoTaller || "", firmaAsignaciones
  ]);
  return { perfil, correo, estado, rolesUsuario, rolUsuario, accesoDocenteLimitado, huella, modo: sesion.modo,
    permiteReusoBreve: perfilOrdinarioVerificado && !accesoDocenteLimitado };
}

function mismaIdentidad(a, b) {
  const x = identidadSesion(a), y = identidadSesion(b);
  return !!(x && y && x.uid === y.uid && x.inicio === y.inicio);
}

function tiempoDesdeVerificacion() {
  if (ultimaVerificacionServidor === null) return Infinity;
  const diferencia = Date.now() - ultimaVerificacionServidor;
  return diferencia >= 0 ? diferencia : Infinity;
}

function puedeReusarAutorizacion(sesion) {
  // Solo perfiles ordinarios ya validados, en el mismo documento e identidad.
  // No cambia la persistencia ni los límites de inactividad (15 min / 12 h).
  // No extender la ventana al regresar: cuenta desde la última lectura exitosa.
  return sesion.estado === "vigente" && !!autorizacionActual?.permiteReusoBreve &&
    sesion.modo === autorizacionActual.modo &&
    navigator.onLine !== false && document.visibilityState !== "hidden" &&
    tiempoDesdeVerificacion() < VENTANA_REVALIDACION_ORDINARIA &&
    ultimaFechaVerificada === fechaActualLocalIso() &&
    obtenerRolActivoSesion() === autorizacionActual.rolUsuario &&
    permiteSesionPersonal(autorizacionActual.perfil, autorizacionActual.rolesUsuario, true);
}

async function verificarAccesoActual(user, { reusoBreve = false, repetirSiEnCurso = false } = {}) {
  if (cerrandoSesion || !user || !mismaIdentidad(user, auth.currentUser)) return;
  const sesion = gestorSesionPortal.consultar(user);
  if (sesion.estado !== "vigente") {
    await cerrarSesionPorInactividad();
    return;
  }
  if (validando) {
    // Foco y visibilidad suelen llegar juntos. La validación en curso alcanza;
    // una reconexión o reintento explícito sí requiere una nueva lectura.
    if (repetirSiEnCurso) revisionPendiente = true;
    return;
  }
  if (reusoBreve && puedeReusarAutorizacion(sesion)) {
    desbloquearVista();
    reiniciarTemporizadorInactividad();
    return;
  }
  // Nunca reutilizar una comprobación anterior después de un error o desconexión.
  ultimaVerificacionServidor = null;
  revisionPendiente = false;
  const generacion = generacionConexion;
  validando = true;
  bloquearVista();
  try {
    if (navigator.onLine === false) {
      bloquearVista("Sin conexión a Internet", "Reconectate para verificar tu acceso. Si estabas guardando datos, esperá la confirmación; no cierres ni repitas la operación.", true);
      return;
    }

    const acceso = await obtenerAutorizacionServidor(user);
    if (cerrandoSesion || generacion !== generacionConexion || !mismaIdentidad(user, auth.currentUser)) return;
    if (gestorSesionPortal.consultar(user).estado !== "vigente") {
      await cerrarSesionPorInactividad();
      return;
    }

    if (autorizacionActual) {
      if (acceso.huella !== autorizacionActual.huella || acceso.modo !== autorizacionActual.modo) {
        await cerrarSesionPortal("Tu autorización cambió. Ingresá nuevamente para actualizar tu portal.");
        return;
      }
      // Una comprobación posterior puede perder la certeza de Preceptoría
      // temporal. Conservar la sesión temporal, pero no reutilizar esa validación.
      autorizacionActual = acceso;
    } else {
      if (acceso.modo === "temporal") await setPersistence(auth, browserSessionPersistence);
      if (cerrandoSesion || generacion !== generacionConexion || !mismaIdentidad(user, auth.currentUser)) return;
      const { perfil, correo, estado, rolesUsuario, rolUsuario, accesoDocenteLimitado } = acceso;
      if (accesoDocenteLimitado) instalarVistaDocenteLimitada();
      ajustarVistaPortalAlumno(perfil, rolUsuario);
      window.portalUsuario = {
        correo, nombreCompleto: perfil.nombreCompleto || user.displayName || correo,
        rol: rolUsuario, roles: rolesUsuario, estado,
        tipoVinculo: perfil.tipoVinculo || "", situacionRevista: perfil.situacionRevista || "", fechaFinAcceso: perfil.fechaFinAcceso || "", accesoDocenteLimitado,
      };
      autorizacionActual = acceso;
      iniciarControlInactividad();
      if (cerrandoSesion) return;
      window.dispatchEvent(new CustomEvent("portalUsuarioListo", { detail: window.portalUsuario }));
      mostrarDatosUsuario(perfil, user, correo, rolUsuario);
      // El registro complementario no debe dejar bloqueado el portal mientras
      // la conexión se restablece. Firebase confirma la escritura cuando puede.
      registrarUltimoIngreso(user, perfil, correo, rolUsuario).catch(console.warn);
    }
    ultimaVerificacionServidor = Date.now();
    ultimaFechaVerificada = fechaActualLocalIso();
    if (!cerrandoSesion && document.visibilityState !== "hidden" && navigator.onLine !== false) {
      desbloquearVista();
      if (acceso.rolUsuario === "DOCENTE" && document.getElementById("estadoSiraOffline")) {
        window.siraAutorizadoOffline = acceso.permiteReusoBreve === true;
        window.dispatchEvent(new CustomEvent("siraAutorizacionVerificada"));
      }
    }
    else if (!cerrandoSesion && navigator.onLine === false) bloquearVista("Sin conexión a Internet", "Reconectate para continuar. Si estabas guardando datos, esperá la confirmación; no cierres ni repitas la operación.", true);
    reiniciarTemporizadorInactividad();
  } catch (error) {
    if (cerrandoSesion || generacion !== generacionConexion) return;
    if (error instanceof AccesoPortalError && !error.requiereCerrar && !autorizacionActual) {
      volverAlLogin(error.message);
    } else if (esErrorConexion(error, navigator.onLine)) {
      bloquearVista("No se pudo verificar la conexión", "Reconectate y reintentá. Se conserva la pantalla abierta; esperá la confirmación de cualquier guardado pendiente.", true);
    } else {
      console.error("Error al verificar acceso:", error);
      await cerrarSesionPortal(error instanceof AccesoPortalError ? error.message : "No fue posible validar el acceso.");
    }
  } finally {
    validando = false;
    if (revisionPendiente && !cerrandoSesion && document.visibilityState !== "hidden" && navigator.onLine !== false) {
      revisionPendiente = false;
      verificarAccesoActual(usuarioControl);
    }
  }
}

bloquearVista();
if (reintentarSesion) reintentarSesion.addEventListener("click", () =>
  verificarAccesoActual(usuarioControl, { repetirSiEnCurso: true }));
document.addEventListener("visibilitychange", () => {
  if (!usuarioControl || cerrandoSesion) return;
  if (document.visibilityState === "hidden") {
    bloquearVista();
    return;
  }
  verificarAccesoActual(usuarioControl, { reusoBreve: true });
});
window.addEventListener("pagehide", () => {
  if (usuarioControl && !cerrandoSesion) bloquearVista();
});
window.addEventListener("pageshow", (evento) => {
  if (evento.persisted) verificarAccesoActual(usuarioControl);
});
// Un diálogo del SO o la herramienta de captura puede quitar el foco sin
// ocultar el portal. En perfiles ordinarios no se trata como un nuevo acceso.
window.addEventListener("blur", () => { instantePerdidaFoco = Date.now(); });
window.addEventListener("focus", () => {
  const ausencia = instantePerdidaFoco === null ? 0 : Date.now() - instantePerdidaFoco;
  instantePerdidaFoco = null;
  if (!usuarioControl || cerrandoSesion || validando || document.visibilityState === "hidden") return;
  const sesion = gestorSesionPortal.consultar(usuarioControl);
  if (autorizacionActual?.permiteReusoBreve) {
    // Los dispositivos que suspenden sin visibilitychange requieren una
    // comprobación al despertar tras una ausencia apreciable. Los cambios
    // locales de identidad/sesión y los errores invalidan incluso una pausa breve.
    if (sesion.estado !== "vigente" || sesion.modo !== autorizacionActual.modo ||
        ultimaVerificacionServidor === null || tiempoDesdeVerificacion() === Infinity ||
        ultimaFechaVerificada !== fechaActualLocalIso() || navigator.onLine === false ||
        obtenerRolActivoSesion() !== autorizacionActual.rolUsuario ||
        ausencia < 0 || ausencia >= VENTANA_REVALIDACION_ORDINARIA) {
      verificarAccesoActual(usuarioControl);
    }
  } else if (sesion.estado !== "vigente" || sesion.modo !== autorizacionActual?.modo ||
      tiempoDesdeVerificacion() === Infinity || ultimaFechaVerificada !== fechaActualLocalIso() ||
      navigator.onLine === false || obtenerRolActivoSesion() !== autorizacionActual?.rolUsuario ||
      ausencia < 0 || ausencia >= 30000) {
    // En cuentas privilegiadas la visibilidad real exige servidor siempre.
    // Para pérdida de foco sin ocultar la ventana, conservar el umbral corto.
    verificarAccesoActual(usuarioControl);
  }
});
window.addEventListener("offline", () => {
  generacionConexion++;
  ultimaVerificacionServidor = null;
  if (!cerrandoSesion) bloquearVista("Sin conexión a Internet", "Reconectate para continuar. Si estabas guardando datos, esperá la confirmación; no cierres ni repitas la operación.", true);
});
window.addEventListener("online", () =>
  verificarAccesoActual(usuarioControl, { repetirSiEnCurso: true }));
window.addEventListener("storage", (evento) => {
  if ((evento.key !== CLAVE_PERSONAL && evento.key !== null) || !usuarioControl || autorizacionActual?.modo !== "personal") return;
  reiniciarTemporizadorInactividad();
});

onAuthStateChanged(auth, async (user) => {
  if (cerrandoSesion) return;
  if (!user) {
    if (usuarioControl) gestorSesionPortal.cerrar(usuarioControl);
    volverAlLogin();
    return;
  }
  if (usuarioControl && !mismaIdentidad(usuarioControl, user)) {
    // No reutilizar el DOM de una cuenta anterior tras un cambio en otra pestaña.
    // No cerrar globalmente la nueva identidad elegida desde la otra pestaña.
    gestorSesionPortal.cerrar(usuarioControl);
    volverAlLogin("La cuenta cambió. Verificá el nuevo acceso.");
    return;
  }
  usuarioControl = user;
  await verificarAccesoActual(user);
});
