// Criterio común de consulta por ciclo (Portal Gestión e impresión).
export const SIN_CICLO_GESTION = "SIN_CICLO";
export function cicloMatriculaGestion(perfil,cicloVigente) {
  const valor=perfil?.cicloLectivo;
  if (valor==null || String(valor).trim()==="") return cicloVigente;
  const ciclo=Number(valor);
  return Number.isInteger(ciclo) && ciclo>=2020 && ciclo<=2100 ? ciclo : null;
}
export function opcionesCicloMatriculaGestion(perfiles,cicloVigente) {
  const ciclos=new Set([cicloVigente]);
  if(cicloVigente<2100)ciclos.add(cicloVigente+1);
  let invalidos=false;
  for(const perfil of perfiles){
    const ciclo=cicloMatriculaGestion(perfil,cicloVigente);
    if(ciclo==null)invalidos=true;else ciclos.add(ciclo);
  }
  const opciones=Array.from(ciclos).sort((a,b)=>a-b).map(String);
  if(invalidos)opciones.push(SIN_CICLO_GESTION);
  return opciones;
}
export function coincideCicloMatriculaGestion(perfil,seleccion,cicloVigente) {
  const ciclo=cicloMatriculaGestion(perfil,cicloVigente);
  return seleccion===SIN_CICLO_GESTION ? ciclo==null : ciclo!=null && String(ciclo)===String(seleccion);
}
