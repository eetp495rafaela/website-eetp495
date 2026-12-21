// Selección exclusivamente para Listas de Estudiantes del Portal Docente.
// No modifica el ciclo institucional ni la lógica de otros módulos.
const normalizar = valor => String(valor ?? "").trim().toUpperCase();

export function cicloMatriculaLista(alumno, cicloVigente) {
  const valor = alumno?.cicloLectivo;
  if (valor == null || String(valor).trim() === "") return cicloVigente;
  const ciclo = Number(valor);
  return Number.isInteger(ciclo) && ciclo >= 2020 && ciclo <= 2100 ? ciclo : null;
}

export function claveCursoLista(registro) {
  const id = String(registro?.cursoId ?? "").trim();
  if (id) return `ID_${id}`;
  const anio = Number(registro?.cursoAnio || 0);
  const division = normalizar(registro?.cursoDivision);
  return `${anio}_${division}`;
}

export function alumnosListaPorCiclo(alumnos,cicloConsulta,cicloVigente) {
  return alumnos.filter(a=>
    normalizar(a.rol)==="ALUMNO" &&
    normalizar(a.estado)==="ACTIVO" &&
    (normalizar(a.tipoVinculo) || normalizar(a.situacionRevista))==="CURSANDO" &&
    cicloMatriculaLista(a,cicloVigente)===cicloConsulta
  );
}

export function hayMatriculaSiguienteAsignada(alumnos,cursosSiguientes,cicloVigente) {
  if (cicloVigente >= 2100) return false;
  const claves = new Set(cursosSiguientes.map(claveCursoLista).filter(c=>c!=="0_"));
  return alumnosListaPorCiclo(alumnos,cicloVigente+1,cicloVigente)
    .some(a=>claves.has(claveCursoLista(a)));
}
