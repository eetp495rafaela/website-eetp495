// EST-02: el historial se consulta por identidad estable; nunca se reescriben clases.
const texto = valor => String(valor ?? "").trim();
const correo = valor => texto(valor).toLowerCase();
const estados = new Set(["PRESENTE", "AUSENTE", "TARDE"]);
function identificadores(registro) {
  return [registro.alumnoId, registro.estudianteId, registro.idAlumno].map(texto).filter(Boolean);
}
function crearIndice(nomina) {
  const porId = new Map(), porCorreo = new Map();
  for (const alumno of nomina) {
    const id = texto(alumno.id);
    if (!id) continue;
    const perfil = { id, nombre: texto(alumno.nombreCompleto) };
    porId.set(id, perfil);
    const email = correo(alumno.correo || id);
    if (email.includes("@")) {
      if (porCorreo.has(email) && porCorreo.get(email)?.id !== id) porCorreo.set(email, null);
      else porCorreo.set(email, perfil);
    }
  }
  return { porId, porCorreo };
}
function resolverAlumno(registro, indice) {
  const ids = identificadores(registro);
  const email = correo(registro.alumnoCorreo || registro.estudianteCorreo);
  // Con ID explícito no se permite sustituirlo por nombre, DNI o correo ajeno.
  if (ids.length) {
    if (ids.some(id => id !== ids[0])) return null;
    const alumno = indice.porId.get(ids[0]);
    if (!alumno) return null;
    if (email && indice.porCorreo.has(email) && indice.porCorreo.get(email)?.id !== alumno.id) return null;
    return alumno;
  }
  return email ? indice.porCorreo.get(email) || null : null;
}
export function filtrarHistorialAsistencia(asistencias, nomina, { cicloLectivo, tipo, desde, hasta }) {
  if (!Number.isInteger(cicloLectivo) || !tipo || !desde || !hasta || desde > hasta) return [];
  const indice = crearIndice(nomina);
  const resultado = [], clasesVistas = new Set();
  for (const clase of asistencias) {
    const id = texto(clase.id), fecha = texto(clase.fecha);
    if (!id || clasesVistas.has(id) || texto(clase.estado).toUpperCase() !== "ACTIVA" ||
        texto(clase.tipoHorario) !== tipo || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) ||
        Number(fecha.slice(0, 4)) !== cicloLectivo || fecha < desde || fecha > hasta ||
        (clase.cicloLectivo != null && clase.cicloLectivo !== "" && Number(clase.cicloLectivo) !== cicloLectivo)) continue;
    clasesVistas.add(id);
    const alumnosVistos = new Set(), registros = [];
    for (const registro of Array.isArray(clase.registros) ? clase.registros : []) {
      const alumno = resolverAlumno(registro, indice);
      const estado = texto(registro.estado).toUpperCase();
      if (!alumno || !estados.has(estado) || alumnosVistos.has(alumno.id)) continue;
      alumnosVistos.add(alumno.id);
      registros.push({ ...registro, alumnoId: alumno.id, alumnoNombre: alumno.nombre, estado });
    }
    if (registros.length) resultado.push({ ...clase, id, fecha, registros });
  }
  return resultado;
}
export function detalleHistorialAsistencia(asistencias, alumno, opciones) {
  return filtrarHistorialAsistencia(asistencias, [alumno], opciones).map(clase => ({
    asistenciaId: clase.id,
    fecha: clase.fecha,
    estado: clase.registros[0].estado,
    origen: [texto(clase.cursoNombre) || [texto(clase.cursoAnio), texto(clase.cursoDivision)].filter(Boolean).join("° ") || texto(clase.cursoId),
      texto(clase.grupoTaller || clase.registros[0].grupoTaller)].filter(Boolean).join(" · "),
  })).sort((a, b) => a.fecha.localeCompare(b.fecha) || a.asistenciaId.localeCompare(b.asistenciaId));
}


// Nómina del ciclo institucional activo para el Portal Docente. Mantener
// compatibilidad con matrículas heredadas sin ciclo, nunca inferir valores
// explícitos inválidos ni extender a la matrícula del próximo año.
export function nominaDocenteAsistenciaVigente(nomina, cicloVigente, cursoId) {
  const curso = texto(cursoId);
  if (!Number.isInteger(cicloVigente) || cicloVigente < 2020 || cicloVigente > 2100 || !curso) return [];
  return nomina.filter(alumno => {
    const raw = alumno?.cicloLectivo;
    const ciclo = raw == null || texto(raw) === "" ? cicloVigente : Number(raw);
    return Number.isInteger(ciclo) && ciclo === cicloVigente &&
      texto(alumno?.cursoId) === curso &&
      texto(alumno?.rol).toUpperCase() === "ALUMNO" &&
      texto(alumno?.estado).toUpperCase() === "ACTIVO" &&
      texto(alumno?.tipoVinculo).toUpperCase() === "CURSANDO";
  });
}
