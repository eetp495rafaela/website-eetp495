import { cicloMatricula, activoCursando, datosMatricula, mismoPerfilAcademico, validarCicloDestino } from './matricula-estudiantes-core.mjs';
import { identificarReversion } from './cambio-ciclo-movimientos-core.mjs';
import { claveAuditoriaMovimiento, COLECCION_MOVIMIENTOS } from './cambio-ciclo-movimientos-firestore.mjs?v=matricula-20261221';
import { COLECCION_RESUMEN_MOVIMIENTOS, esResumenIngreso } from './resumen-movimientos-gestion-core.mjs?v=matricula-20261221';
import { planificarMovilidad, validarPrimerTrimestre } from './movilidad-estudiantes-core.mjs';
export const COLECCION_CAMBIOS_SECCION='cambios_seccion_estudiantes';

export async function cambiarSeccionEstudiante({db,estudiante,curso,anio,division,grupoTaller,cicloDestino,actor,sdk,cicloEsperado=null,idMovimiento=globalThis.crypto.randomUUID()}) {
  const {doc,runTransaction,serverTimestamp}=sdk;
  const id=estudiante.correo||estudiante.id;
  if(!id || !actor || !Number.isInteger(cicloDestino) || !/^[\w-]{12,100}$/.test(idMovimiento)) throw Error('Identificación del movimiento inválida.');
  const clave=await claveAuditoriaMovimiento(id,cicloDestino-1);
  return runTransaction(db,async tx=>{
    const ref=doc(db,'usuarios',id), auditoriaRef=doc(db,COLECCION_MOVIMIENTOS,clave);
    const resumenRef=doc(db,COLECCION_RESUMEN_MOVIMIENTOS,clave), cambiosRef=doc(db,COLECCION_CAMBIOS_SECCION,clave);
    const [ps,cs,ds,as,rs,hs]=await Promise.all([
      tx.get(ref),tx.get(doc(db,'configuracion_institucional','ciclo_lectivo')),
      tx.get(doc(db,'cursos',curso.id)),tx.get(auditoriaRef),tx.get(resumenRef),tx.get(cambiosRef)
    ]);
    const p=ps.data(), vigente=cs.data()?.cicloVigente, destino=datosMatricula({...ds.data(),id:curso.id},cicloDestino,grupoTaller);
    validarCicloDestino(vigente,cicloDestino);
    if(cicloEsperado!==null && cicloEsperado!==vigente)throw Error("El ciclo vigente cambió. Volvé a consultar.");
    if(!activoCursando(p) || !mismoPerfilAcademico(p,estudiante,vigente) || !p.cursoId ||
       cicloMatricula(p,vigente)!==cicloDestino || Number(p.cursoAnio)!==anio ||
       destino.cursoAnio!==anio || destino.cursoDivision!==division) throw Error('La matrícula cambió o la edición intenta cambiar el año/ciclo. Usá Cambio de Ciclo o Revertir movimiento.');
    const mismo=p.cursoId===destino.cursoId;
    if(mismo && (p.grupoTaller||null)===destino.grupoTaller) return {sinCambios:true};
    const tipo=mismo?'CAMBIO_GRUPO':'CAMBIO_SECCION';
    const origen={cursoId:p.cursoId,cursoAnio:Number(p.cursoAnio),cursoDivision:p.cursoDivision,cursoNombre:p.cursoNombre||`${p.cursoAnio}° ${p.cursoDivision}`,grupoTaller:p.grupoTaller||null,cicloLectivo:cicloDestino};
    const hist=hs.data();
    if(hist && (hist.cicloLectivo!==cicloDestino || !hist.movimientos || Object.hasOwn(hist.movimientos,idMovimiento))) throw Error('Historial de sección inconsistente.');
    let plan={origen:null,destino:null}, refOrigen,refDestino;
    // Preserve the current-year EST-01 restrictions and historical attendance.
    if(cicloDestino===vigente) {
      const periodo=await tx.get(doc(db,'configuracion_periodos',String(vigente)));
      const fecha=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Cordoba',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
      validarPrimerTrimestre(periodo.data(),fecha);
      if([1,2].includes(anio)) {
        refOrigen=doc(db,'calificaciones_taller',`${vigente}__${p.cursoId}`);
        refDestino=doc(db,'calificaciones_taller',`${vigente}__${curso.id}`);
        const o=await tx.get(refOrigen), d=mismo?o:await tx.get(refDestino);
        plan=planificarMovilidad({id,ciclo:vigente,cursoOrigen:p.cursoId,cursoDestino:curso.id,anio,grupoAnterior:p.grupoTaller||'',grupoNuevo:grupoTaller||'',origen:o.data(),destino:d.data()});
      }
    }
    const anterior=rs.data(), auditoria=as.data();
    let base=anterior?.estado==='APLICADO'?anterior.tipo:'SIN_REGISTRO';
    let nuevaAuditoria=null;
    // In preparation, retain original destination and attach the effective destination to the same
    // promotion/repetition record so both single and mass reversal still restore the true origin.
    if(cicloDestino===vigente+1 && auditoria && !esResumenIngreso(anterior,cicloDestino)) {
      const candidato=identificarReversion({...p,cicloLectivo:cicloDestino,historialMovimientosCiclo:auditoria.historialMovimientosCiclo},vigente);
      if(candidato?.modo==='REGISTRADO') {
        const m=candidato.movimiento;
        if(anterior?.estado==='APLICADO' && anterior.tipo!==m.tipo) throw Error('El resumen no coincide con la auditoría.');
        base=m.tipo;
        nuevaAuditoria={...auditoria,historialMovimientosCiclo:{...auditoria.historialMovimientosCiclo,[m.id]:{
          ...m,destinoOriginal:m.destinoOriginal||m.destino,destino:{...m.destino,...destino},ultimoMovimiento:tipo}}};
      }
    }
    if(!['PROMOCION','REPITENCIA','INGRESANTE','DE_OTRA_ESCUELA','SIN_REGISTRO'].includes(base)) throw Error('Clasificación previa desconocida.');
    if(esResumenIngreso(anterior,cicloDestino) && (base==='INGRESANTE'?anio!==1:anio!==anterior.cursoAnio)) throw Error('El año no coincide con el ingreso.');
    const marca=serverTimestamp();
    const registro={tipo,origen,destino,actor,fecha:marca};
    const aud={ultimoTraslado:{alumnoId:id,origen:p.cursoId,destino:curso.id,grupo:grupoTaller,por:actor,en:marca},actualizadoPor:actor,actualizadoEn:marca};
    if(plan.origen)tx.update(refOrigen,{...plan.origen,...aud});
    if(plan.destino)tx.update(refDestino,{...plan.destino,...aud});
    tx.update(ref,{...destino,actualizadoEn:marca,actualizadoPor:actor});
    tx.set(cambiosRef,{cicloLectivo:cicloDestino,movimientos:{...hist?.movimientos,[idMovimiento]:registro}});
    if(nuevaAuditoria)tx.set(auditoriaRef,nuevaAuditoria);
    tx.set(resumenRef,{cicloDestino,estado:'APLICADO',tipo:base,cursoId:curso.id,...(base==='DE_OTRA_ESCUELA'?{cursoAnio:anio}:{}),ultimoMovimiento:tipo});
    return {actualizado:true,trasladado:Boolean(plan.destino),tipo};
  });
}
