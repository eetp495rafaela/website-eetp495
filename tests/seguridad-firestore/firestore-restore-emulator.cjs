'use strict';

// Restaurador local para snapshots JSON del respaldo institucional.
// Solo acepta el emulador local y proyectos demo-*. No contiene credenciales.
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment } = require('@firebase/rules-unit-testing');
const { collection, doc, getDocs, writeBatch } = require('firebase/firestore');

function assertEmulatorTarget(projectId, emulatorHost) {
  if (typeof projectId !== 'string' || !/^demo-[a-z0-9-]+$/.test(projectId)) {
    throw new Error('Restauración bloqueada: el projectId debe comenzar con demo-.');
  }
  if (typeof emulatorHost !== 'string') {
    throw new Error('Restauración bloqueada: falta FIRESTORE_EMULATOR_HOST.');
  }
  const match = /^(127\.0\.0\.1|localhost|\[::1\]):([0-9]{1,5})$/.exec(emulatorHost);
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 65535) {
    throw new Error('Restauración bloqueada: el emulador debe estar en loopback local.');
  }
  return { host: match[1], port: Number(match[2]) };
}

function validateBackup(backup) {
  if (!backup || typeof backup !== 'object' || Array.isArray(backup)) throw new Error('JSON de respaldo inválido.');
  if (!backup.colecciones || typeof backup.colecciones !== 'object' || Array.isArray(backup.colecciones)) {
    throw new Error('El respaldo no contiene el mapa "colecciones" esperado.');
  }
  const entries = [];
  const add = (docPath, item, expectedId) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error(`Documento inválido en ${docPath}.`);
    const segments = docPath.split('/');
    if (segments.some(s => !s || s === '.' || s === '..') || segments.length % 2 !== 0) {
      throw new Error(`Ruta de documento inválida: ${docPath}.`);
    }
    if (item.id && item.id !== expectedId) throw new Error(`El id no coincide con la ruta ${docPath}.`);
    const data = item.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`Faltan datos de documento en ${docPath}.`);
    entries.push({ path: docPath, data });
    const children = item.subcollections;
    if (children !== undefined) {
      if (!children || typeof children !== 'object' || Array.isArray(children)) throw new Error(`Subcolecciones inválidas en ${docPath}.`);
      for (const [name, docs] of Object.entries(children)) {
        if (!name || name.includes('/')) throw new Error(`Nombre de subcolección inválido en ${docPath}.`);
        if (!Array.isArray(docs)) throw new Error(`Lista de documentos inválida en ${docPath}/${name}.`);
        for (const child of docs) {
          const id = child && (child.id || (typeof child.path === 'string' ? child.path.split('/').pop() : ''));
          if (!id || id.includes('/')) throw new Error(`Documento hijo sin id en ${docPath}/${name}.`);
          add(`${docPath}/${name}/${id}`, child, id);
        }
      }
    }
  };
  for (const [collection, docs] of Object.entries(backup.colecciones)) {
    if (!collection || collection.includes('/') || !Array.isArray(docs)) throw new Error(`Colección inválida: ${collection}.`);
    for (const item of docs) {
      const id = item && (item.id || (typeof item.path === 'string' ? item.path.split('/').pop() : ''));
      if (!id || id.includes('/')) throw new Error(`Documento sin id en ${collection}.`);
      add(`${collection}/${id}`, item, id);
    }
  }
  return entries;
}

async function restoreBackup(db, backup, { overwrite = false, dryRun = false } = {}) {
  const entries = validateBackup(backup);
  const collisions = [];
  if (!overwrite) {
    const collectionPaths = new Map();
    for (const item of entries) {
      const parts = item.path.split('/');
      const parent = parts.slice(0, -1).join('/');
      if (!collectionPaths.has(parent)) collectionPaths.set(parent, new Set());
      collectionPaths.get(parent).add(parts.at(-1));
    }
    for (const [collectionPath, ids] of collectionPaths) {
      const snapshot = await getDocs(collection(db, collectionPath));
      for (const existing of snapshot.docs) if (ids.has(existing.id)) collisions.push(`${collectionPath}/${existing.id}`);
    }
  }
  if (collisions.length) throw new Error(`Restauración cancelada: ya existen ${collisions.length} documentos; ejemplo: ${collisions[0]}.`);
  if (!dryRun) {
    for (let i = 0; i < entries.length; i += 450) {
      const batch = writeBatch(db);
      for (const item of entries.slice(i, i + 450)) batch.set(doc(db, item.path), item.data);
      await batch.commit();
    }
  }
  return { documents: entries.length, paths: entries.map(item => item.path), dryRun };
}

function parseArgs(args) {
  const options = { projectId: null, input: null, apply: false, overwrite: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--project-id') options.projectId = args[++i];
    else if (args[i] === '--input') options.input = args[++i];
    else if (args[i] === '--apply') options.apply = true;
    else if (args[i] === '--overwrite') options.overwrite = true;
    else throw new Error(`Opción desconocida: ${args[i]}`);
  }
  if (!options.projectId || !options.input) throw new Error('Uso: node firestore-restore-emulator.cjs --project-id demo-nombre --input respaldo.json [--apply] [--overwrite]');
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const address = assertEmulatorTarget(options.projectId, process.env.FIRESTORE_EMULATOR_HOST);
  const input = path.resolve(options.input);
  const backup = JSON.parse(fs.readFileSync(input, 'utf8'));
  const env = await initializeTestEnvironment({
    projectId: options.projectId,
    firestore: { host: address.host, port: address.port, rules: "rules_version = '2'; service cloud.firestore { match /databases/{database}/documents { match /{document=**} { allow read, write: if false; } } }" }
  });
  try {
    const result = await env.withSecurityRulesDisabled(ctx => restoreBackup(ctx.firestore(), backup, {
      overwrite: options.overwrite,
      dryRun: !options.apply
    }));
    console.log(`${result.dryRun ? 'PREVISUALIZACIÓN' : 'RESTAURACIÓN EN EMULADOR'}: ${result.documents} documentos; ${result.dryRun ? 'sin cambios escritos' : 'datos aplicados'}.`);
    if (result.dryRun) console.log('Revisá el alcance y agregá --apply para escribir.');
  } finally {
    await env.cleanup();
  }
}

if (require.main === module) {
  main().catch(error => { console.error(`ERROR: ${error.message}`); process.exitCode = 1; });
}

module.exports = { assertEmulatorTarget, restoreBackup, validateBackup };
