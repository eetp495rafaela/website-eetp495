import { claveAuditoriaMovimiento } from './cambio-ciclo-movimientos-firestore.mjs?v=matricula-20261221';
import { COLECCION_RESUMEN_MOVIMIENTOS,esResumenIngreso,tipoMovimientoVisible } from './resumen-movimientos-gestion-core.mjs?v=matricula-20261221';

// Las altas anticipadas por sí solas no impiden trabajar en el año vigente.
// Si ya se trasladaron matrículas, reconstruir el padrón de origen desde usuarios
// sería incompleto: conservar la nómina registrada.
export async function hayMovimientosDeSalida(db,vigente,{collection,query,where,getDocsFromServer}) {
  const futuros=await getDocsFromServer(query(collection(db,"usuarios"),where("cicloLectivo","==",vigente+1)));
  const alumnos=futuros.docs.map(d=>({...d.data(),id:d.id})).filter(p=>p.rol==="ALUMNO");
  if(!alumnos.length)return false;
  const res=await getDocsFromServer(query(collection(db,COLECCION_RESUMEN_MOVIMIENTOS),where("cicloDestino","==",vigente+1)));
  const porClave=new Map(res.docs.map(d=>[d.id,d.data()]));
  const entradas=await Promise.all(alumnos.map(async p=>{
    const resumen=porClave.get(await claveAuditoriaMovimiento(p.id,vigente));
    return esResumenIngreso(resumen,vigente+1) &&
      tipoMovimientoVisible(p,vigente+1,resumen)===resumen.tipo;
  }));
  return entradas.some(x=>!x);
}
