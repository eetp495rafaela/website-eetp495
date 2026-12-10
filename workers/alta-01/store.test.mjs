import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{crearStore} from './worker.mjs';
import {procesarAvisos,TEST_ID} from './core.mjs';
function setup(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 function prepare(q){let args=[];const s=sqlite.prepare(q);return {bind(...a){args=a;return this},run(){return {success:true,meta:{changes:s.run(...args).changes}}},first(){return s.get(...args)},all(){return {results:s.all(...args)}}};}
 const db={prepare,batch:async statements=>{sqlite.exec('BEGIN');try{const r=statements.map(s=>s.run());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 return {store:crearStore(db),sqlite};
}
const fecha='2026-12-10T03:00:00.000Z',h='2026-12-11T11:00:00.000Z',a={clave:'a',fecha};
test('SQLite real: inserción atómica, marca monotónica, duplicados, reserva y confirmación',async()=>{
 const {store}=setup();await store.encolarYAvanzar([a,a],h);await store.encolarYAvanzar([a],fecha);assert.equal(await store.marca(),h);assert.equal((await store.pendientes(15)).length,1);assert.equal(await store.reservar('a'),true);assert.equal(await store.reservar('a'),false);await store.confirmar('a','id-ficticio');assert.equal(await store.estado('a'),'ACEPTADO');assert.equal((await store.pendientes(15)).length,0);
});
test('SQLite real: rollback de cola y marca',async()=>{
 const {store}=setup();await assert.rejects(store.encolarYAvanzar([a,{clave:'b'}],h));assert.equal(await store.estado('a'),undefined);assert.equal(await store.marca(),undefined);
});
test('SQLite real: prueba excluida de producción y errores quedan pendientes',async()=>{
 const {store}=setup();await store.encolarPrueba({clave:TEST_ID,fecha});await store.encolarYAvanzar([a],h);assert.deepEqual((await store.pendientes(15)).map(x=>x.clave),['a']);await procesarAvisos(store,{send:async()=>{throw Object.assign(Error(),{code:'E_RATE_LIMIT_EXCEEDED'})}},[a]);assert.equal(await store.estado('a'),'PENDIENTE');assert.deepEqual(await store.resumen(),{cola:{PENDIENTE:1}});
});
test('Worker rechaza peticiones HTTP y cron no autorizado',async()=>{assert.equal(worker.fetch().status,404);await assert.rejects(worker.scheduled({cron:'* * * * *'},{ALTA_MODE:'produccion'}),/Cron no autorizado/);});
