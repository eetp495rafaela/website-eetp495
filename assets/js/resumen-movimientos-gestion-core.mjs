// Proyección mínima, separada de la auditoría privada de Soporte.
export const COLECCION_RESUMEN_MOVIMIENTOS = "resumen_movimientos_ciclo_estudiantes";
export function resumenAplicado(movimiento) {
  if (movimiento?.estado !== "APLICADO" || !["PROMOCION","REPITENCIA"].includes(movimiento.tipo) ||
      !Number.isInteger(movimiento.destino?.cicloLectivo) || !movimiento.destino?.cursoId) {
    throw new Error("Movimiento sin destino verificable.");
  }
  return {cicloDestino:movimiento.destino.cicloLectivo,estado:"APLICADO",tipo:movimiento.tipo,cursoId:movimiento.destino.cursoId};
}
export function resumenRevertido(cicloDestino) { return {cicloDestino,estado:"REVERTIDO"}; }
export function tipoMovimientoVisible(perfil,ciclo,resumen) {
  if (perfil?.estado!=="ACTIVO" || perfil.tipoVinculo!=="CURSANDO" ||
      Number(perfil.cicloLectivo)!==Number(ciclo) || resumen?.estado!=="APLICADO" ||
      resumen.cicloDestino!==Number(ciclo) || resumen.cursoId!==perfil.cursoId ||
      !["PROMOCION","REPITENCIA"].includes(resumen.tipo)) return "SIN REGISTRO";
  return resumen.tipo;
}
export function mismoResumen(a,b) {
  return a?.estado===b?.estado && a?.cicloDestino===b?.cicloDestino && a?.tipo===b?.tipo && a?.cursoId===b?.cursoId;
}
