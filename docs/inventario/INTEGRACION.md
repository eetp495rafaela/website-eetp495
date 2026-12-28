# Inventario institucional — integración de prueba

**Estado:** borrador no publicado. El backend Apps Script de Soporte fue creado y la importación ejecutó correctamente. El último paso de autorización del despliegue web devolvió un 404 al regresar a Google Apps Script. No activar la navegación hasta verificar el endpoint y probar sesiones reales.

## Datos y permisos
- 1.060 registros migrados: 1.002 activos, 58 bajas, 42 con conservación «Sin especificar», 32 dependencias, sin repetir el número de pieza. Los campos vacíos restantes y los datos técnicos se conservan. La planilla oficial de origen no fue modificada.
- La nueva base privada pertenece a Soporte. CONFIG conserva catálogos; BIENES_BASE y ORIGEN preservan los datos de origen; EVENTOS guarda cada movimiento atómico y auditable. Todos los identificadores de archivos privados permanecen fuera del repositorio público.
- No se almacenan bienes ni movimientos en Firestore. Se valida la identidad de Firebase y el perfil institucional; cuando corresponde, la asignación de Taller del ciclo vigente o el siguiente. La lista de docentes se obtiene solo cuando Soporte abre la asignación de responsable.
- Soporte tiene acceso total. Un docente de Taller puede ser responsable de una o varias dependencias, cada una con un único responsable; al inicio no se asignaron responsables. Únicamente puede editar y pedir traslados desde las dependencias autorizadas. El responsable de destino (o Soporte) acepta o rechaza; Soporte puede confirmar directamente. No se elimina el original y se conserva como «Trasladado», cruzando ambos números en las observaciones. Las bajas definitivas son distintas de los traslados.
- Gestión, Docente de Apoyo y demás docentes acceden en solo lectura. Solicitudes de traslado de bienes ajenos: correo a Soporte. Alumno no accede.
- Los filtros, páginas y las exportaciones utilizan los datos ya consultados; no consultan Firestore en cada filtro. El inventario no se guarda en caché ni localStorage; se requiere Internet.
- PDF abre la impresión del navegador con el listado filtrado, para elegir imprimir o guardar como PDF. CSV también se conserva.
- Conserva el diseño aprobado del piloto y el botón institucional sol/luna.

## Despliegue pendiente
1. Abrir el proyecto Apps Script «Inventario Institucional EETP 495» desde la cuenta propietaria de Soporte; completar la implementación Web App que ejecuta como propietario y permite llamadas de Cualquiera. Esto **no comparte la planilla**: el servicio valida Firebase en cada POST. GET responde únicamente con versión/estado.
2. No volver a ejecutar la migración ni crear una segunda base. El proyecto ya contiene la propiedad privada INV_STORE_ID.
3. Obtener URL /exec; comprobar GET y rechazo de POST anónimo. Configurar BACKEND en inventario/inventario.js con la URL verificada.
4. Probar cuentas reales Soporte, Docente con/sin dependencia, Gestión y Docente de Apoyo; confirmar permisos, lecturas, selección de responsables, errores concurrentes y transferencia con registros de prueba aislados. Verificar responsive en PC y celular, ambos temas, impresión PDF y regreso a portal.
5. Revisar respaldo y operación antes de integrar a main. Actualizar manual de usuario al publicar; mientras tanto esta guía corresponde únicamente a la prueba. Validar PWA v25 y regresiones. Verificar producción.
6. El código Apps Script versionado en esta carpeta omite el ID de la fuente; el proyecto real ya cuenta con ese valor. Este archivo no debe sustituir sin revisión el proyecto existente.

## Operación de prueba
- Desde Soporte, abrir Inventario → Permisos; seleccionar dependencia y docente de Taller. Consultar Inventario, buscar un bien por código/descripción y usar «Ver», «Editar», «Trasladar» o «Registrar baja» según permiso.
- Consultar Traslados; aceptar/rechazar en destino o cancelar en origen. Filtrar por situación «Trasladado» para verificar el historial del registro anterior.
- Para exportación, aplicar filtros y seleccionar Exportar PDF o CSV. PDF permite elegir impresora o guardar archivo; no exige cambios en la base.
- Si una operación no se confirma, cerrar formulario y actualizar inventario antes de repetir. El servidor valida la revisión y no reutiliza números.
