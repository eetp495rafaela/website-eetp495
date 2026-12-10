import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker,{crearStore} from './worker.mjs';
import {ejecutarRevision,TEST_ID,claveDiaria} from './core.mjs';
function setup(){
 const sqlite=new DatabaseSync(':memory:');sqlite.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
 function prepare(q){let args=[];const s=sqlite.prepare(q);return {bind(...a){args=a;return this},run(){return {success:true,meta:{changes:s.run(...args).changes}}},first(){return s.get(...args)},all(){return {results:s.all(...args)}}};}
 const db={prepare,batch:async statements=>{sqlite.exec('BEGIN');try{const r=statements.map(s=>s.run());sqlite.exec('COMMIT');return r;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
 return {store:crearStore(db),sqlite};
}

const ahora="2026-12-11T11:00:00Z",manana="2026-12-12T11:00:00Z",clave=claveDiaria(ahora);
test("SQLite real: reserva atómica y concurrencia",async()=>{const {store,sqlite}=setup();let enviados=0;const a={store,email:{send:async()=>({messageId:"id-"+(++enviados)})},contar:async()=>3,ahora};await Promise.all([ejecutarRevision(a),ejecutarRevision(a)]);assert.equal(enviados,1);assert.equal(await store.estado(clave),"ACEPTADO");assert.equal(sqlite.prepare("SELECT intentos FROM alta_avisos WHERE clave=?").get(clave).intentos,1);await ejecutarRevision({...a,ahora:manana});assert.equal(enviados,2);});
test("SQLite real: esquema anterior e histórico conservados",async()=>{const {store}=setup();await store.encolar({clave:TEST_ID,fecha:ahora});await store.reservar(TEST_ID);await store.confirmar(TEST_ID,"id");await store.encolar({clave:"a".repeat(64),fecha:ahora});let n=0;await ejecutarRevision({store,email:{send:async()=>({messageId:"id-"+(++n)})},contar:async()=>2,ahora});assert.equal(n,1);assert.equal(await store.estado("a".repeat(64)),"PENDIENTE");assert.equal(await store.estado(TEST_ID),"ACEPTADO");});
test("SQLite real: resultado incierto no duplica",async()=>{const {store}=setup();let n=0;const a={store,email:{send:async()=>{n++;throw Error("timeout");}},contar:async()=>1,ahora};await ejecutarRevision(a);await ejecutarRevision(a);assert.equal(n,1);assert.equal(await store.estado(clave),"INCIERTO");});
test("Worker rechaza HTTP y cron no autorizado",async()=>{assert.equal(worker.fetch().status,404);await assert.rejects(worker.scheduled({cron:"* * * * *"},{ALTA_MODE:"produccion"}),/Cron no autorizado/);});
