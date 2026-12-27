# PWA institucional — validación antes de publicar

## Instalación y apariencia

- Desde el sitio público principal, la pantalla de ingreso o el menú lateral de cada portal, verificar el botón «Instalar aplicación» cuando el navegador lo ofrece. En navegadores sin esa función, conservar la navegación normal.
- Android/Chrome: instalar, verificar el escudo y el nombre EETP 495, abrir desde la pantalla de inicio y comprobar el modo independiente.
- iPhone/iPad: Safari → Compartir → Agregar a pantalla de inicio; activar Abrir como app web si se ofrece. Verificar escudo, nombre, modo independiente, orientación y teclado.
- Linux/Windows/macOS con Chrome o Edge; Safari en macOS compatible: verificar instalación y reapertura. Puede requerir la acción del navegador, p. ej. Archivo → Agregar al Dock en Safari.
- Verificar los cinco portales, acceso y páginas públicas en claro/oscuro, tamaños 320, 360, 390, 430 y 768 px, escritorio, desplazamiento de tablas, botones y modales; no debe cambiar el comportamiento de los módulos existentes.

## Comprobación técnica

- En una copia aislada del repositorio, servir por localhost o HTTPS. Comprobar que el único manifiesto tiene inicio en login.html y scope de la raíz correspondiente. No agregar dominios de pruebas a Firebase ni autenticar con cuentas reales sin autorización.
- DevTools → Application: verificar manifiesto, service worker y dimensiones de los íconos. La única entrada Cache Storage creada por esta PWA debe ser offline.html; no debe contener HTML de portales, PDF, respuestas de Firebase ni otros datos.
- Tras la primera carga online y activación del worker, desconectar la red y navegar/reabrir un portal: se debe ver la pantalla «Sin conexión a Internet». Reintentar al reconectar.
- Probar una versión posterior del worker con dos ventanas abiertas: la nueva versión espera hasta que las anteriores dejen de utilizarla. No debe recargar una pantalla ni cancelar una carga de datos. Desde la revisión v8, probar también el botón Actualizar ahora según el protocolo al final de este documento.
- Para pruebas automatizadas: `node --test tests/publico/responsive-pwa.test.cjs tests/publico/pwa.test.cjs`.

## Pendientes de los bloques siguientes

Los bloques 03 y 04 incorporan persistencia opcional, bloqueo de la vista al desconectar y aviso de actualización sin recarga automática. El bloqueo no sustituye los controles de escrituras ya iniciadas de Firestore. Quedan pendientes las pruebas físicas y funcionales autenticadas por rol antes de publicar.

Las pruebas de navegador y dispositivo físico son requisito para validar y fusionar la PR. No publicar ni editar reglas o datos productivos para simular casos.

## Bloque 03: sesión personal y seguridad

- En inicio de sesión, comprobar que la opción se ofrece desmarcada. Elegirla solo para un dispositivo de prueba personal protegido.
- Verificar con cuenta ficticia autorizada DOCENTE, DOCENTE_APOYO y ALUMNO: cerrar y abrir aplicación, validar que no vuelve a pedir Google mientras la sesión sea válida; verificar que no se extiende por una simple recarga o desbloqueo y que el límite es 12 h de inactividad real.
- Sin seleccionar la opción, verificar 15 min de inactividad y pérdida de sesión al cerrar la sesión de navegación; comprobar lo mismo en roles de Soporte/Gestión y cuentas DOCENTE con rol privilegiado o Preceptoría temporal, incluso con la opción seleccionada. Firebase sincroniza las sesiones locales entre pestañas del mismo origen: no asumir aislamiento entre instalaciones del mismo navegador.
- Probar cierre manual, cambio de cuenta, expiración durante bloqueo, desactivación, modificación de asignaciones/vínculos/ciclo/rol y regreso de una pestaña antigua: debe bloquear y salir si cambió la autorización; la selección de rol guardada no otorga permisos.
- Desconectar mientras un portal está abierto sin cambios pendientes; verificar que la pantalla se bloquea y al recuperar conexión revalida sin recrear la vista ni obligar a elegir Google si la autorización no cambió.
- Con cuentas ficticias, verificar que la solicitud de acceso de alumnos conserva su flujo y nunca usa sesión persistente. Las cuentas autenticadas antes de esta versión, sin marca de sesión, requieren un nuevo ingreso una vez.
- Verificar en especial que las operaciones ya iniciadas y las escrituras pendientes no se anuncien como confirmadas hasta la respuesta del backend. La interfaz del bloque 04 advierte que se debe esperar confirmación y no repetir ni cerrar la operación; el bloqueo de la vista no cancela peticiones de Firestore ya enviadas. La prueba con escrituras requiere datos ficticios en un entorno autorizado.
- Ejecutar las pruebas conjuntas: `node --test tests/publico/responsive-pwa.test.cjs tests/publico/pwa.test.cjs tests/publico/sesion-pwa.test.mjs`.


## Bloque 04: actualización y validación real

- Confirmado por el responsable en Linux Mint/Chrome: instalación, ventana independiente, ícono, ingreso adaptado en ventana angosta, página offline al detener el servidor local y sesión personal DOCENTE conservada tras cerrar todas las ventanas y volver a abrir la PWA. Todavía no se validó en teléfonos reales.
- En cada publicación que deba anunciarse, incrementar la revisión de `CACHE_NAME` en sw.js y versionar los recursos JS/CSS modificados en HTML. No alterar el nombre del service worker ni añadir datos académicos al caché.
- En una copia aislada, una vez que la versión con el aviso esté activa, cambiar temporalmente el comentario de sw.js para simular una nueva revisión, sin cambiar configuración de Firebase. Con una ventana abierta, la detección por foco, conexión o intervalo debe mostrar «Actualización disponible». Comprobar que no recarga ni activa anticipadamente sin una acción del usuario y permite seguir leyendo sin cambios. Cerrar las ventanas cuando no existan operaciones pendientes; al reabrir ya no debe mostrar el aviso. A partir de v8 se añade la vía explícita mediante el botón (ver apartado final). Restaurar el archivo temporal antes de sincronizar la copia.
- La sesión válida se conserva cuando se reabre tras una actualización en el mismo origen; cerrar sesión manualmente debe impedir la entrada directa siguiente. Verificar ambas modalidades. La primera migración desde la versión no PWA requiere autenticación una vez.
- Si falla la conexión durante una escritura, esperar la confirmación al volver a conectar. No repetir operaciones ni cerrar la aplicación hasta ver el resultado. No hay garantía de finalización si se cierra la pestaña o caduca la autenticación. No introducir persistencia de datos ni cambiar reglas de producción para esta prueba.

## 2026-12-23: optimización de revalidaciones e ícono

- Con sesión docente ordinaria válida, personal o temporal, alternar entre la aplicación y otra ventana cinco veces en menos de cinco minutos desde la última verificación completa. Debe ocultarse mientras está en segundo plano y retornar sin nueva consulta ni demoras de red; no se debe reiniciar la edad de la validación, ni el tiempo de inactividad. Después de cinco minutos, regresar de una ventana realmente oculta y comprobar la validación completa. Abrir/cerrar Captura de pantalla sin ocultar el portal: no debe producir consultas por foco breve. Con una sesión privilegiada o limitada, mantener las comprobaciones anteriores.
- Desconectar/reconectar dentro de cinco minutos, recargar el portal, usar Atrás/Adelante con BFCache, cerrar/reabrir la PWA y cerrar sesión manualmente: todos exigen comprobación completa cuando corresponde o nuevo ingreso tras cierre/expiración. No debe reutilizarse un resultado anterior a la desconexión. Con datos ficticios, modificar rol/matrícula/asignación y comprobar que se invalidan al verificar de nuevo. La ventana es de la misma página y nunca almacena autorización en disco.
- La consulta combinada de asignaciones admite exactamente ACTIVA y ACTIVO, el ciclo actual y el correo autenticado. Si no funciona por índice o incompatibilidad, regresará a las dos consultas originales. Medir lecturas reales en Firebase Console durante un período de uso; no confundir número de consultas con documentos facturados ni excluir los de reglas. Las pruebas automatizadas cuentan 5 solicitudes en el caso docente típico y 0 durante retorno breve, sin medir facturación real.
- Revisar ícono azul de esquinas redondeadas en Chrome, menú de aplicaciones, Android con las máscaras del sistema e iOS. La variante maskable cubre todo el cuadro y conserva el escudo dentro del círculo central. El nombre y alcance de la instalación se mantienen; puede requerirse esperar la actualización del navegador o reinstalar **solo la copia local** para comprobar el ícono. El que aparece dentro de la página sigue siendo el institucional anterior.

## 2026-12-23: situación de asistencia y asignación inicial por lote
- En Docentes, consultar situación general y desplegable de detalle en un curso con matrículas de 2026 y 2027: con 2026 vigente, excluir todas las de 2027; conservar registros antiguos por identidad del alumno que todavía cursa en 2026. No cambiar el ciclo para probarlo. No confundir con Listas de estudiantes.
- En Soporte, Estudiantes → Sin asignar, seleccionar dos altas ficticias sin curso, ciclo ni grupo. Verificar contador, selección total exclusivamente visible y reinicio al cambiar filtros. Abrir asignación, revisar destino y cancelar sin guardar. Para comprobación real de escrituras utilizar exclusivamente entorno de pruebas con estudiantes ficticios, no los 100 ingresantes reales. Seleccionar año, división, ciclo, grupo opcional y movimiento según corresponda; verificar resultado por alumno, que desaparezcan los confirmados y que no se alteren matrículas existentes. Confirmar que una asignación concurrente no se sobrescriba.

## 2026-12-23: actualizar desde la propia aplicación

- Primera migración a v8 desde una página antigua: guardar el trabajo, cerrar todas las ventanas del portal y reabrir una vez para cargar la interfaz que incorpora el botón. No reinstalar la PWA.
- En una copia aislada y sin cambios pendientes, con v8 activa y el nuevo JS cargado, simular una revisión posterior del worker (p. ej. modificar el comentario). El aviso debe presentar un único botón «Actualizar ahora» y la advertencia de guardado. Sin pulsarlo, la pantalla queda utilizable y no se recarga.
- Con una sola ventana institucional y online, pulsar el botón; esperar la autorización del worker y activación completa. Debe deshabilitarse durante el proceso, recargar la misma ventana una sola vez y desaparecer el aviso. Verificar que se mantengan modo instalado, sesión vigente y tema.
- Con dos ventanas/pestañas del mismo scope, intentar actualizar: el aviso indica guardar y cerrar las otras ventanas; ninguna se recarga. Cerrar la otra ventana tras guardar, volver a pulsar el botón. Otras aplicaciones fuera del scope no deben impedir la actualización.
- Probar desconexión antes del clic o durante la activación, rechazo, demora/timeout y retorno con la versión ya activada: conservar la pantalla, permitir reintento y no recargar sin clic. La actualización no detecta de manera universal los formularios o escrituras pendientes: siempre esperar confirmación y guardar antes de pulsar. No se añade ningún acceso a Firebase fuera de las comprobaciones habituales de navegación/recarga.

## 2026-12-27 — Si.R.A. sin conexión (revisión v19, pendiente de validación integrada)

La excepción a la política de red anterior es exclusiva del shell estático `sira-offline/`. No se ponen en caché los HTML de login/portales, respuestas de Firestore, PDF ni APIs. La lista local y cola de registros viven en IndexedDB, separadas por UID, fecha y clase. No modificar reglas Firestore, perfiles, ciclo activo ni datos reales para probar.

### Matriz de aceptación previa a publicación (cuenta y datos ficticios)
- Con una única cuenta DOCENTE ordinaria y sesión verificada, marcar Mantener mi sesión iniciada; instalar/actualizar PWA, reabrir con conexión. En Si.R.A. pulsar Preparar clases de hoy. Verificar cantidad real de Taller y Educación Física, titulares/reemplazos, grupos y nóminas; comprobar que las clases futuras, ajenas o fuera del ciclo no se preparan. Probar también la carga de una clase individual. Repetir con fecha de recuperatorios y nómina acotada.
- Desconectar de verdad (modo avión o red deshabilitada, no solo una simulación de indicador). Abrir Si.R.A. desde la pantalla sin conexión, registrar P/A/T, modo lluvia y observaciones, guardar. Comprobar confirmación local, contador y recuperación tras cerrar la aplicación y reiniciar. Verificar que sólo se ofrecen clases del día preparadas; sin datos preparados debe informar la limitación.
- Sesión temporal sin opt-in: no permitir preparar automáticamente ni reabrir offline. Sesión temporal activa con preparación explícita: probar en la misma ventana; una vez vencida o cerrada no permite offline. Probar sesión personal vencida, fecha de acceso vencida, cambio de cuenta, cierre manual, rol privilegiado y Docente de Apoyo. Los pendientes no desaparecen al vencer o cerrar sesión; solo pueden recuperarse tras el ingreso de la misma cuenta autorizada.
- Simular corte durante la toma y durante el guardado en línea con clase preparada: revisar continuidad de borrador y escritura durable, no confundir borrador con asistencia pendiente. Probar doble clic, múltiples pestañas y titular/reemplazante trabajando en la misma clase. Primero guardar local y luego recuperar conexión; verificar exactamente un documento oficial, fecha original, fecha de sincronización y operación única. Simular pérdida de respuesta tras confirmar la transacción. La reejecución no puede crear una segunda escritura.
- Cambiar una nómina, horario o reemplazo **solo en entorno de ensayo** antes de reconectar, o registrar la misma clase desde otra cuenta. Verificar que el registro discrepante queda pendiente para revisión y nunca pisa la asistencia oficial. Probar cuota agotada, sesión rechazada, cierre de ciclo/período y error de red persistente. Verificar que error permanente no realiza reintentos automáticos repetidos.
- Verificar guardado con almacenamiento bloqueado/lleno, borrado de caché estática, borrado deliberado de datos del sitio y actualización de PWA con cola. No se puede garantizar conservación si el usuario elimina IndexedDB o el navegador elimina el almacenamiento. Confirmar que un dispositivo compartido requiere iniciar con cuenta propia y que no se exponen registros de otro UID en la aplicación. El equipo debe estar protegido por bloqueo del sistema; IndexedDB no es una bóveda cifrada.
- Repetir en Chrome escritorio y Android instalado, Safari/iOS instalado, 320/390/768/1440 px y modos claro/oscuro (contraste, scroll, controles táctiles, teclado, aviso de pendientes). Verificar que el resto del portal continúa bloqueado sin red, y que login y actualización automática funcionan en línea.
- Medir lecturas reales en entorno controlado: preparación bajo demanda del día y datos de clase cargada, consultas a horarios por fecha reutilizadas en el lote, sin persistencia global de Firestore ni sondeo permanente; la sincronización requiere revalidación y transacción. No activar el ciclo lectivo ni cambiar fechas para permitir una prueba.

Validación actual: pruebas Node con datos ficticios (incluido sincronizador integrado simulado), PDF revisado. Falta navegador funcional con Firebase/IndexedDB real y prueba autenticada controlada; no integrar a main antes de completar esa matriz.
