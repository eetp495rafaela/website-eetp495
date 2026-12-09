'use strict';

const assert = require('node:assert/strict');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc } = require('firebase/firestore');
const { assertEmulatorTarget, restoreBackup, validateBackup } = require('./firestore-restore-emulator.cjs');

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host) throw new Error('Ejecutar esta suite dentro del emulador de Firestore.');
const projectId = 'demo-eetp495-restauracion';
const denyAllRules = "rules_version = '2'; service cloud.firestore { match /databases/{database}/documents { match /{document=**} { allow read, write: if false; } } }";
const fakeBackup = {
  sistema: 'fixture-ficticia', projectId: 'proyecto-ficticio',
  colecciones: {
    catalogo: [{ id: 'recurso-1', path: 'catalogo/recurso-1', data: { titulo: 'Dato ficticio', orden: 7, activo: true },
      subcollections: { revisiones: [{ id: 'rev-1', data: { nota: 'Hijo ficticio', puntaje: 9.5 } }] } }],
    vacia: []
  }
};

async function main() {
  assert.throws(() => assertEmulatorTarget('portal-institucional-eet-fa5c7', '127.0.0.1:8085'), /demo-/);
  assert.throws(() => assertEmulatorTarget(projectId, '8.8.8.8:8085'), /loopback/);
  assert.equal(validateBackup(fakeBackup).length, 2);
  assert.throws(() => validateBackup({ colecciones: { invalida: [{ id: 'x/y', data: {} }] } }), /sin id|inválida/);

  const address = assertEmulatorTarget(projectId, host);
  const env = await initializeTestEnvironment({ projectId, firestore: { ...address, rules: denyAllRules } });
  try {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      const plan = await restoreBackup(db, fakeBackup, { dryRun: true });
      assert.equal(plan.documents, 2);
      assert.equal((await getDoc(doc(db, 'catalogo/recurso-1'))).exists(), false, 'la previsualización no escribe');
      const applied = await restoreBackup(db, fakeBackup);
      assert.equal(applied.documents, 2);
      assert.equal((await getDoc(doc(db, 'catalogo/recurso-1'))).data().orden, 7);
      assert.equal((await getDoc(doc(db, 'catalogo/recurso-1/revisiones/rev-1'))).data().puntaje, 9.5);
      await assert.rejects(restoreBackup(db, fakeBackup), /ya existen/);
      assert.equal((await getDoc(doc(db, 'catalogo/recurso-1'))).data().titulo, 'Dato ficticio', 'la colisión no cambia documentos');
      await setDoc(doc(db, 'catalogo/recurso-1'), { titulo: 'Versión anterior' });
      const overwritten = await restoreBackup(db, fakeBackup, { overwrite: true });
      assert.equal(overwritten.documents, 2);
      assert.equal((await getDoc(doc(db, 'catalogo/recurso-1'))).data().titulo, 'Dato ficticio');
    });
  } finally {
    await env.clearFirestore();
    await env.cleanup();
  }
  console.log('OK: guardas de destino, vista previa, restauración recursiva, colisión y sobrescritura en emulador.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
