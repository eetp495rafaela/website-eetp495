// Primera asignación en la escuela (1° a 6° año). Sin modificar el alta del usuario ni el historial privado.
import { interpretarConfiguracion } from "./ciclo-lectivo-core.mjs";
import { claveAuditoriaMovimiento, COLECCION_MOVIMIENTOS } from "./cambio-ciclo-movimientos-firestore.mjs?v=matricula-20261221";
import { COLECCION_RESUMEN_MOVIMIENTOS, esResumenIngreso } from "./resumen-movimientos-gestion-core.mjs?v=matricula-20261221";

// Alta de usuario sin ningún dato académico: elegibilidad estricta del lote.
export function esAltaSinMatricula(perfil) {
  return perfil?.rol === "ALUMNO" && perfil.estado === "ACTIVO" &&
    perfil.tipoVinculo === "CURSANDO" &&
    ["cursoId", "cursoAnio", "cursoDivision", "cursoNombre", "grupoTaller", "cicloLectivo"]
      .every(campo => perfil[campo] == null || String(perfil[campo]).trim() === "");
}

export function tipoIngresoDisponible(perfil,anio,ciclo,cicloVigente) {
  const elegible=perfil?.rol==="ALUMNO" && perfil.estado==="ACTIVO" && perfil.tipoVinculo==="CURSANDO"
    && !perfil.cursoId && !perfil.cursoAnio && !perfil.cursoDivision && !perfil.grupoTaller
    && Number.isInteger(Number(anio)) && Number(anio)>=1 && Number(anio)<=6
    && Number.isInteger(cicloVigente) && Number.isInteger(ciclo)
    && ciclo>=2021 && ciclo<=2100 && [cicloVigente,cicloVigente+1].includes(ciclo);
  return elegible ? (Number(anio)===1 ? "INGRESANTE" : "DE_OTRA_ESCUELA") : null;
}
export function puedeMarcarIngresante(perfil,anio,ciclo,cicloVigente) {
  return tipoIngresoDisponible(perfil,anio,ciclo,cicloVigente)==="INGRESANTE";
}

export async function asignarIngresante(args) {
  return asignarMatriculaInicial({...args,tipo:args.tipo ?? "INGRESANTE"});
}

// El mismo camino para alta+matrícula atómicas y para asignar a un usuario ya creado.
export async function asignarMatriculaInicial({db,estudianteId,cursoId,division,grupoTaller,cicloDestino,tipo=null,anio=1,sdk,nuevoPerfil=null,cicloEsperado=null,complemento=null,soloSinDatosAcademicos=false}) {
  const {doc,runTransaction,serverTimestamp}=sdk;
  if (!estudianteId || !cursoId || !division || !["G1","G2","",null].includes(grupoTaller) ||
      !Number.isInteger(cicloDestino) || ![null,"INGRESANTE","DE_OTRA_ESCUELA"].includes(tipo)) throw new Error("Completá los datos válidos del ingreso.");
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
    const entrada = nuevoPerfil || perfil.data();
    if ((cicloEsperado!==null && cicloEsperado!==cicloVigente) ||
        (nuevoPerfil ? perfil.exists() : !perfil.exists()) ||
        !tipoIngresoDisponible(entrada,anio,cicloDestino,cicloVigente) ||
        (soloSinDatosAcademicos && !esAltaSinMatricula(entrada)) ||
        (tipo!==null && tipoIngresoDisponible(entrada,anio,cicloDestino,cicloVigente)!==tipo)) {
      throw new Error("La clasificación requiere una primera asignación de un estudiante activo y cursando, en el ciclo vigente o siguiente: INGRESANTE en 1° y DE OTRA ESCUELA de 2° a 6°.");
    }
    if(!curso.exists() || curso.data().estado!=="ACTIVO" || Number(curso.data().anio)!==anio ||
        String(curso.data().division||"").trim().toUpperCase()!==division) throw new Error("El curso seleccionado cambió o ya no está activo.");
    if(auditoria.exists() || resumen.exists()) throw new Error("Ya existe un movimiento para este estudiante y ciclo. Revisá su matrícula antes de continuar.");
    const matricula={cursoId,cicloLectivo:cicloDestino,cursoAnio:anio,cursoDivision:division,
      cursoNombre:curso.data().nombre||`${anio}° ${division}`,grupoTaller:grupoTaller||null,actualizadoEn:serverTimestamp()};
    if(nuevoPerfil) tx.set(ref,{...nuevoPerfil,...matricula});
    else {
      const adicionales={};
      if(complemento) for(const k of ["nombreCompleto","dni"])if(!String(entrada[k]??"").trim() && complemento[k]) adicionales[k]=complemento[k];
      tx.update(ref,{...adicionales,...matricula});
    }
    if(tipo) tx.set(resumenRef,{cicloDestino,estado:"APLICADO",tipo,cursoId,...(tipo==="DE_OTRA_ESCUELA"?{cursoAnio:anio}:{})});
    return {cicloVigente,cicloDestino};
  });
}

// Corrige división/grupo de un ingresante anticipado sin tocar registros de Taller
// del año todavía vigente. El ingreso pertenece al año y ciclo registrados.
export async function editarIngresoAnticipado({db,estudiante,curso,anio,division,grupoTaller,cicloDestino,sdk}) {
  if (![1,2,3,4,5,6].includes(Number(estudiante?.cursoAnio)) || !Number.isInteger(Number(estudiante.cicloLectivo)) || Number(estudiante.cicloLectivo)<2021) {
    return {esIngreso:false,actualizado:false};
  }
  const cicloOrigen=Number(estudiante.cicloLectivo);
  const {doc,runTransaction,serverTimestamp}=sdk;
  const clave=await claveAuditoriaMovimiento(estudiante.correo,cicloOrigen-1);
  return runTransaction(db,async tx=>{
    const resumen=await tx.get(doc(db,COLECCION_RESUMEN_MOVIMIENTOS,clave));
    if(!esResumenIngreso(resumen.data(),cicloOrigen)) return {esIngreso:false,actualizado:false};
    const [config,perfil,destino]=await Promise.all([
      tx.get(doc(db,"configuracion_institucional","ciclo_lectivo")),
      tx.get(doc(db,"usuarios",estudiante.correo)),
      tx.get(doc(db,"cursos",curso.id))
    ]);
    const vigente=interpretarConfiguracion(config.data());
    const anioRegistrado=resumen.data().tipo==="INGRESANTE"?1:resumen.data().cursoAnio;
    if(cicloDestino!==cicloOrigen || anio!==anioRegistrado || cicloOrigen<vigente || cicloOrigen>vigente+1) {
      throw new Error("El ingreso registrado corresponde al año y ciclo seleccionados originalmente. Esta edición solo permite corregir división o grupo.");
    }
    const actual=perfil.data(),d=destino.data();
    if(!actual || actual.rol!=="ALUMNO" || actual.estado!=="ACTIVO" || actual.tipoVinculo!=="CURSANDO" ||
       Number(actual.cicloLectivo)!==cicloOrigen || actual.cursoId!==estudiante.cursoId ||
       (actual.grupoTaller||"")!==(estudiante.grupoTaller||"") || Number(actual.cursoAnio)!==anioRegistrado ||
       !d || d.estado!=="ACTIVO" || Number(d.anio)!==anioRegistrado || String(d.division||"").trim().toUpperCase()!==division ||
       !["G1","G2","",null].includes(grupoTaller)) throw new Error("La matrícula o el curso cambiaron. Volvé a consultar.");
    // Una vez activado el ciclo se conserva la movilidad habitual de Taller.
    if(cicloOrigen===vigente) return {esIngreso:true,actualizado:false};
    tx.update(doc(db,"usuarios",estudiante.correo),{cursoId:curso.id,cursoAnio:anioRegistrado,cursoDivision:division,
      cursoNombre:d.nombre||`${anioRegistrado}° ${division}`,grupoTaller:grupoTaller||null,actualizadoEn:serverTimestamp()});
    return {esIngreso:true,actualizado:true};
  });
}
