const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "../..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const manifest = JSON.parse(read("manifest.webmanifest"));
const pages = [
  "index.html", "login.html", "admin/index.html", "alumnos/index.html", "docentes/index.html",
  "docentes-apoyo/index.html", "gestion/index.html", "vista-2027/calendario.html",
  "vista-2027/escuela.html", "vista-2027/inscripciones.html", "vista-2027/novedades.html",
  "vista-2027/plan-estudios.html", "vista-2027/proyectos.html"
];
const origin = "https://example.test/";

test("manifiesto único con inicio en login e identidad estable en raíz y subruta", () => {
  assert.equal(manifest.id, "./");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.start_url, "./login.html");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.lang, "es-AR");
  for (const site of [origin, origin + "website-eetp495/"]) {
    const url = new URL("manifest.webmanifest", site);
    assert.equal(new URL(manifest.id, url).href, site);
    assert.equal(new URL(manifest.start_url, url).href, site + "login.html");
  }
});

test("íconos PNG reales de 192, 512, maskable y Apple 180 px", () => {
  const icons = [...manifest.icons, { src: "assets/img/pwa/apple-touch-icon.png", sizes: "180x180", purpose: "apple" }];
  assert.equal(manifest.icons.filter((icon) => icon.purpose === "maskable").length, 1);
  assert.ok(manifest.icons.every(icon => icon.src.endsWith("?v=2")));
  for (const icon of icons) {
    const png = fs.readFileSync(path.join(root, icon.src.split("?")[0]));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.subarray(12, 16).toString(), "IHDR");
    assert.equal(png.readUInt32BE(16) + "x" + png.readUInt32BE(20), icon.sizes);
  }
});

for (const page of pages) {
  test(page + " vincula el mismo manifiesto y worker", () => {
    const html = read(page);
    const prefix = page.includes("/") ? "../" : "";
    for (const file of ["manifest.webmanifest", "assets/img/pwa/apple-touch-icon.png?v=2", "assets/js/pwa.js?v=4"]) {
      assert.ok(html.includes(prefix + file), file);
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(page), prefix + file.split("?")[0])));
    }
    assert.equal((html.match(/rel="manifest"/g) || []).length, 1);
    assert.equal((html.match(/rel="apple-touch-icon"/g) || []).length, 1);
    if (!page.startsWith("vista-2027/")) {
      assert.match(html, /data-pwa-install hidden/);
      assert.match(html, /<button type="button" class="pwa-install-button" data-pwa-install-button/);
      assert.equal((html.match(/id="pwa-install-help"/g) || []).length, 1);
    }
  });
}

function setupWorker(scope = origin) {
  const listeners = {};
  const fetches = [];
  const stored = new Map();
  const deleted = [];
  let networkError = false;
  let offlineResponse = new Response("Pantalla offline", { headers: { "Content-Type": "text/html" } });
  let windows = [], activations = 0;
  const self = {
    registration: { scope },
    addEventListener: (event, cb) => listeners[event] = cb,
    clients: { async matchAll(options) {
      assert.equal(options.type, "window");
      assert.equal(options.includeUncontrolled, true);
      return windows;
    } },
    async skipWaiting() { activations++; }
  };
  const fetch = async (request, options) => {
    fetches.push({ url: typeof request === "string" ? request : request.url, options });
    if (networkError) throw new Error("Sin conexión");
    if (typeof request === "string") return offlineResponse;
    return new Response("Servidor");
  };
  const caches = {
    open: async (name) => {
      if (!stored.has(name)) stored.set(name, new Map());
      const entries = stored.get(name);
      return { put: async (url, value) => entries.set(url, value), match: async (url) => entries.get(url) };
    },
    keys: async () => [...stored.keys()],
    delete: async (name) => { deleted.push(name); return stored.delete(name); }
  };
  vm.runInNewContext(read("sw.js"), { self, URL, fetch, caches, Response });
  const lifecycle = (name) => {
    let promise;
    listeners[name]({ waitUntil: (value) => promise = value });
    return promise;
  };
  const navigate = (url, overrides = {}) => {
    let response;
    listeners.fetch({ request: { url, method: "GET", mode: "navigate", ...overrides },
      respondWith: (value) => response = value });
    return response;
  };
  return {
    navigate, lifecycle, fetches, stored, deleted,
    activations: () => activations,
    setWindows(value) { windows = value; },
    async message(source, data = { type: "EETP495_ACTUALIZAR" }) {
      let promise, reply;
      listeners.message({ source, data, ports: [{ postMessage(value) { reply = value; } }],
        waitUntil(value) { promise = value; } });
      await promise;
      return reply;
    },
    offline() { networkError = true; },
    setOfflineResponse(value) { offlineResponse = value; }
  };
}

test("SW solo instala un recurso público estático y omite credenciales", async () => {
  const worker = setupWorker();
  await worker.lifecycle("install");
  assert.equal(worker.stored.size, 1);
  const cache = [...worker.stored.values()][0];
  assert.deepEqual([...cache.keys()], [origin + "offline.html"]);
  assert.equal(worker.fetches[0].options.credentials, "omit");
  assert.equal(worker.fetches[0].options.cache, "no-store");
});

test("SW rechaza instalación si el recurso offline no es HTML correcto", async () => {
  const worker = setupWorker();
  worker.setOfflineResponse(new Response("Error", { status: 404 }));
  await assert.rejects(worker.lifecycle("install"));
  assert.equal(worker.stored.size, 0);
});

test("SW consulta red para cada página y nunca persiste respuestas de usuario", async () => {
  const worker = setupWorker();
  await worker.lifecycle("install");
  for (const page of pages) {
    const response = await worker.navigate(origin + page);
    assert.equal(await response.text(), "Servidor");
    assert.equal(worker.fetches.at(-1).options.cache, "no-store");
  }
  assert.deepEqual([...worker.stored.values()][0].size, 1);
});

test("SW permite navegación offline solo a pantalla estática en raíz y subruta", async () => {
  for (const site of [origin, origin + "website-eetp495/"]) {
    const worker = setupWorker(site);
    await worker.lifecycle("install");
    worker.offline();
    const response = await worker.navigate(site + "docentes/?ciclo=2027");
    assert.equal(await response.text(), "Pantalla offline");
    assert.equal(worker.navigate(origin + "otro/"), undefined);
  }
});

test("SW no intercepta Firebase, OAuth, PDF, recursos, métodos de escritura ni otros sitios", async () => {
  const worker = setupWorker();
  for (const [url, overrides] of [
    [origin + "__/auth/handler", {}],
    ["https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp", {}],
    ["https://firestore.googleapis.com/v1/projects/ejemplo/databases", {}],
    [origin + "assets/pdfs/plan.pdf", {}],
    [origin + "assets/js/proteger-portal.js", {}],
    [origin + "login.html", { method: "POST" }],
    [origin + "docentes/", { mode: "cors" }],
    ["https://otro.example.test/docentes/", {}]
  ]) assert.equal(worker.navigate(url, overrides), undefined);
  assert.equal(worker.fetches.length, 0);
});

test("SW elimina exclusivamente sus cachés antiguos, no los de otros módulos o subrutas", async () => {
  const worker = setupWorker();
  await worker.lifecycle("install");
  const prefix = "eetp495-pwa-offline:" + origin + ":";
  worker.stored.set(prefix + "v0", new Map());
  worker.stored.set("otra-app", new Map());
  worker.stored.set("eetp495-pwa-offline:" + origin + "sub/:v0", new Map());
  await worker.lifecycle("activate");
  assert.deepEqual(worker.deleted, [prefix + "v0"]);
  assert.equal(worker.stored.size, 3);
});

test("Reversión Si.R.A.: v37 limpia cachés v19/v20/v21/v22/v23/v24/v25/v26/v27/v28/v29/v30/v31/v32/v33/v34/v35/v36 y no permite shell ni scripts de asistencia offline", async () => {
  const worker=setupWorker();
  await worker.lifecycle("install");
  const prefix="eetp495-pwa-offline:"+origin+":";
  for (const v of ["v19","v20","v21","v22","v23","v24","v25","v26","v27","v28","v29","v30","v31","v32","v33","v34","v35","v36"]) worker.stored.set(prefix+v,new Map([
    [origin+"sira-offline/index.html",new Response("Shell previo")],
    [origin+"assets/js/sira-offline-ui.mjs?v=2",new Response("Módulo previo")]
  ]));
  await worker.lifecycle("activate");
  assert.deepEqual(worker.deleted,[prefix+"v19",prefix+"v20",prefix+"v21",prefix+"v22",prefix+"v23",prefix+"v24",prefix+"v25",prefix+"v26",prefix+"v27",prefix+"v28",prefix+"v29",prefix+"v30",prefix+"v31",prefix+"v32",prefix+"v33",prefix+"v34",prefix+"v35",prefix+"v36"]);
  assert.deepEqual([...worker.stored.keys()],[prefix+"v37"]);
  assert.deepEqual([...worker.stored.get(prefix+"v37").keys()],[origin+"offline.html"]);
  worker.offline();
  assert.equal(await (await worker.navigate(origin+"docentes/")).text(),"Pantalla offline");
  assert.equal(worker.navigate(origin+"sira-offline/"),undefined);
  assert.equal(worker.navigate(origin+"assets/js/sira-offline-ui.mjs?v=2",{mode:"cors"}),undefined);
  for (const recurso of ["sira-offline/index.html","assets/js/sira-offline-ui.mjs","assets/js/sira-offline-core.mjs",
    "assets/css/sira-offline.css","assets/css/portales/sira-offline-docente.css"]) {
    assert.equal(fs.existsSync(path.join(root,recurso)),false,recurso);
  }
  for (const recurso of ["docentes/index.html","assets/js/sira-docente.js","assets/js/proteger-portal.js","offline.html","sw.js"]) {
    assert.doesNotMatch(read(recurso),/siraOffline|SiraOffline|sira-offline|prepararSiraOffline|accesoSiraOffline|avisoPendientesSira|eetp495-sira-local-v1/);
  }
});

test("SW desacopla actualizaciones de operaciones abiertas; si se purga caché falla sin datos", async () => {
  assert.doesNotMatch(read("sw.js"), /\bclients\.claim\s*\(/);
  assert.equal((read("sw.js").match(/self\.skipWaiting\s*\(/g) || []).length, 1);
  const worker = setupWorker();
  worker.offline();
  const response = await worker.navigate(origin + "login.html");
  assert.equal(response.status, 503);
});

function setupPage({ ua = "Chrome/140", touch = 0, standalone = false, controls = true, secure = true,
  site = origin } = {}) {
  const windowEvents = {}, buttonEvents = {}, registrations = [], attrs = new Map();
  const element = { hidden: true };
  const help = { hidden: true, textContent: "" };
  const button = {
    disabled: false,
    setAttribute(name, value) { attrs.set(name, value); },
    addEventListener(name, cb) { buttonEvents[name] = cb; }
  };
  element.querySelector = (selector) => selector.includes("button") ? button : help;
  const window = { isSecureContext: secure, location: { origin: new URL(site).origin },
    matchMedia: () => ({ matches: standalone, addEventListener() {} }),
    addEventListener: (event, cb) => windowEvents[event] = cb };
  const navigator = { userAgent: ua, maxTouchPoints: touch,
    serviceWorker: { register(url, options) { registrations.push({ url, options }); return Promise.resolve(); } } };
  const document = { currentScript: { src: site + "assets/js/pwa.js?v=4" },
    querySelectorAll: () => controls ? [element] : [] };
  vm.runInNewContext(read("assets/js/pwa.js"), { window, document, navigator, URL, console });
  return { windowEvents, buttonEvents, registrations, element, help, attrs };
}

test("registro SW con scope relativo y sin caché del script de actualización", () => {
  for (const site of [origin, origin + "website-eetp495/"]) {
    const page = setupPage({ site });
    assert.equal(page.registrations[0].url, site + "sw.js");
    assert.equal(page.registrations[0].options.scope, new URL(site).pathname);
    assert.equal(page.registrations[0].options.updateViaCache, "none");
  }
  assert.equal(setupPage({ secure: false }).registrations.length, 0);
});

test("Chromium: botón solo con oferta nativa y prompt de un solo uso", async () => {
  const page = setupPage();
  let prompts = 0, prevented = 0;
  assert.equal(page.element.hidden, true);
  page.windowEvents.beforeinstallprompt({
    preventDefault() { prevented++; }, prompt() { prompts++; },
    userChoice: Promise.resolve({ outcome: "accepted" })
  });
  assert.equal(page.element.hidden, false);
  await page.buttonEvents.click();
  await page.buttonEvents.click();
  assert.equal(prevented, 1);
  assert.equal(prompts, 1);
  assert.equal(page.element.hidden, true);
});

test("iPhone/iPad: instrucciones nativas; en modo instalado no se ofrece instalar", async () => {
  const page = setupPage({ ua: "iPhone Safari/604.1" });
  assert.equal(page.element.hidden, false);
  await page.buttonEvents.click();
  assert.match(page.help.textContent, /Compartir.*Agregar a pantalla de inicio/);
  assert.equal(page.attrs.get("aria-expanded"), "true");
  await page.buttonEvents.click();
  assert.equal(page.help.hidden, true);
  assert.equal(setupPage({ ua: "iPhone Safari/604.1", standalone: true }).element.hidden, true);
  assert.equal(setupPage({ ua: "Macintosh Safari/604.1", touch: 5 }).element.hidden, false);
});

test("Safari Mac ofrece instrucciones Dock; subpáginas y navegadores sin soporte no fuerzan instalación", async () => {
  const page = setupPage({ ua: "Macintosh Safari/605.1" });
  await page.buttonEvents.click();
  assert.match(page.help.textContent, /Agregar al Dock/);
  assert.equal(setupPage({ ua: "Firefox/140" }).element.hidden, true);
  assert.equal(setupPage({ controls: false }).windowEvents.beforeinstallprompt, undefined);
});

function setupUpdate({ active = true, waiting = false, installing = false, anchorSelectors = null } = {}) {
  const callbacks = {}, workerCallbacks = {}, winEvents = {}, docEvents = {}, swEvents = {};
  const notices = [], requests = [], timers = new Map(), placements = [];
  let updates = 0, reloads = 0, interval, timerId = 0;
  const handlers = new Set();
  const worker = { state: waiting ? "installed" : "installing",
    addEventListener(event, cb) {
      handlers.add(cb);
      workerCallbacks[event] = () => [...handlers].forEach(fn => fn());
    },
    removeEventListener(event, cb) { handlers.delete(cb); },
    postMessage(data, ports) { requests.push({ data, port: ports[0] }); } };
  const registration = {
    active: active ? {} : null, waiting: waiting ? worker : null, installing: installing ? worker : null,
    addEventListener(event, cb) { callbacks[event] = cb; },
    async update() { updates++; }
  };
  const anchor = { before(node) { notices.push(node); } };
  const window = { isSecureContext: true, location: { origin: new URL(origin).origin,
      reload() { reloads++; } },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    addEventListener(event, cb) { winEvents[event] = cb; },
    setInterval(cb, ms) { interval = { cb, ms }; },
    setTimeout(cb) { timers.set(++timerId, cb); return timerId; },
    clearTimeout(id) { timers.delete(id); } };
  const document = {
    currentScript: { src: origin + "assets/js/pwa.js?v=4" },
    visibilityState: "visible", querySelectorAll: () => [],
    querySelector(selector) {
      if (!anchorSelectors) return anchor;
      if (!anchorSelectors.includes(selector)) return null;
      return { before(node) { placements.push(selector); anchor.before(node); } };
    }, addEventListener(event, cb) { docEvents[event] = cb; },
    createElement(tag) { return { tag, children: [], events: {},
      setAttribute(key, value) { this[key] = value; },
      addEventListener(event, cb) { this.events[event] = cb; },
      append(...items) { this.children.push(...items); } }; }
  };
  const navigator = { onLine: true,
    serviceWorker: { register: async () => registration,
      addEventListener(event, cb) { swEvents[event] = cb; } } };
  class MessageChannel {
    constructor() {
      this.port1 = { close() { this.closed = true; } };
      this.port2 = { postMessage: data => {
        if (!this.port1.closed) this.port1.onmessage({ data });
      } };
    }
  }
  vm.runInNewContext(read("assets/js/pwa.js"), { window, document, navigator, URL, console, Date, MessageChannel });
  return { callbacks, workerCallbacks, winEvents, docEvents, swEvents, notices, requests, timers, placements,
    registration, worker, navigator, document,
    updateButton: () => notices[0]?.children[2], reloads: () => reloads,
    activate() { worker.state = "activated"; registration.waiting = null; registration.active = worker;
      workerCallbacks.statechange?.(); swEvents.controllerchange(); },
    updates: () => updates, interval: () => interval };
}

test("SW: solo activa a pedido de una ventana institucional sin otras abiertas", async () => {
  const site = origin + "website-eetp495/";
  const w = setupWorker(site);
  const source = { type: "window", id: "app", url: site + "docentes/" };
  const external = { type: "window", id: "otra", url: origin + "otro-proyecto/" };
  const other = { type: "window", id: "tab", url: site + "admin/" };
  w.setWindows([source, other, external]);
  assert.equal((await w.message(source)).reason, "other-windows");
  assert.equal(w.activations(), 0);
  w.setWindows([source, external]);
  assert.equal((await w.message(external)).reason, "invalid");
  assert.equal(await w.message(source, { type: "OTRO" }), undefined);
  assert.equal(w.activations(), 0);
  assert.equal((await w.message(source)).ok, true);
  assert.equal(w.activations(), 1);
});

test("SW: instalación y activación normal no invocan skipWaiting", async () => {
  const w = setupWorker();
  await w.lifecycle("install");
  await w.lifecycle("activate");
  assert.equal(w.activations(), 0);
});

test("actualizaciones: aviso con un único botón y advertencia de guardado", async () => {
  const p = setupUpdate({ waiting: true });
  await Promise.resolve();
  assert.equal(p.notices.length, 1);
  assert.equal(p.notices[0].children[1].role, "status");
  assert.match(p.notices[0].children[0].textContent, /Actualización disponible/);
  assert.match(p.notices[0].children[1].textContent, /verificá que los cambios estén guardados/);
  assert.equal(p.updateButton().textContent, "Actualizar ahora");
  assert.equal(p.notices[0].children.filter(c => c.tag === "button").length, 1);
  await p.winEvents.focus();
  assert.equal(p.updates(), 0);
  assert.equal(p.requests.length, 0);
  p.activate();
  assert.equal(p.reloads(), 0);
  await p.updateButton().events.click();
  assert.equal(p.reloads(), 1);
});

test("actualizaciones: no hay aviso en primera instalación, sí al instalar nueva versión", async () => {
  const first = setupUpdate({ active: false, installing: true });
  await Promise.resolve();
  first.worker.state = "installed";
  first.workerCallbacks.statechange();
  assert.equal(first.notices.length, 0);
  const p = setupUpdate();
  await Promise.resolve();
  p.registration.installing = p.worker;
  p.callbacks.updatefound();
  p.worker.state = "installed";
  p.workerCallbacks.statechange();
  p.workerCallbacks.statechange();
  assert.equal(p.notices.length, 1);
});

test("actualizaciones: clic único, autorización y activación antes de recargar", async () => {
  const p = setupUpdate({ waiting: true });
  await Promise.resolve();
  const updating = p.updateButton().events.click();
  await p.updateButton().events.click();
  assert.equal(p.requests.length, 1);
  assert.equal(p.requests[0].data.type, "EETP495_ACTUALIZAR");
  assert.equal(p.updateButton().disabled, true);
  p.requests[0].port.postMessage({ ok: true });
  assert.equal(p.reloads(), 0);
  p.swEvents.controllerchange();
  assert.equal(p.reloads(), 0);
  p.activate();
  await updating;
  assert.equal(p.reloads(), 1);
  assert.equal(p.timers.size, 0);
});

test("actualizaciones: activación que precede a la respuesta también espera autorización", async () => {
  const p = setupUpdate({ waiting: true });
  await Promise.resolve();
  const updating = p.updateButton().events.click();
  p.activate();
  assert.equal(p.reloads(), 0);
  p.requests[0].port.postMessage({ ok: true });
  await updating;
  assert.equal(p.reloads(), 1);
});

test("actualizaciones: otras ventanas, error o timeout no recargan y permiten reintentar", async () => {
  for (const reason of ["other-windows", "error", "timeout"]) {
    const p = setupUpdate({ waiting: true });
    await Promise.resolve();
    const updating = p.updateButton().events.click();
    if (reason === "timeout") [...p.timers.values()][0]();
    else p.requests[0].port.postMessage({ ok: false, reason });
    await updating;
    assert.equal(p.reloads(), 0);
    assert.equal(p.updateButton().disabled, false);
    assert.equal(p.updateButton().textContent, "Actualizar ahora");
    if (reason === "other-windows") assert.match(p.notices[0].children[1].textContent, /otras pestañas o ventanas/);
  }
});

test("actualizaciones: desconexión al tocar o antes de recargar no descarta pantalla", async () => {
  const p = setupUpdate({ waiting: true });
  await Promise.resolve();
  p.navigator.onLine = false;
  await p.updateButton().events.click();
  assert.equal(p.requests.length, 0);
  p.navigator.onLine = true;
  const updating = p.updateButton().events.click();
  p.requests[0].port.postMessage({ ok: true });
  p.navigator.onLine = false;
  p.activate();
  await updating;
  assert.equal(p.reloads(), 0);
  p.navigator.onLine = true;
  await p.updateButton().events.click();
  assert.equal(p.reloads(), 1);
});

test("actualizaciones: consulta con conexión y visibilidad; no hay recarga automática", async () => {
  const p = setupUpdate();
  await Promise.resolve();
  assert.equal(p.interval().ms, 300000);
  p.document.visibilityState = "hidden";
  await p.docEvents.visibilitychange();
  p.document.visibilityState = "visible";
  p.navigator.onLine = false;
  await p.winEvents.focus();
  assert.equal(p.updates(), 0);
  p.navigator.onLine = true;
  await p.winEvents.online();
  await p.winEvents.focus();
  assert.equal(p.updates(), 1);
  assert.equal(p.requests.length, 0);
  assert.equal(p.reloads(), 0);
  assert.doesNotMatch(read("assets/js/pwa.js"), /window\.close\s*\(/);
  assert.match(read("assets/js/proteger-portal.js"), /esperá la confirmación; no cierres ni repitas la operación/);
});

test("la pantalla offline no trae dependencias, formularios ni información de sesión", () => {
  const html = read("offline.html");
  assert.match(html, /Sin conexión a Internet/);
  assert.match(html, /location\.reload\(\)/);
  assert.doesNotMatch(html, /<form|<script\s+src|<link\s+href|localStorage|sessionStorage|firebase/i);
});

test("portales móviles: controles auxiliares quedan fuera del área de trabajo y metadatos compatibles", () => {
  const css = read("assets/css/portales/pwa-2027.css");
  const mobile = css.slice(css.lastIndexOf("@media (max-width: 770px)"));
  assert.match(mobile, /\[data-rol-permitido\].* > \.float-stack\s*\{\s*position: static;/);
  assert.match(mobile, /\.p27-whatsapp\s*\{\s*position: static;/);
  assert.match(mobile, /#btnArriba\.btn-arriba\s*\{\s*position: static !important;/);
  for (const page of pages) {
    const html = read(page);
    assert.match(html, /name="mobile-web-app-capable" content="yes"/);
    assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/);
    assert.ok(html.includes("assets/css/portales/pwa-2027.css?v=5"));
  }
});


test("aviso de actualización: ancla explícita dentro de ingreso e Inventario; fallback al menú existente", async () => {
  const explicit = "[data-pwa-update-anchor]", oldLogin = ".login-card .form-eyebrow", portal = ".portal-content > main";
  for (const [selectors,expected] of [
    [[explicit, oldLogin, "main"], explicit],
    [[oldLogin, ".login-card", "main"], oldLogin],
    [[portal, "main"], portal],
    [["main"], "main"],
    [[], undefined]
  ]) {
    const p = setupUpdate({ waiting: true, anchorSelectors: selectors });
    await Promise.resolve();
    assert.equal(p.placements[0], expected);
    assert.equal(p.notices.length, expected ? 1 : 0);
    if (expected) {
      assert.equal(p.notices[0].role, "region");
      assert.equal(p.notices[0]["aria-label"], "Actualización disponible");
      assert.equal(p.updateButton().disabled, undefined);
    }
  }
  const login = read("login.html");
  const logo = login.indexOf('<div class="login-logo">'), theme = login.indexOf('<div class="login-theme-container">');
  const card = login.indexOf('<div class="login-card">'), anchor = login.indexOf('data-pwa-update-anchor');
  assert.ok(theme < card && card < logo && logo < anchor && anchor < login.indexOf('id="vistaLogin"'));
  assert.match(login, /<span class="form-eyebrow" data-pwa-update-anchor/);
  assert.match(read("inventario/index.html"), /<main class="container">\s*<div class="demo" data-pwa-update-anchor/);
  for (const page of [...pages, "inventario/index.html"]) {
    const h = read(page);
    assert.ok(h.includes("assets/css/portales/pwa-2027.css?v=5"), page);
    assert.ok(h.includes("assets/js/pwa.js?v=4"), page);
  }
});

test("aviso de actualización: flujo sin superposición, botón táctil y contraste de ambos temas", () => {
  const css = read("assets/css/portales/pwa-2027.css");
  const notice = css.match(/\.pwa-update-notice\s*\{([^}]+)\}/)[1];
  assert.match(notice, /position: static/);
  assert.match(notice, /min-width: 0/);
  assert.match(notice, /overflow-wrap: anywhere/);
  assert.match(css, /\.login-demo \.login-card > \.pwa-update-notice,\s*main\.container > \.pwa-update-notice\s*\{\s*width: 100%;\s*margin: 0 0 18px;/);
  const button = css.match(/\.pwa-update-notice \.pwa-update-button\s*\{([^}]+)\}/)[1];
  assert.match(button, /min-height: 48px/);
  assert.match(button, /white-space: normal/);
  assert.match(css, /@media \(max-width: 770px\) \{[\s\S]*?\.pwa-update-notice \.pwa-update-button \{ width: 100%; font-size: 16px; \}/);
  assert.match(css, /html\[data-public-theme="dark"\] \.pwa-update-notice,\s*html\[data-theme="dark"\] \.pwa-update-notice/);
  function lum(hex) {
    let h = hex.slice(1);
    if (h.length === 3) h = [...h].map(c => c+c).join("");
    const v = [0,2,4].map(i => parseInt(h.slice(i,i+2),16)/255).map(x => x<=.04045 ? x/12.92 : ((x+.055)/1.055)**2.4);
    return .2126*v[0]+.7152*v[1]+.0722*v[2];
  }
  const con = (fg,bg) => (Math.max(lum(fg),lum(bg))+.05)/(Math.min(lum(fg),lum(bg))+.05);
  const val = (rule, prop) => rule.match(new RegExp("(?:^|;|\\s)"+prop+":\\s*(#[\\da-fA-F]+)"))[1];
  const dark = css.match(/html\[data-theme="dark"\] \.pwa-update-notice \{([^}]+)\}/)[1];
  for (const [fg,bg] of [[val(notice,"color"),val(notice,"background")],[val(dark,"color"),val(dark,"background")],[val(button,"color"),val(button,"background")],["#fff","#104782"]]) assert.ok(con(fg,bg)>=4.5, fg+" sobre "+bg);
});
