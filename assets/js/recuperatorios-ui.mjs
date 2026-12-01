import {obtenerCicloVigente} from "./ciclo-lectivo.js";
import {doc,getDoc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
import {AREA,candidatos,nomina,cursantes,convocatoria,fase,hoyArgentina,validarPeriodos,validarCantidadRec,trimestresSinArea} from './recuperatorios-core.mjs?v=rec-08';
const escape = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ids=r=>cursantes(r).map(a=>a.id).sort();
const baseCorrecta=(r,p)=>r?.recuperatoriosBase?.inicio===p.recuperatoriosInicio&&r?.recuperatoriosBase?.fin===p.recuperatoriosFin;
export async function certificarMatriculaRecuperatorios(db, registroId, correo, esperados) {
  const ref=doc(db,'calificaciones_taller',registroId);
  const ciclo=doc(db,'configuracion_institucional','ciclo_lectivo');
  return runTransaction(db,async tx=>{
    const [registro,config]=await Promise.all([tx.get(ref),tx.get(ciclo)]);
    if(!registro.exists()||!config.exists())throw Error('Registro o ciclo vigente inexistente.');
    const r=registro.data(), obligatorios=ids(r);
    if(r.cicloLectivo!==config.data().cicloVigente)throw Error('La validación sólo se habilita para el ciclo vigente.');
    if(!same(esperados,obligatorios))throw Error('La matrícula cambió. Revisala antes de volver a validar.');
    const b=r.recuperatoriosBase;
    if(b&&!same(obligatorios,[...(b.grupo1||[]),...(b.grupo2||[])].sort())) {
      throw Error('La matrícula actual difiere de los grupos de la convocatoria. Revisá la nómina certificada.');
    }
    const requeridos=new Set(obligatorios);
    tx.update(ref,{alumnosObligatorios:obligatorios,
      alumnosExceptuados:Object.keys(r.alumnos||{}).filter(id=>!requeridos.has(id)).sort(),
      actualizadoPor:correo,actualizadoEn:serverTimestamp()});
  });
}

export async function prepararBaseRecuperatorios(db,registroId,correo){
  const ref=doc(db,'calificaciones_taller',registroId);
  const vigente=await obtenerCicloVigente(db);
  return runTransaction(db,async tx=>{
    const snap=await tx.get(ref); if(!snap.exists())throw Error('Registro no inicializado.');
    const r=snap.data();if(Number(r.cicloLectivo)!==vigente)throw Error('Sólo se prepara el ciclo lectivo vigente.');const ps=await tx.get(doc(db,'configuracion_periodos',String(r.cicloLectivo)));
    const p=ps.data(); if(!p||!p.recuperatoriosInicio||validarPeriodos(p,r.cicloLectivo).length||hoyArgentina()>p.recuperatoriosFin)throw Error('Configurá primero un período de recuperatorios válido.');
    if(baseCorrecta(r,p)&&r.recuperatoriosBase.version===8)return false;
    const previa = baseCorrecta(r,p) ? r.recuperatoriosBase : null;
    const base={version:8,inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,por:correo,en:serverTimestamp()};
    for(const a of AREA)base[`obligatorios${a}`]=nomina(r,a,previa?.[`obligatorios${a}`]||[]);
    for(const n of [1,2])base[`grupo${n}`]=cursantes(r).filter(a=>String(a.grupoTaller).toUpperCase()===`G${n}`).map(a=>a.id).sort();
    for(const a of AREA) for(const g of [1,2]) {
      const grupo=new Set(base[`grupo${g}`]);
      validarCantidadRec(base[`obligatorios${a}`].filter(id=>grupo.has(id)));
    }
    if(r.cierresTrimestres?.['3']?.estado==='CERRADO'&&AREA.some(a=>base[`obligatorios${a}`].length))throw Error('Reabrí el 3° trimestre antes de preparar una nómina con estudiantes pendientes.');
    const oblig=ids(r);
    tx.update(ref,{recuperatoriosBase:base,alumnosObligatorios:oblig,alumnosExceptuados:Object.keys(r.alumnos||{}).filter(id=>!oblig.includes(id)).sort(),actualizadoPor:correo,actualizadoEn:serverTimestamp()});return true;
  });
}
export async function gestionarRecuperatorios({db,registroId,correo,area,soporte=false,reemplazoId=''}){
  try {
    const ref=doc(db,'calificaciones_taller',registroId), snap=await getDoc(ref);
    if(!snap.exists())throw Error('Registro no inicializado.');
    const r=snap.data();if(Number(r.cicloLectivo)!==await obtenerCicloVigente(db))throw Error('Sólo se gestiona el ciclo lectivo vigente.');const pref=doc(db,'configuracion_periodos',String(r.cicloLectivo));
    const ps=await getDoc(pref),p=ps.data();
    if(!p?.recuperatoriosInicio||validarPeriodos(p,r.cicloLectivo).length)throw Error('Soporte debe configurar los recuperatorios y plazos administrativos.');
    if(!baseCorrecta(r,p))throw Error('Soporte debe preparar la nómina base del curso antes de confirmar convocatorias.');
    if(soporte&&!AREA.includes(area)){
      const a=await Swal.fire({title:'Seleccioná el área',input:'select',inputOptions:Object.fromEntries(AREA.map(n=>[n,r[`espacio${n}Nombre`]||`Área ${n}`])),showCancelButton:true,confirmButtonText:'Continuar',cancelButtonText:'Cancelar'});
      if(!a.isConfirmed)return false;area=Number(a.value);
    }
    if(!AREA.includes(area))throw Error('Área no autorizada.');
    const actual=convocatoria(r,area,p), bloqueada=hoyArgentina()>p.recuperatoriosFin||r.recuperatoriosBase.version!==8||r.cierresTrimestres?.["3"]?.estado==="CERRADO";
    const lista=candidatos(r,area), obligatorio=new Set(r.recuperatoriosBase[`obligatorios${area}`]||[]), elegidos=new Set(actual?.alumnos||[]);
    const ambiguos=new Map(trimestresSinArea(r).map(({id,trimestre})=>[id,trimestre]));
    const html=`<p>${escape(r.cursoNombre)} · ${escape(r[`espacio${area}Nombre`])}</p><p>${escape(p.recuperatoriosInicio)} al ${escape(p.recuperatoriosFin)}</p><p>${bloqueada?'Nómina en consulta. Si todavía no está confirmada, solicitá la preparación de REC-08 a Soporte.':'Confirmá o ampliá la convocatoria de tu área. Si un TRIM figura sin área identificada, marcá al estudiante aquí si corresponde que recupere esta área. Las asistencias anteriores conservan su nómina.'}</p><div style="overflow:auto;max-height:55vh"><table style="width:100%;border-collapse:collapse;font-size:.9em"><thead><tr><th>Estudiante</th><th>Grupo</th><th>1° T</th><th>2° T</th><th>3° T</th><th>Convocar</th></tr></thead><tbody>${lista.map((a,i)=>`<tr><td style="text-align:left;padding:.35em">${escape(a.nombre||a.id)}${ambiguos.has(a.id)?' · TRIM sin área identificada':''}</td><td>${escape(a.grupoTaller)}</td>${a.notas.map(n=>`<td>${n??'—'}</td>`).join('')}<td><input type="checkbox" data-rec-index="${i}" aria-label="Convocar ${escape(a.nombre||a.id)}" ${((elegidos.has(a.id)||obligatorio.has(a.id))?'checked':'')} ${(bloqueada||obligatorio.has(a.id)||elegidos.has(a.id))?'disabled':''}></td></tr>`).join('')}</tbody></table></div>`;
    const resp=await Swal.fire({title:'Gestionar recuperatorios',html,width:'min(850px, 96vw)',showCancelButton:!bloqueada,confirmButtonText:bloqueada?'Cerrar':actual?'Ampliar convocatoria':'Confirmar convocatoria',cancelButtonText:'Cancelar',focusCancel:!bloqueada,preConfirm:()=>[...Swal.getHtmlContainer().querySelectorAll('[data-rec-index]:checked')].map(el=>lista[Number(el.dataset.recIndex)].id)});
    if(!resp.isConfirmed||bloqueada)return false;
    const seleccion=resp.value;
    await runTransaction(db,async tx=>{
      const [rs,pp]=await Promise.all([tx.get(ref),tx.get(pref)]);const nuevo=rs.data(),periodos=pp.data();
      if(!nuevo||!periodos||nuevo.recuperatoriosBase?.version!==8||!baseCorrecta(nuevo,periodos)||!same(ids(nuevo),ids(r))||!same(nuevo.recuperatoriosBase[`obligatorios${area}`],r.recuperatoriosBase[`obligatorios${area}`])||periodos.recuperatoriosInicio!==p.recuperatoriosInicio||periodos.recuperatoriosFin!==p.recuperatoriosFin)throw Error('Los datos cambiaron. Volvé a abrir la ventana.');
      if(hoyArgentina()>periodos.recuperatoriosFin)throw Error('El período finalizó.');
      const vigente=convocatoria(nuevo,area,periodos);
      const alumnos=[...new Set([...nuevo.recuperatoriosBase[`obligatorios${area}`],...(vigente?.alumnos||[]),...seleccion])].sort();
      if(nuevo.cierresTrimestres?.['3']?.estado==='CERRADO'&&alumnos.length)throw Error('Soporte debe reabrir el 3° trimestre antes de confirmar convocados.');
      const grupos={G1:[],G2:[]};for(const id of alumnos){const g=String(nuevo.alumnos[id]?.grupoTaller||'').toUpperCase();if(!grupos[g])throw Error('Estudiante sin grupo válido.');grupos[g].push(id);}
      validarCantidadRec(grupos.G1);validarCantidadRec(grupos.G2);
      const resoluciones={...(vigente?.resoluciones||{})};
      for(const {id,trimestre} of trimestresSinArea(nuevo)) {
        if(seleccion.includes(id)&&!resoluciones[id])resoluciones[id]=trimestre;
      }
      tx.update(ref,{[`recuperatorios.${area}`]:{inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,alumnos,grupo1:grupos.G1,grupo2:grupos.G2,resoluciones,por:correo,en:serverTimestamp(),reemplazoId},actualizadoPor:correo,actualizadoEn:serverTimestamp()});
    });
    await Swal.fire({icon:'success',title:'Convocatoria confirmada',text:'La nómina de ambos grupos quedó registrada.'});return true;
  }catch(e){await Swal.fire({icon:'error',title:'No se pudo gestionar la convocatoria',text:e.message});return false;}
}
