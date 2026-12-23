import { TIPO_CLASSROOM, esAulaClassroom, enlaceAulaClassroom, detalleAulaClassroom, consultarAulasClassroom } from "./classroom-documentacion.mjs?v=1";
import {
  getApps,
  getApp,
  initializeApp,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js";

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

const cuerpoTablaDocumentacionAdmin = document.getElementById(
  "cuerpoTablaDocumentacionAdmin",
);
const encabezadoTituloDocumentacionAdmin = document.getElementById(
  "encabezadoTituloDocumentacionAdmin",
);

const mensajeDocumentacionAdmin = document.getElementById(
  "mensajeDocumentacionAdmin",
);
const btnCargarDocumentacionAdmin = document.getElementById(
  "btnCargarDocumentacionAdmin",
);
const filtroCursoDocumentacion = document.getElementById(
  "filtroCursoDocumentacion",
);

const filtroTipoDocumentacion = document.getElementById(
  "filtroTipoDocumentacion",
);

const filtroEspacioDocumentacion = document.getElementById(
  "filtroEspacioDocumentacion",
);

let documentosAdministracion = [];

function mostrarMensajeDocumentacionAdmin(texto, tipo = "") {
  if (!mensajeDocumentacionAdmin) return;

  mensajeDocumentacionAdmin.textContent = texto;
  mensajeDocumentacionAdmin.className = `mensaje-formulario ${tipo}`.trim();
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

function escaparHtml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function obtenerEtiquetaTipoDocumento(tipoDocumento) {
  const etiquetas = {
    PLAN_ANUAL: "Plan Anual",
    PROGRAMA_EXAMEN: "Programa de Examen",
    MATERIAL_ESTUDIO: "Material de Estudio",
    INFORME_PEDAGOGICO: "Informe Pedagógico",
    AULA_CLASSROOM: "Aula virtual de Classroom",
  };

  return etiquetas[tipoDocumento] || "Sin tipo";
}

function actualizarEncabezadoTituloDocumentacionAdmin() {
  if (!encabezadoTituloDocumentacionAdmin) return;

  const tipo = String(filtroTipoDocumentacion?.value || "")
    .trim()
    .toUpperCase();

  encabezadoTituloDocumentacionAdmin.textContent =
    tipo === "PLAN_ANUAL" || tipo === "PROGRAMA_EXAMEN" || tipo === TIPO_CLASSROOM
      ? "Ciclo Lectivo"
      : tipo === "MATERIAL_ESTUDIO"
        ? "Título / Tema"
        : "Ciclo Lectivo / Título / Tema";
}

function obtenerCicloOTituloDocumentacionAdmin(documento) {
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

  const coincidencia = fecha.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/,
  );

  if (!coincidencia) {
    return fecha.replace(" ", " · ");
  }

  const [, anio, mes, dia, hora, minuto, segundo] = coincidencia;
  const fechaFormateada = `${dia}-${mes}-${anio}`;

  if (!hora || !minuto) {
    return fechaFormateada;
  }

  const horaFormateada = segundo
    ? `${hora}:${minuto}:${segundo}`
    : `${hora}:${minuto}`;

  return `${fechaFormateada} · ${horaFormateada}`;
}

function cargarOpcionesFiltroCurso(documentos) {
  if (!filtroCursoDocumentacion) return;

  const cursoSeleccionado = filtroCursoDocumentacion.value;

  const cursos = [
    ...new Set(
      documentos
        .map((documento) => String(documento.curso || "").trim())
        .filter(Boolean),
    ),
  ].sort((a, b) => {
    const anioA = Number(a.match(/\d+/)?.[0] || 999);
    const anioB = Number(b.match(/\d+/)?.[0] || 999);

    return anioA - anioB;
  });

  filtroCursoDocumentacion.innerHTML =
    '<option value="">Todos los cursos</option>';

  cursos.forEach((curso) => {
    const opcion = document.createElement("option");

    opcion.value = curso;
    opcion.textContent = curso;

    filtroCursoDocumentacion.appendChild(opcion);
  });

  filtroCursoDocumentacion.value = cursos.includes(cursoSeleccionado)
    ? cursoSeleccionado
    : "";
}

function aplicarFiltrosDocumentacion() {
  const cursoSeleccionado = String(
    filtroCursoDocumentacion?.value || "",
  ).trim();

  const tipoSeleccionado = String(filtroTipoDocumentacion?.value || "").trim();

  const textoEspacio = String(filtroEspacioDocumentacion?.value || "")
    .trim()
    .toLowerCase();

  const documentosFiltrados = documentosAdministracion.filter((documento) => {
    const coincideCurso =
      !cursoSeleccionado ||
      String(documento.curso || "").trim() === cursoSeleccionado;

    const coincideTipo =
      !tipoSeleccionado ||
      String(documento.tipoDocumento || "").trim() === tipoSeleccionado;

    const coincideEspacio =
      !textoEspacio ||
      String(documento.espacioCurricular || "")
        .toLowerCase()
        .includes(textoEspacio);

    return coincideCurso && coincideTipo && coincideEspacio;
  });

  mostrarDocumentosEnTabla(documentosFiltrados);
}

function mostrarDocumentosEnTabla(documentos) {
  if (!cuerpoTablaDocumentacionAdmin) return;
  actualizarEncabezadoTituloDocumentacionAdmin();
  const documentosOrdenados = [...documentos].sort((a, b) => {
    const obtenerAnio = (documento) => {
      const anioGuardado = Number(documento.cursoAnio || 0);

      if (anioGuardado > 0) {
        return anioGuardado;
      }

      const coincidencia = String(documento.curso || "").match(/\d+/);

      return coincidencia ? Number(coincidencia[0]) : 999;
    };

    const anioA = obtenerAnio(a);
    const anioB = obtenerAnio(b);

    if (anioA !== anioB) {
      return anioA - anioB;
    }

    const tipoA = obtenerEtiquetaTipoDocumento(a.tipoDocumento);
    const tipoB = obtenerEtiquetaTipoDocumento(b.tipoDocumento);

    const comparacionTipo = tipoA.localeCompare(tipoB, "es");

    if (comparacionTipo !== 0) {
      return comparacionTipo;
    }

    return String(a.espacioCurricular || "").localeCompare(
      String(b.espacioCurricular || ""),
      "es",
    );
  });
  if (!Array.isArray(documentos) || !documentos.length) {
    cuerpoTablaDocumentacionAdmin.innerHTML = `
      <tr>
        <td colspan="5" class="tabla-vacia">
          No hay documentación académica cargada.
        </td>
      </tr>
    `;

    return;
  }

  cuerpoTablaDocumentacionAdmin.innerHTML = documentosOrdenados
    .map((documento) => {
      const idDocumento = escaparHtml(documento.id);
      const driveUrl = escaparHtml(documento.driveUrl || "");
      const cicloOTitulo = obtenerCicloOTituloDocumentacionAdmin(documento);
      const origenDocumento = escaparHtml(
        documento.origen || "DOCUMENTACION_ACADEMICA",
      );
      const estadoInforme = String(documento.estadoInforme || "")
        .trim()
        .toUpperCase();
      const esInformePedagogico =
        String(documento.tipoDocumento || "").trim() === "INFORME_PEDAGOGICO";

      const etiquetaTipo = obtenerEtiquetaTipoDocumento(
        documento.tipoDocumento,
      );

      const tipoVisible = esInformePedagogico
        ? `${escaparHtml(etiquetaTipo)}<br><small>${
            estadoInforme === "ARCHIVADO_BAJA_ALUMNO" ? "ARCHIVADO" : "ACTIVO"
          }</small>`
        : escaparHtml(etiquetaTipo);

      return `
        <tr>
          <td>${tipoVisible}</td>
          <td>${escaparHtml(documento.espacioCurricular)}${esAulaClassroom(documento) ? detalleAulaClassroom(documento) : ""}</td>
          <td>${escaparHtml(cicloOTitulo)}</td>
          <td>${escaparHtml(formatearFechaCarga(documento.fechaCarga))}</td>
          <td>
            <div class="acciones-documentacion-admin">
              ${
                esAulaClassroom(documento) ? enlaceAulaClassroom(documento) :
                String(documento.origen || "DOCUMENTACION_ACADEMICA")
                  .trim()
                  .toUpperCase() === "DOCUMENTACION_ACADEMICA"
                  ? `
                    <button
                      class="btn-documento-admin btn-ver-documento-admin"
                      type="button"
                      data-id-documento="${idDocumento}"
                    >
                      <i class="fa-solid fa-eye"></i>
                      Ver
                    </button>
                  `
                  : `
                    <a
                      class="btn-documento-admin btn-ver-documento-admin"
                      href="${driveUrl}"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <i class="fa-solid fa-eye"></i>
                      Ver
                    </a>
                  `
              }

              <button
                class="btn-documento-admin btn-eliminar-documento-admin"
                type="button"
                data-id-documento="${idDocumento}"
                data-origen-documento="${origenDocumento}"
                data-estado-informe="${escaparHtml(estadoInforme)}"
              >
                <i class="fa-solid fa-trash-can"></i>
                Eliminar
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function cargarDocumentosAdministracion() {
  if (!cuerpoTablaDocumentacionAdmin) return;

  const usuario = auth.currentUser;

  if (!usuario) {
    mostrarMensajeDocumentacionAdmin(
      "No se detectó una sesión activa. Volvé a iniciar sesión.",
      "error",
    );
    return;
  }

  cuerpoTablaDocumentacionAdmin.innerHTML = `
    <tr>
      <td colspan="6" class="tabla-vacia">
        Cargando documentación académica...
      </td>
    </tr>
  `;

  try {
    const idToken = await usuario.getIdToken(true);

    const resultado = await enviarAlBackend({
      accion: "obtener_documentos_soporte",
      idToken,
    });

    if (!resultado.ok) {
      throw new Error(
        resultado.mensaje || "No se pudo cargar la documentación académica.",
      );
    }

    documentosAdministracion = resultado.documentos || [];
    documentosAdministracion.push(...await consultarAulasClassroom(enviarAlBackend, "soporte", idToken, document.getElementById("mensajeAulasClassroom")));

    cargarOpcionesFiltroCurso(documentosAdministracion);

    aplicarFiltrosDocumentacion();

    mostrarMensajeDocumentacionAdmin("");
  } catch (error) {
    console.error("Error al cargar documentación académica:", error);

    cuerpoTablaDocumentacionAdmin.innerHTML = `
      <tr>
        <td colspan="6" class="tabla-vacia">
          No se pudo cargar la documentación académica.
        </td>
      </tr>
    `;

    mostrarMensajeDocumentacionAdmin(
      error.message || "No se pudo cargar la documentación académica.",
      "error",
    );
  }
}

async function eliminarAulaClassroom(documento) {
  const usuario = auth.currentUser;
  if (!usuario) throw new Error("Volvé a iniciar sesión.");
  const confirmacion = await Swal.fire({
    title: "¿Eliminar enlace de Classroom?",
    text: "Confirmá que el docente " + (documento.docenteNombre || documento.docenteCorreo || "responsable") +
      " solicitó eliminar el enlace de " + documento.espacioCurricular + " · " + documento.curso +
      (documento.grupo ? " · " + documento.grupo : "") + ". No se eliminará el aula de Google Classroom.",
    icon: "warning", showCancelButton: true, confirmButtonText: "Eliminar a pedido del docente",
    cancelButtonText: "Cancelar", confirmButtonColor: "#c0392b"
  });
  if (!confirmacion.isConfirmed) return;
  const resultado = await enviarAlBackend({
    accion: "eliminar_aula_classroom_soporte", idToken: await usuario.getIdToken(true),
    idDocumento: documento.id, revision: documento.revision
  });
  if (!resultado.ok) throw new Error(resultado.mensaje || "No se pudo eliminar el enlace.");
  await Swal.fire({ title: "Enlace eliminado", text: "El aula ya no se muestra en el portal para ese destinatario.", icon: "success" });
  await cargarDocumentosAdministracion();
}

async function eliminarDocumentoAcademico(documento) {
  if (esAulaClassroom(documento)) {
    await eliminarAulaClassroom(documento);
    return;
  }

  const usuario = auth.currentUser;

  if (!usuario) {
    throw new Error("No se detectó una sesión activa. Volvé a iniciar sesión.");
  }

  const idDocumento = String(documento?.id || "").trim();
  const origenDocumento = String(documento?.origen || "DOCUMENTACION_ACADEMICA")
    .trim()
    .toUpperCase();

  const esInformePedagogico = origenDocumento === "INFORME_PEDAGOGICO";

  const estadoInforme = String(documento?.estadoInforme || "")
    .trim()
    .toUpperCase();

  const esArchivado = estadoInforme === "ARCHIVADO_BAJA_ALUMNO";

  const detalle = esInformePedagogico
    ? String(documento?.espacioCurricular || "Informe Pedagógico").trim()
    : String(documento?.espacioCurricular || "Documento académico").trim();

  const confirmacion = await Swal.fire({
    title: esInformePedagogico
      ? "¿Eliminar Informe Pedagógico?"
      : "¿Eliminar documento?",
    html: esInformePedagogico
      ? `
        <p>
          Se eliminará definitivamente el Informe Pedagógico de
          <strong>${escaparHtml(detalle)}</strong>.
        </p>
        ${
          esArchivado
            ? `<p><strong>Este informe está ARCHIVADO como antecedente institucional.</strong></p>`
            : ""
        }
        <p>El archivo de Google Drive será enviado a la papelera.</p>
        <p>También se eliminará su registro de Firestore.</p>
        <p><strong>Esta acción no se puede deshacer desde el portal.</strong></p>
      `
      : `
        <p>El PDF será enviado a la papelera de Drive.</p>
        <p>También se eliminará su registro de Firestore.</p>
        <p><strong>Esta acción no se puede deshacer desde el portal.</strong></p>
      `,
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText: "Cancelar",
    confirmButtonColor: "#c0392b",
  });

  if (!confirmacion.isConfirmed) {
    return;
  }

  const idToken = await usuario.getIdToken(true);

  const accion = esInformePedagogico
    ? "eliminar_informe_pedagogico_admin"
    : "eliminar_documento_admin";

  const resultado = await enviarAlBackend({
    accion,
    idToken,
    idDocumento,
  });

  if (!resultado.ok) {
    throw new Error(
      resultado.mensaje ||
        (esInformePedagogico
          ? "No se pudo eliminar el Informe Pedagógico."
          : "No se pudo eliminar el documento."),
    );
  }

  await Swal.fire({
    title: esInformePedagogico
      ? "Informe Pedagógico eliminado"
      : "Documento eliminado",
    text:
      resultado.mensaje ||
      (esInformePedagogico
        ? "El Informe Pedagógico fue eliminado correctamente."
        : "El documento fue eliminado correctamente."),
    icon: "success",
    confirmButtonText: "Aceptar",
  });

  await cargarDocumentosAdministracion();
}

if (filtroCursoDocumentacion) {
  filtroCursoDocumentacion.addEventListener(
    "change",
    aplicarFiltrosDocumentacion,
  );
}

if (filtroTipoDocumentacion) {
  filtroTipoDocumentacion.addEventListener(
    "change",
    aplicarFiltrosDocumentacion,
  );
}

if (filtroEspacioDocumentacion) {
  filtroEspacioDocumentacion.addEventListener(
    "input",
    aplicarFiltrosDocumentacion,
  );
}

async function abrirDocumentoPrivadoSoporte(idDocumento, boton = null) {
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
      accion: "obtener_archivo_documento_soporte",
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

if (cuerpoTablaDocumentacionAdmin) {
  cuerpoTablaDocumentacionAdmin.addEventListener("click", async (event) => {
    const botonVer = event.target.closest("button.btn-ver-documento-admin");

    if (botonVer) {
      const idDocumento = String(botonVer.dataset.idDocumento || "").trim();

      if (idDocumento) {
        try {
          await abrirDocumentoPrivadoSoporte(idDocumento, botonVer);
        } catch (error) {
          console.error("Error al abrir documento privado:", error);
          mostrarMensajeDocumentacionAdmin(
            error.message || "No se pudo abrir el documento.",
            "error",
          );
        }
      }
      return;
    }

    const botonEliminar = event.target.closest(".btn-eliminar-documento-admin");

    if (!botonEliminar) return;

    const idDocumento = String(botonEliminar.dataset.idDocumento || "").trim();
    const origenDocumento = String(
      botonEliminar.dataset.origenDocumento || "DOCUMENTACION_ACADEMICA",
    )
      .trim()
      .toUpperCase();

    if (!idDocumento) {
      mostrarMensajeDocumentacionAdmin(
        "No se pudo identificar el documento a eliminar.",
        "error",
      );
      return;
    }

    botonEliminar.disabled = true;

    try {
      const documento = documentosAdministracion.find((item) => {
        return (
          String(item.id || "").trim() === idDocumento &&
          String(item.origen || "DOCUMENTACION_ACADEMICA")
            .trim()
            .toUpperCase() === origenDocumento
        );
      });

      if (!documento) {
        throw new Error(
          "No se encontró el documento seleccionado en el listado actual.",
        );
      }

      await eliminarDocumentoAcademico(documento);
    } catch (error) {
      console.error("Error al eliminar documentación académica:", error);

      mostrarMensajeDocumentacionAdmin(
        error.message || "No se pudo eliminar el documento.",
        "error",
      );
    } finally {
      botonEliminar.disabled = false;
    }
  });
}

if (btnCargarDocumentacionAdmin) {
  btnCargarDocumentacionAdmin.addEventListener("click", async () => {
    btnCargarDocumentacionAdmin.disabled = true;

    const textoOriginal = btnCargarDocumentacionAdmin.innerHTML;

    btnCargarDocumentacionAdmin.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin"></i>
      Cargando...
    `;

    try {
      await cargarDocumentosAdministracion();
    } finally {
      btnCargarDocumentacionAdmin.disabled = false;
      btnCargarDocumentacionAdmin.innerHTML = textoOriginal;
    }
  });
}

onAuthStateChanged(auth, () => {
  mostrarMensajeDocumentacionAdmin("");
});
