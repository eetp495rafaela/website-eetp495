/** Plan puro: los registros de referentes conservan su identidad y alcance. */
const texto = (v) => String(v ?? "").trim();
const normal = (v) => texto(v).toUpperCase();
const correo = (v) => texto(v).toLowerCase();
export const esPreceptoriaActiva = (r) => normal(r?.cargo) === "PRECEPTOR" && normal(r?.estado) === "ACTIVO";
export function pertenecePreceptoria(r, persona) {
  if (normal(r?.cargo) !== "PRECEPTOR") return false;
  const id = texto(r.usuarioId);
  if (id) return Boolean(persona.id) && id === texto(persona.id);
  return Boolean(correo(persona.correo || persona.id)) && correo(r.correo) === correo(persona.correo || persona.id);
}
export function firmaPreceptoria(referentes, persona) {
  return JSON.stringify(referentes.filter(r => esPreceptoriaActiva(r) && pertenecePreceptoria(r, persona))
    .map(r => [texto(r.id), texto(r.cursoId)]).sort((a,b) => a.join("|").localeCompare(b.join("|"))));
}
function nombreCurso(curso) {
  return texto(curso.nombre || curso.cursoNombre) || "Curso sin nombre";
}
function compararCursos(a,b) {
  return a.nombre.localeCompare(b.nombre, "es", {numeric:true,sensitivity:"base"});
}
export function modeloPreceptoria(cursos, referentes, persona, puedeAsignar = true) {
  const activas = referentes.filter(esPreceptoriaActiva);
  const propias = activas.filter(r => pertenecePreceptoria(r, persona));
  const mapa = new Map(cursos.filter(c => texto(c.id)).map(c => [texto(c.id), {id:texto(c.id),nombre:nombreCurso(c),anio:c.anio,disponible:true}]));
  for (const r of propias) {
    const id = texto(r.cursoId);
    if (!id) throw new Error("Existe una asignación activa sin curso identificado. Revisá el registro antes de continuar.");
    if (!mapa.has(id)) mapa.set(id,{id,nombre:nombreCurso(r),anio:r.cursoAnio,disponible:false});
  }
  return [...mapa.values()].sort(compararCursos).map(c => {
    const propiasCurso=propias.filter(r => texto(r.cursoId)===c.id);
    const otros=activas.filter(r => texto(r.cursoId)===c.id && !pertenecePreceptoria(r,persona));
    return {...c,seleccionado:propiasCurso.length>0,ocupado:otros.length>0,
      responsables:[...new Set(otros.map(r=>texto(r.nombreCompleto || r.correo)||"Otro preceptor/a"))],
      duplicadoPropio:propiasCurso.length>1,
      bloqueado:propiasCurso.length===0 && (!puedeAsignar || !c.disponible || otros.length>0)};
  });
}
const instante = d => typeof d?.toMillis==="function" ? d.toMillis() : (Number(d?.seconds)||0)*1000 + (Number(d?.nanoseconds)||0)/1e6;
export function planificarPreceptoria({cursos,referentes,persona,seleccion,firmaInicial,puedeAsignar=true}) {
  if (!persona?.id && !correo(persona?.correo)) throw new Error("No se pudo identificar a la persona.");
  if (firmaInicial !== firmaPreceptoria(referentes,persona)) throw new Error("Las asignaciones de esta persona cambiaron. Cerrá y volvé a abrir Gestionar para revisarlas.");
  const elegidos = new Set(seleccion.map(texto));
  const modelo=modeloPreceptoria(cursos,referentes,persona,puedeAsignar);
  const porCurso = new Map(modelo.map(c=>[c.id,c]));
  const propias=referentes.filter(r=>pertenecePreceptoria(r,persona));
  const operaciones=[];
  for(const id of elegidos){
    const c=porCurso.get(id);
    if(!c) throw new Error("Hay un curso que ya no está disponible. Volvé a abrir Gestionar.");
    if(c.ocupado) throw new Error(c.nombre+" ya tiene otra preceptoría activa. Desasignala primero desde la persona correspondiente.");
    if(c.duplicadoPropio) throw new Error(c.nombre+" tiene más de un registro activo de esta persona. Desmarcalo y guardá antes de volver a asignarlo.");
    if(c.seleccionado) continue;
    if(c.bloqueado) throw new Error(c.nombre+" no admite una nueva asignación.");
    const anterior=propias.filter(r=>texto(r.cursoId)===id && normal(r.estado)==="INACTIVO")
      .sort((a,b)=>instante(b.actualizadoEn)-instante(a.actualizadoEn) || instante(b.creadoEn)-instante(a.creadoEn) || texto(a.id).localeCompare(texto(b.id)))[0];
    if(anterior) operaciones.push({tipo:"reactivar",id:anterior.id,cursoId:id});
    else operaciones.push({tipo:"crear",curso:cursos.find(x=>texto(x.id)===id),cursoId:id});
  }
  for (const r of propias.filter(esPreceptoriaActiva)) {
    if (!elegidos.has(texto(r.cursoId))) operaciones.push({tipo:"desactivar",id:r.id,cursoId:texto(r.cursoId)});
  }
  if(operaciones.length>500) throw new Error("Hay demasiadas modificaciones para un solo guardado. Revisá las asignaciones.");
  return operaciones;
}
