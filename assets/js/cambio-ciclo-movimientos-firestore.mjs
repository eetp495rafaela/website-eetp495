// Operaciones atómicas. SDK inyectado para validar la misma ruta en las pruebas.
import { interpretarConfiguracion, obtenerCicloSiguiente } from "./ciclo-lectivo-core.mjs";
import { prepararAplicacion, prepararReversion } from "./cambio-ciclo-movimientos-core.mjs";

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
  if (!movimientos.length || movimientos.length > 225 || !actor) throw new Error("Operación de cambio de ciclo inválida.");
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
      return {m,ref,snap,auditRef,auditSnap};
    }));
    // Todos los datos se verifican y todos los parches se construyen antes de escribir.
    const parches = perfiles.map(({m,ref,snap,auditRef,auditSnap})=>({
      ref,auditRef, datos:prepararAplicacion({
        perfil:conAuditoria(snap.exists()?snap.data():null,auditSnap?.exists()?auditSnap.data():null),esperado:m.estudiante,
        cursoOrigen:datosCursos.get(m.cursoOrigen.id),
        cursoDestino:m.cursoDestino ? datosCursos.get(m.cursoDestino.id) : null,
        cursadaCompleta:m.valorDestino==="__CURSADA_COMPLETA__",
        id:m.idMovimiento,ciclo,actor,marca:serverTimestamp()
      })
    }));
    parches.forEach(({ref,auditRef,datos})=>{
      const {historialMovimientosCiclo,...matricula}=datos;
      tx.update(ref,matricula);
      if (auditRef && historialMovimientosCiclo) tx.set(auditRef,{
        cicloOrigen:ciclo,cicloDestino:obtenerCicloSiguiente(ciclo),historialMovimientosCiclo
      });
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
    const [config,perfil,origen,destino,auditoria] = await Promise.all([
      tx.get(refCiclo(doc,db)),tx.get(ref),
      tx.get(doc(db,"cursos",cursoOrigenId)),
      tx.get(doc(db,"cursos",esperado.actual.cursoId)),tx.get(auditRef),
    ]);
    comprobarCiclo(config,ciclo);
    const datos=prepararReversion({
      perfil:conAuditoria(perfil.exists()?perfil.data():null,auditoria.exists()?auditoria.data():null),esperado,ciclo,
      cursoOrigen:cursoDesdeSnapshot(origen,cursoOrigenId),
      cursoDestino:cursoDesdeSnapshot(destino,esperado.actual.cursoId),
      grupoManual,confirmadoManual,id,actor,marca:serverTimestamp()
    });
    const {historialMovimientosCiclo,...matricula}=datos;
    tx.update(ref,matricula);
    tx.set(auditRef,{cicloOrigen:ciclo,cicloDestino:obtenerCicloSiguiente(ciclo),historialMovimientosCiclo});
    return matricula;
  });
}
