import test from 'node:test';
import assert from 'node:assert/strict';
import {modeloPreceptoria,firmaPreceptoria,planificarPreceptoria} from '../../assets/js/preceptoria-asignaciones.mjs';
const cursos=['1A','1B','2A','3C'].map(id=>({id,nombre:id.replace(/(\d)(\w)/,'$1° $2'),anio:Number(id[0]),division:id[1]}));
const e={id:'e',correo:'e@example.test',nombreCompleto:'E'};
const n={id:'n',correo:'n@example.test',nombreCompleto:'N'};
const ref=(id,persona,cursoId,estado='ACTIVO')=>({id,cargo:'PRECEPTOR',usuarioId:persona.id,correo:persona.correo,nombreCompleto:persona.nombreCompleto,cursoId,cursoNombre:cursoId,estado});
const inicial=[ref('e1',e,'1A'),ref('e2',e,'1B'),ref('n1',n,'2A'),ref('n2',n,'1A','INACTIVO'),{id:'autoridad',cargo:'DIRECTORA',estado:'ACTIVO'}];
const plan=(persona,seleccion,referentes=inicial,opts={})=>planificarPreceptoria({cursos,referentes,persona,seleccion,firmaInicial:firmaPreceptoria(referentes,persona),...opts});
test('vigentes marcados; curso ocupado por otra persona bloqueado',()=>{
 const modelo=modeloPreceptoria(cursos,inicial,e);
 assert.deepEqual(modelo.filter(x=>x.seleccionado).map(x=>x.id),['1A','1B']);
 assert.equal(modelo.find(x=>x.id==='2A').bloqueado,true);
 assert.deepEqual(modelo.find(x=>x.id==='2A').responsables,['N']);
});
test('traspaso manual: primero baja, luego alta con identidad histórica',()=>{
 assert.throws(()=>plan(n,['2A','1A']),/otra preceptoría/);
 assert.deepEqual(plan(e,['1B']),[{tipo:'desactivar',id:'e1',cursoId:'1A'}]);
 const actual=inicial.map(r=>r.id==='e1'?{...r,estado:'INACTIVO'}:r);
 assert.deepEqual(plan(n,['2A','1A'],actual),[{tipo:'reactivar',id:'n2',cursoId:'1A'}]);
 assert.equal(actual.find(r=>r.id==='e2').estado,'ACTIVO');
});
test('alta y baja múltiple sólo para la persona seleccionada',()=>{
 const ops=plan(e,['3C']);
 assert.deepEqual(ops,[{tipo:'crear',curso:cursos[3],cursoId:'3C'},{tipo:'desactivar',id:'e1',cursoId:'1A'},{tipo:'desactivar',id:'e2',cursoId:'1B'}]);
 assert.deepEqual(plan(e,['1A','1B']),[]);
 assert.equal(plan(e,[]).length,2);
});
test('cambios concurrentes en misma persona invalidan edición anterior',()=>{
 const actuales=inicial.map(r=>r.id==='e1'?{...r,estado:'INACTIVO'}:r);
 assert.throws(()=>plan(e,['1B'],actuales,{firmaInicial:firmaPreceptoria(inicial,e)}),/cambiaron/);
});
test('no permite asignar curso que ya no está disponible o cuenta inactiva',()=>{
 const antiguos=[...inicial,ref('e3',e,'9Z')];
 const m=modeloPreceptoria(cursos,antiguos,e,false);
 assert.equal(m.find(x=>x.id==='9Z').seleccionado,true);
 assert.equal(m.find(x=>x.id==='3C').bloqueado,true);
 assert.throws(()=>plan(e,['1A','1B','3C'],inicial,{puedeAsignar:false}),/no admite/);
 assert.throws(()=>plan(e,['9Z']),/no está disponible/);
 assert.equal(plan(e,['1A','1B'],antiguos).find(x=>x.id==='e3').tipo,'desactivar');
});
test('identidad legacy por correo, sin confundir otro usuario con mismo correo',()=>{
 const data=[{...ref('legacy',e,'1A'),usuarioId:undefined,correo:' E@EXAMPLE.TEST '},{...ref('no',e,'1B'),usuarioId:'otro'}];
 const m=modeloPreceptoria(cursos,data,e);
 assert.equal(m.find(x=>x.id==='1A').seleccionado,true);
 assert.equal(m.find(x=>x.id==='1B').ocupado,true);
});
test('duplicados preexistentes sólo pueden resolverse desmarcando',()=>{
 const dup=[...inicial,ref('duplicado',e,'1A')];
 assert.throws(()=>plan(e,['1A','1B'],dup),/más de un registro/);
 assert.equal(plan(e,['1B'],dup).length,2);
});
