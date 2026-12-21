// Proyección mínima, separada de la auditoría privada de Soporte.
export const COLECCION_RESUMEN_MOVIMIENTOS = "resumen_movimientos_ciclo_estudiantes";
export function resumenAplicado(movimiento) {
  if (movimiento?.estado !== "APLICADO" || !["PROMOCION","REPITENCIA"].includes(movimiento.tipo) ||
      !Number.isInteger(movimiento.destino?.cicloLectivo) || !movimiento.destino?.cursoId) {
    throw new Error("Movimiento sin destino verificable.");
  }
  return {cicloDestino:movimiento.destino.cicloLectivo,estado:"APLICADO",tipo:movimiento.tipo,cursoId:movimiento.destino.cursoId,...(["CAMBIO_SECCION","CAMBIO_GRUPO"].includes(movimiento.ultimoMovimiento)?{ultimoMovimiento:movimiento.ultimoMovimiento}:{})};
}
export function resumenRevertido(cicloDestino) { return {cicloDestino,estado:"REVERTIDO"}; }
export function esResumenIngreso(resumen,ciclo) {
  return resumen?.estado==="APLICADO" && ["INGRESANTE","DE_OTRA_ESCUELA"].includes(resumen.tipo) && resumen.cicloDestino===Number(ciclo);
}
export function tipoMovimientoVisible(perfil,ciclo,resumen) {
  if (perfil?.estado!=="ACTIVO" || perfil.tipoVinculo!=="CURSANDO" ||
      Number(perfil.cicloLectivo)!==Number(ciclo) || resumen?.estado!=="APLICADO" ||
      resumen.cicloDestino!==Number(ciclo)) return "SIN REGISTRO";
  // El ingreso corresponde al año registrado, no a una división inamovible.
  if (esResumenIngreso(resumen,ciclo)) {
    const anio=resumen.tipo==="INGRESANTE"?1:resumen.cursoAnio;
    return [1,2,3,4,5,6].includes(anio) && (resumen.tipo!=="DE_OTRA_ESCUELA" || anio!==1)
      && Number(perfil.cursoAnio)===anio && Boolean(perfil.cursoId) ? resumen.tipo : "SIN REGISTRO";
  }
  if (resumen.cursoId!==perfil.cursoId || !["PROMOCION","REPITENCIA"].includes(resumen.tipo)) return "SIN REGISTRO";
  return resumen.tipo;
}
export function mismoResumen(a,b) {
  return a?.estado===b?.estado && a?.cicloDestino===b?.cicloDestino && a?.tipo===b?.tipo && a?.cursoId===b?.cursoId && a?.cursoAnio===b?.cursoAnio && a?.ultimoMovimiento===b?.ultimoMovimiento;
}

export function etiquetaMovimiento(tipo) {
  return tipo==="PROMOCION"?"PROMOCIÓN":tipo==="DE_OTRA_ESCUELA"?"DE OTRA ESCUELA":tipo==="CAMBIO_SECCION"?"CAMBIO DE SECCIÓN":tipo==="CAMBIO_GRUPO"?"CAMBIO DE GRUPO":tipo;
}

export function ultimoCambioVisible(perfil,ciclo,resumen) {
  return perfil?.estado==="ACTIVO" && perfil.tipoVinculo==="CURSANDO" &&
    Number(perfil.cicloLectivo)===Number(ciclo) && resumen?.estado==="APLICADO" &&
    resumen.cicloDestino===Number(ciclo) && resumen.cursoId===perfil.cursoId &&
    ["CAMBIO_SECCION","CAMBIO_GRUPO"].includes(resumen.ultimoMovimiento) ? resumen.ultimoMovimiento : null;
}
