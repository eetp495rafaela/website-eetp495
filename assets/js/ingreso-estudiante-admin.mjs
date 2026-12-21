// Primera asignación de 1° año. Sin modificar el alta del usuario ni el historial privado.
import { interpretarConfiguracion } from "./ciclo-lectivo-core.mjs";
import { claveAuditoriaMovimiento, COLECCION_MOVIMIENTOS } from "./cambio-ciclo-movimientos-firestore.mjs?v=ingresantes-20261221";
import { COLECCION_RESUMEN_MOVIMIENTOS, esResumenIngreso } from "./resumen-movimientos-gestion-core.mjs?v=ingresantes-20261221";

export function puedeMarcarIngresante(perfil,anio,ciclo,cicloVigente) {
  return perfil?.rol==="ALUMNO" && perfil.estado==="ACTIVO" && perfil.tipoVinculo==="CURSANDO"
    && !perfil.cursoId && !perfil.cursoAnio && !perfil.cursoDivision && !perfil.grupoTaller
    && Number(anio)===1 && Number.isInteger(cicloVigente) && Number.isInteger(ciclo)
    && ciclo>=2021 && ciclo<=2100 && [cicloVigente,cicloVigente+1].includes(ciclo);
}

export async function asignarIngresante({db,estudianteId,cursoId,division,grupoTaller,cicloDestino,sdk}) {
  const {doc,runTransaction,serverTimestamp}=sdk;
  if (!estudianteId || !cursoId || !division || !["G1","G2","",null].includes(grupoTaller) ||
      !Number.isInteger(cicloDestino)) throw new Error("Completá los datos válidos del ingreso.");
  const clave=await claveAuditoriaMovimiento(estudianteId,cicloDestino-1);
  return runTransaction(db,async tx=>{
    const ref=doc(db,"usuarios",estudianteId);
    const resumenRef=doc(db,COLECCION_RESUMEN_MOVIMIENTOS,clave);
    const [perfil,config,curso,auditoria,resumen]=await Promise.all([
      tx.get(ref),
      tx.get(doc(db,"configuracion_institucional","ciclo_lectivo")),
      tx.get(doc(db,"cursos",cursoId)),
      tx.get(doc(db,COLECCION_MOVIMIENTOS,clave)),
      tx.get(resumenRef)
    ]);
    const cicloVigente=interpretarConfiguracion(config.exists()?config.data():null);
    if(!perfil.exists() || !puedeMarcarIngresante(perfil.data(),1,cicloDestino,cicloVigente)) {
      throw new Error("Solo se puede marcar como ingresante a un estudiante activo y cursando, sin asignación previa, para 1° año del ciclo vigente o siguiente.");
    }
    if(!curso.exists() || curso.data().estado!=="ACTIVO" || Number(curso.data().anio)!==1 ||
        String(curso.data().division||"").trim().toUpperCase()!==division) throw new Error("El curso de primer año cambió o ya no está activo.");
    if(auditoria.exists() || resumen.exists()) throw new Error("Ya existe un movimiento para este estudiante y ciclo. Revisá su matrícula antes de continuar.");
    tx.update(ref,{cursoId,cicloLectivo:cicloDestino,cursoAnio:1,cursoDivision:division,
      cursoNombre:curso.data().nombre||`1° ${division}`,grupoTaller:grupoTaller||null,actualizadoEn:serverTimestamp()});
    tx.set(resumenRef,{cicloDestino,estado:"APLICADO",tipo:"INGRESANTE",cursoId});
    return {cicloVigente,cicloDestino};
  });
}

// Corrige división/grupo de un ingresante anticipado sin tocar registros de Taller
// del año todavía vigente. El ingreso pertenece al primer año y ciclo registrados.
export async function editarIngresoAnticipado({db,estudiante,curso,anio,division,grupoTaller,cicloDestino,sdk}) {
  if (Number(estudiante?.cursoAnio)!==1 || !Number.isInteger(Number(estudiante.cicloLectivo)) || Number(estudiante.cicloLectivo)<2021) {
    return {esIngreso:false,actualizado:false};
  }
  const cicloOrigen=Number(estudiante.cicloLectivo);
  const {doc,runTransaction,serverTimestamp}=sdk;
  const clave=await claveAuditoriaMovimiento(estudiante.correo,cicloOrigen-1);
  return runTransaction(db,async tx=>{
    const [resumen,config,perfil,destino]=await Promise.all([
      tx.get(doc(db,COLECCION_RESUMEN_MOVIMIENTOS,clave)),
      tx.get(doc(db,"configuracion_institucional","ciclo_lectivo")),
      tx.get(doc(db,"usuarios",estudiante.correo)),
      tx.get(doc(db,"cursos",curso.id))
    ]);
    if(!esResumenIngreso(resumen.data(),cicloOrigen)) return {esIngreso:false,actualizado:false};
    const vigente=interpretarConfiguracion(config.data());
    if(cicloDestino!==cicloOrigen || anio!==1 || cicloOrigen<vigente || cicloOrigen>vigente+1) {
      throw new Error("El ingreso registrado corresponde a 1° año y al ciclo seleccionado originalmente. Esta edición solo permite corregir división o grupo.");
    }
    const actual=perfil.data(),d=destino.data();
    if(!actual || actual.rol!=="ALUMNO" || actual.estado!=="ACTIVO" || actual.tipoVinculo!=="CURSANDO" ||
       Number(actual.cicloLectivo)!==cicloOrigen || actual.cursoId!==estudiante.cursoId ||
       (actual.grupoTaller||"")!==(estudiante.grupoTaller||"") || Number(actual.cursoAnio)!==1 ||
       !d || d.estado!=="ACTIVO" || Number(d.anio)!==1 || String(d.division||"").trim().toUpperCase()!==division ||
       !["G1","G2","",null].includes(grupoTaller)) throw new Error("La matrícula o el curso cambiaron. Volvé a consultar.");
    // Una vez activado el ciclo se conserva la movilidad habitual de Taller.
    if(cicloOrigen===vigente) return {esIngreso:true,actualizado:false};
    tx.update(doc(db,"usuarios",estudiante.correo),{cursoId:curso.id,cursoAnio:1,cursoDivision:division,
      cursoNombre:d.nombre||`1° ${division}`,grupoTaller:grupoTaller||null,actualizadoEn:serverTimestamp()});
    return {esIngreso:true,actualizado:true};
  });
}
