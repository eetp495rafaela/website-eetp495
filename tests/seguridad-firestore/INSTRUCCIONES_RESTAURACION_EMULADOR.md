# Restauración local de Firestore

La herramienta `firestore-restore-emulator.cjs` lee una copia JSON con el formato que produce el respaldo institucional (`colecciones` contiene listas de documentos con `id` y `data`). También acepta `subcollections` recursivas si una copia futura las incluye.

## Guardas

- Rechaza cualquier proyecto cuyo ID no empiece por `demo-`.
- Rechaza destinos que no sean `localhost`, `127.0.0.1` o `::1` y exige `FIRESTORE_EMULATOR_HOST`.
- Primero muestra una previsualización; no escribe hasta indicar `--apply`.
- Cancela si encuentra documentos existentes. `--overwrite` permite reemplazarlos únicamente en el emulador.
- Escribe por lotes de hasta 450 documentos. Si un lote posterior falla, los lotes anteriores ya aplicados no se revierten; usar un emulador limpio para ensayos repetibles.

## Prueba automática con datos ficticios

Desde `tests/seguridad-firestore`, preparar `/tmp/firestore-emulator-only.json` con:

```json
{"emulators":{"firestore":{"host":"127.0.0.1","port":8085},"ui":{"enabled":false}}}
```

Ejecutar:

```sh
FIREBASE_EMULATORS_PATH=/tmp/firebase-emulators \
firebase emulators:exec --project demo-eetp495-restauracion \
  --only firestore --config /tmp/firestore-emulator-only.json \
  "npm run test:restore"
```

## Uso manual solo con el emulador

Con el emulador ejecutándose localmente:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 \
node firestore-restore-emulator.cjs \
  --project-id demo-mi-prueba --input /ruta/a/copia-ficticia.json
```

Agregar `--apply` después de revisar la cantidad de documentos para restaurar en el emulador. La opción `--overwrite` reemplaza documentos que ya existen en ese emulador.

## Alcance del formato actual

El Apps Script vigente solo exporta colecciones raíz; no recorre subcolecciones. Además convierte marcas de tiempo a texto y enteros de 64 bits a números JavaScript. La restauración no puede reconstruir subcolecciones ni tipos que no estén presentes en el JSON. Corregir esas limitaciones requiere cambiar y validar el generador Apps Script; esa modificación productiva quedó fuera de la autorización de esta tarea.
