# ALTA-02 — Recordatorio diario consolidado

Sustituye ALTA-01 (correos individuales), reutilizando Worker, cuenta de servicio, D1, remitente, destinatario y cron. A las 08:00 Argentina (11:00 UTC), Firestore COUNT por `estado == PENDIENTE`, sin filtro de fecha, cuenta todas las pendientes, incluidas antiguas. APROBADA y RECHAZADA se excluyen. Las reglas exigen estado explícito PENDIENTE al crear; no se incluyen documentos anómalos sin ese estado. Cero: ningún correo. Una o más: un correo con cantidad y enlace a Soporte, repetido diariamente mientras queden pendientes. La cifra corresponde al instante de consulta. No se descargan datos personales.

D1 conserva reserva atómica por clave diario:AAAA-MM-DD (Argentina), no reenvía el mismo día si aceptado o incierto. Rechazo conocido permite recalcular si se vuelve a ejecutar; al día siguiente se consulta de nuevo. No se garantiza entrega exactamente una vez ante fallos ambiguos. Se conserva esquema, marca, avisos históricos y prueba ALTA-01; los históricos no se reenvían. ALTA_DESDE queda por compatibilidad, sin efecto. Sin cambios a Login, reglas, datos, ciclo lectivo, rutas HTTP ni Apps Script. Plan Free sujeto a cuotas.

## Actualización

Desde raíz con perfil Wrangler institucional eetp495 y clave privada existente fuera del repositorio:

```bash
bash workers/alta-01/configurar.sh actualizar "/ruta/privada/clave-alta-01.json"
```

Valida configuración de producción, ejecuta pruebas Node.js 22.13+, muestra cuenta Wrangler y verifica conteo real con la clave existente sin mostrarla ni enviar correo. Si falla, se detiene antes de desplegar. Conserva identificadores y cron; no recrea D1 ni vuelve a cargar el secreto. Verificar primera revisión y correo consolidado. Estado: `bash workers/alta-01/configurar.sh estado` (JSON, últimos registros diarios y prueba). Pausa: `bash workers/alta-01/configurar.sh pausa`. La prueba técnica anterior acredita transporte, no el nuevo flujo. Prueba y activación originales se conservan para instalación nueva.

Referencias: https://firebase.google.com/docs/firestore/query-data/aggregation-queries y https://firebase.google.com/docs/firestore/reference/rest/v1/projects.databases.documents/runAggregationQuery

## Estado operativo ALTA-02 — 10/12/2026

20/20 pruebas confirmadas en la laptop institucional. COUNT real: 1 pendiente. Actualización remota exitosa, versión `94831722-1564-46de-b10f-5c25fe2d482e`, modo produccion, cron `0 11 * * *`. Sin recrear D1 ni reenviar secretos. Primera revisión diaria del 11/12/2026: el responsable confirma recepción del correo de notificación de la solicitud personal de prueba. Validación operativa aprobada; retiro de la solicitud aún no confirmado. El conteo se realiza de nuevo al ejecutar el cron.

## Historial ALTA-01 — instalación original

Lo siguiente es histórico. Intervalo, cola individual y máximo de 15 correos por revisión fueron sustituidos por ALTA-02.


## Diseño y alcance

Worker independiente `eetp495-alta-01`, sin URL pública ni rutas, con Cloudflare Email Service y D1. No modifica Login, Firebase Authentication, reglas Firestore ni las solicitudes. No utiliza Apps Script. Se programa `0 11 * * *` UTC (08:00 de Argentina) cada día. Remitente: `notificaciones@eetp495rafaela.edu.ar`; destinatario único verificado: `soportetecnico.tec495@gmail.com`.

Consulta REST de Firestore, colección `solicitudes_alta_alumnos`, por fecha de solicitud, desde el 10/12/2026 a las 00:00 de Argentina. Se notifica una vez por cada nueva solicitud existente al momento de la revisión, independientemente de su estado; una solicitud eliminada antes de la revisión no es detectable por este mecanismo. Las anteriores al corte no se notifican. Sin nuevas solicitudes ni avisos pendientes, no envía mensajes. No contiene nombre, DNI, correo del estudiante ni UID en mensaje o D1. D1 conserva clave SHA-256 de ruta + fecha de creación, fecha, estado técnico, intentos, código de error y messageId; la clave es seudónima. La marca temporal avanza en la misma transacción que incorpora avisos; solapamiento de 5 minutos evita perder eventos cercanos al corte.

Se procesan hasta 15 avisos por ejecución para mantener margen en Workers Free; excedentes quedan en cola para próximas revisiones. Se limita destinatario y remitente también en el binding. Si Cloudflare devuelve rechazo conocido, queda PENDIENTE y reintenta el próximo día. En caso de resultado ambiguo o interrupción después de reservar, queda INCIERTO o ENVIANDO; no se reenvía sin verificar el registro de Email Sending y el buzón. No se promete exactamente una entrega ante un resultado indeterminado. ACEPTADO significa que el proveedor devolvió messageId; no certifica recepción en Gmail.

Cloudflare Free admite el envío a destinatarios verificados, sujeto a límites del servicio y del plan. Firestore tiene su propia cuota de lectura. La duración/CPU real se debe comprobar: Workers Free limita el CPU de un Cron Trigger a 10 ms. No contratar planes de pago automáticamente. El código evita usar SDKs pesados, usa WebCrypto y consulta incremental. El despliegue y el envío técnico en Workers Free se confirmaron el 10/12/2026; no se ha comprobado el comportamiento con la carga máxima ni las cuotas bajo volumen real.

## Preparación en consolas (cuentas institucionales)

1. Cloudflare > Compute > Email Service > Email Routing > Destination Addresses: añadir `soportetecnico.tec495@gmail.com` si falta; abrir el mensaje de verificación de Cloudflare y confirmar hasta ver Verified.
2. Email Service > Email Sending > Onboard Domain: comprobar si `eetp495rafaela.edu.ar` está disponible como dominio de envío; configurar solo si necesario. Revisar los registros propuestos de autenticación y rebotes, conservar MX/servicio de correo actual y no reemplazar registros existentes sin analizar. Si se requiere contratar un plan o hay conflicto DNS, detenerse. No activar una regla de enrutamiento entrante por esta función. El remitente no necesita buzón propio si el dominio está autorizado.
3. Cloudflare > Storage & databases > D1: crear base vacía `eetp495-alta-01` (Free), copiar su UUID y el Account ID de la cuenta institucional. No usar una base de otro proyecto.
4. Google Cloud Console > IAM y administración > Cuentas de servicio, proyecto `portal-institucional-eet-fa5c7`: crear cuenta de servicio con ID `alta-01-notificador`. Otorgar exclusivamente Cloud Datastore Viewer (`roles/datastore.viewer`). Este rol IAM permite leer Firestore a nivel de proyecto y no solo la colección; no otorga escritura, pero omite las reglas de seguridad del cliente. El código restringe consulta a fechaSolicitud de la colección indicada. No reutilizar la clave del backup, ni dar Editor/Owner/Datastore User. Si la política institucional no permite esa autorización o crear una clave JSON, detenerse.
5. En la cuenta de servicio nueva, Claves > Agregar clave > Crear clave nueva > JSON. Guardar fuera del repo en directorio privado (permisos 700/600). Nunca pegar el contenido de la clave en chat, terminal pública, GitHub ni archivos del sitio. El script la sube al Secret de Workers `GOOGLE_SERVICE_ACCOUNT` vía entrada estándar. No se necesita token de Email Sending.

Referencias oficiales:
- https://developers.cloudflare.com/changelog/post/2026-11-24-email-sending-workers-free/
- https://developers.cloudflare.com/email-service/get-started/send-emails/
- https://developers.cloudflare.com/email-service/configuration/destination-addresses/
- https://developers.cloudflare.com/email-service/configuration/send-bindings/
- https://developers.cloudflare.com/email-service/api/send-emails/workers-api/
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
- https://developers.cloudflare.com/workers/platform/limits/
- https://firebase.google.com/docs/firestore/use-rest-api
- https://firebase.google.com/docs/firestore/security/iam
- https://developers.google.com/identity/protocols/oauth2/service-account

## Despliegue, prueba y activación

Desde la raíz del repositorio, con Node.js 22.13+ (Node 22.16 usado en pruebas), npm, Python 3 y conexión a internet. El script usa Wrangler reciente mediante npx. En la laptop se utilizó Wrangler 4.172.1 con perfil institucional `eetp495` activado en la raíz del proyecto. Verificar `npx --yes wrangler@4.172.1 whoami` antes de cualquier operación remota. Si falta el perfil, crearlo con `auth create eetp495` y activarlo con `auth activate eetp495` desde la raíz; estos comandos eran experimentales en esa versión. No sustituir la sesión de otros proyectos. Si falla el primer despliegue por falta de subdominio workers.dev (error 10063), abrir Workers y Pages en la cuenta institucional para inicializarlo; no habilitar una ruta pública para el Worker.

```bash
node --test workers/alta-01/alta-01.test.mjs workers/alta-01/store.test.mjs
bash workers/alta-01/configurar.sh prueba "/ruta/privada/clave-alta-01.json"
```

El script pide Account ID y UUID D1, inicializa esquema idempotente, despliega sin cron, carga el secreto, despliega modo prueba temporal (cada minuto). No genera solicitudes reales y no avanza el cursor de producción. Tras consultar Firestore y aceptar un único correo `[PRUEBA ALTA-01]`, el control D1 impide nuevos envíos técnicos. Los cambios de Cron pueden tardar en propagarse. Comprobar bandeja y spam del destinatario. Si falla, consultar estado y Workers Logs; detener la prueba si no se puede resolver. No dejar indefinidamente el cron de prueba.

```bash
bash workers/alta-01/configurar.sh estado
bash workers/alta-01/configurar.sh activar
```

Activar exige que la prueba conste ACEPTADA en D1 y confirmación explícita RECIBIDO por parte del responsable. Sustituye el cron de prueba por el único cron diario. Revisar el dashboard del Worker y sus Triggers, plan y ausencia de rutas HTTP. Los cambios de cron pueden ser progresivos; el Worker rechaza cron no autorizado para su modo. Comprobar primera revisión diaria, Workers Logs y estado. Si no hay solicitudes, no debe llegar correo. No crear solicitudes de estudiantes reales para una prueba.

```bash
bash workers/alta-01/configurar.sh pausa
```

Pausa quita los triggers sin destruir datos ni secretos. Puede reanudarse con activar, previa verificación de la prueba. No borrar D1 para reintentar: perdería la protección de duplicados. Para reconciliar ENVIANDO/INCIERTO, comprobar manualmente Email Sending Activity y buzón por referencia; solo tras determinar con certeza si se envió, cambiar el estado de esa clave individual (ACEPTADO o PENDIENTE) mediante D1. No reintentar indiscriminadamente. Revisar también rechazos definitivos, supresiones, cuotas y rotación de claves.

El archivo `.wrangler.local.json` generado, archivos de entorno y caché Wrangler están ignorados. El JSON privado de Google debe quedar fuera de todo el repositorio. No publicar ni compartir claves. La única configuración pública es la plantilla sin UUID real.

## Validación

19/19 casos Node.js ejecutados sobre copias con hash de blob idéntico al repositorio: 15 de lógica, RSA/WebCrypto real con clave ficticia y HTTP/correo simulados; 4 de SQLite local con adaptador D1, rollback, exclusión de prueba y rechazo de cron/HTTP. La primera prueba SQLite reveló que INSERT OR IGNORE podía ocultar un error de integridad; se corrigió a ON CONFLICT(clave) DO NOTHING y NOT NULL. Los 19 casos aprueban tras esa corrección. La laptop del responsable confirmó también 19/19 pruebas. Posteriormente se ejecutó una consulta de solo lectura a Firestore de producción y se verificó el correo técnico real, sin crear ni modificar solicitudes. No se comprobó carga máxima ni cuota/CPU bajo volumen real.

## Estado operativo — 10/12/2026

- Email Sending institucional activado, destinatario verificado, D1 inicializada y secreto Google cargado. Worker desplegado sin rutas públicas.
- Correo técnico recibido en Gmail a las 09:17 Argentina desde el remitente institucional. Logs: `aceptados:1,reintentos:0,inciertos:0,omitidos:0`. A las 09:18 y 09:19, estado ACEPTADO y prueba ya registrada: deduplicación comprobada.
- Producción activada mediante el script y confirmación RECIBIDO; versión `6a694e07-a161-42d6-96e1-4e4f81d888e6`, modo produccion, cron único `0 11 * * *`.
- Primera revisión diaria prevista el 11/12/2026 a las 08:00 Argentina. Comprobar Logs del Worker y ejecutar `bash workers/alta-01/configurar.sh estado` desde la raíz para revisar marca y cola. Si no hay nuevas solicitudes, no se envía correo. Pendiente primera revisión diaria y primer aviso de solicitud real. No repetir la prueba técnica ni volver al cron cada minuto sin motivo.
