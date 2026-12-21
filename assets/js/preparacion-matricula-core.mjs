import { cicloMatricula, activoCursando } from './matricula-estudiantes-core.mjs';
import { tipoMovimientoVisible } from './resumen-movimientos-gestion-core.mjs?v=matricula-20261221';
export function revisarPreparacionMatricula(perfiles,cursos,resumenes,vigente) {
  const destino=vigente+1, activos=new Map(cursos.filter(c=>c.estado==="ACTIVO").map(c=>[c.id,c]));
  const r={PROMOCION:0,REPITENCIA:0,INGRESANTE:0,DE_OTRA_ESCUELA:0,sinRegistro:[],pendientes:[],sinCurso:[],inconsistentes:[],cursadaCompleta:0,egresados:0,bajas:0,totalDestino:0};
  for(const p of perfiles) {
    if(String(p.rol||"").toUpperCase()!=="ALUMNO")continue;
    const estado=String(p.estado||"").toUpperCase(), revista=String(p.tipoVinculo||p.situacionRevista||"").toUpperCase();
    const identidad={id:p.id,curso:p.cursoNombre||p.cursoId||"Sin curso"};
    if(revista==="CURSADA_COMPLETA"){r.cursadaCompleta++;continue;}
    if(revista==="EGRESADO"){r.egresados++;continue;}
    if(revista==="BAJA"||estado==="INACTIVO"){r.bajas++;continue;}
    if(!activoCursando(p)){r.inconsistentes.push(identidad);continue;}
    const ciclo=cicloMatricula(p,vigente);
    if(!p.cursoId){r.sinCurso.push(identidad);continue;}
    const c=activos.get(p.cursoId);
    if(!c||Number(c.anio)!==Number(p.cursoAnio)||String(c.division).trim().toUpperCase()!==String(p.cursoDivision||"").trim().toUpperCase()||
       ![null,"","G1","G2"].includes(p.grupoTaller??null)||![vigente,destino].includes(ciclo)) {r.inconsistentes.push(identidad);continue;}
    if(ciclo===vigente){r.pendientes.push(identidad);continue;}
    r.totalDestino++;
    const resumen=resumenes.get(p.id);
    const tipo=tipoMovimientoVisible(p,destino,resumen);
    if(Object.hasOwn(r,tipo)&&typeof r[tipo]==="number")r[tipo]++;
    else if(resumen?.estado==="APLICADO" && ["PROMOCION","REPITENCIA","INGRESANTE","DE_OTRA_ESCUELA"].includes(resumen.tipo))r.inconsistentes.push(identidad);
    else r.sinRegistro.push(identidad);
  }
  r.bloqueantes=r.pendientes.length+r.sinCurso.length+r.inconsistentes.length;
  return r;
}
