const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('assets/js/material-estudio.js','utf8');
const section = source.slice(source.indexOf('function obtenerNombreCursoExacto('),source.indexOf('function cargarCursosDisponibles('));
function element(){ return {children:[],dataset:{},checked:false,appendChild(x){this.children.push(x)},set innerHTML(v){this.children=[];this.html=v},get innerHTML(){return this.html},querySelectorAll(){return this.children.flatMap(x=>x.children).filter(x=>x.type==='checkbox'&&x.checked)}}; }
const a = (cursoId,cursoNombre,asignacionId,espacioId='ELE')=>({cursoId,cursoNombre,asignacionId,espacioId,cursoAnio:2});
const fixture=[a('D','2° D','d1'),a('C','2° C','c1'),a('C','2° C','c2'),a('D','2° D','d2'),a('C','2° C','c2'),a('X','2° X','x1','ORG')];
function run(asignaciones=fixture,espacio='ELE'){
 const list=element();const ctx=vm.createContext({document:{createElement:element},listaCursosMaterialEstudio:list,espacioDocumentoAcademico:{value:espacio},asignacionesExactasDocumentacion:asignaciones});vm.runInContext(section+'\ncargarCursosMaterialEstudio();',ctx);return {list,ctx,checks:list.children.map(x=>x.children[0]),labels:list.children.map(x=>x.children[1].textContent),ids:()=>JSON.parse(vm.runInContext('JSON.stringify(obtenerIdsAsignacionesMaterialEstudio(obtenerAsignacionesMaterialEstudioSeleccionadas()))',ctx))};
}
test('una opción por curso, ordenada y filtrada por espacio',()=>{const x=run();assert.deepEqual(x.labels,['2° C','2° D']);});
test('un curso seleccionado conserva ambas asignaciones y elimina IDs repetidos',()=>{const x=run();x.checks[0].checked=true;assert.deepEqual(x.ids(),['c1','c2']);});
test('dos cursos seleccionados conservan todas las asignaciones',()=>{const x=run();x.checks.forEach(c=>c.checked=true);assert.deepEqual(x.ids(),['c1','c2','d1','d2']);});
test('sin selección no envía asignaciones',()=>assert.deepEqual(run().ids(),[]));
test('otro espacio no mezcla cursos',()=>assert.deepEqual(run(fixture,'ORG').labels,['2° X']));
test('sin espacio o sin asignaciones conserva ayuda',()=>{assert.match(run(fixture,'').list.html,/Primero seleccioná/);assert.match(run(fixture,'NO').list.html,/No se encontraron/);});
test('una asignación por curso funciona como antes',()=>{const x=run([a('C','2° C','c1')]);x.checks[0].checked=true;assert.deepEqual(x.ids(),['c1']);});
test('mismo nombre con IDs diferentes no se confunde',()=>assert.equal(run([a('A','2° C','a1'),a('B','2° C','b1')]).checks.length,2));
test('sin ID de curso conserva opción individual',()=>assert.equal(run([a('','2° C','a1'),a('','2° C','b1')]).checks.length,2));
test('el envío conserva campos del backend y cuenta cursos, no asignaciones',()=>{assert.match(source,/const asignacionIds = obtenerIdsAsignacionesMaterialEstudio\(asignacionesSeleccionadas\);/);assert.match(source,/asignacionId,\s*asignacionIds,/);assert.match(source,/Destinado a <strong>\$\{asignacionesSeleccionadas\.length\}/);});
