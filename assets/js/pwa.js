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
    let ultimoChequeo = 0;
    let consultando = false;

    function mostrarAviso() {
      if (aviso) return;
      const ubicacion = document.querySelector(".portal-content > main") ||
        document.querySelector(".login-card") || document.querySelector("main");
      if (!ubicacion) return;
      aviso = document.createElement("div");
      aviso.className = "pwa-update-notice";
      aviso.setAttribute("role", "status");
      const titulo = document.createElement("strong");
      titulo.textContent = "Actualización disponible";
      const mensaje = document.createElement("p");
      mensaje.textContent = "Terminá tu trabajo y verificá que los cambios estén guardados. Después cerrá todas las ventanas del portal y volvé a abrirlo. No se recargará automáticamente.";
      aviso.append(titulo, mensaje);
      ubicacion.before(aviso);
    }

    function revisarEspera() {
      // No anunciar la primera instalación como si fuese una actualización.
      if (registration.waiting && registration.active) mostrarAviso();
    }

    function observarInstalacion() {
      const worker = registration.installing;
      if (!worker) return;
      worker.addEventListener("statechange", () => {
        if (worker.state === "installed" && registration.active) mostrarAviso();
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
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!registration.waiting && aviso) {
        aviso.remove();
        aviso = null;
      }
    });
    document.addEventListener("visibilitychange", buscarActualizacion);
    window.addEventListener("online", buscarActualizacion);
    window.addEventListener("focus", buscarActualizacion);
    window.setInterval(buscarActualizacion, 5 * 60 * 1000);
  }

  if ("serviceWorker" in navigator) {
    // El nombre del worker nunca se versiona; el navegador gestiona su ciclo de vida.
    // updateViaCache none permite detectar cambios sin eludir el estado de espera.
    navigator.serviceWorker.register(workerUrl.href, {
      scope: new URL("./", workerUrl).pathname,
      updateViaCache: "none"
    }).then(observarActualizaciones)
      .catch((error) => console.warn("PWA: registro no disponible:", error));
  }
})();
