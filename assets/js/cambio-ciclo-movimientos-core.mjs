// Movimientos interanuales: lógica pura. No consulta ni modifica datos académicos.
import { obtenerCicloSiguiente } from "./ciclo-lectivo-core.mjs";

const HISTORIAL = "historialMovimientosCiclo";
const fichaActiva = p => p?.rol === "ALUMNO" && p.estado === "ACTIVO" && p.tipoVinculo === "CURSANDO";
const grupo = valor => valor == null || valor === "" ? null : valor;
const anio = valor => Number(valor);
const error = texto => { throw new Error(texto); };
const objeto = valor => valor && typeof valor === "object" && !Array.isArray(valor);
const texto = valor => String(valor ?? "").trim();

export function datosCurso(curso) {
  if (!curso || curso.estado !== "ACTIVO" || !texto(curso.id) ||
      !Number.isInteger(anio(curso.anio)) || anio(curso.anio) < 1 || anio(curso.anio) > 6 ||
      !texto(curso.division)) error("El curso no existe o no está activo.");
  return {
    cursoId: curso.id,
    cursoAnio: anio(curso.anio),
    cursoDivision: texto(curso.division),
    cursoNombre: texto(curso.nombre) || `${anio(curso.anio)}° ${texto(curso.division)}`,
  };
}

function validarGrupo(g) {
  if (g !== null && g !== "G1" && g !== "G2") error("El grupo de Taller requiere revisión.");
  return g;
}

function historial(perfil) {
  if (perfil[HISTORIAL] == null) return {};
  if (!objeto(perfil[HISTORIAL])) error("El historial de movimientos es inconsistente. Revisá la ficha.");
  return perfil[HISTORIAL];
}

function identificarMatricula(perfil, cicloAlternativo) {
  return {
    cicloLectivo: Number(perfil?.cicloLectivo) || cicloAlternativo,
    cursoId: perfil?.cursoId ?? null,
    cursoAnio: anio(perfil?.cursoAnio),
    cursoDivision: texto(perfil?.cursoDivision),
    cursoNombre: texto(perfil?.cursoNombre),
    grupoTaller: grupo(perfil?.grupoTaller),
    estado: perfil?.estado,
    tipoVinculo: perfil?.tipoVinculo,
  };
}

function mismaMatricula(a,b) {
  return ["cicloLectivo","cursoId","cursoAnio","cursoDivision","cursoNombre","grupoTaller","estado","tipoVinculo"]
    .every(k => a[k] === b[k]);
}

function cotejarCurso(matricula, curso) {
  const d = datosCurso(curso);
  if (matricula.cursoId !== d.cursoId || matricula.cursoAnio !== d.cursoAnio ||
      matricula.cursoDivision.toUpperCase() !== d.cursoDivision.toUpperCase()) {
    error("El curso de la ficha no coincide con el registro institucional.");
  }
  return d;
}

function tipoMovimiento(origen, destino) {
  // La finalización de 6° se gestiona por el procedimiento existente.
  if (origen < 1 || origen > 5 || !Number.isInteger(origen) ||
      !Number.isInteger(destino) || (destino !== origen && destino !== origen + 1)) {
    error("La combinación de años no corresponde a una promoción o repitencia.");
  }
  return destino === origen ? "REPITENCIA" : "PROMOCION";
}

function nuevoRegistro({id,tipo,origen,destino,actor,marca,manual=false}) {
  if (!/^[a-zA-Z0-9_-]{12,100}$/.test(id) || !texto(actor)) error("No se pudo identificar la operación.");
  return {
    id, tipo, origen, destino, origenManual: manual, estado: manual ? "REVERTIDO" : "APLICADO",
    ...(manual ? { revertidoPor: actor, revertidoEn: marca } : { aplicadoPor: actor, aplicadoEn: marca }),
  };
}

export function prepararAplicacion({ perfil, esperado, cursoOrigen, cursoDestino, cursadaCompleta=false, ciclo, id, actor, marca }) {
  const siguiente = obtenerCicloSiguiente(ciclo);
  if (!fichaActiva(perfil)) error("El estudiante ya no está activo y cursando.");
  const matricula = identificarMatricula(perfil, ciclo);
  if (matricula.cicloLectivo !== ciclo || !mismaMatricula(matricula, identificarMatricula(esperado,ciclo))) {
    error("La matrícula cambió desde la consulta. Volvé a cargar los estudiantes.");
  }
  const origenCurso = cotejarCurso(matricula, cursoOrigen);
  const actualizacion = {
    estado:"ACTIVO", tipoVinculo:cursadaCompleta ? "CURSADA_COMPLETA" : "CURSANDO",
    cicloLectivo:siguiente, actualizadoEn:marca, actualizadoPor:actor,
  };
  if (cursadaCompleta) {
    if (origenCurso.cursoAnio !== 6) error("Cursada completa solo corresponde a sexto año.");
    return actualizacion;
  }
  const origen = { ...matricula, cursoNombre: matricula.cursoNombre || origenCurso.cursoNombre,
    grupoTaller: validarGrupo(matricula.grupoTaller) };
  const destinoCurso = datosCurso(cursoDestino);
  const tipo = tipoMovimiento(origen.cursoAnio,destinoCurso.cursoAnio);
  const destino = { ...origen,...destinoCurso,cicloLectivo:siguiente };
  const registros = historial(perfil);
  if (Object.hasOwn(registros,id) || Object.values(registros).some(r => r?.estado === "APLICADO" &&
    r?.origen?.cicloLectivo === ciclo && r?.destino?.cicloLectivo === siguiente)) {
    error("Ya hay un movimiento aplicado para este estudiante en la preparación vigente.");
  }
  return {
    ...actualizacion,...destinoCurso,
    [HISTORIAL]:{ ...registros,[id]:nuevoRegistro({id,tipo,origen,destino,actor,marca}) },
  };
}

// El único universo reversible es ACTIVO/CURSANDO en el ciclo siguiente.
// Si no hay origen registrado, el operador debe indicar el origen real.
export function identificarReversion(perfil, ciclo) {
  const siguiente = obtenerCicloSiguiente(ciclo);
  if (!fichaActiva(perfil) || perfil.cicloLectivo !== siguiente || !texto(perfil.cursoId)) return null;
  const actual = identificarMatricula(perfil,siguiente);
  const registros = historial(perfil);
  const encontrados = Object.entries(registros).filter(([,r]) => r?.estado === "APLICADO" &&
      r?.origen?.cicloLectivo === ciclo && r?.destino?.cicloLectivo === siguiente);
  if (encontrados.length > 1) error("Hay más de un movimiento aplicado. Revisá la ficha.");
  if (!encontrados.length) return { modo:"MANUAL", actual, movimiento:null };
  const [id,movimiento] = encontrados[0];
  if (movimiento.id !== id || !objeto(movimiento.origen) || !objeto(movimiento.destino) ||
      movimiento.origen.estado !== "ACTIVO" || movimiento.origen.tipoVinculo !== "CURSANDO" ||
      movimiento.tipo !== tipoMovimiento(movimiento.origen.cursoAnio,movimiento.destino.cursoAnio) ||
      !mismaMatricula(actual,movimiento.destino)) {
    error("La matrícula ya no coincide con el movimiento registrado. Revisá la ficha.");
  }
  validarGrupo(movimiento.origen.grupoTaller);
  return { modo:"REGISTRADO", actual, movimiento };
}

export function esOrigenManualValido(curso,destinoAnio) {
  try { tipoMovimiento(datosCurso(curso).cursoAnio,anio(destinoAnio));return true; }
  catch { return false; }
}

export function prepararReversion({perfil,esperado,ciclo,cursoOrigen,cursoDestino,grupoManual,confirmadoManual=false,id,actor,marca}) {
  const actual = identificarReversion(perfil,ciclo);
  if (!actual || actual.modo !== esperado?.modo ||
      !mismaMatricula(actual.actual,esperado.actual) ||
      (actual.movimiento?.id || null) !== (esperado.movimiento?.id || null)) {
    error("El movimiento cambió o el ciclo ya fue activado. Volvé a consultar.");
  }
  cotejarCurso(actual.actual,cursoDestino);
  const registros = historial(perfil);
  let origen, registro, clave;
  if (actual.modo === "REGISTRADO") {
    clave = actual.movimiento.id;
    origen = actual.movimiento.origen;
    cotejarCurso(origen,cursoOrigen);
    if (!mismaMatricula(origen,esperado.movimiento.origen)) error("El origen registrado cambió.");
    registro = { ...actual.movimiento,estado:"REVERTIDO",revertidoPor:actor,revertidoEn:marca };
  } else {
    if (!confirmadoManual || grupoManual === undefined) error("Indicá y confirmá el curso y grupo de origen reales.");
    const datos = datosCurso(cursoOrigen);
    const tipo = tipoMovimiento(datos.cursoAnio,actual.actual.cursoAnio);
    origen = {...datos,cicloLectivo:ciclo,estado:"ACTIVO",tipoVinculo:"CURSANDO",grupoTaller:validarGrupo(grupoManual)};
    clave = id;
    if (Object.hasOwn(registros,clave)) error("La reversión ya fue registrada.");
    registro = nuevoRegistro({id:clave,tipo,origen,destino:actual.actual,actor,marca,manual:true});
  }
  // Solo campos de matrícula; incluso con un historial inesperado, nunca
  // copiar claves arbitrarias al documento de usuario.
  return {
    cicloLectivo:origen.cicloLectivo,
    cursoId:origen.cursoId,
    cursoAnio:origen.cursoAnio,
    cursoDivision:origen.cursoDivision,
    cursoNombre:origen.cursoNombre,
    grupoTaller:origen.grupoTaller,
    estado:"ACTIVO",tipoVinculo:"CURSANDO",
    actualizadoPor:actor, actualizadoEn:marca,
    [HISTORIAL]:{ ...registros,[clave]:registro },
  };
}

// Una reversión masiva nunca redefine un origen que ya está registrado.
// Los orígenes heredados solo se pueden confirmar en común si todos son compatibles.
export const MAX_REVERSION_MASIVA = 150;
export const MAX_APLICACION_MOVIMIENTOS = 150;
export function analizarReversionMasiva(candidatos,cursos) {
  if (!Array.isArray(candidatos) || candidatos.length < 2) error("Seleccioná al menos dos movimientos.");
  if (candidatos.length > MAX_REVERSION_MASIVA) error(`Seleccioná hasta ${MAX_REVERSION_MASIVA} movimientos por operación.`);
  if (candidatos.some(c=>!c?.actual?.cursoId || !["REGISTRADO","MANUAL"].includes(c.modo))) {
    error("La selección contiene movimientos que requieren revisión.");
  }
  const registrados = candidatos.filter(c=>c.modo==="REGISTRADO");
  const manuales = candidatos.length - registrados.length;
  const origen = registrados[0]?.movimiento?.origen;
  if (registrados.length && !origen) error("Falta el origen registrado.");
  if (origen) {
    validarGrupo(origen.grupoTaller);
    if (registrados.some(c=>!c.movimiento?.origen ||
      c.movimiento.origen.cursoId !== origen.cursoId ||
      c.movimiento.origen.grupoTaller !== origen.grupoTaller ||
      c.movimiento.origen.cicloLectivo !== origen.cicloLectivo)) {
      error("Los movimientos registrados deben tener el mismo curso y grupo de origen.");
    }
  }
  const opciones = cursos.filter(c=>c && (!origen || c.id===origen.cursoId)
    && candidatos.every(item=>esOrigenManualValido(c,item.actual.cursoAnio)));
  if (!opciones.length) error("No hay un curso de origen activo y compatible con toda la selección.");
  return {origen:origen || null, manuales, opciones};
}
