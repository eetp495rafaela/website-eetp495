// Operaciones atómicas. SDK inyectado para validar la misma ruta en las pruebas.
import { interpretarConfiguracion, obtenerCicloSiguiente } from "./ciclo-lectivo-core.mjs";
import { prepararAplicacion, prepararReversion, analizarReversionMasiva, identificarReversion, MAX_REVERSION_MASIVA, MAX_APLICACION_MOVIMIENTOS } from "./cambio-ciclo-movimientos-core.mjs?v=resumen-gestion-20261221";

import { COLECCION_RESUMEN_MOVIMIENTOS, resumenAplicado, resumenRevertido, mismoResumen, esResumenIngreso } from "./resumen-movimientos-gestion-core.mjs?v=ingresos-escuela-20261221";

export const COLECCION_MOVIMIENTOS = "movimientos_ciclo_estudiantes";
// Identificador por estudiante y ciclo, sin guardar correo ni nombre del alumno en la auditoría.
export async function claveAuditoriaMovimiento(estudianteId,ciclo) {
  const bytes = new TextEncoder().encode(`movimientos-ciclo:${ciclo}:${estudianteId}`);
  const hash = await globalThis.crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
}
const conAuditoria = (perfil,auditoria) => perfil ? {
  ...perfil, historialMovimientosCiclo:auditoria?.historialMovimientosCiclo
} : null;
const refCiclo = (doc,db) => doc(db,"configuracion_institucional","ciclo_lectivo");
function cursoDesdeSnapshot(snap,id) { return snap.exists() ? {...snap.data(),id} : null; }
function comprobarCiclo(snap,ciclo) {
  if (interpretarConfiguracion(snap.exists() ? snap.data() : null) !== ciclo) {
    throw new Error("El ciclo lectivo vigente cambió. Volvé a consultar antes de confirmar.");
  }
}

export async function aplicarMovimientosCambioCiclo({db,movimientos,ciclo,actor,sdk}) {
  const {doc,runTransaction,serverTimestamp} = sdk;
  if (!movimientos.length || movimientos.length > MAX_APLICACION_MOVIMIENTOS || !actor) throw new Error("Operación de cambio de ciclo inválida.");
  const ids = new Set(movimientos.map(m=>m.estudiante.id));
  if (ids.size !== movimientos.length || ids.has("") || ids.has(undefined)) throw new Error("Hay estudiantes repetidos o sin identificador.");
  const cursos = [...new Set(movimientos.flatMap(m=>[m.cursoOrigen.id,...(m.cursoDestino ? [m.cursoDestino.id] : [])]))];
  const claves = new Map(await Promise.all(movimientos.filter(m=>m.valorDestino!=="__CURSADA_COMPLETA__")
    .map(async m=>[m.estudiante.id,await claveAuditoriaMovimiento(m.estudiante.id,ciclo)])));
  return runTransaction(db,async tx=>{
    comprobarCiclo(await tx.get(refCiclo(doc,db)),ciclo);
    const datosCursos = new Map(await Promise.all(cursos.map(async id=>[id,cursoDesdeSnapshot(await tx.get(doc(db,"cursos",id)),id)])));
    const perfiles = await Promise.all(movimientos.map(async m=>{
      const ref=doc(db,"usuarios",m.estudiante.id);
      const clave=claves.get(m.estudiante.id);
      const auditRef=clave ? doc(db,COLECCION_MOVIMIENTOS,clave) : null;
      const [snap,auditSnap]=await Promise.all([tx.get(ref),auditRef ? tx.get(auditRef) : null]);
      return {m,ref,snap,auditRef,auditSnap,resumenRef:clave ? doc(db,COLECCION_RESUMEN_MOVIMIENTOS,clave) : null};
    }));
    // Todos los datos se verifican y todos los parches se construyen antes de escribir.
    const parches = perfiles.map(({m,ref,snap,auditRef,auditSnap,resumenRef})=>({
      ref,auditRef,resumenRef,idMovimiento:m.idMovimiento, datos:prepararAplicacion({
        perfil:conAuditoria(snap.exists()?snap.data():null,auditSnap?.exists()?auditSnap.data():null),esperado:m.estudiante,
        cursoOrigen:datosCursos.get(m.cursoOrigen.id),
        cursoDestino:m.cursoDestino ? datosCursos.get(m.cursoDestino.id) : null,
        cursadaCompleta:m.valorDestino==="__CURSADA_COMPLETA__",
        id:m.idMovimiento,ciclo,actor,marca:serverTimestamp()
      })
    }));
    parches.forEach(({ref,auditRef,resumenRef,idMovimiento,datos})=>{
      const {historialMovimientosCiclo,...matricula}=datos;
      tx.update(ref,matricula);
      if (auditRef && historialMovimientosCiclo) {
        tx.set(auditRef,{cicloOrigen:ciclo,cicloDestino:obtenerCicloSiguiente(ciclo),historialMovimientosCiclo});
        tx.set(resumenRef,resumenAplicado(historialMovimientosCiclo[idMovimiento]));
      }
    });
    return parches.length;
  });
}

export async function revertirMovimientoCambioCiclo({db,estudianteId,esperado,cursoOrigenId,grupoManual,confirmadoManual,id,ciclo,actor,sdk}) {
  const {doc,runTransaction,serverTimestamp} = sdk;
  if (!estudianteId || !actor || !cursoOrigenId || !esperado?.actual?.cursoId) throw new Error("Faltan datos para revertir el movimiento.");
  const clave=await claveAuditoriaMovimiento(estudianteId,ciclo);
  return runTransaction(db,async tx=>{
    const ref=doc(db,"usuarios",estudianteId);
    const auditRef=doc(db,COLECCION_MOVIMIENTOS,clave);
    const resumenRef=doc(db,COLECCION_RESUMEN_MOVIMIENTOS,clave);
    const [config,perfil,origen,destino,auditoria,resumen] = await Promise.all([
      tx.get(refCiclo(doc,db)),tx.get(ref),
      tx.get(doc(db,"cursos",cursoOrigenId)),
      tx.get(doc(db,"cursos",esperado.actual.cursoId)),tx.get(auditRef),tx.get(resumenRef),
    ]);
    comprobarCiclo(config,ciclo);
    if(esResumenIngreso(resumen.data(),obtenerCicloSiguiente(ciclo))) throw new Error("Una primera matrícula no tiene promoción ni repitencia para revertir.");
    const datos=prepararReversion({
      perfil:conAuditoria(perfil.exists()?perfil.data():null,auditoria.exists()?auditoria.data():null),esperado,ciclo,
      cursoOrigen:cursoDesdeSnapshot(origen,cursoOrigenId),
      cursoDestino:cursoDesdeSnapshot(destino,esperado.actual.cursoId),
      grupoManual,confirmadoManual,id,actor,marca:serverTimestamp()
    });
    const {historialMovimientosCiclo,...matricula}=datos;
    tx.update(ref,matricula);
    tx.set(auditRef,{cicloOrigen:ciclo,cicloDestino:obtenerCicloSiguiente(ciclo),historialMovimientosCiclo});
    tx.set(resumenRef,resumenRevertido(obtenerCicloSiguiente(ciclo)));
    return matricula;
  });
}

// Todos o ninguno: los perfiles, cursos y auditorías se vuelven a leer en
// una sola transacción; no hay reversiones parciales entre estudiantes.
export async function revertirMovimientosCambioCiclo({db,movimientos,cursoOrigenId,grupoOrigen,confirmadoManual=false,ciclo,actor,sdk}) {
  const {doc,runTransaction,serverTimestamp} = sdk;
  if (!Array.isArray(movimientos) || movimientos.length < 2 || movimientos.length > MAX_REVERSION_MASIVA ||
      !actor || !cursoOrigenId || ![null,"G1","G2"].includes(grupoOrigen)) {
    throw new Error("Selección u origen de la reversión masiva inválidos.");
  }
  const ids = new Set(movimientos.map(m=>m.estudianteId));
  if (ids.size !== movimientos.length || movimientos.some(m=>typeof m.estudianteId!=="string" || !m.estudianteId ||
      !m.esperado?.actual?.cursoId)) throw new Error("Hay estudiantes repetidos o sin identificador.");
  const claves = new Map(await Promise.all(movimientos.map(async m=>[m.estudianteId,await claveAuditoriaMovimiento(m.estudianteId,ciclo)])));
  const cursos = [...new Set([cursoOrigenId,...movimientos.map(m=>m.esperado.actual.cursoId)])];
  return runTransaction(db,async tx=>{
    comprobarCiclo(await tx.get(refCiclo(doc,db)),ciclo);
    const datosCursos = new Map(await Promise.all(cursos.map(async id=>[id,cursoDesdeSnapshot(await tx.get(doc(db,"cursos",id)),id)])));
    const comun=analizarReversionMasiva(movimientos.map(m=>m.esperado),[datosCursos.get(cursoOrigenId)]);
    if ((comun.origen && (comun.origen.cursoId!==cursoOrigenId || comun.origen.grupoTaller!==grupoOrigen)) ||
        (comun.manuales && !confirmadoManual)) {
      throw new Error("Confirmá el mismo curso y grupo de origen de todos los estudiantes.");
    }
    const perfiles=await Promise.all(movimientos.map(async m=>{
      const ref=doc(db,"usuarios",m.estudianteId);
      const auditRef=doc(db,COLECCION_MOVIMIENTOS,claves.get(m.estudianteId));
      const resumenRef=doc(db,COLECCION_RESUMEN_MOVIMIENTOS,claves.get(m.estudianteId));
      const [perfil,auditoria,resumen]=await Promise.all([tx.get(ref),tx.get(auditRef),tx.get(resumenRef)]);
      if(esResumenIngreso(resumen.data(),obtenerCicloSiguiente(ciclo))) throw new Error("La selección incluye una primera matrícula sin promoción ni repitencia para revertir.");
      return {m,ref,auditRef,perfil,auditoria,resumenRef};
    }));
    const parches=perfiles.map(({m,ref,auditRef,perfil,auditoria,resumenRef})=>{
      const datos=prepararReversion({
        perfil:conAuditoria(perfil.exists()?perfil.data():null,auditoria.exists()?auditoria.data():null),
        esperado:m.esperado,ciclo,cursoOrigen:datosCursos.get(cursoOrigenId),
        cursoDestino:datosCursos.get(m.esperado.actual.cursoId),grupoManual:grupoOrigen,
        confirmadoManual,id:m.id,actor,marca:serverTimestamp()
      });
      if (datos.cursoId!==cursoOrigenId || datos.grupoTaller!==grupoOrigen || datos.cicloLectivo!==ciclo) {
        throw new Error("No todos los movimientos restauran el mismo curso y grupo de origen.");
      }
      return {ref,auditRef,resumenRef,datos};
    });
    parches.forEach(({ref,auditRef,resumenRef,datos})=>{
      const {historialMovimientosCiclo,...matricula}=datos;
      tx.update(ref,matricula);
      tx.set(auditRef,{cicloOrigen:ciclo,cicloDestino:obtenerCicloSiguiente(ciclo),historialMovimientosCiclo});
      tx.set(resumenRef,resumenRevertido(obtenerCicloSiguiente(ciclo)));
    });
    return parches.length;
  });
}


// Reconstrucción de movimientos ya auditados. Nunca modifica matrícula ni historial.
// Se releen perfiles, auditorías y proyecciones antes de cualquier escritura.
export async function sincronizarResumenesMovimientos({db,estudiantes,ciclo,sdk}) {
  const {doc,runTransaction}=sdk;
  if (!Array.isArray(estudiantes) || estudiantes.length>150 || new Set(estudiantes).size!==estudiantes.length) throw new Error("Lote de sincronización inválido.");
  const claves=await Promise.all(estudiantes.map(async id=>({id,clave:await claveAuditoriaMovimiento(id,ciclo)})));
  return runTransaction(db,async tx=>{
    comprobarCiclo(await tx.get(refCiclo(doc,db)),ciclo);
    const pendientes=await Promise.all(claves.map(async ({id,clave})=>{
      const ref=doc(db,COLECCION_RESUMEN_MOVIMIENTOS,clave);
      const [perfil,auditoria,resumen]=await Promise.all([tx.get(doc(db,"usuarios",id)),tx.get(doc(db,COLECCION_MOVIMIENTOS,clave)),tx.get(ref)]);
      if (!perfil.exists() || !auditoria.exists() || esResumenIngreso(resumen.data(),obtenerCicloSiguiente(ciclo))) return null;
      const candidato=identificarReversion(conAuditoria(perfil.data(),auditoria.data()),ciclo);
      if (candidato?.modo!=="REGISTRADO") return null;
      const datos=resumenAplicado(candidato.movimiento);
      return resumen.exists() && mismoResumen(resumen.data(),datos) ? null : {ref,datos};
    }));
    const cambios=pendientes.filter(Boolean);
    cambios.forEach(({ref,datos})=>tx.set(ref,datos));
    return cambios.length;
  });
}
