import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import * as policy from "../../assets/js/sesion-portal.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const user = { uid: "uid-ficticio", email: "docente@example.test", displayName: "Docente ficticio",
  metadata: { lastSignInTime: "2026-12-22T12:00:00Z" } };
const role = (rol, extra = {}) => ({ rol, roles: [rol], estado: "ACTIVO", ...extra });
const storage = () => {
  const map = new Map();
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key), map };
};
function fixture() {
  const local = storage(), temporal = storage();
  let now = Date.UTC(2026, 11, 22, 15, 0);
  const g = policy.crearGestorSesion({ local: () => local, temporal: () => temporal, ahora: () => now });
  return { local, temporal, g, clock: () => now, advance(ms) { now += ms; } };
}

test("solo docentes, docentes de apoyo y estudiantes activos sin privilegios pueden persistir", () => {
  for (const rol of ["DOCENTE", "DOCENTE_APOYO", "ALUMNO"]) {
    assert.equal(policy.permiteSesionPersonal(role(rol), [rol], true), true);
  }
  for (const rol of ["SOPORTE", "DIRECCION", "PRECEPTORIA", "SECRETARIA", "ASISTENTE_ADMINISTRATIVO"]) {
    assert.equal(policy.permiteSesionPersonal(role(rol), [rol], true), false);
    assert.equal(policy.permiteSesionPersonal(role("DOCENTE", { roles: ["DOCENTE", rol] }), ["DOCENTE", rol], true), false);
  }
  assert.equal(policy.permiteSesionPersonal(role("DOCENTE"), ["DOCENTE", "PRECEPTORIA"], true), false);
  assert.equal(policy.permiteSesionPersonal(role("DOCENTE"), ["DOCENTE"], false), false);
  assert.equal(policy.permiteSesionPersonal(role("DOCENTE", { estado: "INACTIVO" }), ["DOCENTE"], true), false);
  assert.equal(policy.permiteSesionPersonal(role("DOCENTE", { roles: ["DOCENTE", "ROL_DESCONOCIDO"] }), ["DOCENTE"], true), false);
  assert.equal(policy.permiteSesionPersonal(role("DOCENTE", { fechaFinAcceso: "2020-01-01" }), ["DOCENTE"], true), false);
});

test("temporal usa únicamente sessionStorage; marca personal solo identidades, modo y hora", () => {
  const f = fixture();
  assert.equal(f.g.iniciar(user, "temporal"), true);
  assert.equal(f.local.map.size, 0);
  assert.equal(f.g.consultar(user).modo, "temporal");
  assert.equal(f.g.iniciar(user, "personal"), true);
  assert.equal(f.temporal.map.size, 0);
  const record = JSON.parse(f.local.getItem(policy.CLAVE_PERSONAL));
  assert.deepEqual(Object.keys(record).sort(), ["actividad", "inicio", "modo", "uid"]);
  assert.equal(record.uid, user.uid);
  assert.equal(f.g.consultar(user).modo, "personal");
});

test("15 minutos normales y 12 horas personales, medidos con hora real", () => {
  for (const [mode, limit] of [["temporal", policy.INACTIVIDAD_TEMPORAL], ["personal", policy.INACTIVIDAD_PERSONAL]]) {
    const f = fixture();
    f.g.iniciar(user, mode);
    f.advance(limit - 1);
    assert.equal(f.g.consultar(user).estado, "vigente");
    f.advance(1);
    assert.equal(f.g.consultar(user).estado, "vencida");
    assert.equal(f.g.actividad(user).estado, "vencida");
  }
});

test("reabrir o consultar no reinicia actividad, pero un evento activo antes de vencer sí", () => {
  const f = fixture();
  f.g.iniciar(user, "personal");
  f.advance(policy.INACTIVIDAD_PERSONAL - 1);
  assert.equal(f.g.consultar(user).restante, 1);
  assert.equal(f.g.actividad(user).restante, policy.INACTIVIDAD_PERSONAL);
  f.advance(policy.INACTIVIDAD_PERSONAL);
  assert.equal(f.g.actividad(user).estado, "vencida");
});

test("personal sobrevive al cierre de pestaña, temporal no", () => {
  const f = fixture();
  f.g.iniciar(user, "personal");
  const nueva = policy.crearGestorSesion({ local: () => f.local, temporal: storage, ahora: f.clock });
  assert.equal(nueva.consultar(user).modo, "personal");
  f.g.iniciar(user, "temporal");
  assert.equal(nueva.consultar(user).estado, "ausente");
});

test("la marca queda vinculada a UID y al inicio de sesión de Firebase", () => {
  const f = fixture();
  f.g.iniciar(user, "personal");
  assert.equal(f.g.consultar({ ...user, uid: "otra-cuenta" }).estado, "ausente");
  assert.equal(f.g.consultar({ ...user, metadata: { lastSignInTime: "otro-ingreso" } }).estado, "ausente");
  assert.equal(f.g.consultar(null).estado, "ausente");
  assert.equal(f.g.iniciar({ uid: "sin-marca" }, "personal"), false);
});

test("logout borra las marcas de esa identidad pero no de una cuenta diferente", () => {
  const f = fixture();
  f.g.iniciar(user, "personal");
  f.g.cerrar({ ...user, uid: "otro" });
  assert.equal(f.g.consultar(user).estado, "vigente");
  f.g.cerrar(user);
  assert.equal(f.local.map.size, 0);
  assert.equal(f.g.consultar(user).estado, "ausente");
});

test("almacenamiento corrupto, no disponible o reloj retrocedido: no persistir ni ampliar", () => {
  const f = fixture();
  f.local.setItem(policy.CLAVE_PERSONAL, "{");
  assert.equal(f.g.consultar(user).estado, "ausente");
  f.g.iniciar(user, "personal");
  f.advance(-1000);
  assert.equal(f.g.consultar(user).estado, "vencida");
  const blocked = policy.crearGestorSesion({ local: () => { throw Error("bloqueado"); }, temporal: storage });
  assert.equal(blocked.iniciar(user, "personal"), false);
});

function stripImports(src) {
  return src.replace(/^import\s[\s\S]*?\sfrom\s+"[^"]+";\s*/gm, "");
}
function fakeElement() {
  const events = new Map();
  return { hidden: false, disabled: false, checked: false, textContent: "", innerHTML: "", value: "", inert: false,
    tagName: "DIV", dataset: {}, events, classList: { add() {}, remove() {} },
    addEventListener(name, cb) { events.set(name, cb); }, removeEventListener() {},
    setAttribute() {}, append() {}, appendChild() {}, querySelectorAll() { return []; } };
}
function harness({ profile = role("DOCENTE"), currentUser = null, mode = null, page = "login", tempRole = false } = {}) {
  const f = fixture(), callbacks = {}, eventHandlers = {}, ids = new Map(), calls = [];
  let data = profile, network = true, temporalElevado = tempRole, asignaciones = [], falloCombinada = false, pausaPerfil = null;
  const login = page === "login";
  for (const id of login
    ? ["btnGoogle", "mantenerSesionPersonal", "vistaLogin", "vistaSeleccionRol", "vistaSolicitudAlumno",
       "opcionesRoles", "btnElegirOtraCuenta", "mensajeSeleccionRol", "btnGoogleSolicitud", "btnVolverLoginSolicitud",
       "solicitudCorreo", "mensajeSolicitudAlumno"]
    : ["estadoSesionPortal", "mensajeEstadoSesionPortal", "detalleEstadoSesionPortal", "btnReintentarSesionPortal",
       "estilosModalCierreSesionPortal", "btnCerrarSesionPortal"]) ids.set(id, fakeElement());
  const body = { dataset: login ? {} : { rolPermitido: "DOCENTE", sesionBloqueada: "true" },
    children: login ? [] : [ids.get("estadoSesionPortal"), fakeElement()],
    hasAttribute: (key) => key === "data-sesion-bloqueada" && !!body.dataset.sesionBloqueada };
  const document = { body, visibilityState: "visible", head: fakeElement(), querySelector: () => fakeElement(),
    getElementById: (id) => ids.get(id) || null, createElement: fakeElement,
    addEventListener: (name, cb) => eventHandlers[name] = cb };
  const url = new URL(login ? "https://example.test/login.html" : "https://example.test/docentes/index.html");
  const location = { href: url.href, search: url.search, replace(value) { calls.push(["redirect", value]); } };
  const window = { location, localStorage: f.local, sessionStorage: f.temporal,
    addEventListener(name, cb) { eventHandlers[name] = cb; }, removeEventListener() {},
    dispatchEvent(event) { calls.push(["event", event.type]); } };
  const auth = { currentUser, authStateReady: async () => {} };
  if (mode && currentUser) f.g.iniciar(currentUser, mode);
  if (!login) f.temporal.setItem("rolActivoPortal", "DOCENTE");
  const getDocFromServer = async (ref) => {
    calls.push(["server", ref[0]]);
    if (!network) throw Object.assign(Error("offline"), { code: "unavailable" });
    if (ref[0] === "configuracion_institucional") return { exists: () => true, data: () => ({ cicloVigente: 2026 }) };
    if (ref[0] === "usuarios") {
      if (pausaPerfil) await pausaPerfil;
      return { exists: () => !!data, data: () => data };
    }
    if (ref[0] === "accesos_preceptoria_temporales") return { exists: () => temporalElevado, data: () => ({ reemplazoId: "p" }) };
    if (ref[0] === "reemplazos_docentes") return { exists: () => temporalElevado, data: () => ({
      tipoHorario: "PRECEPTORIA", estado: "ACTIVO", reemplazanteCorreo: user.email, fechaDesde: "2020-01-01", fechaHasta: "2099-01-01" }) };
    return { exists: () => false };
  };
  const context = {
    ...policy, gestorSesionPortal: f.g, window, document, navigator: { get onLine() { return network; } },
    location, sessionStorage: f.temporal, localStorage: f.local, URL, URLSearchParams,
    Date: class extends Date { static now() { return f.clock(); } },
    console: { log() {}, warn() {}, error() {} },
    setTimeout(cb, ms) { calls.push(["timer", ms]); return 1; }, clearTimeout() {},
    CustomEvent: class { constructor(type, opts) { this.type = type; this.detail = opts?.detail; } },
    initializeApp: () => ({}), initializeAppCheck: () => ({}), ReCaptchaEnterpriseProvider: class {},
    getAuth: () => auth, getFirestore: () => ({}), GoogleAuthProvider: class { setCustomParameters() {} },
    browserSessionPersistence: "session", browserLocalPersistence: "local",
    setPersistence: async (_, value) => { calls.push(["persist", value]); },
    onAuthStateChanged: (_, cb) => { callbacks.auth = cb; },
    signInWithPopup: async () => { calls.push(["popup"]); auth.currentUser = user; await callbacks.auth(user); return { user }; },
    signOut: async () => { calls.push(["signOut"]); auth.currentUser = null; },
    doc: (_, ...p) => p, getDocFromServer, getDoc: getDocFromServer,
    setDoc: async () => {}, serverTimestamp: () => ({}),
    collection: (_, name) => name, where: (...args) => args, query: (name, ...restricciones) => ({ name, restricciones }),
    getDocsFromServer: async ({name, restricciones}) => {
      calls.push(["serverQuery", name, restricciones]);
      if (!network) throw Object.assign(Error("offline"), { code: "unavailable" });
      const estado = restricciones.find(r => r[0] === "estado");
      if (name === "asignaciones_docentes" && estado?.[1] === "in" && falloCombinada)
        throw Object.assign(Error("index"), { code: "failed-precondition" });
      return { forEach(cb) {
        if (name === "asignaciones_docentes") asignaciones
          .filter(d => !estado || (estado[1] === "in" ? estado[2].includes(d.data().estado) : d.data().estado === estado[2]))
          .forEach(cb);
      } };
    },
    obtenerCicloVigente: async () => 2026,
    Swal: { fire: async () => ({ isConfirmed: true }) }
  };
  const load = async () => {
    const source = stripImports(read(login ? "assets/js/firebase-auth.js" : "assets/js/proteger-portal.js"));
    await vm.runInNewContext("(async()=>{" + source + "\n})()", context);
  };
  return { f, callbacks, eventHandlers, ids, calls, auth, document, window, load,
    setProfile(v) { data = v; }, setNetwork(v) { network = v; }, setTempRole(v) { temporalElevado = v; },
    setAsignaciones(v) { asignaciones = v; },
    setFalloCombinada(v) { falloCombinada = v; }, setPausaPerfil(v) { pausaPerfil = v; } };
}

test("login opt-in: OAuth temporal, validación del servidor y después persistencia local", async () => {
  const h = harness();
  await h.load();
  h.ids.get("mantenerSesionPersonal").checked = true;
  await h.ids.get("btnGoogle").events.get("click")();
  assert.equal(h.f.g.consultar(user).modo, "personal");
  assert.deepEqual(h.calls.filter(c => c[0] === "persist").map(c => c[1]), ["session", "local"]);
  assert.ok(h.calls.findIndex(c => c[0] === "server") < h.calls.findIndex(c => c[1] === "local"));
});

test("login por defecto o cuenta con permiso administrativo temporal: no local", async () => {
  for (const opts of [{}, { tempRole: true }, { profile: role("DOCENTE", { roles: ["DOCENTE", "DIRECCION"] }) }]) {
    const h = harness(opts);
    await h.load();
    h.ids.get("mantenerSesionPersonal").checked = Object.keys(opts).length > 0;
    await h.ids.get("btnGoogle").events.get("click")();
    assert.equal(h.f.g.consultar(user).modo, "temporal");
    assert.equal(h.calls.some(c => c[0] === "persist" && c[1] === "local"), false);
  }
});

test("login restaura personal vigente sin seleccionar Google; cuenta sin marca debe salir", async () => {
  const h = harness({ currentUser: user, mode: "personal" });
  await h.load();
  await h.callbacks.auth(user);
  assert.equal(h.f.g.consultar(user).modo, "personal");
  assert.equal(h.calls.some(c => c[0] === "popup" || c[0] === "signOut" || c[1] === "session"), false);
  const old = harness({ currentUser: user });
  await old.load();
  assert.equal(old.calls.some(c => c[0] === "signOut"), true);
});

test("portal desbloquea después de servidor; retorno verifica sin recrear datos; offline bloquea", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load();
  await h.callbacks.auth(user);
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
  assert.equal(h.window.portalUsuario.rol, "DOCENTE");
  h.document.visibilityState = "hidden";
  h.eventHandlers.visibilitychange();
  assert.equal(h.ids.get("estadoSesionPortal").hidden, false);
  h.document.visibilityState = "visible";
  // El callback es síncrono y delega la verificación asíncrona.
  h.eventHandlers.visibilitychange();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
  assert.equal(h.calls.filter(c => c[0] === "event" && c[1] === "portalUsuarioListo").length, 1);
  h.setNetwork(false);
  h.eventHandlers.offline();
  assert.equal(h.ids.get("estadoSesionPortal").hidden, false);
  h.setNetwork(true);
  h.eventHandlers.online();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
});

test("portal vencido antes de reabrir o perfil dado de baja durante pausa: cerrar sesión", async () => {
  const expired = harness({ page: "portal", currentUser: user, mode: "personal" });
  expired.f.advance(policy.INACTIVIDAD_PERSONAL);
  await expired.load();
  await expired.callbacks.auth(user);
  assert.equal(expired.calls.some(c => c[0] === "signOut"), true);
  assert.equal(expired.ids.get("estadoSesionPortal").hidden, false);

  const active = harness({ page: "portal", currentUser: user, mode: "personal" });
  await active.load();
  await active.callbacks.auth(user);
  active.setProfile(role("DOCENTE", { estado: "INACTIVO" }));
  active.f.advance(300000);
  active.eventHandlers.visibilitychange();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(active.calls.some(c => c[0] === "signOut"), true);
  assert.equal(active.window.portalUsuario, undefined);
});

test("portal personal con privilegio temporal nuevo: no conserva la credencial", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load();
  await h.callbacks.auth(user);
  h.setTempRole(true);
  h.f.advance(300000);
  h.eventHandlers.visibilitychange();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.calls.some(c => c[0] === "signOut"), true);
  assert.equal(h.f.g.consultar(user).estado, "ausente");
});


test("portal personal: cambios en asignaciones autorizadas invalidan datos abiertos", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  h.setAsignaciones([{ id: "asig1", data: () => ({ cursoId: "4-C", espacioId: "AUT", estado: "ACTIVA" }) }]);
  await h.load();
  await h.callbacks.auth(user);
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
  h.setAsignaciones([]);
  h.f.advance(300000);
  h.eventHandlers.visibilitychange();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.calls.some(c => c[0] === "signOut"), true);
  assert.equal(h.window.portalUsuario, undefined);
});

test("checkbox inicial sin selección y gate presente en cada portal", () => {
  const html = read("login.html");
  const checkbox = html.match(/<input[^>]*id="mantenerSesionPersonal"[^>]*>/)[0];
  assert.doesNotMatch(checkbox, /\bchecked\b/);
  assert.match(checkbox, /autocomplete="off"/);
  for (const page of ["admin", "alumnos", "docentes", "docentes-apoyo", "gestion"]) {
    const html = read(page + "/index.html");
    assert.match(html, /<body data-sesion-bloqueada="true"/);
    assert.match(html, /id="estadoSesionPortal"/);
    assert.match(html, page === "docentes" ? /proteger-portal\.js\?v=sira-offline-1/ : /proteger-portal\.js\?v=pwa-sesion-4/);
  }
});

test("solicitud de alumno nunca promueve persistencia, incluso con checkbox marcado", async () => {
  const h = harness();
  await h.load();
  h.ids.get("mantenerSesionPersonal").checked = true;
  await h.ids.get("btnGoogleSolicitud").events.get("click")();
  assert.equal(h.f.g.consultar(user).modo, "temporal");
  assert.equal(h.calls.some(c => c[1] === "local"), false);
  assert.equal(h.calls.some(c => c[0] === "server" && c[1] === "usuarios"), false);
});

test("portal personal mantiene bloqueada la vista ante error transitorio y reintenta sin popup", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load();
  h.setNetwork(false);
  await h.callbacks.auth(user);
  assert.equal(h.ids.get("estadoSesionPortal").hidden, false);
  assert.equal(h.calls.some(c => c[0] === "signOut"), false);
  h.setNetwork(true);
  h.eventHandlers.online();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
  assert.equal(h.f.g.consultar(user).modo, "personal");
});

const settle = () => new Promise(resolve => setImmediate(resolve));
const lecturas = h => h.calls.filter(c => c[0] === "server" || c[0] === "serverQuery").length;
async function volver(h) {
  h.document.visibilityState = "hidden";
  h.eventHandlers.visibilitychange();
  assert.equal(h.ids.get("estadoSesionPortal").hidden, false);
  h.document.visibilityState = "visible";
  h.eventHandlers.visibilitychange();
  h.eventHandlers.focus();
  await settle();
}

test("portal personal: retornos breves no generan lecturas ni amplían los cinco minutos", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load();
  await h.callbacks.auth(user);
  const inicial = lecturas(h);
  assert.equal(inicial, 5);
  for (let i = 0; i < 5; i++) {
    h.f.advance(50000);
    await volver(h);
    assert.equal(lecturas(h), inicial);
    assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
  }
  h.f.advance(50000);
  await volver(h);
  assert.equal(lecturas(h), inicial * 2);
  assert.equal(h.calls.filter(c => c[0] === "event" && c[1] === "portalUsuarioListo").length, 1);
  assert.equal(h.f.g.consultar(user).actividad, h.f.clock() - 300000);
});

test("portal personal: reconexión y retorno BFCache exigen servidor aunque falten segundos", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load();
  await h.callbacks.auth(user);
  const inicial = lecturas(h);
  h.f.advance(1000);
  h.setNetwork(false);
  h.eventHandlers.offline();
  h.setNetwork(true);
  h.eventHandlers.online();
  await settle();
  assert.equal(lecturas(h), inicial * 2);
  h.eventHandlers.pageshow({ persisted: true });
  await settle();
  assert.equal(lecturas(h), inicial * 3);
});

test("sesión temporal privilegiada conserva revalidación completa en cada retorno", async () => {
  for (const profile of [role("DOCENTE", { roles: ["DOCENTE", "DIRECCION"] }), role("DOCENTE", { roles: ["DOCENTE", "PRECEPTORIA"] })]) {
    const h = harness({ page: "portal", currentUser: user, mode: "temporal", profile });
    await h.load();
    await h.callbacks.auth(user);
    const inicial = lecturas(h);
    assert.ok(inicial > 0);
    h.f.advance(1000);
    await volver(h);
    assert.equal(lecturas(h), inicial * 2);
  }
});

test("asignaciones: combinación exacta de ambos estados y fallback por índice sin nuevos permisos", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  h.setAsignaciones([
    { id: "a", data: () => ({ estado: "ACTIVA", cursoId: "4-C" }) },
    { id: "b", data: () => ({ estado: "ACTIVO", cursoId: "4-A" }) },
  ]);
  await h.load();
  await h.callbacks.auth(user);
  const consultas = () => h.calls.filter(c => c[0] === "serverQuery" && c[1] === "asignaciones_docentes");
  assert.equal(consultas().length, 1);
  assert.equal(JSON.stringify(consultas()[0][2].at(-1)), JSON.stringify(["estado", "in", ["ACTIVA", "ACTIVO"]]));
  h.setFalloCombinada(true);
  h.f.advance(300000);
  await volver(h);
  assert.equal(consultas().length, 4);
  assert.equal(h.calls.some(c => c[0] === "signOut"), false);
  h.f.advance(300000);
  await volver(h);
  assert.equal(consultas().length, 6);
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
});

test("revalidación en curso: visibilidad y foco no disparan un segundo ciclo de lecturas", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load();
  await h.callbacks.auth(user);
  const inicial = lecturas(h);
  let liberar;
  h.setPausaPerfil(new Promise(resolve => { liberar = resolve; }));
  h.f.advance(300000);
  h.eventHandlers.visibilitychange();
  h.eventHandlers.focus();
  h.eventHandlers.visibilitychange();
  assert.equal(lecturas(h), inicial + 1);
  liberar();
  await settle();
  assert.equal(lecturas(h), inicial * 2);
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
});

test("una reconexión durante comprobación invalida el resultado anterior", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load();
  await h.callbacks.auth(user);
  const inicial = lecturas(h);
  let liberar;
  h.setPausaPerfil(new Promise(resolve => { liberar = resolve; }));
  h.f.advance(300000);
  h.eventHandlers.visibilitychange();
  h.setNetwork(false);
  h.eventHandlers.offline();
  h.setNetwork(true);
  h.eventHandlers.online();
  assert.equal(h.ids.get("estadoSesionPortal").hidden, false);
  liberar();
  await settle();
  assert.equal(lecturas(h), inicial * 3);
  assert.equal(h.ids.get("estadoSesionPortal").hidden, true);
});

test("no reutilizar autorización si se revocó marca de sesión o si retrocede reloj", async () => {
  for (const invalidar of [
    h => h.f.g.cerrar(user),
    h => h.f.advance(-1000)
  ]) {
    const h = harness({ page: "portal", currentUser: user, mode: "personal" });
    await h.load();
    await h.callbacks.auth(user);
    invalidar(h);
    h.eventHandlers.visibilitychange();
    await settle();
    assert.equal(h.calls.some(c => c[0] === "signOut"), true);
    assert.equal(h.ids.get("estadoSesionPortal").hidden, false);
  }
});

test("sesión docente temporal ordinaria evita consultas en retornos breves sin ampliar la inactividad", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "temporal" });
  await h.load(); await h.callbacks.auth(user);
  const inicial = lecturas(h);
  h.f.advance(1000); await volver(h);
  assert.equal(lecturas(h), inicial);
  assert.equal(h.f.g.consultar(user).modo, "temporal");
  h.f.advance(299000); await volver(h);
  assert.equal(lecturas(h), inicial * 2);
});
test("captura nativa: foco breve no repite consulta; pausa prolongada sí", async () => {
  const h = harness({ page: "portal", currentUser: user, mode: "personal" });
  await h.load(); await h.callbacks.auth(user);
  const inicial = lecturas(h);
  h.f.advance(301000);
  h.eventHandlers.blur(); h.f.advance(2000); h.eventHandlers.focus(); await settle();
  assert.equal(lecturas(h), inicial);
  h.eventHandlers.blur(); h.f.advance(300001); h.eventHandlers.focus(); await settle();
  assert.equal(lecturas(h), inicial * 2);
});
test("cuenta privilegiada: diálogo nativo breve no equivale a un retorno de segundo plano", async () => {
  const h = harness({page:"portal",currentUser:user,mode:"temporal",profile:role("DOCENTE",{roles:["DOCENTE","DIRECCION"]})});
  await h.load(); await h.callbacks.auth(user);
  const inicial=lecturas(h);
  h.f.advance(31000);
  h.eventHandlers.blur(); h.f.advance(1000); h.eventHandlers.focus(); await settle();
  assert.equal(lecturas(h),inicial);
  h.eventHandlers.blur(); h.f.advance(30000); h.eventHandlers.focus(); await settle();
  assert.equal(lecturas(h),inicial*2);
  await volver(h);
  assert.equal(lecturas(h),inicial*3);
});
