# Inventario institucional — integración de prueba

**Estado:** integración de prueba autorizada para producción el 28/12/2026. El backend Apps Script de Soporte fue creado y la importación ejecutó correctamente. El despliegue web versión 1 fue confirmado después de un 404 transitorio del retorno de Google. Al probar la PWA en producción se detectó un rechazo HTTP 403 de Firebase Authentication; se corrigió en la versión 2 de Apps Script sin modificar el frontend ni la PWA. Consulta GET y rechazo de POST anónimo con origen institucional verificados. La prueba local del responsable llegó a la vista de Soporte, pero App Check rechazó reCAPTCHA en localhost. Se acordó probar en el dominio institucional sin modificar la seguridad de Firebase. Pendiente verificar las operaciones autenticadas y la visual con el usuario.

## Datos y permisos
- 1.060 registros migrados: 1.002 activos, 58 bajas, 42 con conservación «Sin especificar», 32 dependencias, sin repetir el número de pieza. Los campos vacíos restantes y los datos técnicos se conservan. La planilla oficial de origen no fue modificada.
- La nueva base privada pertenece a Soporte. CONFIG conserva catálogos; BIENES_BASE y ORIGEN preservan los datos de origen; EVENTOS guarda cada movimiento atómico y auditable. Todos los identificadores de archivos privados permanecen fuera del repositorio público.
- No se almacenan bienes ni movimientos en Firestore. Se valida la identidad de Firebase y el perfil institucional; cuando corresponde, la asignación de Taller del ciclo vigente o el siguiente. La lista de docentes se obtiene solo cuando Soporte abre la asignación de responsables; se conserva en memoria hasta diez minutos, con actualización manual opcional. Las nuevas designaciones se verifican en el servidor, compartiendo la consulta del ciclo lectivo en cada operación; las conservadas no generan nuevas consultas de validación. El permiso de cada docente permanece sujeto a perfil y asignación de Taller activos.
- Soporte tiene acceso total. Un docente de Taller puede ser responsable de una o varias dependencias, cada una con uno o varios responsables; al inicio no se asignaron responsables. Únicamente puede editar y pedir traslados desde las dependencias autorizadas. El responsable de destino (o Soporte) acepta o rechaza; Soporte puede confirmar directamente. No se elimina el original y se conserva como «Trasladado», cruzando ambos números en las observaciones. Las bajas definitivas son distintas de los traslados.
- Gestión, Docente de Apoyo y demás docentes acceden en solo lectura. Solicitudes de traslado de bienes ajenos: correo a Soporte. Alumno no accede.
- Los filtros, páginas y las exportaciones utilizan los datos ya consultados; no consultan Firestore en cada filtro. El inventario no se guarda en caché ni localStorage; se requiere Internet.
- PDF abre la impresión del navegador con el listado filtrado, para elegir imprimir o guardar como PDF. CSV también se conserva.
- Conserva el diseño aprobado del piloto y el botón institucional sol/luna.

## Verificación de prueba pendiente
1. El proyecto Apps Script «Inventario Institucional EETP 495» ya está implementado como Web App (ejecuta como propietario y permite llamadas de Cualquiera). Esto **no comparte la planilla**: el servicio valida Firebase en cada POST. GET respondió únicamente con versión/estado.
2. No volver a ejecutar la migración ni crear una segunda base. El proyecto ya contiene la propiedad privada INV_STORE_ID y, desde v2, FIREBASE_API_KEY (clave de servidor; no incluir en código o repositorio).
3. URL /exec configurada en BACKEND. GET HTTP 200, JSON de versión 2; POST anónimo HTTP 200 con ok:false y «Acceso no autorizado.». Respuestas con acceso CORS permitido para el dominio institucional.
4. Probar cuentas reales Soporte, Docente con/sin dependencia, Gestión y Docente de Apoyo; confirmar permisos, lecturas, selección de responsables, errores concurrentes y transferencia con registros de prueba aislados. Verificar responsive en PC y celular, ambos temas, impresión PDF y regreso a portal.
5. Se integra a main en fase de prueba, por autorización expresa del responsable. Manual edición 4.3, PWA v26 y pruebas de regresión verificadas. Comprobar el despliegue en el dominio de producción y validar el flujo autenticado desde allí. No registrar operaciones ficticias en la base real.
6. El código Apps Script versionado en esta carpeta omite el ID de la fuente y obtiene la clave Firebase solo desde propiedades privadas; el proyecto real ya cuenta con ese valor. Este archivo no debe sustituir sin revisión el proyecto existente.

## Operación de prueba
- Desde Soporte, abrir Inventario → Permisos; seleccionar dependencia y uno o varios docentes de Taller. Consultar Inventario, buscar un bien por código/descripción y usar «Ver», «Editar», «Trasladar» o «Registrar baja» según permiso.
- Consultar Traslados; aceptar/rechazar en destino o cancelar en origen. Filtrar por situación «Trasladado» para verificar el historial del registro anterior.
- Para exportación, aplicar filtros y seleccionar Exportar PDF o CSV. PDF permite elegir impresora o guardar archivo; no exige cambios en la base.
- Si una operación no se confirma, cerrar formulario y actualizar inventario antes de repetir. El servidor valida la revisión y no reutiliza números.

### Corrección de autenticación — versión 2

La prueba desde la PWA identificó un rechazo de Firebase Authentication al usar la clave web en Apps Script. La clave privada de servidor se configura mediante `FIREBASE_API_KEY`, siguiendo el patrón de S.I.M.E. Se verificó que el servicio rechaza un token ficticio con `INVALID_ID_TOKEN`, sin exponer claves ni datos. Se mantiene App Check y la validación de perfil. Se publicó la versión 2 con la misma URL; no se requiere otra revisión PWA ni reinicializar la base. La consulta real debe ser confirmada por Soporte.

### Responsables múltiples y contraste — versión 3

Se conserva el historial de designaciones de v1/v2 y se admite una lista de responsables por dependencia. Soporte selecciona/desmarca docentes y guarda la lista completa; la búsqueda y el recuento son locales. Clientes anteriores no pueden reemplazar inadvertidamente una lista múltiple. No se escriben bienes ni responsables en Firestore, ni se relajan las verificaciones de acceso. Se refuerzan los contrastes de ambos temas, conservando diseño, botones y reportes. El código Apps Script v3 se publica sobre la misma URL, PWA v26 y manual 4.3. Hasta la fecha de esta mejora no se realizan pruebas autenticadas contra Firestore por agotamiento de cuota informado por el responsable.
