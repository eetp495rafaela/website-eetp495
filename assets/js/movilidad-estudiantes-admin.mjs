// EST-01: misma transacción para producción y pruebas (SDK inyectado).
import {planificarMovilidad,validarPrimerTrimestre} from './movilidad-estudiantes-core.mjs';
export async function trasladarEstudianteEnCiclo({db,estudiante,curso,anio,division,grupoTaller,actor,sdk}){
  const {doc,runTransaction,serverTimestamp}=sdk;
  const id=estudiante.correo;
  return runTransaction(db,async tx=>{
    const perfilRef=doc(db,'usuarios',id);
    const [perfilSnap,configSnap,cursoSnap]=await Promise.all([
      tx.get(perfilRef),tx.get(doc(db,'configuracion_institucional','ciclo_lectivo')),tx.get(doc(db,'cursos',curso.id))]);
    const perfil=perfilSnap.data(),ciclo=configSnap.data()?.cicloVigente,actual=cursoSnap.data();
    if(!perfil||perfil.estado!=='ACTIVO'||perfil.rol!=='ALUMNO'||![perfil.tipoVinculo,perfil.situacionRevista].includes('CURSANDO'))throw Error('El estudiante no está activo y cursando.');
    if(!actual||String(actual.estado||'ACTIVO').trim().toUpperCase()!=='ACTIVO'||Number(actual.anio)!==anio||String(actual.division).trim().toUpperCase()!==division)throw Error('El curso de destino cambió. Volvé a cargar los datos.');
    if(perfil.cursoId!==estudiante.cursoId||(perfil.grupoTaller||'')!==(estudiante.grupoTaller||''))throw Error('La ficha del estudiante cambió. Volvé a cargar el listado.');
    if(!Number.isInteger(ciclo)||Number(perfil.cursoAnio)!==anio)throw Error('Los movimientos sólo se permiten entre divisiones del mismo año.');
    const mismo=perfil.cursoId===curso.id;
    if(mismo&&(perfil.grupoTaller||'')===(grupoTaller||''))return {actualizado:false,trasladado:false,sinCambios:true};
    const periodos=await tx.get(doc(db,'configuracion_periodos',String(ciclo)));
    const fecha=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Cordoba',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    validarPrimerTrimestre(periodos.data(),fecha);
    let plan={origen:null,destino:null};
    // Sólo 1° y 2° tienen Registro de Calificaciones de Taller en el portal.
    if([1,2].includes(anio)){
      const refOrigen=doc(db,'calificaciones_taller',`${ciclo}__${perfil.cursoId}`);
      const refDestino=doc(db,'calificaciones_taller',`${ciclo}__${curso.id}`);
      const o=await tx.get(refOrigen),d=mismo?o:await tx.get(refDestino);
      plan=planificarMovilidad({id,ciclo,cursoOrigen:perfil.cursoId,cursoDestino:curso.id,anio,grupoAnterior:perfil.grupoTaller||'',grupoNuevo:grupoTaller||'',origen:o.data(),destino:d.data()});
      const aud={ultimoTraslado:{alumnoId:id,origen:perfil.cursoId,destino:curso.id,grupo:grupoTaller,por:actor,en:serverTimestamp()},actualizadoPor:actor,actualizadoEn:serverTimestamp()};
      if(plan.origen)tx.update(refOrigen,{...plan.origen,...aud});
      if(plan.destino)tx.update(refDestino,{...plan.destino,...aud});
    }
    tx.update(perfilRef,{cursoId:curso.id,cursoAnio:anio,cursoDivision:division,cursoNombre:actual.nombre||`${anio}° ${division}`,grupoTaller:grupoTaller||null,cicloLectivo:Number(perfil.cicloLectivo)||ciclo,actualizadoEn:serverTimestamp()});
    return {actualizado:Boolean(plan.origen),trasladado:Boolean(plan.destino),sinCambios:false};
  });
}
