# Inventario institucional — integración de prueba

**Estado:** integración de prueba autorizada para producción el 28/12/2026. El backend Apps Script de Soporte fue creado y la importación ejecutó correctamente. El despliegue web versión 1 fue confirmado después de un 404 transitorio del retorno de Google. Consulta GET y rechazo de POST anónimo con origen institucional verificados. La prueba local del responsable llegó a la vista de Soporte, pero App Check rechazó reCAPTCHA en localhost. Se acordó probar en el dominio institucional sin modificar la seguridad de Firebase. Pendiente verificar las operaciones autenticadas y la visual con el usuario.

## Datos y permisos
- 1.060 registros migrados: 1.002 activos, 58 bajas, 42 con conservación «Sin especificar», 32 dependencias, sin repetir el número de pieza. Los campos vacíos restantes y los datos técnicos se conservan. La planilla oficial de origen no fue modificada.
- La nueva base privada pertenece a Soporte. CONFIG conserva catálogos; BIENES_BASE y ORIGEN preservan los datos de origen; EVENTOS guarda cada movimiento atómico y auditable. Todos los identificadores de archivos privados permanecen fuera del repositorio público.
- No se almacenan bienes ni movimientos en Firestore. Se valida la identidad de Firebase y el perfil institucional; cada petición valida el perfil activo. La lista de personal se obtiene solo cuando Soporte abre la asignación de responsables, mediante una consulta por roles institucionales (no alumnos ni asignaciones); se reutiliza durante 10 minutos en memoria y se puede actualizar explícitamente.
- Soporte tiene acceso total. Una persona del personal institucional activo (incluidos docentes de Taller y no Taller, Gestión y Docente de Apoyo) puede ser responsable de una o varias dependencias, cada una con uno o varios responsables. Únicamente puede editar y pedir traslados desde las dependencias autorizadas. El responsable de destino (o Soporte) acepta o rechaza; Soporte puede confirmar directamente. No se elimina el original y se conserva como «Trasladado», cruzando ambos números en las observaciones. Las bajas definitivas son distintas de los traslados.
- Personal sin designación accede en solo lectura, incluida la exportación PDF/CSV. Solicitudes de traslado de bienes ajenos: correo a Soporte. Alumno no accede.
- Los filtros, páginas y las exportaciones utilizan los datos ya consultados; no consultan Firestore en cada filtro. El inventario no se guarda en caché ni localStorage; se requiere Internet.
- PDF abre la impresión del navegador con el listado filtrado, para elegir imprimir o guardar como PDF. CSV también se conserva.
- Conserva el diseño aprobado del piloto y el botón institucional sol/luna. Los portales Docente, Gestión y Docente de Apoyo usan el único enlace lateral «Inventario Escolar»; Soporte conserva «Inventario institucional».

## Verificación de prueba pendiente
1. El proyecto Apps Script «Inventario Institucional EETP 495» ya está implementado como Web App (ejecuta como propietario y permite llamadas de Cualquiera). Esto **no comparte la planilla**: el servicio valida Firebase en cada POST. GET respondió únicamente con versión/estado.
2. No volver a ejecutar la migración ni crear una segunda base. El proyecto ya contiene la propiedad privada INV_STORE_ID.
3. URL /exec configurada en BACKEND. GET HTTP 200, JSON de versión; POST anónimo HTTP 200 con ok:false y «Acceso no autorizado.». Respuestas con acceso CORS permitido para el dominio institucional.
4. Probar cuentas reales Soporte, Docente con/sin dependencia, Gestión y Docente de Apoyo; confirmar permisos, lecturas, selección de responsables, errores concurrentes y transferencia con registros de prueba aislados. Verificar responsive en PC y celular, ambos temas, impresión PDF y regreso a portal.
5. Se integra a main en fase de prueba, por autorización expresa del responsable. Manual edición 4.4, PWA v27 y pruebas de regresión verificadas. Comprobar el despliegue en el dominio de producción y validar el flujo autenticado desde allí. No registrar operaciones ficticias en la base real.
6. El código Apps Script versionado en esta carpeta omite el ID de la fuente; el proyecto real ya cuenta con ese valor. Este archivo no debe sustituir sin revisión el proyecto existente.

## Operación de prueba
- Desde Soporte, abrir Inventario → Permisos; seleccionar dependencia y uno o varios responsables. Consultar Inventario, buscar un bien por código/descripción y usar «Ver», «Editar», «Trasladar» o «Registrar baja» según permiso.
- Consultar Traslados; aceptar/rechazar en destino o cancelar en origen. Filtrar por situación «Trasladado» para verificar el historial del registro anterior.
- Para exportación, aplicar filtros y seleccionar Exportar PDF o CSV. PDF permite elegir impresora o guardar archivo; no exige cambios en la base.
- Si una operación no se confirma, cerrar formulario y actualizar inventario antes de repetir. El servidor valida la revisión y no reutiliza números.
