// EST-01: lógica pura; sin acceso a Firebase ni a datos reales.
const tiene=(o,k)=>Object.prototype.hasOwnProperty.call(o||{},k);
export const camposAcademicos=[...([1,2,3].flatMap(t=>[...([1,2,3].map(e=>`trim${t}Espacio${e}`)),`trim${t}Resultado`])), 'calificacionFinal','diciembre','febrero'];
export const camposTraslado=camposAcademicos.slice(0,4);
const camposPosteriores=camposAcademicos.slice(4);
export function validarPrimerTrimestre(periodos,fecha){
  const iso=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  if(!iso(fecha)||!iso(periodos?.trimestre1Inicio)||!iso(periodos?.trimestre1Fin)||fecha<periodos.trimestre1Inicio||fecha>periodos.trimestre1Fin)throw Error('Los cambios de curso o grupo sólo se realizan durante el primer trimestre del ciclo vigente.');
}
const cerrado=(r,t)=>r.cierresTrimestres?.[t]?.estado==='CERRADO';
const finalCerrado=r=>r.cierreFinal?.estado==='CERRADO';
const grupoValido=g=>['G1','G2'].includes(g);
const falla=m=>{throw new Error(m);};
const lista=(r,k)=>{if(!Array.isArray(r[k]))falla('Matrícula sin certificar: actualizá el registro desde Soporte.');return r[k];};
function validarRegistro(r,id,ciclo,curso,anio){
  if(r.cicloLectivo!==ciclo||r.cursoId!==curso||r.cursoAnio!==anio)falla('El registro no corresponde al ciclo y curso vigentes.');
  if(Object.keys(r.recuperatoriosBase||{}).length||Object.keys(r.recuperatorios||{}).length)falla('Hay una convocatoria de recuperatorios registrada. El traslado queda bloqueado para no alterar su nómina histórica.');
  const a=lista(r,'alumnosObligatorios'),b=lista(r,'alumnosExceptuados'),keys=Object.keys(r.alumnos||{});
  if(new Set([...a,...b]).size!==a.length+b.length||a.length+b.length!==keys.length||keys.some(k=>!a.includes(k)&&!b.includes(k)))falla('Matrícula inconsistente: actualizá el registro desde Soporte.');
  if(!id)falla('Estudiante sin identificador.');
  if(camposPosteriores.some(k=>tiene(r[k],id))||cerrado(r,2)||cerrado(r,3)||finalCerrado(r))falla('Existen calificaciones o cierres posteriores al primer trimestre. No se realizará el traslado.');
}
const espacios=r=>[1,2,3].map(e=>r[`espacio${e}Id`]);
function campoOrigen(campo,origen,destino){
  const m=/^trim([123])Espacio([123])$/.exec(campo);
  if(!m)return campo;
  const espacio=destino[`espacio${m[2]}Id`];
  return `trim${m[1]}Espacio${espacios(origen).indexOf(espacio)+1}`;
}
export function planificarMovilidad({id,ciclo,cursoOrigen,cursoDestino,anio,grupoAnterior,grupoNuevo,origen,destino}){
  if(![1,2].includes(anio)||!Number.isInteger(ciclo)||!id||!cursoOrigen||!cursoDestino)falla('Traslado fuera del alcance EST-01.');
  const mismo=cursoOrigen===cursoDestino;
  if(mismo&&grupoAnterior===grupoNuevo)return {origen:null,destino:null};
  if(!origen&&!destino)return {origen:null,destino:null};
  if(!origen||!destino)falla('Inicializá los registros de calificaciones de ambos cursos antes de realizar el traslado.');
  if(!grupoValido(grupoAnterior)||!grupoValido(grupoNuevo))falla('El cambio con un grupo exceptuado de Taller requiere revisión de Soporte.');
  validarRegistro(origen,id,ciclo,cursoOrigen,anio);
  if(!tiene(origen.alumnos,id)||origen.alumnos[id].grupoTaller!==grupoAnterior||!origen.alumnosObligatorios.includes(id))falla('La nómina de origen no coincide con la ficha del estudiante. Actualizá el registro desde Soporte.');
  const alumno={...origen.alumnos[id],grupoTaller:grupoNuevo};
  if(mismo)return {origen:{alumnos:{...origen.alumnos,[id]:alumno}},destino:null};
  validarRegistro(destino,id,ciclo,cursoDestino,anio);
  if(tiene(destino.alumnos,id)||camposAcademicos.some(k=>tiene(destino[k],id)))falla('El destino ya contiene datos de este estudiante. No se sobrescribirá información.');
  const e1=espacios(origen),e2=espacios(destino);
  if(e1.some(x=>!x)||new Set(e1).size!==3||new Set(e2).size!==3||e2.some(x=>!e1.includes(x)))falla('Los espacios curriculares de Taller no coinciden.');
  if([1,2,3].some(t=>cerrado(origen,t)!==cerrado(destino,t))||finalCerrado(origen)!==finalCerrado(destino))falla('Los estados de cierre de ambos registros no coinciden. No se realizará el traslado.');
  // No se admite incorporar notas faltantes a un trimestre ya confirmado.
  for(const t of [1])if(cerrado(destino,t)&&[1,2,3].map(e=>`trim${t}Espacio${e}`).concat(`trim${t}Resultado`).some(k=>!tiene(origen[k],id)||origen[k][id]==null))falla('El estudiante tiene notas faltantes en un trimestre cerrado.');
  const salida={alumnos:{...origen.alumnos},alumnosObligatorios:origen.alumnosObligatorios.filter(x=>x!==id)};
  delete salida.alumnos[id];
  const entrada={alumnos:{...destino.alumnos,[id]:alumno},alumnosObligatorios:[...destino.alumnosObligatorios,id].sort()};
  for(const k of camposTraslado){
    if(tiene(origen[k],id)){salida[k]={...origen[k]};delete salida[k][id];}
    const desde=campoOrigen(k,origen,destino);
    if(tiene(origen[desde],id))entrada[k]={...destino[k],[id]:origen[desde][id]};
  }
  return {origen:salida,destino:entrada};
}
