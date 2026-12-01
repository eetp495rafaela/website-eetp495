import test from 'node:test';
import assert from 'node:assert/strict';
import {fechaISO, validarPeriodos,fase,nota,candidatos,nomina,convocatoria,faltantes,cierrePermitido,trimestreEditable,trimestreCierre,filtrarNomina,validarCantidadRec,trimestresSinArea,notaRecuperable,notaRecuperacionValida,finalEditable,trimestresAbiertos,notaOrdinariaEditable,ordenarNominaRecVisible,ordenarRegistrosRecPersistencia,notaFinalPropuesta} from '../assets/js/recuperatorios-core.mjs';
const p={trimestre1Inicio:'2026-03-02',trimestre1Fin:'2026-05-29',trimestre1CargaFin:'2026-05-31',trimestre2Inicio:'2026-06-01',trimestre2Fin:'2026-09-04',trimestre2CargaFin:'2026-09-06',trimestre3Inicio:'2026-09-07',trimestre3Fin:'2026-12-11',trimestre3CargaFin:'2026-12-18',recuperatoriosInicio:'2026-11-30',recuperatoriosFin:'2026-12-11'};
const make=()=>{const r={espacio1Id:'ELE',espacio2Id:'ORG',espacio3Id:'INF',alumnos:{a:{grupoTaller:'G1'},b:{grupoTaller:'G2'},c:{grupoTaller:'G1'},x:{grupoTaller:'EXCEPTUADO'}}};for(let t=1;t<=3;t++)for(let e=1;e<=3;e++)r[`trim${t}Espacio${e}`]={a:{valor:8},b:{valor:7},c:{valor:6}};r.trim3Espacio1.a={valor:4};r.trim1Espacio1.b={valor:5};return r};
const fixed=(r,a,ids)=>{r.recuperatorios??={};r.recuperatorios[a]={inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,alumnos:ids};return r};
test('fechas civiles reales',()=>{assert.equal(fechaISO('2026-02-30'),false);assert.equal(fechaISO('2026-11-30'),true)});
test('configuración válida',()=>assert.deepEqual(validarPeriodos(p,2026),[]));
test('rechaza fin diferente, plazo insuficiente y solapamiento',()=>{for(const x of [{recuperatoriosFin:'2026-12-10'},{trimestre3CargaFin:'2026-12-11'},{trimestre1CargaFin:'2026-06-02'}])assert.ok(validarPeriodos({...p,...x},2026).length)});
test('límites del recuperatorio',()=>{assert.equal(fase(p,'2026-11-29'),'NORMAL');assert.equal(fase(p,'2026-11-30'),'RECUPERATORIOS');assert.equal(fase(p,'2026-12-11'),'RECUPERATORIOS');assert.equal(fase(p,'2026-12-12'),'FINALIZADO')});
test('sin configuración de recuperación conserva modalidad normal',()=>assert.equal(fase({...p,recuperatoriosInicio:'',recuperatoriosFin:''},'2026-11-30'),'NORMAL'));
test('nota por área; sin confundir TRIM integrado',()=>{const r=make();assert.equal(nota(r,3,1,'a'),4);assert.equal(nota(r,3,2,'a'),8);assert.deepEqual(nomina(r,1,[]),['a','b']);assert.deepEqual(nomina(r,2,[]),[])});
test('convocación manual y exclusión de exceptuados',()=>assert.deepEqual(nomina(make(),1,['b','x','inventado']),['a','b']));
test('nota faltante no convoca por sí sola y bloquea el cierre',()=>{const r=make();r.trim3Espacio1.c=null;assert.deepEqual(nomina(r,1,[]),['a','b']);assert.equal(candidatos(r,1).find(x=>x.id==='c').obligatorio,false);assert.ok(cierrePermitido(r,3,p,'2026-12-14'))});
test('nómina fija aunque apruebe luego',()=>{const r=fixed(make(),1,['a','b']);r.trim3Espacio1.a={valor:10};assert.deepEqual(filtrarNomina(r,{espacioId:'ELE'},p,[{id:'a'},{id:'c'}]),[{id:'a'}]);assert.deepEqual(filtrarNomina(r,{espacioId:'ELE'},p,[{id:'b'}]),[{id:'b'}])});
test('nómina vacía confirmada no es nómina faltante',()=>{const r=fixed(make(),2,[]);assert.deepEqual(filtrarNomina(r,{espacioId:'ORG'},p,[{id:'a'}]),[]);assert.throws(()=>filtrarNomina(r,{espacioId:'INF'},p,[{id:'a'}]));assert.throws(()=>filtrarNomina(r,{espacioId:'NO'},p,[]))});
test('cambios de fechas invalidan nómina previa',()=>assert.equal(convocatoria(fixed(make(),1,['a']),1,{...p,recuperatoriosInicio:'2026-12-01'}),null));
test('cierre rechaza faltantes de otra área',()=>{const r=make();delete r.trim3Espacio2.c;assert.equal(faltantes(r,3).length,1);assert.ok(cierrePermitido(r,3,p,'2026-12-14'))});
test('cierre temprano bloqueado con convocatoria',()=>{const r=fixed(fixed(fixed(make(),1,['a','b']),2,[]),3,[]);assert.ok(cierrePermitido(r,3,p,'2026-11-29'));assert.ok(cierrePermitido(r,3,p,'2026-12-11'));assert.equal(cierrePermitido(r,3,p,'2026-12-12'),'')});
test('cierre anticipado completo sin convocados',()=>{const r=make();r.trim3Espacio1.a={valor:6};r.trim1Espacio1.b={valor:6};fixed(fixed(fixed(r,1,[]),2,[]),3,[]);assert.equal(cierrePermitido(r,3,p,'2026-11-29'),'')});
test('todos los trimestres permanecen abiertos sin vencimiento',()=>{
  const r=make();
  for(const hoy of ['2026-03-02','2026-11-30','2026-12-19']) {
    assert.deepEqual(trimestresAbiertos(r),[1,2,3]);
    assert.equal(trimestreEditable(p,hoy,r),1);
    assert.equal(notaOrdinariaEditable(r,p,hoy,1,1,'a'),true);
    assert.equal(notaOrdinariaEditable(r,p,hoy,2,1,'a'),true);
  }
  assert.equal(notaOrdinariaEditable(r,p,'2026-12-01',3,1,'a'),false);
  r.trim3Espacio1.c=null;
  assert.equal(notaOrdinariaEditable(r,p,'2026-12-01',3,1,'c'),true);
  assert.equal(notaOrdinariaEditable(r,p,'2026-12-01',3,1,'x'),false);
});
test('se cierra un trimestre completo aunque haya vencido su período',()=>{
  const r=make();
  assert.equal(trimestreCierre(p,r,'2026-12-05'),1);
  r.cierresTrimestres={'1':{estado:'CERRADO'}};
  assert.equal(trimestreCierre(p,r,'2026-12-05'),2);
  r.cierresTrimestres['2']={estado:'CERRADO'};
  assert.equal(trimestreCierre(p,r,'2026-12-05'),0);
  r.trim3Espacio1.a={valor:6};r.trim1Espacio1.b={valor:6};
  fixed(fixed(fixed(r,1,[]),2,[]),3,[]);
  assert.equal(trimestreCierre(p,r,'2026-12-05'),3);
  r.recuperatorios[1].alumnos=['a'];assert.equal(trimestreCierre(p,r,'2026-12-05'),0);
});
test('un trimestre cerrado no vuelve a abrirse automáticamente',()=>{
  const r=make();r.cierresTrimestres=Object.fromEntries([1,2,3].map(t=>[t,{estado:'CERRADO'}]));
  assert.deepEqual(trimestresAbiertos(r),[]);assert.equal(trimestreCierre(p,r,'2026-12-14'),0);
  assert.equal(notaOrdinariaEditable(r,p,'2026-12-14',1,1,'a'),false);
});

test('alcance de 15 convocados por grupo sin truncar la nómina',()=>{const ids=Array.from({length:16},(_,i)=>String(i));assert.doesNotThrow(()=>validarCantidadRec(ids.slice(0,15)));assert.throws(()=>validarCantidadRec(ids),/Soporte/);assert.equal(ids.length,16);});

test('clasifica por área y detecta un TRIM manual sin área desaprobada',()=>{
  const r=make();
  r.trim2Espacio2.c={valor:5};
  r.trim1Resultado={a:{valor:5,modo:'MANUAL'},b:{valor:5,modo:'AUTO'}};
  assert.deepEqual(nomina(r,1,[]),['a','b']);
  assert.deepEqual(nomina(r,2,[]),['c']);
  assert.deepEqual(trimestresSinArea(r),[{id:'a',trimestre:1}]);
});
test('permite ratificar o rectificar cualquier nota numérica de recuperatorio',()=>{
  const r=fixed(make(),1,['a','b']);
  r.recuperatoriosBase={version:8,inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,obligatorios1:['a']};
  r.recuperatorios[1].grupo1=['a'];r.recuperatorios[1].grupo2=['b'];
  assert.equal(notaRecuperable(r,1,'a',p,'2026-11-30'),true);
  assert.equal(notaRecuperable(r,1,'b',p,'2026-11-30'),false);
  assert.equal(notaRecuperable(r,1,'a',p,'2026-12-19'),true);
  assert.deepEqual(filtrarNomina(r,{espacioId:'ELE',grupoTaller:'G1'},p,[{id:'a'},{id:'b'}]),[{id:'a'}]);
  for(const [nuevo,anterior,esperado] of [[4,4,true],[5,4,true],[6,4,true],[null,4,false],[4,null,true],[0,4,false],[11,4,false]]) {
    assert.equal(notaRecuperacionValida(nuevo,anterior),esperado);
  }
});
test('Final requiere los tres cierres y respeta su propio cierre',()=>{
  const r=make();
  assert.equal(finalEditable(r,p,'2026-12-12'),false);
  r.cierresTrimestres={'1':{estado:'CERRADO'},'2':{estado:'CERRADO'},'3':{estado:'CERRADO'}};
  assert.equal(finalEditable(r,p,'2026-12-11'),true);
  assert.equal(finalEditable(r,p,'2026-12-12'),true);
  assert.equal(finalEditable(r,p,'2026-12-19'),true);
  r.cierreFinal={estado:'CERRADO'};
  assert.equal(finalEditable(r,p,'2026-12-12'),false);
});

test('resolución de área exige TRIM desaprobado sin área y una convocatoria del período',()=>{
  const r=make();
  r.trim1Resultado={c:{valor:5,modo:'MANUAL'}};
  r.recuperatoriosBase={version:8,inicio:p.recuperatoriosInicio,fin:p.recuperatoriosFin,obligatorios2:[]};
  fixed(r,2,['c']);
  assert.equal(notaRecuperable(r,2,'c',p,'2026-12-01'),false);
  r.recuperatorios[2].resoluciones={c:1};
  assert.equal(notaRecuperable(r,2,'c',p,'2026-12-01'),true);
  assert.equal(notaRecuperable(r,2,'c',p,'2026-12-19'),true);
});

test('Final replica 3°TRIM y conserva la corrección persistida',()=>{
  const r=make();r.trim3Resultado={a:{valor:6},b:{valor:9}};r.calificacionFinal={b:{valor:8}};
  assert.equal(notaFinalPropuesta(r,'a'),6);assert.equal(notaFinalPropuesta(r,'b'),8);
});
test('Si.R.A. muestra nombres A-Z pero persiste los IDs en el orden autorizado',()=>{
  const x=[{id:'a',nombreCompleto:'Zárate'},{id:'z',nombreCompleto:'Álvarez'},{id:'b',nombreCompleto:'Báez'}];
  const visible=ordenarNominaRecVisible(x);assert.deepEqual(visible.map(a=>a.id),['z','b','a']);
  const estados=visible.map(a=>({alumnoId:a.id,estado:a.id==='z'?'AUSENTE':'PRESENTE'}));
  const registros=ordenarRegistrosRecPersistencia(estados);assert.deepEqual(registros.map(a=>a.alumnoId),['a','b','z']);
  assert.equal(registros[2].estado,'AUSENTE');
  const antiguos=[{alumnoId:'b'},{alumnoId:'z'},{alumnoId:'a'}];
  assert.deepEqual(ordenarRegistrosRecPersistencia(estados,antiguos).map(a=>a.alumnoId),['b','z','a']);
});
test('un TRIM aprobado manualmente no convoca por una nota de área inferior a seis',()=>{
  const r=make();r.trim1Resultado={b:{valor:6,modo:'MANUAL'}};assert.deepEqual(nomina(r,1,[]),['a']);
});
