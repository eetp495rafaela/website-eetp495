# EST-01 — Movilidad intraanual de estudiantes

## Alcance aprobado (03/12/2026)

- Soporte → Estudiantes → Asignar curso/grupo: movimientos individuales solamente entre divisiones del mismo año, durante el primer trimestre del ciclo vigente. La asignación inicial sin curso conserva el procedimiento anterior. De 3° a 6° se modifica la ficha; el Registro de Calificaciones de Taller existe sólo en 1° y 2°.
- Cambio G1/G2 en el mismo curso: actualiza ficha y nómina, sin modificar calificaciones. Cambio de división: traslada las tres áreas y TRIM del primer trimestre (por ID de espacio curricular), incluidos valores parciales y metadatos, y actualiza ambas nóminas. Una sola transacción de Firestore.
- Asistencias históricas permanecen en sus clases originales. No se reescriben ni se duplican. Los horarios y listados siguen la ficha vigente. Informes y permisos mantienen su funcionamiento anterior.
- Sin notas en ambos registros no inicializados: actualiza ficha; si falta uno de ellos, se pide inicializar antes de trasladar. La aplicación conserva las comprobaciones acordadas de conflictos, cierres, convocatorias, datos posteriores a T1, matrícula y espacios curriculares; no sobrescribe notas preexistentes. Los movimientos con grupo exceptuado y registros inicializados requieren revisión.
- Sin cambios en las importaciones masivas, promoción, repitencia, preparación/activación de 2027 ni limpieza anual. La marca de último traslado se elimina junto al registro anual. No se crean colecciones ni servicios adicionales.

## Autorización simplificada

Por aprobación expresa, Soporte puede escribir los cuatro mapas de T1 y la nómina mediante la ruta de traslado, con marca del actor y fecha del servidor, sólo durante T1 del ciclo vigente. Las reglas no recomprueban cada nota ni certifican el traslado completo entre documentos; la integridad y la atomicidad se implementan en el cliente mediante una transacción. Un usuario Soporte con acceso directo a Firestore podría utilizar esta ruta para modificar esos mapas sin ejecutar la aplicación. No se concede ese permiso a docentes, alumnos ni otros roles. No se admiten cambios a mapas posteriores, cierres o convocatorias en esta ruta. La sincronización ordinaria y los validadores de calificaciones de docentes permanecen intactos.

## Validación

Pruebas del núcleo y pruebas de transacciones con datos ficticios en emulador; regresión vigente de REC-09 (recuperatorios-core.test.mjs y recuperatorios.rules.test.mjs). La suite histórica de REC-07 (calificaciones-final.rules.test.mjs) permanece intacta, pero sus expectativas de edición y vencimiento anteriores no corresponden a REC-09. La instalación local de la versión reconstruida se efectúa únicamente cuando todas aprueban. Validación del 03/12/2026: 188/188 comprobaciones aprobadas (44 + 17 de EST-01; 25 + 102 de REC-09). Reglas Firestore desplegadas en producción. Publicación del sitio mediante GitHub Pages; comprobación operativa con movimientos reales en el primer trimestre pendiente. No se realizan escrituras de ensayo en producción.
