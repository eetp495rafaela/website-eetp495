/** Política de recuperatorios. Sin dependencias ni acceso a Firestore. */
export const AREA = [1, 2, 3];
export const MAX_CONVOCADOS_POR_GRUPO = 15;
export function validarCantidadRec(ids) {
  if (ids.length > MAX_CONVOCADOS_POR_GRUPO) throw Error(`La nómina supera los ${MAX_CONVOCADOS_POR_GRUPO} convocados por grupo y área. Solicitá revisión a Soporte. No se excluyó ningún estudiante.`);
}
export function fechaISO(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === v;
}
export function hoyArgentina() {
  return new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Argentina/Cordoba',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
}
export function validarPeriodos(p, ciclo) {
  const err = [];
  const delCiclo = f => fechaISO(f) && f.slice(0,4) === String(ciclo);
  for (const t of AREA) {
    const i=p[`trimestre${t}Inicio`], f=p[`trimestre${t}Fin`], a=p[`trimestre${t}CargaFin`] || f;
    if (![i,f,a].every(delCiclo) || i>f || f>a) err.push(`Fechas inválidas del ${t}° trimestre.`);
    if (t>1 && p[`trimestre${t-1}Fin`]>=i) err.push('Los trimestres no pueden superponerse.');
    if (t<3 && a>=p[`trimestre${t+1}Inicio`]) err.push('El plazo administrativo debe terminar antes del siguiente trimestre.');
  }
  const i=p.recuperatoriosInicio, f=p.recuperatoriosFin;
  if (i || f) {
    if (![i,f].every(delCiclo) || i>f || i<p.trimestre3Inicio || f!==p.trimestre3Fin) err.push('Recuperatorios: el período debe quedar dentro del 3° trimestre y finalizar junto con él.');
    if ((p.trimestre3CargaFin||p.trimestre3Fin)<=f) err.push('El plazo administrativo del 3° trimestre debe permitir cargar después del recuperatorio.');
  }
  return err;
}
export function fase(p, fecha) {
  if (!fechaISO(fecha)) throw Error('Fecha inválida.');
  if (!p || !fechaISO(p.trimestre3Fin)) return 'SIN_CONFIG';
  if (fecha>p.trimestre3Fin) return 'FINALIZADO';
  if (!p.recuperatoriosInicio && !p.recuperatoriosFin) return 'NORMAL';
  if (!fechaISO(p.recuperatoriosInicio)||!fechaISO(p.recuperatoriosFin)||p.recuperatoriosInicio>p.recuperatoriosFin||p.recuperatoriosFin!==p.trimestre3Fin) return 'SIN_CONFIG';
  return fecha>=p.recuperatoriosInicio && fecha<=p.recuperatoriosFin?'RECUPERATORIOS':'NORMAL';
}
export function nota(reg,t,a,id) {
  const x=reg?.[`trim${t}Espacio${a}`]?.[id];
  const n=typeof x==='object' && x!==null?x.valor:x;
  return Number.isInteger(n)&&n>=1&&n<=10?n:null;
}
export function cursantes(reg) {
  return Object.entries(reg?.alumnos||{}).filter(([,a])=>['G1','G2'].includes(String(a?.grupoTaller||'').trim().toUpperCase())).map(([id,a])=>({...a,id}));
}
export function candidatos(reg,area) {
  if(!AREA.includes(area)) throw Error('Área inválida.');
  return cursantes(reg).map(a=>{
    const notas=AREA.map(t=>nota(reg,t,area,a.id));
    return {...a,notas,obligatorio:notas.some(n=>n!==null&&n<6)||notas[2]===null};
  }).sort((a,b)=>String(a.grupoTaller).localeCompare(String(b.grupoTaller))||String(a.nombre||a.nombreCompleto||a.id).localeCompare(String(b.nombre||b.nombreCompleto||b.id),'es'));
}
function trimestreSinArea(reg,id,t) {
  if (!AREA.includes(t)) return false;
  const entry = reg[`trim${t}Resultado`]?.[id];
  const value = typeof entry === 'object' ? entry?.valor : entry;
  return Number.isInteger(value) && value >= 1 && value < 6
    && !AREA.some(area => { const n=nota(reg,t,area,id); return n!==null && n<6; });
}

export function trimestresSinArea(reg) {
  return cursantes(reg).flatMap(({id}) => AREA.filter(t=>trimestreSinArea(reg,id,t))
    .map(trimestre=>({id,trimestre})));
}

export function notaRecuperable(reg, area, id, periodos, hoy) {
  const base = reg?.recuperatoriosBase;
  const confirmada = periodos && convocatoria(reg,area,periodos);
  return !!(base?.version === 8 && confirmada && base.inicio === confirmada.inicio
    && base.fin === confirmada.fin && periodoDeEdicionRec(periodos,hoy)
    && reg.cierresTrimestres?.['3']?.estado !== 'CERRADO'
    && confirmada.alumnos.includes(id) && (base[`obligatorios${area}`]?.includes(id)
      || trimestreSinArea(reg,id,confirmada.resoluciones?.[id])));
}

function periodoDeEdicionRec(p,hoy) {
  return fase(p,hoy)==='RECUPERATORIOS' ||
    (fechaISO(p?.recuperatoriosFin) && hoy>p.recuperatoriosFin &&
      fechaISO(p.trimestre3CargaFin) && hoy<=p.trimestre3CargaFin);
}

export function notaRecuperacionValida(nueva, anterior) {
  return Number.isInteger(nueva) && nueva >= 1 && nueva <= 10
    && (nueva >= 6 || anterior === null || nueva === anterior);
}

export function finalEditable(reg,p,hoy) {
  const fin = p?.trimestre3CargaFin || p?.trimestre3Fin;
  return Boolean(fechaISO(fin) && fechaISO(p?.trimestre3Inicio) && hoy>=p.trimestre3Inicio && hoy<=fin && (!p.recuperatoriosFin || hoy>p.recuperatoriosFin)
    && AREA.every(t=>reg?.cierresTrimestres?.[String(t)]?.estado==='CERRADO')
    && reg?.cierreFinal?.estado!=='CERRADO');
}

export function nomina(reg,area,seleccion) {
  const s=new Set(seleccion);
  return candidatos(reg,area).filter(a=>a.obligatorio||s.has(a.id)).map(a=>a.id).sort();
}
export function convocatoria(reg,area,p) {
  const c=reg?.recuperatorios?.[String(area)];
  if(!c||c.inicio!==p.recuperatoriosInicio||c.fin!==p.recuperatoriosFin||!Array.isArray(c.alumnos)) return null;
  return c;
}
export function faltantes(reg,t) {
  return cursantes(reg).flatMap(a=>AREA.filter(e=>nota(reg,t,e,a.id)===null).map(e=>({id:a.id,area:e,nombre:a.nombre||a.nombreCompleto||a.id})));
}
export function cierrePermitido(reg,t,p,hoy) {
  if(faltantes(reg,t).length) return 'Faltan calificaciones de las áreas de Taller.';
  if(t===3&&p?.recuperatoriosInicio&&p?.recuperatoriosFin&&(hoy<=p.recuperatoriosFin||reg.recuperatoriosBase?.version===8)) {
    const cs=AREA.map(a=>convocatoria(reg,a,p));
    if(cs.some(c=>c===null)) return 'Falta confirmar la convocatoria de alguna de las tres áreas.';
    if(hoy<=p.recuperatoriosFin&&cs.some(c=>c.alumnos.length)) return 'Hay estudiantes convocados; el cierre debe esperar la finalización del período.';
  }
  return '';
}
export function trimestreEditable(p,hoy) {
  if(!p) return 0;
  for(const t of AREA){
    if(!fechaISO(p[`trimestre${t}Inicio`])||!fechaISO(p[`trimestre${t}Fin`])) continue;
    const fin=p[`trimestre${t}CargaFin`]||p[`trimestre${t}Fin`];
    if(hoy<p[`trimestre${t}Inicio`]||hoy>fin)continue;
    if(t===3&&fase(p,hoy)==='RECUPERATORIOS')return 0;
    return t;
  }
  return 0;
}
export function filtrarNomina(reg,clase,p,estudiantes) {
  const area=AREA.find(n=>reg?.[`espacio${n}Id`]===clase.espacioId);
  if(!area) throw Error('El área de la clase no coincide con el Registro de Calificaciones. Solicitá revisión a Soporte.');
  const c=convocatoria(reg,area,p);
  if(!c) throw Error('Convocatoria aún no confirmada. Gestioná recuperatorios antes de registrar asistencia.');
  const grupo = clase.grupoTaller === 'G1' ? c.grupo1 : clase.grupoTaller === 'G2' ? c.grupo2 : null;
  if (clase.grupoTaller != null && !Array.isArray(grupo)) throw Error('El grupo no coincide con la convocatoria.');
  const ids=new Set(grupo || c.alumnos);
  return estudiantes.filter(a=>ids.has(a.id));
}

export function trimestreCierre(p,r,hoy) {
  if(!p||!r)return 0;
  for(const t of AREA){
    const inicio=p[`trimestre${t}Inicio`],fin=p[`trimestre${t}CargaFin`]||p[`trimestre${t}Fin`];
    if(!fechaISO(inicio)||!fechaISO(fin)||hoy<inicio||hoy>fin||r.cierresTrimestres?.[String(t)]?.estado==='CERRADO')continue;
    if(t===3&&fase(p,hoy)==='RECUPERATORIOS'&&cierrePermitido(r,t,p,hoy))return 0;
    return t;
  }
  return 0;
}
