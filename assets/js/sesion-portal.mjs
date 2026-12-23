/* Política de sesión local. No almacena tokens ni otorga permisos. */
export const CLAVE_PERSONAL = "eetp495-sesion-personal-v1";
export const CLAVE_TEMPORAL = "eetp495-sesion-temporal-v1";
export const INACTIVIDAD_TEMPORAL = 15 * 60 * 1000;
export const INACTIVIDAD_PERSONAL = 12 * 60 * 60 * 1000;
const ROLES_PERSONALES = new Set(["DOCENTE", "DOCENTE_APOYO", "ALUMNO"]);
const normalizar = (value) => String(value || "").trim().toUpperCase();

export function permiteSesionPersonal(perfil, rolesEfectivos, temporalVerificada, ahora = Date.now()) {
  const roles = [perfil?.rol, ...(Array.isArray(perfil?.roles) ? perfil.roles : []), ...rolesEfectivos]
    .map(normalizar).filter(Boolean);
  if (!roles.length || !roles.every((rol) => ROLES_PERSONALES.has(rol))) return false;
  if (new Set(roles).size !== 1) return false;
  if (normalizar(perfil?.estado) !== "ACTIVO" || (roles.includes("DOCENTE") && !temporalVerificada)) return false;
  if (perfil?.fechaFinAcceso) {
    const fin = new Date(String(perfil.fechaFinAcceso).trim() + "T23:59:59").getTime();
    if (!Number.isFinite(fin) || ahora > fin) return false;
  }
  return true;
}

export function identidadSesion(user) {
  const uid = String(user?.uid || "");
  const inicio = String(user?.metadata?.lastSignInTime || "");
  return uid ? { uid, inicio } : null;
}

function coincide(record, user) {
  const id = identidadSesion(user);
  return !!(id && record && record.uid === id.uid && record.inicio === id.inicio);
}

export function limiteInactividad(modo) {
  return modo === "personal" ? INACTIVIDAD_PERSONAL : INACTIVIDAD_TEMPORAL;
}

function leer(storage, key) {
  try {
    const raw = storage()?.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function escribir(storage, key, record) {
  try {
    const s = storage();
    if (!s) return false;
    s.setItem(key, JSON.stringify(record));
    return true;
  } catch { return false; }
}

function eliminar(storage, key, user) {
  try {
    const s = storage();
    if (s && coincide(leer(storage, key), user)) s.removeItem(key);
  } catch { /* Sin persistencia si el navegador bloquea el almacenamiento. */ }
}

export function crearGestorSesion({ local, temporal, ahora = Date.now }) {
  function consultar(user) {
    const candidates = [[local, CLAVE_PERSONAL, "personal"], [temporal, CLAVE_TEMPORAL, "temporal"]];
    for (const [storage, key, modo] of candidates) {
      const record = leer(storage, key);
      if (!coincide(record, user)) continue;
      const fecha = ahora();
      if (record.modo !== modo || !Number.isFinite(record.actividad) ||
          record.actividad > fecha || fecha - record.actividad >= limiteInactividad(modo) ||
          (modo === "personal" && !record.inicio)) {
        return { estado: "vencida", modo };
      }
      return { estado: "vigente", modo, actividad: record.actividad,
        restante: limiteInactividad(modo) - (fecha - record.actividad) };
    }
    return { estado: "ausente" };
  }

  function iniciar(user, modo) {
    const id = identidadSesion(user);
    if (!id || !["personal", "temporal"].includes(modo) || (modo === "personal" && !id.inicio)) return false;
    const destino = modo === "personal" ? local : temporal;
    const key = modo === "personal" ? CLAVE_PERSONAL : CLAVE_TEMPORAL;
    if (!escribir(destino, key, { ...id, modo, actividad: ahora() })) return false;
    eliminar(modo === "personal" ? temporal : local,
      modo === "personal" ? CLAVE_TEMPORAL : CLAVE_PERSONAL, user);
    return true;
  }

  function actividad(user) {
    const actual = consultar(user);
    if (actual.estado !== "vigente") return actual;
    const storage = actual.modo === "personal" ? local : temporal;
    const key = actual.modo === "personal" ? CLAVE_PERSONAL : CLAVE_TEMPORAL;
    const record = leer(storage, key);
    if (!coincide(record, user)) return { estado: "ausente" };
    const fecha = ahora();
    if (record.modo !== actual.modo || !Number.isFinite(record.actividad) ||
        record.actividad > fecha || fecha - record.actividad >= limiteInactividad(actual.modo)) {
      return { estado: "vencida", modo: actual.modo };
    }
    // No resucitar una sesión vencida ni reemplazar una cuenta de otra pestaña.
    if (!escribir(storage, key, { ...record, actividad: fecha })) return { estado: "ausente" };
    return consultar(user);
  }

  function cerrar(user) {
    eliminar(local, CLAVE_PERSONAL, user);
    eliminar(temporal, CLAVE_TEMPORAL, user);
  }

  return { consultar, iniciar, actividad, cerrar };
}

export const gestorSesionPortal = crearGestorSesion({
  local: () => window.localStorage,
  temporal: () => window.sessionStorage
});

export function esErrorConexion(error, online = true) {
  return online === false || ["unavailable", "deadline-exceeded", "cancelled", "network-request-failed", "auth/network-request-failed"]
    .includes(error?.code);
}
