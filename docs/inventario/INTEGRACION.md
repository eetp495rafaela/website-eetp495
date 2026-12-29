# Inventario institucional — integración de prueba

**Estado:** integración de prueba autorizada para producción el 28/12/2026. El backend Apps Script de Soporte fue creado y la importación ejecutó correctamente. El despliegue web versión 1 fue confirmado después de un 404 transitorio del retorno de Google. Al probar la PWA en producción se detectó un rechazo HTTP 403 de Firebase Authentication; se corrigió en la versión 2 de Apps Script sin modificar el frontend ni la PWA. Consulta GET y rechazo de POST anónimo con origen institucional verificados. La prueba local del responsable llegó a la vista de Soporte, pero App Check rechazó reCAPTCHA en localhost. Se acordó probar en el dominio institucional sin modificar la seguridad de Firebase. Pendiente verificar las operaciones autenticadas y la visual con el usuario.

## Datos y permisos
- 1.060 registros migrados: 1.002 activos, 58 bajas, 42 con conservación «Sin especificar», 32 dependencias, sin repetir el número de pieza. Los campos vacíos restantes y los datos técnicos se conservan. La planilla oficial de origen no fue modificada.
- La nueva base privada pertenece a Soporte. CONFIG conserva catálogos; BIENES_BASE y ORIGEN preservan los datos de origen; EVENTOS guarda cada movimiento atómico y auditable. Todos los identificadores de archivos privados permanecen fuera del repositorio público.
- No se almacenan bienes ni movimientos en Firestore. Cada petición valida la identidad de Firebase y el perfil institucional activo. La lista de personal se obtiene solo cuando Soporte abre la asignación de responsables, mediante una consulta por roles institucionales (sin consultar alumnos ni asignaciones). Se conserva en memoria hasta diez minutos, con actualización manual opcional. Las nuevas designaciones se verifican en el servidor; las conservadas no generan nuevas consultas de validación. El permiso de cada responsable permanece sujeto a perfil activo y a la designación en la dependencia, independientemente de su asignación docente.
- Soporte tiene acceso total. Una persona del personal institucional activo (docentes, Docente de Apoyo, Gestión y Soporte) puede ser responsable de una o varias dependencias, cada una con uno o varios responsables; al inicio no se asignaron responsables. Únicamente puede editar y pedir traslados desde las dependencias autorizadas. El responsable de destino (o Soporte) acepta o rechaza; Soporte puede confirmar directamente. No se elimina el original y se conserva como «Trasladado», cruzando ambos números en las observaciones. Las bajas definitivas son distintas de los traslados.
- El personal sin designación accede en solo lectura y puede exportar PDF/CSV. Solicitudes de traslado de bienes ajenos: correo a Soporte. Alumno no accede.
- Los filtros, páginas y las exportaciones utilizan los datos ya consultados; no consultan Firestore en cada filtro. El inventario no se guarda en caché ni localStorage; se requiere Internet.
- PDF abre la impresión del navegador con el listado filtrado, para elegir imprimir o guardar como PDF. CSV también se conserva.
- Conserva el diseño aprobado del piloto y el botón institucional sol/luna. Docente, Gestión y Docente de Apoyo acceden desde un único enlace lateral «Inventario Escolar»; Soporte conserva «Inventario institucional».

## Verificación de prueba pendiente
1. El proyecto Apps Script «Inventario Institucional EETP 495» ya está implementado como Web App (ejecuta como propietario y permite llamadas de Cualquiera). Esto **no comparte la planilla**: el servicio valida Firebase en cada POST. GET respondió únicamente con versión/estado.
2. No volver a ejecutar la migración ni crear una segunda base. El proyecto ya contiene la propiedad privada INV_STORE_ID y, desde v2, FIREBASE_API_KEY (clave de servidor; no incluir en código o repositorio).
3. URL /exec configurada en BACKEND. GET HTTP 200, JSON de versión 4; POST anónimo HTTP 200 con ok:false y «Acceso no autorizado.». Respuestas con acceso CORS permitido para el dominio institucional.
4. Probar cuentas reales Soporte, Docente con/sin dependencia, Gestión y Docente de Apoyo; confirmar permisos, lecturas, selección de responsables, errores concurrentes y transferencia con registros de prueba aislados. Verificar responsive en PC y celular, ambos temas, impresión PDF y regreso a portal.
5. Se integra a main en fase de prueba, por autorización expresa del responsable. Manual edición 4.4, PWA v27 y pruebas de regresión verificadas. Comprobar el despliegue en el dominio de producción y validar el flujo autenticado desde allí. No registrar operaciones ficticias en la base real.
6. El código Apps Script versionado en esta carpeta omite el ID de la fuente y obtiene la clave Firebase solo desde propiedades privadas; el proyecto real ya cuenta con ese valor. Este archivo no debe sustituir sin revisión el proyecto existente.

## Operación de prueba
- Desde Soporte, abrir Inventario → Permisos; seleccionar dependencia y uno o varios responsables del personal activo. Consultar Inventario, buscar un bien por código/descripción y usar «Ver», «Editar», «Trasladar» o «Registrar baja» según permiso.
- Consultar Traslados; aceptar/rechazar en destino o cancelar en origen. Filtrar por situación «Trasladado» para verificar el historial del registro anterior.
- Para exportación, aplicar filtros y seleccionar Exportar PDF o CSV. PDF permite elegir impresora o guardar archivo; no exige cambios en la base.
- Si una operación no se confirma, cerrar formulario y actualizar inventario antes de repetir. El servidor valida la revisión y no reutiliza números.

### Corrección de autenticación — versión 2

La prueba desde la PWA identificó un rechazo de Firebase Authentication al usar la clave web en Apps Script. La clave privada de servidor se configura mediante `FIREBASE_API_KEY`, siguiendo el patrón de S.I.M.E. Se verificó que el servicio rechaza un token ficticio con `INVALID_ID_TOKEN`, sin exponer claves ni datos. Se mantiene App Check y la validación de perfil. Se publicó la versión 2 con la misma URL; no se requiere otra revisión PWA ni reinicializar la base. La consulta real debe ser confirmada por Soporte.

### Responsables múltiples y contraste — versión 3

Se conserva el historial de designaciones de v1/v2 y se admite una lista de responsables por dependencia. Soporte selecciona/desmarca docentes y guarda la lista completa; la búsqueda y el recuento son locales. Clientes anteriores no pueden reemplazar inadvertidamente una lista múltiple. No se escriben bienes ni responsables en Firestore, ni se relajan las verificaciones de acceso. Se refuerzan los contrastes de ambos temas, conservando diseño, botones y reportes. El código Apps Script v3 se publica sobre la misma URL, PWA v26 y manual 4.3. Hasta la fecha de esta mejora no se realizan pruebas autenticadas contra Firestore por agotamiento de cuota informado por el responsable.

### Acceso único y responsables por designación — versión 4

Se sustituye el enlace antiguo a la planilla por Inventario Escolar y se retiran duplicados en el menú. Soporte puede designar a cualquier integrante de personal institucional activo, sin requisito de Taller; Alumno y cuentas no autorizadas se excluyen. Las designaciones anteriores se conservan y se vinculan a la cuenta, no al rol elegido. No se conceden permisos automáticamente ni se modifican bienes. La nómina se consulta por rol principal/adicional, con proyección mínima y reutilización en memoria. La edición sigue restringida a dependencias autorizadas; se mantiene el rechazo de POST anónimo. Backend v4, manual 4.4 y PWA v27; quedan por verificar la consulta autenticada y el consumo real de cuota.

### Catálogos, PDF agrupado y base privada — versiones 5/6

Soporte administra descripciones, procedencias, dependencias y conservación. Los nombres se validan sin distinguir mayúsculas, minúsculas, tildes y espacios repetidos; las eliminaciones de opciones en uso requieren reasignación. Dependencias con bienes, traslados o responsables no se eliminan; el código se conserva al editar. Los cambios son eventos compactos con historial de bienes afectados. Se mantiene la importación original inmutable. Normalizaciones realizadas en la base privada: «programa 39» → «Programa 39» (1 registro, 499 canónicos, revisión 13), y «Aula Informática Norte Bis» (AINb) → «Aula Norte Bis» (AUB), sin bienes ni traslados y con 2 responsables preservados (revisión 14). Total 1.060 registros. Botón exclusivo Soporte abre la base privada; no cambia su compartición. No editar las hojas técnicas directamente. PDF agrupa todos los resultados filtrados por dependencia, con encabezados repetibles. Backend v6, PWA v29, Manual 4.5. No se consumió cuota Firestore en las migraciones; autenticación habitual sin cambios.

### Registro oficial desde 2027

Se retira la leyenda de prueba del Inventario y del PDF, conforme a la decisión institucional. La base privada en Sheets constituye el registro operativo oficial, sin modificar el archivo de origen. Manual 4.6, PWA v30. No cambia el backend v6 ni los permisos.

### Vista de consulta en la base privada — versión 7

La hoja INVENTARIO ACTUAL proyecta el estado reconstruido a partir de la base y sus eventos, con 24 columnas, encabezados fijos, filtros y revisión/fecha de actualización. Se genera en la misma planilla privada sin consultar Firestore adicionalmente, sin triggers ni cambios de permisos; la URL entregada exclusivamente a Soporte apunta al gid de la vista. La actualización se intenta después de guardar cada evento y se reintenta en las consultas de Soporte si la revisión no coincide; los fallos de la proyección no revierten eventos confirmados. Las cuatro hojas CONFIG, BIENES_BASE, ORIGEN y EVENTOS se conservan y permanecen ocultas; la vista tiene protección de advertencia y no es la fuente de datos. Editar únicamente desde el portal. Inicialización real verificada: revisión 15, 1.060 registros (1.002 activos, 58 bajas, 0 trasladados), cuatro hojas técnicas ocultas, vista privada. Backend v7, mismo endpoint, Manual 4.7, PWA v31.
