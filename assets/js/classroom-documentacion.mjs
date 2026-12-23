// Recursos independientes de los PDF. El servidor es la fuente de permisos.
export const TIPO_CLASSROOM = "AULA_CLASSROOM";
export function esAulaClassroom(item) {
  return item?.tipoDocumento === TIPO_CLASSROOM;
}
export function enlaceClassroomValido(valor) {
  const enlace = String(valor ?? "").trim();
  if (enlace.length > 2048 || !/^https:\/\/classroom\.google\.com\/[^\s<>"'\\\x00-\x1f\x7f]+$/i.test(enlace)) return "";
  try {
    const url = new URL(enlace);
    return url.protocol === "https:" && url.hostname === "classroom.google.com" &&
      !url.username && !url.password && !url.port ? url.href : "";
  } catch (_) { return ""; }
}
const escapar = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[c]);
export function enlaceAulaClassroom(item) {
  const enlace = enlaceClassroomValido(item?.enlaceClassroom);
  return enlace
    ? '<a class="btn-aula-classroom" href="' + escapar(enlace) + '" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Acceder a Classroom</a>'
    : '<span>Enlace no disponible</span>';
}
export function detalleAulaClassroom(item, incluirCurso = true) {
  const detalle = [incluirCurso ? item.curso : "", item.grupo, item.docenteNombre].filter(Boolean).join(" · ");
  return detalle ? "<small class=\"detalle-aula-classroom\">" + escapar(detalle) + "</small>" : "";
}
export async function consultarAulasClassroom(enviar, rol, idToken, mensaje) {
  if (mensaje) mensaje.textContent = "";
  try {
    const resultado = await enviar({ accion: "obtener_aulas_classroom_" + rol, idToken });
    if (!resultado.ok || !Array.isArray(resultado.aulas)) throw new Error("Consulta Classroom no disponible");
    return resultado.aulas.filter(esAulaClassroom);
  } catch (_) {
    // La consulta de PDF no se pierde si falla el servicio de Classroom.
    if (mensaje) mensaje.textContent = "No se pudieron consultar las aulas virtuales. Actualizá el listado para reintentar.";
    return [];
  }
}
