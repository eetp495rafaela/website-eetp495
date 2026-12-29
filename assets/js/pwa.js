/* Instalación y registro PWA, independientes de la autenticación institucional. */
(() => {
  "use strict";
  const script = document.currentScript;
  if (!script || !window.isSecureContext) return;
  const workerUrl = new URL("../../sw.js", script.src);
  if (workerUrl.origin !== window.location.origin) return;

  const displayMode = window.matchMedia("(display-mode: standalone)");
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/i.test(ua) ||
    (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const safariMac = !ios && /Macintosh/i.test(ua) && /Safari\//i.test(ua) &&
    !/Chrome|Chromium|CriOS|Edg|OPR|Firefox/i.test(ua);
  const appleHelp = ios
    ? "En iPhone o iPad, abrí este sitio en Safari, tocá Compartir y elegí Agregar a pantalla de inicio. Si aparece la opción, activá Abrir como app web y confirmá."
    : safariMac
      ? "En Safari para Mac, abrí Archivo y elegí Agregar al Dock, si tu versión de macOS lo permite."
      : "";
  const entries = [...document.querySelectorAll("[data-pwa-install]")].map((element) => ({
    element,
    button: element.querySelector("[data-pwa-install-button]"),
    help: element.querySelector("[data-pwa-install-help]")
  })).filter(({ button, help }) => button && help);

  let pendingPrompt = null;
  let installed = false;
  let inProgress = false;

  function standalone() {
    return installed || displayMode.matches || navigator.standalone === true;
  }

  function hideHelp(entry) {
    entry.help.hidden = true;
    entry.help.textContent = "";
    entry.button.setAttribute("aria-expanded", "false");
  }

  function refresh() {
    const available = !standalone() && Boolean(pendingPrompt || appleHelp);
    for (const entry of entries) {
      entry.element.hidden = !available;
      entry.button.disabled = inProgress;
      if (!available) hideHelp(entry);
    }
  }

  if (entries.length) {
    window.addEventListener("beforeinstallprompt", (event) => {
      // Conservar la interfaz nativa del navegador en páginas sin botón.
      if (standalone()) return;
      event.preventDefault();
      pendingPrompt = event;
      refresh();
    });

    for (const entry of entries) {
      entry.button.addEventListener("click", async () => {
        if (standalone() || inProgress) return;
        if (pendingPrompt) {
          const prompt = pendingPrompt;
          pendingPrompt = null; // El evento se usa una sola vez.
          inProgress = true;
          try {
            await prompt.prompt();
            const choice = await prompt.userChoice;
            if (choice?.outcome === "accepted") installed = true;
          } catch (error) {
            console.warn("No se pudo abrir la instalación de la PWA:", error);
          } finally {
            inProgress = false;
            refresh();
          }
          return;
        }
        if (appleHelp) {
          if (entry.help.hidden) {
            entry.help.textContent = appleHelp;
            entry.help.hidden = false;
            entry.button.setAttribute("aria-expanded", "true");
          } else hideHelp(entry);
        }
      });
    }

    window.addEventListener("appinstalled", () => {
      installed = true;
      pendingPrompt = null;
      refresh();
    });
    if (typeof displayMode.addEventListener === "function") {
      displayMode.addEventListener("change", refresh);
    }
    refresh();
  }

  function observarActualizaciones(registration) {
    if (!registration) return;
    let aviso = null;
    let versionAnunciada = null;
    let ultimoChequeo = 0;
    let consultando = false;
    let actualizando = false;
    const mensajeInicial = "Guardá tu trabajo y verificá que los cambios estén guardados antes de actualizar. La app se recargará al pulsar el botón.";

    // Esperar tanto la autorización del worker como la activación completa.
    // No depender de controllerchange (puede ocurrir durante la activación).
    function activarVersion(worker) {
      return new Promise((resolve, reject) => {
        const canal = new MessageChannel();
        let autorizado = false;
        let terminado = false;
        let temporizador;
        function finalizar(error) {
          if (terminado) return;
          terminado = true;
          window.clearTimeout(temporizador);
          worker.removeEventListener("statechange", comprobar);
          canal.port1.close();
          if (error) reject(error);
          else resolve();
        }
        function comprobar() {
          if (worker.state === "redundant") finalizar(new Error("La versión cambió. Volvé a intentar."));
          else if (autorizado && worker.state === "activated") finalizar();
        }
        canal.port1.onmessage = ({ data }) => {
          if (data?.ok === true) {
            autorizado = true;
            comprobar();
          } else {
            finalizar(new Error(data?.reason === "other-windows"
              ? "Guardá el trabajo en las otras pestañas o ventanas del portal, cerralas y volvé a pulsar Actualizar ahora."
              : "No se pudo activar la actualización. Volvé a intentar."));
          }
        };
        worker.addEventListener("statechange", comprobar);
        temporizador = window.setTimeout(() => finalizar(new Error(
          "No se confirmó la actualización. Volvé a intentar; si persiste, cerrá y reabrí el portal."
        )), 15000);
        try {
          worker.postMessage({ type: "EETP495_ACTUALIZAR" }, [canal.port2]);
          comprobar();
        } catch (_) {
          finalizar(new Error("No se pudo solicitar la actualización. Volvé a intentar."));
        }
      });
    }

    function mostrarAviso(worker) {
      if (!worker) return;
      versionAnunciada = worker;
      if (aviso) return;
      // En el ingreso, conservar la fila de escudo y tema libre del aviso.
      // En Inventario, usar el ancho del contenido. Las demás pantallas
      // mantienen el aviso antes del área de trabajo.
      const ubicacion = document.querySelector("[data-pwa-update-anchor]") ||
        document.querySelector(".login-card .form-eyebrow") ||
        document.querySelector(".portal-content > main") ||
        document.querySelector(".login-card") || document.querySelector("main");
      if (!ubicacion) return;
      aviso = document.createElement("div");
      aviso.className = "pwa-update-notice";
      aviso.setAttribute("role", "region");
      aviso.setAttribute("aria-label", "Actualización disponible");
      const titulo = document.createElement("strong");
      titulo.textContent = "Actualización disponible";
      const mensaje = document.createElement("p");
      mensaje.setAttribute("role", "status");
      mensaje.textContent = mensajeInicial;
      const boton = document.createElement("button");
      boton.type = "button";
      boton.className = "pwa-update-button";
      boton.textContent = "Actualizar ahora";
      boton.addEventListener("click", async () => {
        if (actualizando) return;
        if (navigator.onLine === false) {
          mensaje.textContent = "Necesitás conexión a Internet para actualizar. Volvé a intentar cuando se restablezca.";
          return;
        }
        const version = registration.waiting || versionAnunciada;
        actualizando = true;
        boton.disabled = true;
        boton.textContent = "Actualizando…";
        mensaje.textContent = "Preparando la nueva versión…";
        try {
          if (version?.state === "installed") await activarVersion(version);
          else if (version?.state !== "activated" || registration.active !== version) {
            throw new Error("La versión todavía no está lista. Volvé a intentar.");
          }
          if (navigator.onLine === false) throw new Error(
            "La versión está lista. Volvé a pulsar Actualizar ahora cuando tengas conexión."
          );
          // Única recarga: la ventana cuyo usuario decidió actualizar.
          window.location.reload();
        } catch (error) {
          mensaje.textContent = error.message || "No se pudo actualizar. Volvé a intentar.";
          actualizando = false;
          boton.disabled = false;
          boton.textContent = "Actualizar ahora";
        }
      });
      aviso.append(titulo, mensaje, boton);
      ubicacion.before(aviso);
    }

    function revisarEspera() {
      // No anunciar la primera instalación como si fuese una actualización.
      if (registration.waiting && registration.active) mostrarAviso(registration.waiting);
    }

    function observarInstalacion() {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && registration.active) mostrarAviso(worker);
      });
    }

    async function buscarActualizacion() {
      if (document.visibilityState === "hidden" || navigator.onLine === false ||
          registration.waiting || consultando || Date.now() - ultimoChequeo < 60000) return;
      consultando = true;
      ultimoChequeo = Date.now();
      try {
        await registration.update();
        revisarEspera();
      } catch (_) {
        // Una interrupción de conexión no debe afectar el portal ni sus operaciones.
      } finally {
        consultando = false;
      }
    }

    revisarEspera();
    observarInstalacion();
    registration.addEventListener("updatefound", observarInstalacion);
    // Nunca recargar esta u otras ventanas al cambiar el controlador sin clic.
    // Si ya se activó, conservar el aviso para que el usuario recargue cuando quiera.
    navigator.serviceWorker.addEventListener("controllerchange", revisarEspera);
    document.addEventListener("visibilitychange", buscarActualizacion);
    window.addEventListener("online", buscarActualizacion);
    window.addEventListener("focus", buscarActualizacion);
    window.setInterval(buscarActualizacion, 5 * 60 * 1000);
  }

  if ("serviceWorker" in navigator) {
    // El nombre del worker nunca se versiona; el navegador gestiona su ciclo de vida.
    // updateViaCache none permite detectar cambios; la activación espera al usuario o al cierre.
    navigator.serviceWorker.register(workerUrl.href, {
      scope: new URL("./", workerUrl).pathname,
      updateViaCache: "none"
    }).then(observarActualizaciones)
      .catch((error) => console.warn("PWA: registro no disponible:", error));
  }
})();
