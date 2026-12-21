// Reglas compartidas de matrícula: no inferir un ciclo inválido ni cambiar el año por importación.
const texto = v => String(v ?? "").trim().toUpperCase();
export function cicloMatricula(perfil, vigente) {
  const v = perfil?.cicloLectivo;
  if (v == null || String(v).trim() === "") return vigente;
  const n = Number(v);
  return Number.isInteger(n) && n >= 2020 && n <= 2100 ? n : null;
}
export function activoCursando(p) {
  return texto(p?.rol) === "ALUMNO" && texto(p?.estado) === "ACTIVO" &&
    (texto(p?.tipoVinculo) || texto(p?.situacionRevista)) === "CURSANDO";
}
export function matriculaInicial(p) {
  return activoCursando(p) && !p.cursoId && !p.cursoAnio && !p.cursoDivision && !p.grupoTaller;
}
export function validarCicloDestino(vigente, ciclo) {
  if (!Number.isInteger(vigente) || !Number.isInteger(ciclo) || ciclo < 2021 || ciclo > 2100 ||
      ![vigente, vigente+1].includes(ciclo)) throw Error("Elegí el ciclo vigente o siguiente.");
}
export function datosMatricula(curso, ciclo, grupo) {
  const anio=Number(curso?.anio), division=texto(curso?.division);
  if (!curso?.id || texto(curso.estado)!=="ACTIVO" || !Number.isInteger(anio) || anio<1 || anio>6 ||
      !division || ![null,"","G1","G2"].includes(grupo)) throw Error("Curso o grupo inválido.");
  return {cursoId:curso.id,cursoAnio:anio,cursoDivision:division,cursoNombre:curso.nombre||`${anio}° ${division}`,
    grupoTaller:grupo||null,cicloLectivo:ciclo};
}
export function clasificarIngreso(anio) {
  return Number(anio)===1 ? "INGRESANTE" : "DE_OTRA_ESCUELA";
}
export function evaluarAsignacion(p, destino, vigente, {permitirCambios=false}={}) {
  if (!activoCursando(p)) return "NO_CURSANDO";
  if (matriculaInicial(p)) return "INICIAL";
  if (!p.cursoId || !p.cursoAnio || !p.cursoDivision) return "REVISAR";
  if (cicloMatricula(p,vigente)!==destino.cicloLectivo || Number(p.cursoAnio)!==destino.cursoAnio) return "REVISAR";
  if (p.cursoId===destino.cursoId && (p.grupoTaller||null)===destino.grupoTaller) return "SIN_CAMBIOS";
  return permitirCambios ? "CAMBIO" : "REVISAR";
}
export function mismoPerfilAcademico(a,b,vigente) {
  return cicloMatricula(a,vigente)===cicloMatricula(b,vigente) &&
    ["rol","estado","tipoVinculo","cursoId","cursoAnio","cursoDivision","grupoTaller"].every(k=>String(a?.[k]??"")===String(b?.[k]??""));
}
export function revisarIdentidades(filas, usuarios) {
  const correos=new Set(), dniPorCorreo=new Map(), conflictos=[];
  for(const p of usuarios) {
    const dni=String(p.dni||"").replace(/\D/g,""), correo=String(p.correo||p.id||"").trim().toLowerCase();
    if(dni) { if(!dniPorCorreo.has(dni))dniPorCorreo.set(dni,new Set()); dniPorCorreo.get(dni).add(correo); }
  }
  for(const fila of filas) {
    const correo=String(fila.correo||"").trim().toLowerCase(), dni=String(fila.dni||"").replace(/\D/g,"");
    if(correos.has(correo)) conflictos.push(`Correo repetido: ${correo}`);
    correos.add(correo);
    if(dni) {
      const otros=dniPorCorreo.get(dni)||new Set();
      if([...otros].some(c=>c!==correo)) conflictos.push(`DNI asociado a otro correo: ${correo}`);
      otros.add(correo);dniPorCorreo.set(dni,otros);
    }
  }
  return conflictos;
}

