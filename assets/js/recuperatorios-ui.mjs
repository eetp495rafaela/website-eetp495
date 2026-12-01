import {obtenerCicloVigente} from "./ciclo-lectivo.js";
import {doc,getDoc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js';
import {AREA,candidatos,nomina,cursantes,convocatoria,fase,hoyArgentina,validarPeriodos,validarCantidadRec,trimestresSinArea} from './recuperatorios-core.mjs';
const escape = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ids=r=>cursantes(r).map(a=>a.id).sort();
const baseCorrecta=(r,p)=>r?.recuperatoriosBase?.inicio===p.recuperatoriosInicio&&r?.recuperatoriosBase?.fin===p.recuperatoriosFin;
export async function prepararBaseRecuperatorios(db,registroId,correo){
  const ref=doc(db,'calificaciones_taller',registroId);
  const vigente=await obtenerCicloVigente(db);
  return runTransaction(db,async tx=>{
    const snap=await tx.get(ref); if(!snap.exists())throw Error('Registro no inicializado.');
    const r=snap.data();if(Number(r.cicloLectivo)!==vigente)throw Error('Sólo se prepara el ciclo lectivo vigente.');const ps=await tx.get(doc(db,'configuracion_periodos',String(r.cicloLectivo)));
    const p=ps.data(); if(!p||!p.recuperatoriosInicio||validarPeriodos(p,r.cicloLectivo).length||hoyArgentina()>p.recuperatoriosFin)throw Error('Configurá primero un período de recuperatorios válido.');
    if(baseCorrecta(r,p)&&r.recuperatoriosBase.version===8)return false;
    if(Object.keys(r.recuperatorios||{}).length)throw Error('Ya existen convocatorias; se conserva la nómina confirmada.');
    const previa = baseCorrecta(r,p) ? r.recuperatoriosBase : null;
    if(trimestresSinArea(r).length)throw Error('Hay resultados TRIM desaprobados con las tres áreas aprobadas. Confirmá el área a recuperar con la autoridad institucional antes de fijar la nómina.');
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
    const actual=convocatoria(r,area,p), bloqueada=!!actual||hoyArgentina()>p.recuperatoriosFin||r.recuperatoriosBase.version!==8;
    const lista=candidatos(r,area), obligatorio=new Set(r.recuperatoriosBase[`obligatorios${area}`]||[]), elegidos=new Set(actual?.alumnos||[]);
    const html=`<p>${escape(r.cursoNombre)} · ${escape(r[`espacio${area}Nombre`])}</p><p>${escape(p.recuperatoriosInicio)} al ${escape(p.recuperatoriosFin)}</p><p>${bloqueada?'Nómina en consulta. Si todavía no está confirmada, solicitá la preparación de REC-08 a Soporte.':'Confirmá una única nómina para G1 y G2. Es obligatoria la convocatoria por área desaprobada en cualquiera de los tres trimestres o sin nota del 3° trimestre. La nómina queda fija hasta finalizar el período.'}</p><div style="overflow:auto;max-height:55vh"><table style="width:100%;border-collapse:collapse;font-size:.9em"><thead><tr><th>Estudiante</th><th>Grupo</th><th>1° T</th><th>2° T</th><th>3° T</th><th>Convocar</th></tr></thead><tbody>${lista.map((a,i)=>`<tr><td style="text-align:left;padding:.35em">${escape(a.nombre||a.id)}</td><td>${escape(a.grupoTaller)}</td>${a.notas.map(n=>`<td>${n??'—'}</td>`).join('')}<td><input type="checkbox" data-rec-index="${i}" aria-label="Convocar ${escape(a.nombre||a.id)}" ${((actual?elegidos.has(a.id):obligatorio.has(a.id))?'checked':'')} ${(bloqueada||obligatorio.has(a.id))?'disabled':''}></td></tr>`).join('')}</tbody></table></div>`;
    const resp=await Swal.fire({title:'Gestionar recuperatorios',html,width:'min(850px, 96vw)',showCancelButton:!bloqueada,confirmButtonText:bloqueada?'Cerrar':'Confirmar convocatoria',cancelButtonText:'Cancelar',focusCancel:!bloqueada,preConfirm:()=>[...Swal.getHtmlContainer().querySelectorAll('[data-rec-index]:checked')].map(el=>lista[Number(el.dataset.recIndex)].id)});
    if(!resp.isConfirmed||bloqueada)return false;
    const seleccion=resp.value;
    await runTransaction(db,async tx=>{
      const [rs,pp]=await Promise.all([tx.get(ref),tx.get(pref)]);const nuevo=rs.data(),periodos=pp.data();
      if(!nuevo||!periodos||nuevo.recuperatoriosBase?.version!==8||!baseCorrecta(nuevo,periodos)||!same(ids(nuevo),ids(r))||!same(nuevo.recuperatoriosBase[`obligatorios${area}`],r.recuperatoriosBase[`obligatorios${area}`])||periodos.recuperatoriosInicio!==p.recuperatoriosInicio||periodos.recuperatoriosFin!==p.recuperatoriosFin)throw Error('Los datos cambiaron. Volvé a abrir la ventana.');
      if(convocatoria(nuevo,area,periodos)||hoyArgentina()>periodos.recuperatoriosFin)throw Error('La convocatoria ya está confirmada o el período finalizó.');
      const alumnos=[...new Set([...nuevo.recuperatoriosBase[`obligatorios${area}`],...seleccion])].sort();
      if(nuevo.cierresTrimestres?.['3']?.estado==='CERRADO'&&alumnos.length)throw Error('Soporte debe reabrir el 3° trimestre antes de confirmar convocados.');
      const grupos={G1:[],G2:[]};for(const id of alumnos){const g=String(nuevo.alumnos[id]?.grupoTaller||'').toUpperCase();if(!grupos[g])throw Error('Estudiante sin grupo válido.');grupos[g].push(id);}
      validarCantidadRec(grupos.G1);validarCantidadRec(grupos.G2);
      tx.update(ref,{[`recuperatorios.${area}`]:{inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,alumnos,grupo1:grupos.G1,grupo2:grupos.G2,por:correo,en:serverTimestamp(),reemplazoId},actualizadoPor:correo,actualizadoEn:serverTimestamp()});
    });
    await Swal.fire({icon:'success',title:'Convocatoria confirmada',text:'La nómina de ambos grupos quedó registrada.'});return true;
  }catch(e){await Swal.fire({icon:'error',title:'No se pudo gestionar la convocatoria',text:e.message});return false;}
}
