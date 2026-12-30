## 2026-12-18 — Ajuste visual de Documentación Académica en Soporte

- Se ordenó el formulario de carga con una grilla de dos columnas en escritorio, siguiendo la disposición del Portal Docente: tipo/ciclo y año/espacio en filas alineadas, archivo y acciones en una fila común.
- Se mejoró el control visual del selector PDF y se acomodaron los botones de carga/actualización en la cabecera.
- En pantallas angostas, los campos y acciones pasan a una sola columna.
- Se actualizó la versión de caché del CSS en `admin/index.html`.

## 2026-12-18 — Carga de Documentación Académica desde Soporte

- Se agregó en el Portal Soporte un formulario para publicar Planes Anuales, Programas de Examen y Material de Estudio. Planes y programas se asignan al año y espacio curricular; el material permite seleccionar uno o más cursos destinatarios.
- El backend de Apps Script agrega rutas específicas para consultar opciones activas y cargar archivos con validación de Firebase Authentication, App Check, rol SOPORTE, ciclo vigente, curso/espacio, tipo PDF, encabezado del archivo y tamaño máximo de 25 MB.
- Los documentos quedan en Drive privado y se registran en la colección existente `documentacion_academica`. El material cargado por Soporte queda disponible para estudiantes de los cursos seleccionados y docentes asignados al mismo curso y espacio, sin habilitarles su eliminación.
- El código actualizado del backend se entrega como `DocumentacionAcademica-Soporte.gs`. La función requiere actualizar y publicar la implementación existente de Apps Script; la rama de GitHub contiene la interfaz del portal y queda pendiente de integrar para producción.

## 2026-11-16 — Reemplazos de Preceptoría (primera integración)

- Se agregó `assets/js/reemplazos-preceptoria.js` y un formulario independiente en Soporte y Gestión. Selecciona una titular con referente `PRECEPTOR` activo, su curso y una reemplazante activa con rol `PRECEPTORIA` (principal o adicional).
- Se registra en `reemplazos_docentes` con `tipoHorario: PRECEPTORIA`, `asignacionTitularId` apuntando a `referentes_institucionales`, fechas, estado y auditoría. Se impide duplicación superpuesta en el cliente; los formularios de Taller y EF no se alteraron.
- Se amplió la validación de creación desde Gestión en `firestore.rules` para `PRECEPTORIA`, verificando referente y reemplazante. Se conservan permisos de Gestión (Dirección/Secretaría/Asistente Administrativo registran; Preceptoría consulta).
- El listado y finalización existentes utilizan la colección común y permiten consultar/finalizar estos registros.
- **Importante:** el rol PRECEPTORIA ya habilita las funciones generales de Gestión. Esta integración **no agrega aún una capa de autorización por curso** a cada módulo ni proyecta las asignaciones temporales en todas las vistas de referentes. No considerar probado el acceso integral a los cursos hasta completar esa integración y pruebas con cuentas reales.
- **Pendiente:** prueba funcional en navegador con usuario de rol doble, registro desde ambos portales, cierre anticipado y vencimiento; revisión de reglas desplegadas en Firebase. Cambios en GitHub no equivalen a desplegar `firestore.rules`.
- **Sin modificar:** datos existentes, roles permanentes, asignaciones originales, Taller y EF. Auditoría de seguridad desde `1a3fe88` sigue pendiente.

# Bitácora de desarrollo — Website 2027

## Regla permanente de trabajo — Bitácora

La bitácora es el registro operativo vigente de cada proyecto. En proyectos actuales y futuros, documentar allí cada ajuste y cambio a medida que se realiza: motivo, alcance, archivos o módulos afectados, decisiones, validaciones y resultados, confirmaciones del responsable, commits/PR/despliegues cuando existan y pendientes. Actualizarla antes de cerrar cada bloque de trabajo, de modo que se pueda retomar el estado desde el repositorio sin depender del historial del chat. Cada proyecto mantiene su propia bitácora y esta regla se aplica de forma continua.

Repositorio: `eetp495rafaela/website-eetp495`  
Rama de trabajo: `main`

## 2026-11-15 — Planilla imprimible de asistencia a reuniones

**Archivo modificado:** `assets/js/contactos-institucionales.js`  
**Commit de implementación:** `5e371282906590a33743a1d06981ca1bf146ecd2`

- Se amplió la planilla desde cuatro hasta seis columnas: Apellido y nombre, DNI, Correo, Firma, Constancia y Escuela.
- Se ajustaron los anchos a 23 %, 11 %, 27 %, 17 %, 11 % y 11 %, respectivamente, conservando la impresión en A4 horizontal.
- La columna Constancia incorpora una casilla vacía por persona: marcada significa **Sí**; sin marcar significa **No**.
- La columna Escuela queda libre para completar a mano los números de uno o varios establecimientos donde presentar la constancia.
- Se excluyen **solo de la planilla imprimible** las cuentas `soportetecnico.tec495@gmail.com` (Soporte Técnico - Administrador) y `enviotrabajos495@gmail.com` (Soporte Técnico - Auxiliar).
- La exclusión se realiza por igualdad exacta de correo normalizado; **no depende del rol Soporte**. Un docente con rol Soporte sigue figurando, salvo que corresponda a una de esas dos cuentas.
- Se conservan datos institucionales, acceso desde Soporte y Gestión, grupos alfabéticos, DNI cargados, encabezado y pie, y función de impresión/guardado como PDF.
- No se cambió la base de datos ni se alteraron registros o permisos.
- **Pendiente de validación visual:** comprobar en el PDF real los correos largos, el espacio de firmas, la casilla y los saltos de página.

## Estado del repositorio al 2026-11-15

- GitHub remoto: verificada **una sola rama**, `main`.
- La actualización de la laptop debe realizarse localmente con `git fetch` y `git pull --ff-only`, después de comprobar que no haya cambios sin guardar.

## 2026-11-15 — Modal de reunión para planilla imprimible

**Archivo:** `assets/js/contactos-institucionales.js`  
**Commit:** `aa16f0c67054fde0f838eb49745531ee2525272d`

- Al generar la planilla desde Contactos Institucionales (Soporte o Gestión) se abre un modal que pregunta si corresponde a una reunión.
- Si se elige **Sí**, exige Fecha de reunión, Horario (formato 24 horas HH:mm), Lugar y Motivo; los muestra en una fila sobre la tabla imprimible.
- Si se elige **No**, genera la misma planilla sin la fila de datos de reunión.
- **Cancelar** o cerrar el modal no genera documentos ni modifica contactos.
- Los campos se utilizan solamente para el documento generado; no se persisten en Firestore.
- Se preservan las seis columnas, la casilla de constancia, las dos exclusiones por correo y la impresión A4 horizontal.
- **Pendiente de prueba manual en navegador:** flujo Sí/No/Cancelar, validación HH:mm, saltos de página y visualización del motivo largo.

## 2026-11-15 — Corrección visual del modal de planilla

- **Commit:** `05d5aa8acc68adf499241dd4e7a50365196508b9`.
- Se fuerza la ubicación centrada del diálogo en la ventana para evitar interferencias de estilos globales del portal.
- Se restablece el fondo blanco y el texto oscuro del modal; se limita su alto al espacio visible con desplazamiento interno en pantallas pequeñas.
- No se modificaron formularios, contactos, filtros ni la generación de PDFs.
- Pendiente: confirmar visualmente el resultado en Soporte y Gestión.

## 2026-11-15 — Selección de Departamento/Curso al generar planilla

**Archivo:** `assets/js/contactos-institucionales.js`  
**Commit:** `25f890fc83cc7fc293cdac4476183300a5f465bb`

- Se suma al modal la opción predeterminada **Todos los contactos activos** y la alternativa **Elegir Departamento/Curso**, basada en las etiquetas institucionales existentes.
- El listado de etiquetas se construye a partir de una consulta actual al servidor, considerando solo contactos activos elegibles para impresión; no depende de los filtros de la tabla en pantalla.
- Una etiqueta puede corresponder a varios docentes y un docente puede tener varias etiquetas; se imprime una sola fila por contacto incluido.
- La selección por Departamento/Curso se combina con la elección Sí/No de reunión, manteniendo fecha, horario de 24 horas, lugar y motivo cuando corresponda.
- Las dos cuentas técnicas continúan excluidas por correo exacto; la autorización de Soporte de cualquier otro docente no lo excluye.
- Se identifican el Departamento/Curso elegido y la cantidad de personas en el encabezado del documento. No hay cambios en Firestore ni datos institucionales.
- **Pendiente:** validar visualmente el modal en Soporte y Gestión y comprobar la salida impresa en ambos modos, incluyendo usuarios con varias etiquetas.

## 2026-11-15 — Compatibilidad del modal con modo oscuro

**Archivo:** `assets/js/contactos-institucionales.js`  
**Commit:** `363cffd76fead34114d1ab7877dc3f8961f47d65`

- Se detecta el modo oscuro ya utilizado en los portales mediante el selector CSS `html[data-public-theme="dark"]`.
- El modal de generación de planilla adapta fondo, título, etiquetas, controles, selectores, botones y contraste al modo activo sin perder el estilo claro ni su centrado.
- Sin cambios en permisos, usuarios, datos, consultas, filtrado por Departamento/Curso o generación del PDF.
- Se constató que el commit local del usuario `f7686d4` modificó los nombres visibles Si.R.A. y S.I.M.E. e incluyó reformateo HTML; ese archivo no se alteró en este ajuste.
- Pendiente: verificar el resultado en modo claro y oscuro desde Soporte y Gestión.

## 2026-11-15 — Mejora del ancho de CORREO en planilla

**Archivo:** `assets/js/contactos-institucionales.js`  
**Commit:** `226ef5e04240ed394f92ff241f43e3148327c5db`

- Se redistribuyeron los anchos de las seis columnas de la planilla A4 horizontal: Apellido y nombre 23 %, DNI 11 %, Correo 33 %, Firma 17 %, Constancia 8 % y Escuela 8 %.
- Correo gana 6 puntos porcentuales para reducir cortes de direcciones largas en la vista imprimible; Constancia y Escuela ceden 3 puntos porcentuales cada una.
- No se modificaron los filtros, las casillas, los datos de reunión, las cuentas excluidas ni los datos institucionales.
- **Pendiente:** verificar visualmente la impresión y revisar los correos excepcionalmente largos.

## 2026-11-15 — Corrección urgente: restaurar botones de Contactos Institucionales

**Archivo:** `assets/js/contactos-institucionales.js`  
**Commit:** `f56f7195d1b9c6f4c888c2ff952a95e04e85d133`

- Se corrigió un error de sintaxis introducido en la cadena JavaScript que define el CSS del modo oscuro del modal: las comillas dobles sin escapar en `data-public-theme="dark"` impedían que el navegador interpretara el módulo.
- El fallo afectaba a los tres botones de Contactos Institucionales, pues no se registraban sus manejadores de eventos.
- Los selectores CSS usan ahora comillas simples dentro de la cadena JavaScript; se verificó que el archivo completo supera el análisis sintáctico de JavaScript (sin las declaraciones `import`).
- No se modificaron las consultas, las funciones de los botones, los datos institucionales ni los permisos.
- **Pendiente:** comprobación manual de los tres botones y del modal en modo claro/oscuro desde los portales Soporte y Gestión.

## 2026-11-15 — Legibilidad de encabezados Constancia y Escuela

**Archivo:** `assets/js/contactos-institucionales.js`  
**Commit:** `e2dc44efdb75a566d20aa622623912f80cf7ff81`

- Se redujo exclusivamente la fuente de los encabezados **CONSTANCIA** y **ESCUELA** de 12 px a 10 px y su padding horizontal de 7 px a 3 px.
- Se aplicó `white-space: nowrap` a esos encabezados para evitar solapamientos visuales.
- Se conservaron los porcentajes de ancho, casillas, altura de filas, contenido y el resto de funcionalidades.
- Se comprobó sintaxis JavaScript; pendiente verificación visual en navegador e impresión.

## 2026-11-15 — Controles Sí/No más grandes en modal

**Archivo:** `assets/js/contactos-institucionales.js`  
**Commit:** `1c744dd1d6601842f129cc2c03e66edbe6e23bc5`

- Se aumentó a 21 × 21 px el tamaño de las dos opciones de selección (Sí y No) para identificar si la planilla corresponde a una reunión.
- Se conserva el comportamiento nativo, la selección exclusiva y la adaptación al modo oscuro.
- No se cambiaron el filtro Departamento/Curso, la impresión ni los datos institucionales.
- Se comprobó sintaxis JavaScript; pendiente comprobación visual en Soporte y Gestión.

## 2026-11-15 — Auditoría SEO y habilitación controlada de indexación pública

**Repositorio:** `eetp495rafaela/website-eetp495` · rama `main`  
**Implementación:** commits `ee455d0`, `3d07991`, `daa5152`, `47a0f18` y `ef64d88`.

- Google Search Console (capturas proporcionadas): la propiedad de dominio existe; el sitemap previo se procesaba correctamente pero declaraba solo una URL. Informe al 08/11/2026: una URL indexada (`https://eetp495rafaela.edu.ar/`) y dos excluidas por `noindex` (raíz HTTP y `/login.html`). Los datos de Search Console pueden tener retraso y no prueban el estado actual.
- Se habilitó `index,follow` solamente en: `index.html`, `vista-2027/escuela.html`, `vista-2027/plan-estudios.html` y `vista-2027/calendario.html`.
- A cada una se incorporó una URL canónica absoluta HTTPS y una descripción específica de su contenido institucional.
- `sitemap.xml` ahora declara esas cuatro URLs públicas definitivas.
- Se preservaron `noindex,nofollow` en `login.html`, los cinco portales internos (Soporte, Gestión, Docentes, Estudiantes y Docentes de Apoyo) y las páginas públicas con contenido demostrativo (`proyectos.html`, `novedades.html` e `inscripciones.html`).
- `robots.txt` se conserva intacto para que los buscadores puedan leer las etiquetas `noindex` de las páginas que deben excluirse.
- Se comprobaron de nuevo los indicadores de indexación en los 13 HTML pertinentes y las cuatro entradas del sitemap; no se alteraron JavaScript, estilos, autenticación, permisos, Firebase ni datos institucionales.
- **Pendiente:** verificar el despliegue público; actualizar/enviar sitemap en Search Console, inspeccionar las cuatro URLs HTTPS y seguir los informes de indexación. No hay garantía de indexación ni de posiciones por el solo hecho de habilitarla.
- **Google Analytics 4:** no se detectó instalación en el código revisado; pendiente verificar si existe propiedad y flujo de datos en la cuenta institucional antes de incorporarlo.

## 2026-11-15 — Google Analytics 4 para Website 2027 (solo sitio público)

- Se verificó desde la cuenta institucional la propiedad GA4 **Sitio Web EETP 495**, flujo **Web Principal**, URL `https://eetp495rafaela.edu.ar` e ID de medición `G-57ZS2C1RQM`. La captura de Analytics indicaba ausencia de datos durante las últimas 48 horas.
- Se crearon `vista-2027/assets/js/analytics-publico-2027.js` y `vista-2027/assets/css/analytics-publico-2027.css`; se incorporaron a **siete páginas públicas**: Inicio, La Escuela, Plan de Estudios, Calendario Escolar, Proyectos, Novedades e Inscripciones.
- No se añadió la etiqueta a `login.html` ni a los cinco portales autenticados. Las tres páginas públicas aún demostrativas continúan con `noindex,nofollow`.
- Se implementó aviso de consentimiento no obligatorio, con opciones **No aceptar** y **Aceptar estadísticas**, persistencia local de la elección y acceso permanente a **Privacidad y estadísticas** en el pie de las páginas públicas.
- **Sin consentimiento afirmativo no se descarga `gtag.js` ni se envían eventos GA4.** Con consentimiento, se mantiene almacenamiento publicitario denegado, se inhabilitan señales de publicidad y se emiten vistas de páginas con ruta sin query string ni fragmentos.
- La persona puede cambiar su preferencia posteriormente. Al rechazar/revocar, se deshabilita el envío y se intenta retirar las cookies propias de GA que sean accesibles al navegador.
- Se comprobó mediante lectura de la rama `main` que las siete páginas públicas contienen una sola referencia al módulo y su CSS, que los seis documentos privados revisados no contienen dichas referencias, y que el JavaScript supera la comprobación de sintaxis.
- **Pendiente:** comprobar visualmente el aviso en móvil y escritorio, modos claro y oscuro; probar consentimiento/rechazo; verificar evento `page_view` en **Tiempo real** de GA4 después de la publicación. No se comprobó aún la recepción real de eventos.
- No se alteraron autenticación, permisos, Firebase, bases de datos ni funcionamiento de módulos institucionales.

## 2026-11-15 — Validación GA4 y botones simétricos de consentimiento

- Captura de **Google Analytics 4 > Tiempo real** aportada por la institución: se observaron **1 usuario activo**, **2 vistas de Inicio** y eventos `page_view`, `first_visit`, `scroll`, `session_start` y `user_engagement`. Confirma recepción de eventos del sitio público.
- Se ajustó solamente el CSS `vista-2027/assets/css/analytics-publico-2027.css` para que **No aceptar** y **Aceptar estadísticas** tengan el mismo ancho (`flex: 1 1 0`), manteniendo sus acciones y colores.
- Se cambió la versión de la referencia CSS a `?v=2` en las siete páginas públicas para evitar reutilizar la versión anterior de la hoja de estilos.
- Sin modificaciones a Firebase, permisos, datos académicos, portales internos ni al código de medición.
- Pendiente comprobación visual final de botones en pantallas grandes y móviles.

## 2026-11-15 — Aviso de estadísticas más amigable y transparente

- Se conservó el consentimiento previo: el sitio público solamente carga la etiqueta de GA4 cuando la persona acepta; si no acepta, puede usar el sitio igualmente, pero esa visita no se envía a Analytics por este mecanismo.
- Se reemplazó el título del aviso por **«¡Ayudanos a mejorar la web de nuestra escuela!»** y se explicó en lenguaje sencillo la finalidad de las estadísticas, el posible uso de cookies y datos técnicos por Google, la exclusión de los portales internos y la libertad de cambiar la decisión.
- Permanecen las dos opciones de igual tamaño: **No aceptar** y **Aceptar estadísticas**.
- Se actualizó la versión del script a `?v=2` en las siete páginas públicas para evitar que el navegador conserve el texto anterior.
- Se verificó la sintaxis JavaScript. No hubo cambios en la identificación de GA4, eventos, permisos, Firebase ni datos institucionales. Pendiente comprobación visual de la redacción en PC y celular.

## 2026-11-15 — Infraestructura del dominio (referencia; sin cambios técnicos)

- Dominio oficial: `eetp495rafaela.edu.ar`, registrado y gestionado ante **NIC Argentina (NIC.ar)**, según confirma el responsable del proyecto.
- **Cloudflare**: servicio donde se administran los DNS del dominio, según confirma el responsable. No se verificaron aquí los registros DNS ni eventuales reglas de proxy/HTTPS.
- **GitHub Pages**: publicación del repositorio `eetp495rafaela/website-eetp495` desde `main`, según `README.md`. El archivo `CNAME` contiene `eetp495rafaela.edu.ar`.
- URL predeterminada de GitHub Pages: `https://eetp495rafaela.github.io/website-eetp495/`. El responsable recuerda que se configuró su redirección al dominio institucional, pero **la redirección actual sigue pendiente de verificación**. No se modificó.
- Dominio canónico preferido para el SEO: `https://eetp495rafaela.edu.ar/`; sitemap en `/sitemap.xml`; propiedad de dominio en Google Search Console. En noviembre de 2026 se verificó que las cuatro páginas públicas podían indexarse y se solicitaron sus indexaciones. Login y los portales internos permanecen con `noindex,nofollow`.
- **Google Analytics 4** activo para el sitio público: propiedad **Sitio Web EETP 495** (ID `550788569`), flujo **Web Principal** (medición `G-57ZS2C1RQM`); hay eventos confirmados en Tiempo real y medición condicionada a consentimiento del visitante.
- Segunda propiedad GA4 `portal-institucional-eet-fa5c7` (ID `562634371`, medición `G-CCLJGLRT3V`): se decidió **conservarla**. No se constató actividad reciente ni se investigaron exhaustivamente sus posibles vinculaciones con Firebase; no eliminar sin revisión.
- Google Cloud/Firebase: proyecto `portal-institucional-eet-fa5c7`, usado para servicios del portal. No confundir el proyecto Cloud con la propiedad GA4 de igual nombre.
- Esta entrada **solo documenta** el estado conocido y el testimonio del responsable. No se cambian DNS, redirecciones, Cloudflare, NIC.ar, CNAME, Analytics, Firebase ni código del sitio.

## 2026-11-15 — PENDIENTE: completar auditoría de seguridad del repositorio público

**Estado:** auditoría preliminar realizada; continuar en un nuevo chat. **No modificar producción sin revisar y acordar cada intervención.**

### Lo revisado hasta ahora
- Revisión parcial de archivos actuales en `main`, `.gitignore`, `firestore.rules`, módulos de autenticación, administración, documentación, backup y otros JS/HTML de portales.
- No se detectaron claves privadas, contraseñas reales ni tokens privados evidentes en los archivos examinados. La `apiKey` de configuración web de Firebase es pública por diseño, pero debe tener restricciones y reglas adecuadas.
- En `firestore.rules` (3.178 líneas) no se detectaron reglas globales del tipo `allow read, write: if true`; existen controles por autenticación, perfil y roles. **No se ha comprobado que la versión del repositorio coincida con las reglas desplegadas en Firebase.**
- Varios módulos invocan URLs de Google Apps Script visibles en código público. **Es imprescindible comprobar que cada endpoint verifica en el servidor la identidad, el token Firebase y el rol**, especialmente backups, usuarios y documentación. La validación del navegador no es suficiente.
- Se detectó uso de `innerHTML` en diversos módulos; se observaron funciones de escape en muestras revisadas, pero resta una comprobación sistemática de inyección de HTML/XSS.
- `.gitignore` excluye `.env`, archivos habituales de cuentas de servicio y credenciales, backups y algunos informes internos. Esto no borra información previamente publicada en el historial.
- El repositorio público incluye `BITACORA_DESARROLLO.md` y documentación de arquitectura. Evaluar su exposición y la del historial Git. El ZIP histórico de trabajo incluye `.git`: no distribuirlo públicamente sin revisar.
- **Importante:** esta revisión fue parcial; no se completó un escaneo exhaustivo de todos los blobs y commits históricos ni una prueba dinámica contra producción. No afirmar seguridad absoluta ni ausencia total de secretos.

### Próximos pasos, en orden recomendado
1. **Firebase Console:** contrastar reglas de Firestore publicadas con `firestore.rules`; comprobar Auth, roles, App Check y acceso a datos de estudiantes y docentes, sin cambiar nada inicialmente.
2. **Google Cloud:** revisar restricciones de las API keys web y los servicios habilitados.
3. **Apps Script / Google Drive:** revisar permisos de implementación, validación de Firebase ID tokens y roles en el servidor, especialmente backup, documentación y gestión de usuarios; comprobar permisos de los archivos Drive.
4. **Repositorio GitHub público:** completar inventario de archivos, búsqueda de secretos y datos personales en `main` e historial; revisar bitácoras/manuales/ZIP; evaluar riesgos `innerHTML`/XSS, dependencias y exposición de endpoints, y evitar publicar documentación sensible.
5. **Informe final:** separar hallazgos confirmados, riesgos potenciales y verificaciones pendientes; proponer correcciones mínimas y seguras. No tocar reglas, secretos, datos ni módulos aprobados sin autorización explícita.

**Acuerdo:** dejar estos trabajos pendientes para retomarlos mañana en un nuevo chat. Esta entrada es solo documentación.



### 2026-11-16 — Reemplazos de Preceptoría: registro por titular
- Formularios de Soporte y Gestión: se elimina selección de curso, se corrige alineación del botón y se invalida caché del módulo.
- Un registro de reemplazo de Preceptoría abarca todos los cursos activos de la titular, conservando `asignacionesTitularIds` y `cursoIds` y los campos heredados para compatibilidad del listado.
- Reglas de Firestore: validación básica de listas de cursos/asignaciones en creación desde Gestión. **Pendiente de despliegue y pruebas con emulador o cuentas de prueba**.
- **No habilitar uso productivo todavía**: pendiente integrar y verificar permisos temporales efectivos por curso, validar que se extingan por fecha y finalizar pruebas de seguridad. No se alteran referentes ni roles permanentes.

### 2026-11-16 — Aclaración funcional: acceso temporal de Preceptoría
- Confirmado: PRECEPTORIA tiene acceso institucional general por rol; las asignaciones en Referentes Institucionales se usan para mostrar referentes en Portal Alumnos, no para limitar el acceso a Gestión.
- El reemplazo debe habilitar temporalmente la elección de PRECEPTORIA en el login a un DOCENTE sin asignarle el rol permanente; debe revocarse por fecha o finalización manual y comprobarse también en reglas Firestore.
- Se actualizó el selector de reemplazantes para admitir docentes activos y se ajustó el botón. **Pendiente:** autorización temporal segura en login, proteger-portal y Firestore. No usar en producción como habilitación de acceso hasta completar despliegue y pruebas.

### 2026-11-16 — Implementación de autorización temporal de Preceptoría (pendiente despliegue/prueba real)
- El reemplazante puede ser DOCENTE activo sin rol PRECEPTORIA permanente. El formulario crea atómicamente el reemplazo y `accesos_preceptoria_temporales/{correo}`, que referencia el ID de reemplazo; se evita reemplazar el vínculo mientras exista otro reemplazo activo para esa persona.
- El login y proteger-portal validan el vínculo, el documento de reemplazo, su estado y fechas antes de ofrecer/permitir PRECEPTORIA. No se modifican `usuarios.rol` ni `usuarios.roles`.
- Reglas Firestore: validación del permiso temporal en servidor con horario Argentina, validación de escritura de vínculo por administradores y admisión de reemplazantes DOCENTE. La finalización manual o vencimiento impide nuevas lecturas/escrituras autorizadas por el reemplazo.
- CSS: grilla explícita para alinear el botón con fechas en Soporte y Gestión; versiones de caché actualizadas.
- Comprobación de sintaxis JS realizada para tres módulos. **Falta desplegar reglas y ejecutar pruebas integrales con usuario docente sin PRECEPTORIA permanente**, así como verificar reglas con herramientas Firebase. Hasta entonces no se considera validado en producción.

## 2026-11-18 — Uniformidad visual del aviso «Acerca de»

- Commits: `e5680a339a46c9ce022d35b052a8c3a266419e34` y `623a3d30290092c0c579fa3b2e8d2268998ee117`.
- Se centraliza el estilo en `assets/js/aviso-propiedad-institucional.js` (versión de caché 4 en las 13 páginas HTML).
- Sitio público: «Privacidad y estadísticas» y «Acerca de» centrados en una fila, con separador vertical, tipografía y color uniformes. La visual de Inicio fue aprobada por el responsable mediante captura del sitio.
- Se extiende el aviso a las seis páginas públicas internas y al Portal de Docentes de Apoyo que aún no lo cargaban; se centra también en Login, Administración/Soporte, Gestión, Docentes y Estudiantes. En los portales sin enlace de privacidad, se muestra solo «Acerca de», centrado.
- Se contemplan modo claro/oscuro, ancho móvil y foco visible por teclado. Se conserva el texto del aviso y sus acciones; sin cambios en autenticación, permisos, reglas, datos ni servicios externos.
- **Validación:** sintaxis JavaScript comprobada antes del commit; pendiente confirmar despliegue y visualización real de las demás páginas y portales en ambos temas y tamaños de pantalla.
- **Sincronización local:** pendiente de ejecutar `git pull --ff-only` en la laptop tras comprobar el estado del árbol de trabajo.

## 2026-11-24 — Si.R.A.: Modo Lluvia en Taller y Educación Física

**Archivo modificado:** `assets/js/sira-docente.js`  
**Commit de implementación:** `120bccee4759dcc92735873d7ae1abd9d8febcae`

- Se habilita el mismo Modo Lluvia para Taller y Educación Física mediante lógica compartida.
- Al activar el modo, cambiar el estado de un estudiante o guardar, se normaliza la observación: los ausentes reciben la leyenda «Día de lluvia», seguida de la observación previa si existe. Se evitan duplicados de la leyenda aislada y se conserva el texto del docente.
- Al desactivar el modo o corregir un ausente a presente/tarde, se retira la leyenda aislada sin eliminar el resto de la observación.
- Al reabrir una asistencia se recupera el valor booleano `modoLluvia` guardado y se normalizan las observaciones cuando está activo. Se escapan caracteres HTML en las observaciones recuperadas.
- No se modifican esquema de Firestore, reglas, permisos, consultas de asistencia ni cálculos de inasistencias.
- **Validación:** nueve casos de la función de normalización comprobados correctamente. Pendiente prueba integral en navegador con registros de Taller y EF, incluyendo reapertura, edición, desactivación y guardado real en Firebase; pendiente confirmar despliegue.
- **Sincronización local:** el responsable confirmó fast-forward a `120bcce` en `~/EETP495_2027/Website`, con HEAD y origin/main coincidentes. Pendiente descargar este commit documental.

## 2026-11-24 — Si.R.A.: contraste en modo oscuro y ratificación del cálculo de asistencia

- Contraste del texto explicativo de Modo Lluvia: se establece el color `#B8D8EA` y opacidad 1 en el selector específico del tema oscuro del Portal Docente, en `assets/css/portales/tema-portales-2027.css`. Commit: `919fd33351565790ad20b438cb9593e87ca7bd80`.
- Se actualiza la versión de caché de dicha hoja de estilos de 47 a 48 en `docentes/index.html`. Commit: `a18a492c18d0524041ceaffc98f57fe156a70ee0`.
- No se modifican el modo claro, la lógica de asistencia, los permisos ni Firebase. Pendiente confirmación visual del nuevo contraste tras el despliegue.
- Se verifica en `assets/js/situacion-asistencia-docente.js` el criterio de faltas fraccionarias: faltas equivalentes = ausentes + tardanzas / 4; porcentaje = (total de clases - faltas equivalentes) / total de clases × 100. Cada tardanza equivale a 0,25 faltas desde la primera; no se espera a acumular cuatro tardanzas.
- Caso comprobado por el responsable: una única clase registrada con estado Tarde arroja 75 % de asistencia. El resultado es correcto según el criterio vigente, ratificado por el responsable. No se modifica el código de cálculo.
- Sincronización anterior confirmada por el responsable: laptop y remoto coincidían en `ffcc90e`, con árbol limpio. Pendiente descargar los ajustes de contraste y esta entrada documental. La validación funcional integral de Modo Lluvia sigue pendiente de confirmación.

## Migración de ciclo lectivo — 26/11/2026

### Desarrollo completado

- CL-01: auditoría inicial.
- CL-02: separación de ciclos lectivos.
- CL-03: motor reutilizable de migración anual.
- CL-04: configuración institucional del ciclo vigente.
- CL-05: seguridad, integridad y recuperación.
- CL-06: integración con Firestore.
- CL-07: activación controlada del nuevo ciclo.
- CL-08: limpieza de registros operativos anteriores.
- CL-09: pruebas generales y validación de sintaxis.

### Validaciones

- 54 pruebas funcionales específicas aprobadas.
- 66 verificaciones de seguridad aprobadas.
- 17 verificaciones de integración aprobadas.
- Total: 137 comprobaciones específicas aprobadas.
- Pruebas generales del proyecto aprobadas.
- Git diff check sin errores.

### Funcionamiento

1. Preparar el siguiente ciclo lectivo.
2. Copiar asignaciones y horarios activos.
3. Revisar y editar los horarios del nuevo ciclo.
4. Completar promoción y distribución de estudiantes.
5. Configurar los períodos correspondientes.
6. Activar el nuevo ciclo.
7. Limpiar horarios, asignaciones y reemplazos anteriores.

La pizarra y las consultas operativas utilizan el ciclo
lectivo institucional vigente.

La limpieza conserva usuarios, cursos, espacios curriculares,
asistencias, calificaciones y mesas de examen.

### Precauciones y pendientes de implementación

- No se modificó Firestore de producción.
- No se activó el ciclo lectivo 2027.
- Verificar la configuración institucional antes de publicar.
- Realizar una copia de seguridad previa.
- Validar visualmente los formularios y confirmaciones.
- Comprobar recuperación de limpieza interrumpida entre lotes.
- No editar registros durante la migración o limpieza.
- La promoción de estudiantes debe realizarse de 6° a 1° año,
  evitando repetir promociones y revisando grupos de Taller.
- Los índices de acceso temporal de preceptoría se conservan.
- La protección de limpieza anual pertenece al motor de
  aplicación; Soporte conserva sus permisos individuales.
- La implementación definitiva se realizará cuando la
  institución disponga el inicio del ciclo lectivo 2027.

## Validación preproducción — 26/11/2026

- VP-02: aprobada, 7/7 comprobaciones adicionales.
- Limpieza interrumpida después de 100 de 102 registros.
- Conservación de los dos registros pendientes.
- Rechazo de la confirmación anterior.
- Reintento exitoso mediante una nueva revisión.
- Conservación de ciclos vigentes y futuros.
- Conservación de registros académicos.
- VP-03: textos HTML de limpieza anual actualizados.
- VP-01: validación visual todavía pendiente.
- Total acumulado: 144/144 comprobaciones específicas.
- Prueba de regresión:
  tests/seguridad-firestore/limpieza-interrumpida.test.mjs

### Entorno de pruebas

El emulador presentó fallos internos SIGSEGV/SIGABRT
con OpenJDK 21.0.13.1.

Configuración que permitió completar VP-02:

    export JAVA_TOOL_OPTIONS="-Xms128m -Xmx1536m -XX:+UseSerialGC -XX:ActiveProcessorCount=2 -Xint -Xshare:off"

Proyecto ficticio: demo-eetp495-ciclo.
Puerto del emulador: 8085.
Sin modificaciones en Firestore de producción.
Sin activación del ciclo 2027 en producción.
Sin fusión con main.

Próximas tareas: VP-01 y VP-04.

## VP-04 — Ciclos lectivos predeterminados

Fecha: 26/11/2026.

- Ciclo institucional integrado en asignaciones docentes,
  horarios, calificaciones y consultas de asistencia.
- Valores fijos de 2026 retirados de los formularios.
- Selección manual de otros ciclos conservada.
- Fechas reales y períodos de mesas de examen conservados.
- Documentación Académica: eliminado el valor fijo de respaldo.
- Pendiente verificar el ciclo informado por Apps Script.
- Corregidas dos pruebas preexistentes del tema visual:
  alcance del bloque CSS y versiones de caché alfanuméricas.
- 90 pruebas generales aprobadas.
- Sintaxis JavaScript y git diff check correctos.
- Se conservan las 144 comprobaciones específicas previas.
- Pendiente validación funcional y visual en navegador.
- Sin cambios en Firestore de producción.
- Sin despliegue de reglas ni fusión con main.

Próxima tarea: VP-01, validación visual y funcional.

## Cierre de desarrollo y preparación de producción — 26/11/2026

- Etapas CL-01 a CL-10 finalizadas.
- 144 comprobaciones específicas aprobadas.
- 90/90 pruebas generales aprobadas.
- Sintaxis JavaScript correcta.
- VP-02 aprobada.
- VP-03 corregida.
- VP-04 implementada.
- Commit de código consolidado: d51e78b.
- Comparación preliminar con main: 4 commits por delante,
  ninguno por detrás y 46 archivos diferentes.
- Repositorio local y remoto sincronizados.
- Desarrollo de código cerrado para esta etapa.

### Próxima etapa: portal institucional real

- Verificar configuración institucional de producción.
- Realizar respaldo previo.
- Revisar diferencias funcionales con main.
- Coordinar publicación de reglas y sitio.
- Validar las interfaces en el portal institucional.
- Verificar Documentación Académica y Apps Script.
- Mantener 2026 como ciclo vigente durante las pruebas.
- No ejecutar migraciones, promociones, activaciones
  ni limpiezas sobre datos reales durante la validación.

La publicación del sistema y la activación del ciclo 2027
son operaciones independientes.


## 2026-11-26 — Períodos de asistencia y consolidación

- Corregido el contraste del modo oscuro en los períodos
  de asistencia del Portal Soporte.
- Fondos, bordes, títulos, etiquetas y resumen de trimestres.
- Modo claro conservado sin modificaciones.
- Actualizada la versión de caché de la hoja de estilos.
- Sin cambios en Firestore, reglas ni lógica funcional.
- Preparado el manual operativo de cambio de ciclo 2027.
- Ambas ramas verificadas como idénticas antes de consolidar.
- Se establece main como única rama de trabajo.
- Pendiente confirmar visualmente el ajuste en producción.

## 2026-11-26 — Filtro de ciclo en asignaciones docentes

- Selector de ciclos lectivos disponibles.
- Ciclo institucional vigente seleccionado inicialmente.
- Columna de ciclo lectivo incorporada.
- Filtros combinados por ciclo, curso y docente.
- Consulta actualizada desde Firestore al cargar el listado.
- Diseño responsive y compatible con ambos temas.
- Permite revisar el ciclo preparado antes de activarlo.
- Sin cambios en las reglas ni en los datos de Firestore.
- Pendiente comprobación funcional en producción.

## 2026-11-26 — Preparación real del ciclo 2027 aprobada

- Publicación del sistema en producción y consolidación en la única rama main.
- Configuración institucional inicial: cicloVigente = 2026.
- Respaldo lógico previo de Firestore: 1.794 documentos y reglas; el responsable confirmó además el backup del portal antes de preparar el ciclo.
- Corrección visual de períodos de asistencia y selector/columna de ciclo en Asignaciones Docentes aprobados por el responsable en ambos temas.
- Migración real desde Soporte: 267 asignaciones, 704 horarios de Aula, 88 de Taller y 36 de Educación Física (828 horarios; 1.095 registros en total).
- El portal informó «Migración completada» y «El ciclo 2026 continúa vigente». El responsable confirmó la revisión de las asignaciones y los horarios copiados de 2027, sin diferencias observadas respecto de 2026.
- Estado actual: 2027 PREPARADO, NO ACTIVADO. No repetir la migración.
- Sin promoción ni repitencia de estudiantes, sin activación de 2027 ni limpieza de 2026 en esta etapa.
- Commit de código de referencia: 091cbf9. Se cierra la etapa de preparación; no se da por probada la activación ni la limpieza en producción.

### Continuidad al inicio del ciclo 2027

1. Realizar y verificar un nuevo respaldo.
2. Revisar y ajustar las asignaciones docentes de 2027 y sus horarios vinculados.
3. Revisar y ajustar los horarios de Aula, Taller y Educación Física de 2027. Los cambios posteriores de 2026 no se copian automáticamente.
4. Una vez cerradas las actividades que dependen de la matrícula 2026, realizar promociones y repitencias de 6° a 1° año, sin procesar dos veces a un estudiante.
5. Incorporar ingresantes y revisar divisiones y grupos de Taller.
6. Configurar los períodos de asistencia 2027.
7. Activar desde Gestionar ciclo lectivo, escribiendo ACTIVAR 2027 únicamente cuando todo esté listo.
8. Verificar todos los portales, inicializar calificaciones de Taller y revisar S.I.M.E., Documentación Académica y Apps Script.
9. Conservar informes históricos, verificar su accesibilidad y realizar respaldo antes de decidir si limpiar los registros operativos de 2026.

Pendiente verificar cobertura del backup de Apps Script y ciclo de Documentación Académica; revisar vínculos horarios al editar asignaciones y consultas históricas antes de limpiar. No ejecutar limpieza de asistencias como parte del cambio anual. No hay reversión de activación desde la interfaz.


## REC — Recuperatorios de Taller (propuesta de integración, 30/11/2026)

- Ver alcance, pruebas pendientes y procedimiento en `RECUPERATORIOS_TALLER.md`.
- Sin cambios de datos ni activación del ciclo 2027. No publicar sin verificar las reglas en el emulador.


### REC-05.8 — Alcance operativo acordado (30/11/2026)

El titular aprobó 15 convocados por grupo y área de Taller en una toma de asistencia. Las variantes anteriores superaron 35 casos, pero agotaron el presupuesto de 1000 expresiones con 20 convocados. Se rechaza explícitamente una nómina superior sin truncarla, se avisa a Soporte y se mantiene sin límite nuevo la asistencia habitual. La convocatoria de un mismo estudiante en distintas áreas es independiente y no admite duplicación dentro de una clase. La preparación de 2027 permanece intacta. REC-05.7 llegó a 47/53; se separa ahora la autorización y el despacho del cierre docente, conservando las verificaciones de notas completas, calendario, auditoría, asignación directa y ciclo vigente. Para el cierre se exige que el correo registrado coincida también con una asignación directa activa; si no coincide, Soporte debe sincronizar el registro. Se preserva la exclusión de perfiles DOCENTE_APOYO en la autorización compacta.


### REC-06.3 — Ajustes visuales de Soporte (30/11/2026)

- Acciones de Calificaciones de Taller: cuatro iconos de 36 × 36 px, títulos accesibles, colores institucionales y eliminación diferenciada.
- Recuperatorios: Inicio, Fin y Guardar períodos alineados en escritorio; adaptación a pantallas pequeñas. El botón sigue guardando todos los períodos.
- Sin cambios de lógica, permisos, datos ni preparación del ciclo 2027. Ajustes visuales aprobados por el responsable el 30/11/2026.


### REC-07.1 — Consolidación local (30/11/2026)

- REC-05.8: 54/54 comprobaciones de seguridad en dos ejecuciones, 18/18 del núcleo. REC-06.1: 78/78 generales (incluyen núcleo). REC-06.2: 66/66 + 17/17 + 7/7 de regresión, con datos ficticios. Total: 222 comprobaciones contabilizadas sin repetir la segunda ejecución de REC-05.8.
- REC-06.3: ajustes visuales de Soporte aprobados por el responsable. El intento local de preparar una nómina contra producción fue rechazado; las pruebas operativas reales continúan pendientes.
- Alcance aprobado: 15 convocados por área, curso y grupo; sin recorte automático. Período previsto 30/11–11/12/2026; plazo administrativo a definir institucionalmente. El botón Guardar períodos afecta toda la configuración.
- Publicación pendiente: comprobar períodos reales, coordinar reglas y GitHub Pages, verificar curso piloto y documentar resultados. Ciclo 2027 preparado y no activado; no intervenir en sus datos.

## REC-07 — Validación técnica definitiva (30/11/2026)

- Optimización de Firestore Rules: compilación remota aprobada.
- 127 pruebas de calificaciones y TRIM aprobadas.
- 54 pruebas de recuperatorios aprobadas.
- 90 pruebas de regresión de seguridad aprobadas.
- 78 pruebas generales aprobadas.
- Total: 349/349 comprobaciones satisfactorias.
- Las asignaciones desactualizadas requieren sincronización desde Soporte.
- Ciclo 2027 preparado, no activado y sin modificaciones.
- Pendiente: publicación y validación operativa real.

## 2026-11-30 — Cierre técnico REC-07 y continuidad 2027

- Publicación de reglas Firestore confirmada por el responsable y push exitoso a main: `918b98b`. Integridad SHA-256 verificada; árbol local limpio al finalizar. 349/349 comprobaciones aprobadas y compilación remota satisfactoria.
- Recuperatorios de Taller: desarrollo y publicación cerrados. Por decisión del responsable, la validación operativa con datos reales queda diferida al ciclo lectivo 2027. Configurar las fechas reales y plazo administrativo cuando corresponda; validar nóminas, Si.R.A., informes, notas y cierre. Resolver únicamente incidencias efectivamente observadas. Esta decisión sustituye el estado anterior de publicación pendiente y el plan de prueba piloto 2026.
- Verificar, sin cargar datos de ensayo, que no hayan quedado períodos ficticios de las pruebas anteriores; no consta una confirmación final de su restauración. No preparar nóminas reales de 2026 para probar la funcionalidad.
- 2027 sigue PREPARADO, NO ACTIVADO. No repetir migración, promoción, activación ni limpieza hasta la oportunidad institucional. Seguir el procedimiento de continuidad del 26/11.
- Pendientes históricos sin constancia documental de cierre: completar auditoría institucional de seguridad y servicios asociados; verificar permisos efectivos de Drive y seguimiento de cuotas en Docentes de Apoyo; validar Si.R.A. por los cuatro períodos y visibilidad de DAI en Docentes/Gestión; comprobar reemplazos temporales de Preceptoría y revocación al finalizar; validar Modo Lluvia en Taller y EF y ajustes visuales/impresiones históricamente pendientes. El despliegue de reglas y las 349 pruebas no equivalen a una auditoría integral ni a pruebas reales de todos estos módulos.
- Para el inicio 2027: verificar respaldo (incluida cobertura de Apps Script), asignaciones y horarios, matrícula, períodos, Documentación Académica, S.I.M.E. y consultas históricas. No limpiar asistencia histórica.
- Mejoras públicas autorizadas para análisis: Proyectos, Galería y limpieza conservadora de archivos. Seguimiento de indexación y redirección del dominio; GA4 público ya cuenta con eventos confirmados, sin necesidad de reinstalarlo. La eventual migración parcial de Apps Script a Firebase queda sujeta a decisión de Dirección, sin implementación aprobada.
- Los pendientes históricos son comprobaciones o mejoras, no fallos actuales confirmados. No se afirma revisión de la base real ni de documentos locales excluidos de Git. Mantener el respaldo anterior de reglas y posponer la limpieza de temporales hasta verificar qué debe conservarse.


## 2026-12-01 — Publicación REC-08

- Implementación consolidada en ee11a20.
- 84/84 pruebas de Firestore aprobadas.
- 22/22 pruebas del núcleo aprobadas.
- Regresión de PDF aprobada.
- Convocatorias considerando los tres trimestres.
- Edición del tercer trimestre para convocados.
- Ampliación controlada de convocatorias.
- Conservación de asistencias históricas.
- Validación de matrícula para cierre corregida.
- Columnas Diciembre y Febrero retiradas.
- Datos históricos preservados.
- Compilación y despliegue de Firestore exitosos.
- Advertencias de compilación pendientes de revisión.
- Verificación posterior por API pendiente por HTTP 403.
- Respaldos y procedimiento de reversión conservados.
- Sin modificaciones de datos reales.
- Ciclo 2027 preparado, no activado e intacto.
- Pendiente validación funcional en producción.
- AUD-01 continúa abierta.


## 2026-12-01 — REC-09

- Carga y cierres de trimestres abiertos sin vencimiento administrativo.
- Guardado general, confirmación TRIM compartida y confirmación de Final.
- Inicialización de registros sin notas y matrícula coherente.
- Convocatoria por desaprobación, no por nota faltante.
- Si.R.A.: nómina visible alfabética y persistencia histórica conservada.
- 25 pruebas del núcleo y suite de Firestore aprobadas con datos ficticios.
- Reglas Firestore desplegadas correctamente.
- Ciclo 2027 no activado ni modificado.
- Validación funcional en producción pendiente. AUD-01 continúa abierta.

## 2026-12-01 — Cierre parcial REC-09

- Commit funcional publicado: 9dbbb6f.
- 127/127 pruebas automatizadas aprobadas:
  25 del núcleo y 102 de Firestore.
- Validación funcional: 25 comprobaciones marcadas
  Sí, ninguna No y 6 pendientes, con observaciones
  sobre la edición y el cierre del tercer trimestre.
- Inicialización de registros aprobada.
- Guardado general y cierre compartido aprobados.
- Convocatorias de las tres áreas confirmadas.
- Si.R.A. y orden alfabético aprobados.
- Se conserva el calendario institucional original.
- Fin del tercer trimestre y recuperatorios:
  11/12/2026 inclusive.
- Continuidad de la validación desde el 12/12/2026:
  nota de ausentes, confirmación del 3°TRIM,
  propuesta automática de CALIF. FINAL,
  corrección manual, confirmación general
  y bloqueo definitivo.
- Se mantiene la protección de notas del tercer
  trimestre durante recuperatorios.
- No se implementan cambios funcionales adicionales.
- Ciclo 2027 preparado, no activado e intacto.
- REC-09 parcialmente cerrado y en producción.
- AUD-01 continúa abierta.

## EST-01 — Movilidad intraanual simplificada (03/12/2026)

- Se descarta la implementación previa que excedía el límite de expresiones de Firestore y se reconstruye desde `bae0b7e`, por aprobación del responsable. Movimientos individuales sólo durante T1 y dentro del mismo año; 1° y 2° con transferencia de las cuatro notas/mapas de T1, otros años con actualización de ficha. Asistencias históricas intactas.
- Regla específica de Soporte para T1 del ciclo vigente y campos autorizados. Comprobaciones de integridad en la aplicación, transacción de Firestore. No se habilita la ruta para otros roles ni se cambian validadores docentes, cierres o Recuperatorios. Limitación de confianza en Soporte documentada en MOVILIDAD_ESTUDIANTES.md.
- Validación aislada del núcleo de EST-01 (44 pruebas), movilidad en emulador (17 comprobaciones) y regresión vigente de REC-09 (25 del núcleo y 102 de Firestore), aprobadas antes de instalar localmente. La suite histórica calificaciones-final.rules.test.mjs de REC-07 conserva expectativas de plazos y edición reemplazadas por REC-09; no se modifica ni se utiliza como criterio de aceptación actual. Publicación pendiente. Sin deploy, commit ni push. Ciclo 2027, promoción, repitencia, limpieza anual, AUD-01 y REC-09 sin cambios.

### EST-01 — Cierre técnico y despliegue (03/12/2026)

- 188/188 comprobaciones aprobadas: núcleo de movilidad 44, emulador de movilidad 17, núcleo REC-09 25 y reglas REC-09 102. Sin regresiones detectadas en las suites ejecutadas.
- Reglas Firestore desplegadas correctamente; publicación del sitio mediante commit y push a main. Verificación de GitHub Pages y validación operativa con movimientos reales en T1 pendientes.
- No se escribieron datos de estudiantes, no se alteraron períodos ni se activó 2027. Se mantiene pendiente la continuidad funcional de REC-09 desde el 12/12/2026 y AUD-01.

## AUD-01 — Cierre de revisión técnica (09/12/2026)

- Revisión del repositorio y producción: `main` en 721c0af, sitio HTTPS contrastado con archivos de EST-01; 188 comprobaciones previas aprobadas. La auditoría del 05/12 registró coincidencia íntegra de las reglas desplegadas con el repositorio; el 09/12 se constató que la última publicación sigue siendo la del 03/12. Sin nuevo despliegue.
- Se conserva la protección de la rama predeterminada. El informe interno y el candidato Apps Script de respaldos PDF se resguardan fuera del repositorio público, junto con sus pruebas. No se afirma que el candidato local coincida con la implementación remota.
- Restaurador para emulador local y dependencias de prueba incorporados. La auditoría del 05/12 registró pruebas con datos ficticios; el respaldo semanal conserva sus limitaciones de cobertura y tipos. No se realizó restauración real.
- Activador semanal de respaldo confirmado, sábados de 02 a 03 h; última ejecución automática del 05/12 completada. Carpeta principal restringida a su propietario; PDFs de horarios y listados del 06/12 visibles. SiRA diario sin archivos y sin activador diario visible; comprobar generación con asistencias y automatización. La existencia de archivos no acredita su contenido ni restaurabilidad.
- Observaciones pendientes: verificación de permisos efectivos y revocación en Drive, cuota HTTP 429, implementaciones Apps Script no contrastadas íntegramente, cobertura de respaldos y restauración real, cabeceras HTTP y recomendaciones de configuración de seguridad. No se certifica auditoría integral ni ausencia de vulnerabilidades. Se prioriza corrección de incidencias funcionales sin alterar controles de producción.
- REC-09 continúa pendiente de validación desde el 12/12; ciclo 2027 preparado, no activado. Sin cambios de datos, reglas, DNS, permisos ni Apps Script en esta consolidación.

## 2026-12-09 — DOC-01 · Documentación Académica (Docentes)

- Material de Estudio: una opción por cursoId dentro del espacio curricular seleccionado; conserva los IDs de todas sus asignaciones autorizadas (G1/G2), elimina IDs repetidos y cuenta los cursos seleccionados en el mensaje de éxito. Las asignaciones sin cursoId conservan una opción individual para evitar mezclar divisiones.
- Se corrige el contraste de Cursos destinatarios, estados de selección y selector de archivo PDF en modo claro y oscuro, sin alterar el diseño de otros paneles. Versiones de CSS y JS actualizadas en el HTML del Portal Docentes.
- 10 comprobaciones automatizadas locales de agrupación, selección y contrato de envío aprobadas; validación visual en navegador y funcionamiento con backend vigente pendientes antes del cierre. Sin cambios en Apps Script, reglas Firestore, datos institucionales ni ciclo 2027.

## 2026-12-09 — RESP-01 y DOC-01 a DOC-04 · Consolidación

- RESP-01: el responsable instaló y confirmó en Apps Script los dos activadores de PDF en Encabezado, sin duplicados: Si.R.A. diario de 23 a 00 h; pizarra de horarios y listados de estudiantes el día 1 de cada mes de 03 a 04 h (GMT-03). Se conserva el activador JSON semanal de los sábados de 02 a 03 h. Pendiente verificar primeras ejecuciones automáticas, archivos resultantes y cobertura de restauración. No se modificó código de respaldo.
- DOC-01: corrección web publicada en main (a35093c); el responsable aprobó contraste y selección de cursos sin duplicados. La prueba de carga confirmó que persistía una duplicación en los nombres de destino del backend.
- DOC-02: backend de Documentación Académica corregido para agrupar por cursoId al construir nombres y metadatos, conservando todos los IDs de asignación autorizados. El responsable confirmó funcionamiento correcto tras implementar la corrección.
- DOC-03: backend preparado para consultar el ciclo institucional vigente y filtrar asignaciones activas de ese ciclo. El responsable mostró la consulta de 2026 funcionando en producción. El cambio real a 2027 no se ha probado.
- DOC-04: criterio aprobado por el responsable: Plan Anual y Material de Estudio solo del ciclo vigente; Programas de Examen de todos los ciclos hasta su eliminación por Soporte, respetando permisos y destinatarios existentes. Soporte conserva el historial completo. Sin borrado automático. Archivo privado corregido entregado; pendiente confirmación de implementación en la URL vigente y prueba operativa. No se publican los fuentes privados del backend en GitHub.
- Permanecen pendientes S.I.M.E., validación final REC-09 desde el 12/12, observaciones AUD-01 y comprobaciones previas a activar 2027. Ciclo 2026 vigente; 2027 preparado y no activado. No se ejecutaron promociones, repitencias, limpiezas ni nuevos despliegues de reglas.

## 2026-12-09 — SIME-01 · Revisión y cierre funcional

- Revisado el fuente Apps Script de S.I.M.E. aportado por el responsable y su integración web en main. S.I.M.E. administra su propio año y turno de examen desde Soporte, independientemente del ciclo institucional; no requiere modificar código al cambiar de año.
- Configuración cargada correctamente en producción: ciclo S.I.M.E. 2027, turno Febrero 2027, apertura 12/02/2027, cierre 15/02/2027, estado ABIERTO condicionado a las fechas. El responsable confirmó que actualmente el alumno no puede inscribirse fuera del período y que ya se habían probado la apertura y el cierre automáticos. No se repitieron pruebas ni se alteró la configuración.
- SIME-01 aprobado por el responsable. Se conserva como observación técnica no intervenida la interpretación de fechas cuando Sheets entrega objetos Date en lugar de texto; no se afirma haber reproducido ese caso. Verificar operación en el llamado real sin adelantar fechas ni abrir inscripciones de prueba.
- Sin cambios de código, datos, permisos, reglas o implementaciones Apps Script. Continúan pendientes DOC-04 (confirmación de implementación y validación), primeras ejecuciones automáticas de RESP-01, REC-09 desde el 12/12 y observaciones AUD-01. Ciclo institucional 2026 vigente; 2027 preparado, no activado.

## 2026-12-09 — CONT-01 · Planillas de asistencia por múltiples Departamentos/Cursos

- Selección múltiple mediante casillas en el modal compartido por Portal Soporte y Portal Gestión. Opciones obtenidas de las etiquetas de contactos activos consultados al servidor; exige al menos una selección si se elige Departamento/Curso. Se conserva la opción predeterminada de todos los contactos activos y la modalidad reunión/listado.
- Una sola vista imprimible/PDF con una planilla independiente por etiqueta seleccionada (orden del listado); cada planilla comienza en una hoja nueva y conserva su propio conjunto de contactos, encabezado, datos de reunión, agrupación alfabética, seis columnas, dimensiones, estilos y pie vigentes. Un contacto perteneciente a varias etiquetas seleccionadas aparece en cada una; no se incluyen contactos ajenos ni se alteran las exclusiones previas.
- Se actualizan las versiones del módulo compartido en ambos portales. Sin cambios de backend, permisos, consultas de autorización, datos, reglas ni ciclo lectivo.
- Sintaxis y 11 comprobaciones JavaScript con datos ficticios aprobadas, incluidas equivalencia del HTML previo para todos/una etiqueta (salvo regla de salto), separación de secciones, exclusiones y contactos compartidos. Se incorpora suite de 5 casos en tests/publico/contactos-planillas-multiples.test.cjs, comprobados con ejecución JavaScript y dependencias simuladas. Pendiente validación del modal y paginación PDF reales en navegador por el responsable.

## 2026-12-09 — CONT-02 · Orden institucional de cursos

- CONT-01 aprobado por el responsable mediante prueba en producción.
- Selector de Departamentos/Cursos y secciones del PDF: primero los cursos en orden institucional de PrimeroA a SextoC, con las divisiones definidas por el responsable; después las restantes etiquetas en orden alfabético. Solo se muestran etiquetas disponibles; no se crean ni renombran etiquetas.
- Se conserva el formato de impresión, la separación entre planillas y el módulo compartido de Soporte y Gestión. No se modifican otros selectores, datos, permisos, backend ni ciclo lectivo.
- Ocho casos de la suite de lógica/HTML aprobados mediante ejecución JavaScript con dependencias simuladas, incluyendo tres nuevos casos de orden. Pendiente comprobación visual del nuevo orden en producción.

### CONT-01 y CONT-02 — Cierre funcional (09/12/2026)

- El responsable confirmó el funcionamiento de la selección múltiple y la generación de planillas independientes en producción, y posteriormente aprobó el orden institucional de cursos y categorías. Ambas mejoras quedan cerradas funcionalmente según su validación. El módulo compartido se aplica a Soporte y Gestión; no se afirma una prueba independiente en cada rol de Gestión.
- Sin cambios adicionales de código ni datos. Se conserva el diseño de impresión y el ciclo institucional 2026 vigente; 2027 no activado. Continúan los pendientes previamente registrados de DOC-04, RESP-01, REC-09 y AUD-01.

## 2026-12-10 — EST-02 · Continuidad del historial de asistencia

- Detectado filtro por curso histórico en Situación de Asistencia y Detalle individual. Se incorpora núcleo común por ID estable del estudiante, con fallback únicamente a correo explícito no ambiguo, deduplicación por clase y filtro del ciclo vigente, tipo, estado y período. Soporte y Gestión acumulan el historial de la nómina actual, incluso en cursos/grupos previos; detalle identifica el origen. Registros originales y partes de clase intactos.
- Portal Docentes acumula únicamente las clases ya autorizadas y aclara el alcance parcial; no se amplían permisos. Pendiente comprobar el backend de Docentes de Apoyo por separado y evaluar si se necesita una proyección segura de asistencia para docentes de destino.
- Sin cambios de datos, reglas, horarios, calificaciones ni activación de 2027; restricción EST-01 a T1 y mismo año permanece. Diez casos de lógica e integración estática aprobados con datos ficticios en ejecución JavaScript; prueba real pendiente. Ver MOVILIDAD_ESTUDIANTES.md.
- ALTA-01 queda pendiente: notificación automática a Soporte al registrar una nueva solicitud de alta, preferentemente sin Apps Script. No se ha configurado ningún servicio de correo.

## 2026-12-10 — ALTA-01 · Notificaciones diarias de solicitudes de alta

- El responsable aprobó revisión cada 24 horas, sin Apps Script. Worker independiente en `workers/alta-01/`, cron previsto 08:00 Argentina (11:00 UTC), Cloudflare Email Service Free a destinatario único verificado, D1 para cola y deduplicación. Consulta Firestore REST por fecha de solicitud; cuenta de servicio exclusiva con IAM de solo lectura a crear. Sin modificación de Login, reglas, solicitudes, datos ni ciclo lectivo.
- Un aviso por solicitud nueva existente al consultar, desde 10/12/2026 00:00 Argentina. No correo cuando no hay novedades ni cola. No datos personales de estudiantes en correo; D1 contiene referencia seudónima y estados técnicos. Límite conservador de 15 envíos por revisión; exceso queda pendiente. Reintenta rechazo conocido; resultado ambiguo requiere conciliación manual. No se detectan solicitudes eliminadas antes de la revisión.
- 19/19 pruebas Node.js aprobadas con datos ficticios, RSA real, HTTP y correo simulados y SQLite local (adaptador D1); hashes de núcleo, Worker, esquema y suite principal verificados. Despliegue de prueba, verificación de Email Service, permisos y secreto Google, D1 real, entrega, CPU/cuotas Free y activación diaria aún pendientes. Guía y script en workers/alta-01/README.md; no se guardan credenciales en Git.
- EST-02: el responsable informa que actualmente no hay registros Si.R.A. para validar el traslado real. Se mantiene la verificación operativa pendiente del ciclo 2027; no generar registros ficticios en producción ni activar el ciclo.

### ALTA-01 — Puesta en producción (10/12/2026)

- Destinatario institucional verificado; Email Sending habilitado para el dominio institucional, registros DNS configurados (MX de rebotes, SPF, DKIM y DMARC p=reject). Se conserva Workers Free. No se habilitó enrutamiento entrante para esta función.
- D1 `eetp495-alta-01` creada e inicializada; cuenta de servicio exclusiva `alta-01-notificador` con Cloud Datastore Viewer, clave privada fuera del repositorio y cargada como Secret `GOOGLE_SERVICE_ACCOUNT`. Wrangler 4.172.1 con perfil institucional `eetp495`, separado de otros proyectos. Se resolvió el requisito inicial de subdominio workers.dev de la cuenta; el Worker se despliega sin rutas públicas.
- Prueba real a las 09:17 Argentina: consulta Firestore y envío aceptado (1), correo recibido en Gmail, sin reintentos ni estados inciertos. Ejecuciones de 09:18 y 09:19 confirmaron que no se repite el aviso técnico. 19/19 pruebas locales confirmadas por terminal del responsable.
- Activación definitiva confirmada por terminal: `ALTA_MODE=produccion`, único cron `0 11 * * *` (08:00 Argentina), versión desplegada `6a694e07-a161-42d6-96e1-4e4f81d888e6`. Se sustituye el cron temporal cada minuto. Primera revisión diaria prevista 11/12/2026. Pendiente verificar esa ejecución, marca D1 y primera solicitud real; no se creó ninguna solicitud de prueba. ALTA-01 desplegado y prueba técnica aprobada, sin Apps Script ni cambios en Login, reglas o ciclo lectivo. No se verificaron aún carga máxima ni cuotas bajo volumen real.

## 2026-12-10 — ALTA-02 · Recordatorio consolidado

- Responsable aprueba único correo diario con cantidad de solicitudes PENDIENTE. COUNT Firestore sin filtro temporal; excluye aprobadas/rechazadas. Cero: silencio. Recordatorio diario mientras haya pendientes; reserva D1 por día Argentina. Se conserva infraestructura y registros ALTA-01, cron, credencial y destinatario. No cambia Login, reglas, datos ni ciclo lectivo.
- Script actualizar ejecuta pruebas y verifica conteo real antes de desplegar, sin correo inmediato. Actualización remota y primera revisión consolidada pendientes de comprobación. Mantener solicitud personal de prueba pendiente hasta verificar aviso.
- Validación local: 20/20 pruebas Node.js 22.16 aprobadas (16 lógica, OAuth con RSA ficticia, HTTP y correo simulados; 4 SQLite real y controles Worker). Los cinco blobs de núcleo, Worker, esquema y suites coinciden por SHA Git con los archivos probados. Aún no se ejecutó la consulta real nueva ni el despliegue ALTA-02.
- Puesta en producción ALTA-02 (10/12/2026): terminal institucional confirma 20/20 pruebas, consulta COUNT real con 1 solicitud PENDIENTE y despliegue del mismo Worker en modo produccion, cron único 0 11 * * *, versión `94831722-1564-46de-b10f-5c25fe2d482e`. Se mantienen D1, secreto y Email Service. Rama funcional integrada y eliminada; laptop limpia en bcac293. Pendiente comprobar correo consolidado de la primera revisión prevista el 11/12/2026 a las 08:00 Argentina y retirar luego la solicitud personal de prueba. No se activa 2027.

## 2026-12-11 — Validación operativa ALTA-02 y ajuste de texto en Soporte

- El responsable confirma recepción del primer correo de notificación automática de la solicitud personal de prueba, tras la ejecución diaria del trigger ALTA-02. Circuito consolidado validado en producción; falta confirmar retiro de la solicitud de prueba. No se modificó el Worker.
- Se revisó el commit local `1df7216`: simplifica el aviso de limpieza de ciclo anterior en `admin/index.html` a «No afecta usuarios ni registros académicos». El resto del diff corresponde a formato HTML; no se identificaron cambios funcionales en la revisión. No se ejecutó la limpieza ni se activó 2027.

## 2026-12-11 — Soporte · Acciones compactas en usuarios

- Solo las filas de usuarios con tres acciones muestran iconos sin texto en una fila: Editar, Activar/Desactivar y Dar de baja. Se conservan colores, eventos y etiquetas accesibles (title y aria-label); filas de una/dos acciones y otras tablas sin cambios. Versiones de CSS y JS actualizadas para evitar caché antigua. Siete escenarios de renderizado y eventos comprobados con DOM simulado; pendiente revisión visual real en navegador. Sin cambios funcionales ni datos.
- El responsable comprobó visualmente las acciones triples y solicitó extender los iconos a las filas de dos acciones, alineando ambos grupos en 134 px de ancho total (separación de 7 px, tres de 40 px o dos de 63,5 px; altura común 36 px). Se mantiene la fila de una acción y las otras tablas. Siete escenarios con DOM simulado aprobados; revisión visual del nuevo ajuste pendiente. No se modifican las acciones funcionales.

## 2026-12-14 — Portales · Acerca de en pie institucional

- Se integra «| Acerca de...» junto a la leyenda izquierda del pie de Soporte, Gestión, Docentes, Alumnos y Docentes de Apoyo, conservando el nodo de año dinámico cuando existe, el texto derecho, los colores y el modal original. El sitio público, páginas públicas y Login mantienen ubicación y texto previos; solo los cinco portales actualizan la versión del script compartido. Seis escenarios DOM simulado aprobados, incluyendo igualdad de estructura fuera de portales, apertura/cierre e inicialización sin duplicados. Pendiente comprobación visual en navegador. No cambia datos, permisos ni ciclo lectivo.
- Validación visual de Soporte: enlace alineado correctamente; se detectó que white-space:nowrap del contenedor se heredaba en el diálogo. Se limita al botón de apertura y se restablecen salto de línea, tamaño de texto 1rem y ancho adaptable exclusivamente en el diálogo de los portales. Prueba Chromium sobre fixture del pie y diálogo con estilos relevantes: 1440×900, 375×667 y 320×480, claro/oscuro (6 casos), sin desplazamiento horizontal y apertura/cierre correctos. Se actualiza versión a v6 en los cinco portales. Sitio público y Login sin cambios; pendiente confirmación visual en producción.

## 2026-12-14 — Identidad visual temporal de Navidad

- Se incorpora `vista-2027/assets/img/logo-navidad.webp`, archivo WebP original aportado por el responsable (864 × 1161, transparencia, 69.946 bytes; SHA Git `9f04af005ac8454f2672fea196914cbb9296ddc0`). Se actualizan 35 referencias de las 13 páginas HTML: sitio público, Login, cinco portales, encabezados, pies, marcas y favicon donde corresponda. No se retocó la imagen. Se conservan ambos logos originales y las referencias utilizadas por generadores PDF institucionales. No cambia lógica, datos, estilos, permisos ni ciclo lectivo. Para retirar la decoración, revertir exclusivamente las referencias navideñas a sus rutas originales. Pendiente verificación visual del sitio desplegado.

## 2026-12-14 — Inicio público · Iconos de contacto y transporte

- Se reemplazan siete símbolos tipográficos por SVG en línea: teléfono, sobres de Dirección/Vicedirección, reloj, terminal, colectivo urbano y señal de parada. Se conservan textos, enlaces, tarjetas y diseño adaptable. Contraste de contacto oscuro corregido a #a7d2ff mediante selector específico; contraste calculado de iconos sobre fondos definidos superior a 4,5:1 en ambos temas. Verificado que el resto del HTML es idéntico y se actualiza la versión CSS a v31. Sin librerías nuevas ni cambios funcionales. Pendiente revisión visual del sitio publicado.
- Ajuste posterior a la revisión visual: las cuatro columnas de contacto reservan el ancho intrínseco de sus textos en escritorio; pasan a dos columnas hasta 1180 px y una hasta 700 px. Los correos conservan tamaño y enlaces e incorporan un punto de salto opcional antes de @ para pantallas muy angostas. Prueba Chromium sobre reproducción del bloque de contacto con CSS relevante: 12 anchos entre 320 y 1920 px, sin desbordes del contenedor; correos completos en una línea en los anchos de escritorio probados. Versión CSS v32. Pendiente comprobación visual en producción.

## 2026-12-16 — CONT-03 · Filtro Sin etiquetas

- Se agrega la opción «Sin etiquetas» después de «Todas» en Contactos Institucionales de Soporte y Gestión (módulo compartido). Selecciona contactos cuyo listado normalizado de etiquetas está vacío, incluidos campos ausentes o con valores en blanco. Compatible con búsqueda y estado; conserva selección al recargar o editar, incluso cuando no quedan coincidencias. Se distinguen los valores internos de las etiquetas reales y del filtro especial. Se mantiene la exclusión de alumnos existente. Sin cambios en datos, permisos, sincronización Google Contacts ni generación PDF. 12 comprobaciones de las funciones modificadas con DOM simulado aprobadas; pendiente comprobación visual en producción. Versionado de caché actualizado.

## 2026-12-16 — CONT-04 · Etiquetas automáticas de reemplazantes docentes

- «Docentes» se calcula al consultar contactos, agenda o sincronización: cuenta activa, reemplazo académico ACTIVO (Aula/Taller/EF), ciclo institucional vigente y fecha argentina inclusiva desde/hasta. La etiqueta desaparece cuando deja de haber reemplazos vigentes; no se agrega por reemplazos futuros, de preceptoría, finalizados o de otro ciclo. Se conservan todas las etiquetas manuales, incluso Docentes; no se escriben etiquetas automáticas en usuarios. El modal edita exclusivamente etiquetas manuales. Consulta al servidor, sin cambios de reglas, asignaciones, horarios, asistencia ni calificaciones. 12 comprobaciones de lógica y adaptador simuladas aprobadas.
- Se prepara actualización del Apps Script central de Google Contacts sobre la versión entregada por el responsable: mismo cálculo en fuente maestra para trigger nocturno, destinos y sincronización manual autenticada. El despliegue de Apps Script y prueba operativa están pendientes; no dar por validada la sincronización hasta confirmarlos. El sitio refleja etiquetas efectivas al consultar los contactos; Google Contacts al siguiente proceso de sincronización de cada cuenta.
- Validación real de lectura desde Apps Script (16/12/2026, 08:36): 88 contactos activos, 7 etiquetas por agregar, 0 por quitar, 0 contactos por eliminar y 0 errores; sin escrituras. El responsable confirmó la publicación de la nueva versión en la implementación existente. Se autoriza integrar CONT-04 en main. Pendiente comprobar el filtro en el Portal publicado y la sincronización efectiva de las cuentas institucionales; la vista previa no acredita siete reemplazantes ni escrituras efectivas.

## 2026-12-16 — PRECEPTORIA · Continuidad de reemplazos vencidos

- Se corrigió la validación compartida de Soporte y Gestión: un reemplazo de Preceptoría con estado interno ACTIVO y fecha de finalización anterior al día argentino actual permite registrar una continuación sin superposición. Se bloquean reemplazos vigentes (incluido el último día), futuros, superpuestos o con fechas inválidas. La consulta es desde el servidor y usa explícitamente la fecha local argentina. El lote existente crea el nuevo registro y actualiza su índice de acceso temporal de forma atómica, sin borrar ni modificar el registro histórico. Sin cambios en reglas, permisos, calificaciones, asistencia ni ciclo.
- La corrección quedó integrada mediante PR #31, «fix: permitir nuevo reemplazo de Preceptoría después del vencimiento», con merge commit `687b1912cb167f925734e8024223395373e46142`; rama de trabajo `fix/preceptoria-reemplazo-vencido`, commit de origen `c6ef3031131d2c3bcb2c1c3ea306ce3d7803f583`. Se ejecutaron 13 comprobaciones simuladas, incluidas fecha argentina y conservación del lote. Se mantiene la limitación de la validación previa al lote ante operaciones concurrentes; registrar altas de manera secuencial.
- El responsable confirmó que el portal funciona correctamente tras el ajuste; validación funcional confirmada el 16/12/2026.
- Sincronización local informada por terminal: `git switch main` y `git pull --ff-only origin main` finalizaron correctamente; `git merge-base --is-ancestor c6ef303 HEAD` también tuvo éxito. La eliminación remota de `fix/preceptoria-reemplazo-vencido` respondió que el ref remoto no existe, consistente con la rama ya integrada/eliminada. Por `set -e`, `git fetch --prune`, `git branch -a`, `git status` y `git log -1 --oneline` no llegaron a ejecutarse; no se registra aquí el estado del árbol local.
- Estado: corrección cerrada funcionalmente según confirmación del responsable. La prueba simulada 13/13 y la validación del portal se registran por separado.

## 2026-12-16 — MEJORA EN PAUSA · Nombre de reemplazante en listados

- Propuesta: mostrar, en la misma fila y debajo del nombre de la persona titular, únicamente el nombre del reemplazante vigente en **Referentes Institucionales** y **Asignaciones Docentes**. Ejemplo planteado: APPENDINO Noelia / BALARI Marianela.
- Decisión del responsable: dejar la mejora en pausa; por el momento no hace falta.
- Estado: no se modificó el portal, la interfaz ni los datos. Retomar solo cuando el responsable lo solicite.


## 2026-12-16 — DOCUMENTACIÓN · Manual de Usuario del Portal Institucional, edición 3.0

- Auditoría del manual vinculado desde Login contra la interfaz, autenticación y reglas del repositorio en `main` (base `6835440b32053a5f348685a00d55ca34b6f8f924`). La edición publicada era 2.1 (noviembre de 2026), de 18 páginas.
- Hallazgos corregidos: faltaba el rol exclusivo `DOCENTE_APOYO` y su portal; los cuatro perfiles de Gestión estaban agrupados sin distinguir facultades; varias secciones de Docentes, Alumnos, Gestión y Soporte no estaban explicadas; Reemplazos Docentes conservaba una nota de implementación ya superada por el estado funcional confirmado el 16/12.
- Se prepara la edición 3.0 con tabla de roles de acceso, descripción de cada sección de los portales público, Alumnos, Docentes, Docentes de Apoyo, Gestión y Soporte, y matriz explícita de facultades por rol de Gestión. Se documentan las restricciones de asignación, reemplazo temporal, publicación de mesas y consulta limitada de estudiantes e informes. Se conserva como pendiente la verificación real de revocación de permisos de Google Drive en Docentes de Apoyo; no se afirma que esa prueba haya ocurrido.
- Archivos de la actualización: reemplazo del PDF enlazado en `assets/pdfs/Manual_Usuario_Completo_Portal_EETP495_2027.pdf`; fuente editable en `docs/MANUAL_USUARIO_PORTAL_2027.md`; parámetro de versión en el enlace de `login.html` para evitar caché del PDF anterior.
- Verificación documental: PDF final de 7 páginas; extracción de texto y revisión visual del render de todas las páginas, con inspección ampliada de las tablas. Sin cortes ni superposiciones observados. No se modifican código funcional, datos, roles, reglas ni permisos; no se ejecutan pruebas de la aplicación por ser un cambio documental.
- La actualización queda registrada en el Pull Request #34: https://github.com/eetp495rafaela/website-eetp495/pull/34. La bitácora y el historial del PR permiten seguir sus cambios y estado de integración.


## 2026-12-16 — PUBLICACIÓN · Verificación del Manual de Usuario 3.0

- PR #34 integrado mediante squash en `main`, commit `a51905a535bc21bbec07953376e7ffe4d166cd28`.
- Verificación posterior en el sitio publicado: Login muestra el enlace versionado `assets/pdfs/Manual_Usuario_Completo_Portal_EETP495_2027.pdf?v=20261216`; al abrirlo, el navegador carga el «Manual de Usuario del Portal Institucional» y muestra 7 páginas. Publicación confirmada desde el acceso real del Login.
- El repositorio conserva la fuente editable y la bitácora junto al PDF publicado. Pendiente para la laptop: sincronizar `main` con `git pull --ff-only origin main` en `~/EETP495_2027/Website`.
- Esta confirmación de publicación y sincronización pendiente queda incorporada en el PR #35: https://github.com/eetp495rafaela/website-eetp495/pull/35.

## 2026-12-16 — CONT-04 · Etiqueta efectiva para reemplazos de Preceptoría

- El portal ya calculaba etiquetas efectivas a partir de reemplazos vigentes y las mostraba en la tabla, búsqueda y filtro; el cálculo excluía por error el tipo `PRECEPTORIA`.
- Se agregó `PRECEPTORIA` a los tipos que habilitan la etiqueta «Docentes». La etiqueta sigue siendo temporal, calculada desde reemplazos activos del ciclo y sus fechas; no modifica el rol del usuario ni se guarda como etiqueta manual en Firestore.
- Se renovó el parámetro de caché del módulo compartido en `admin/index.html` y `gestion/index.html`.
- Cambio integrado en PR #36 mediante squash, commit `ba33c8c0a216af1f37fe1362354c1ac4ec8f1b50`.
- El responsable confirmó que «Docentes» ya se ve en la tabla de Contactos Institucionales en producción.
- La sincronización del clon local no se da por confirmada: se proporcionaron comandos para actualizarlo y no se recibió salida de terminal.
- Esta entrada registra el cambio del portal. La implementación de Apps Script para Google Contacts es independiente del repositorio y su estado de despliegue no se confirmó en esta conversación.


## 2026-12-16 — Colores de acciones en la tabla de usuarios

- En el listado de usuarios del Portal Soporte, «Editar» queda en azul, «Desactivar» en naranja y «Dar de baja» en rojo.
- Se asignó una clase específica a «Dar de baja» y se limitaron los estilos al listado de usuarios para no alterar otras tablas ni acciones.
- La acción «Activar» conserva su color verde. No se modificaron eventos ni comportamiento funcional.
- Se actualizaron las versiones de caché de `admin.js` y `soporte-2027.css` en `admin/index.html`.
- Cambio integrado mediante PR #38; queda pendiente sincronizar el clon local.
- Tras comprobar la captura de producción, se reforzaron las reglas de color con prioridad explícita y se renovaron las versiones de caché CSS/JS para asegurar que `Desactivar` se vea naranja y `Dar de baja` rojo.


## 2026-12-16 — Valores exactos de colores en acciones de Usuarios

- A pedido del responsable, se fijaron los fondos exactos de la tabla: Editar `#0000FF`, Desactivar `#FFA832`, Dar de baja `#FF0000` y Activar `#00FF00`.
- La regla de Activar ahora cubre el estado que queda visible después de hacer clic en Desactivar. El manejador existente alterna ACTIVO/INACTIVO y vuelve a cargar la lista; no se modificó su comportamiento.
- Los colores se mantienen al pasar el cursor y enfocar con teclado. Se usa ícono negro sobre naranja/verde y blanco sobre azul/rojo para mejorar la lectura.
- Se renovaron las referencias de caché de `admin.js` y `soporte-2027.css` para el Portal Soporte.


## 2026-12-18 — DOCUMENTACIÓN ACADÉMICA · Alineación y consulta de programas de examen

- Se igualó el ancho de los botones «Cargar documentación» y «Actualizar listado» y se mantiene cada texto en una sola línea. En el formulario, «Cancelar» y «Publicar documento» quedan a la altura del selector PDF; en pantallas angostas se apilan de forma legible. Se renovó la versión de caché del CSS de Soporte.
- Revisión del Apps Script entregado: los Programas de Examen no se filtran por ciclo lectivo. La lista disponible para el estudiante y la autorización de descarga usan esa misma regla, de modo que un programa de 2026 puede aparecer y descargarse aunque el estudiante curse en el ciclo 2028. Se conserva la correspondencia del programa con el año/curso del estudiante; Planes Anuales y Material de Estudio mantienen el filtro por ciclo. No se requiere modificar el backend para este criterio.
- La revisión confirma el comportamiento del código compartido en esta conversación; la publicación del Apps Script depende de que la implementación desplegada en Google Apps Script tenga esta misma versión.


## 2026-12-18 — DOCUMENTACIÓN ACADÉMICA · Ajuste fino de alineación

- La captura posterior al primer despliegue mostró que «Cancelar» y «Publicar documento» quedaban unos píxeles por encima del selector de archivo. Se bajó 6 px la fila de acciones para alinear visualmente sus botones con el control PDF; en móvil se conserva el apilado sin ese desplazamiento. Se actualizó nuevamente la referencia de caché CSS.


## 2026-12-18 — PORTAL ALUMNO · Filtros de documentación en una fila

- La barra de consulta ahora distribuye en cuatro columnas iguales el botón «Ver mi documentación» y los selectores Curso, Tipo de documentación y Espacio curricular. Los cuatro controles comparten altura y ancho; en pantallas de hasta 760 px se apilan.
- El selector Espacio curricular se reconstruye al elegir un curso y ofrece sólo los espacios presentes en documentos de ese curso. Cambiar el curso limpia el espacio seleccionado.
- Se mantiene el filtro de curso y el acceso de cada estudiante a programas de examen de cualquier curso y ciclo lectivo. El material de estudio continúa asociado a los cursos asignados.
- Se renovó la referencia de caché de `portal-alumno.css`.


## 2026-12-18 — PORTAL ALUMNO · Corrección de grilla de filtros

- La captura posterior a la publicación mostró que el botón y los filtros seguían agrupados en contenedores anidados. Se aplanó el marcado: botón y tres desplegables quedan como elementos directos de la grilla de cuatro columnas, evitando depender de `display: contents`.
- Se volvió a renovar la referencia de caché de `portal-alumno.css`; se mantiene el apilado responsive y la dependencia entre Curso y Espacio curricular.

## 2026-12-18 — Filtros de Documentación Académica del Portal Alumno en una fila

- **Motivo:** la captura seguía mostrando tres controles en la primera fila y el filtro de espacio en una segunda. La causa era una regla posterior en `controles-unificados-2027.css` que imponía tres columnas con `!important`, anulando la grilla de cuatro columnas de `portal-alumno.css`.
- Se corrigió la regla efectiva para distribuir el botón «Ver mi documentación» y los filtros Curso, Tipo y Espacio curricular en cuatro columnas iguales en escritorio. Se agregó el filtro Curso a la regla que iguala el ancho de los controles.
- Se conserva el apilado de una columna en pantallas angostas definido por el mismo CSS.
- Se actualizó a `v=19` la versión de caché de la hoja efectiva en `alumnos/index.html`.
- **Validación:** inspección del orden de hojas y cascada CSS; la regla que causaba las tres columnas estaba después de la grilla anterior y usaba `!important`. Tras integrar, verificar el despliegue de Pages y la versión servida.

## 2026-12-18 — Matrícula de estudiantes por ciclo lectivo

- **Motivo:** al preparar promociones, estudiantes ya asignados al curso del ciclo siguiente se mezclaban con quienes todavía pertenecen al ciclo vigente, porque los perfiles de `usuarios` guardaban curso y división pero no ciclo lectivo.
- Se agregó el filtro **Ciclo lectivo** y la columna correspondiente al listado de estudiantes de Soporte. Los perfiles anteriores sin campo `cicloLectivo` se muestran como parte del ciclo institucional vigente para mantener la compatibilidad inicial.
- Las cargas de estudiantes para el cambio de ciclo ahora toman sólo estudiantes del ciclo vigente; los perfiles etiquetados para el siguiente ciclo quedan excluidos. Al confirmar promoción, repitencia o Cursada Completa, el perfil queda etiquetado para el ciclo siguiente.
- Las cargas manuales/importadas de estudiantes asignan el ciclo vigente. Los traslados de curso dentro del mismo año conservan su ciclo o completan el campo con el vigente si faltaba.
- No se crea un historial de matrícula por estudiante: `cicloLectivo` representa el ciclo de su asignación actual. Los registros anteriores al cambio que ya se hubieran movido anticipadamente sin ese campo no pueden distinguirse de los del ciclo vigente sin una revisión manual.
- Se renovaron las versiones de caché de los recursos de Soporte afectados.
- **Validación realizada:** revisión de los campos actuales, reglas de escritura de Soporte y rutas de asignación/promoción. El despliegue web se confirmará al finalizar Pages.

## 2026-12-18 — Clasificación manual de matrículas heredadas

- Se agregó el selector **Ciclo lectivo de la asignación** al formulario de edición/asignación de curso de Soporte.
- Permite corregir perfiles trasladados antes de que el sistema registrara el ciclo, eligiendo el ciclo vigente o el siguiente sin cambiar curso, división ni grupo.
- El ciclo seleccionado se guarda tanto en estudiantes existentes como en nuevas asignaciones; se actualizó la versión de caché del módulo de Administración.
- **Validación:** revisión de los flujos de edición, traslado y guardado. El despliegue se confirma tras integrar.

## 2026-12-18 — Responsive de filtros de Estudiantes en Soporte

- Se corrigió la grilla de filtros de Estudiantes: en tablet pasa a dos columnas y en celular a una columna, incluyendo la búsqueda.
- Se limitaron anchos mínimos de campos y selectores para evitar que el curso, ciclo lectivo o estado se salgan de la pantalla.
- La tabla conserva sus columnas y se desplaza horizontalmente dentro de su propio contenedor, sin ensanchar la página.
- Se actualizó la versión de caché de `portal-admin.css`.
- **Validación:** revisión de cascada CSS y breakpoints; publicación pendiente de Pages.

## 2026-12-18 — Modal de asignación de curso en celular

- Se aisló el modal breve de asignación del diseño de pantalla completa utilizado por formularios de edición más extensos.
- En teléfonos, el formulario conserva altura según su contenido, puede desplazarse si no entra en pantalla y muestra **Cancelar** y **Guardar asignación** en una fila, sin una franja fija blanca ni un espacio vacío expansivo.
- Se actualizó la versión de caché de `portal-admin.css`.
- **Validación:** inspección de las reglas móviles y precedencia de los overrides; publicación pendiente de Pages.

## 2026-12-18 — Contraste del modal de asignación en temas claro y oscuro

- Se corrigió el encabezado móvil del modal de asignación: en modo claro conserva fondo claro con texto oscuro; en modo oscuro adopta el fondo oscuro del modal con texto claro y bordes visibles.
- Se mantuvieron colores de alto contraste para el botón de cierre y los textos secundarios en ambos temas.
- Se renovó la versión de caché de `tema-portales-2027.css` en Soporte.
- **Validación:** revisión de los selectores de tema y contraste definidos para el modal; publicación pendiente de Pages.


## 2026-12-19 — Consulta de programas de examen por curso y ciclo lectivo

- Se habilitó la consulta de **Programas de Examen** de cualquier curso y ciclo lectivo para estudiantes regulares y con **Cursada Completa**, manteniendo las restricciones existentes para Planes Anuales y Material de Estudio.
- El backend incluye el ciclo lectivo en los documentos disponibles y autoriza la descarga de los programas que se muestran.
- En las tablas de Soporte, Gestión y Docentes se quitó la columna Curso porque ya existe el filtro; se agregó el ciclo lectivo como dato visible para Plan Anual y Programa de Examen. Para Material de Estudio se conserva Título / Tema.
- En Alumnos se conserva la columna contextual existente y el filtro por curso; los programas muestran su ciclo lectivo, y el Material de Estudio conserva su título o tema.
- Los encabezados cambian según el tipo seleccionado. Se ajustaron los anchos de tabla y los estilos de Gestión para mantener la lectura en pantallas pequeñas y en modo claro y oscuro.
- **Estado:** Apps Script actualizado por el usuario. Portal integrado en `main` mediante el PR #56 (commit `dbb8362c`); el usuario confirmó que la sección se ve correctamente en producción.

## 2026-12-19 — Decisión sobre listas de estudiantes y compañeros

- Se revisó el comportamiento de **Listas de Estudiantes** en Docentes y **Mis compañeros** en Alumnos después de una promoción de curso.
- La prueba confirmó que al reasignar a un estudiante de 3° C a 4° C, el Portal Alumno muestra compañeros del nuevo curso y docentes correspondientes al ciclo institucional vigente.
- **Decisión:** conservar el comportamiento actual sin agregar un filtro de ciclo lectivo. Se completarán los movimientos de promoción y repitencia al activar el ciclo 2027; las cuentas de estudiantes que dejen la institución se darán de baja. Revisar el resultado durante la puesta en marcha de 2027 si hiciera falta.
- **Estado:** sin cambios funcionales; queda registrada la decisión para seguimiento.

## 2026-12-19 — Baja global masiva de estudiantes (Soporte)

- Se incorpora selección por casillas, selección de todos los candidatos y contador a **Administrar usuarios inactivos**. Se conserva la baja global individual de todos los roles.
- La baja masiva se limita a perfiles con rol exclusivo ALUMNO, estado INACTIVO y vínculo BAJA o EGRESADO. El backend exige sesión de SOPORTE activa, excluye cuentas protegidas y la propia cuenta y comprueba los informes pedagógicos y PDF de S.I.M.E.
- Cada estudiante se prevalida por separado. Se muestra el detalle y los bloqueados no se incluyen en la confirmación definitiva. El backend valida la frase con la cantidad exacta, la selección y el solicitante; las autorizaciones temporales son de un solo uso y se comprueban y consumen bajo el ScriptLock de la baja individual. Se revalida la identidad del perfil y de Authentication y las condiciones de conservación antes de modificar datos.
- Ejecución secuencial con progreso por estudiante; se detiene ante el primer error o respuesta no confirmada, sin reintentos automáticos. Se distinguen eliminados, bloqueados, operación sin confirmar y pendientes no intentados. No se alteran las reglas vigentes de baja individual ni la conservación de informes pedagógicos.
- Backend complementario de Apps Script: versión `2026-12-19-PRODUCCION-8-BAJA-MASIVA-ALUMNOS` (entregado por separado, no se publica su código en el sitio). Si el backend anterior sigue desplegado, el portal bloquea la baja masiva sin afectar a la individual.
- Validación local con datos ficticios: 8 pruebas del backend y 5 del frontend satisfactorias, incluida una selección de 17 estudiantes, cuenta protegida, multirrol, cancelación, cambio de identidad, informe inaccesible, autorización vencida, repetición y fallo parcial. Revisados los estilos responsive y las variables de modo claro/oscuro; queda pendiente verificar visualmente en navegador real, dado que Chromium no está disponible en el entorno de pruebas. No se realizaron operaciones sobre datos reales.
- **Estado:** Apps Script actualizado por el responsable; se comprobó mediante GET que la URL existente responde con `ok: true` y la versión Producción 8. PR #59 integrado en `main` (commit `5a2aa489`) y GitHub Pages publicado correctamente; se verificaron HTML, JavaScript y CSS en producción. El responsable confirmó que todo funciona correctamente en Soporte. No se afirma la ejecución de bajas reales ni una comprobación visual independiente por el asistente. Mejora cerrada. No se modifica la decisión sobre listas de estudiantes y compañeros ni se activa el ciclo 2027.

## 2026-12-20 — Reversión individual de promoción y repitencia (Soporte)

- Se agrega **Movimientos realizados** en Estudiantes → Cambio de ciclo lectivo, con búsqueda por estudiante y filtro de destino; únicamente consulta matrículas ACTIVO/CURSANDO del ciclo inmediatamente siguiente. La reversión individual tiene confirmación con origen, destino, grupo y ciclo y vuelve a dejar al estudiante disponible para preparar otro movimiento.
- Las nuevas promociones y repitencias registran origen, destino, grupo, ciclo, tipo, responsable y fecha de servidor; la reversión conserva el registro de la operación y registra su propio responsable y fecha. No altera calificaciones, asistencias, informes pedagógicos ni otros campos de usuario.
- En matrículas del ciclo siguiente anteriores a esta mejora no existe evidencia del origen; Soporte debe identificar y confirmar expresamente el curso y grupo originales. Se admite el mismo año o el inmediato anterior, con curso activo, sin inferir una promoción ni considerar la asignación inicial como un movimiento. No se revierte la Cursada Completa, ni un egreso, baja o movimiento después de activar el siguiente ciclo.
- Aplicación y reversión mediante transacciones Firestore que vuelven a leer ciclo institucional, matrícula, cursos y auditoría; se evita confirmar una pantalla obsoleta y se rechazan cambios concurrentes. La aplicación continúa siendo por curso; límite conservador de 225 estudiantes por transacción (dos documentos por movimiento).
- La auditoría se guarda en la colección privada `movimientos_ciclo_estudiantes`, identificada por huella SHA-256 del identificador del estudiante y ciclo de origen, sin nombre ni correo del estudiante en el contenido. Solo Soporte activo puede leerla/escribirla; la regla impide borrar registros o escribir movimientos de un ciclo ya cerrado. No se añade el historial a `usuarios` porque Mis compañeros puede consultar esos perfiles. El registro se conserva como auditoría institucional, separado de la baja global. No es anonimización absoluta.
- No se modifica la decisión del 19/12 sobre Listas de Estudiantes y Mis compañeros, no se activa 2027 y no se cambia Apps Script.
- **Validación:** pruebas automatizadas con perfiles ficticios y simulación de Firestore; revisión estática de estilos responsive y modos claro/oscuro. No se hicieron escrituras sobre estudiantes reales ni pruebas contra Firestore de producción. Se requiere publicar primero la nueva regla de Firestore de esta rama y después integrar el portal a `main`. Validación visual e integración real pendientes de confirmación del responsable.

- **Publicación de reglas:** el responsable confirmó el 20/12/2026 que realizó el respaldo de las reglas vigentes y publicó las reglas actualizadas de Firestore. Queda habilitada la integración del PR #61 y el despliegue del portal; la confirmación funcional en producción sigue pendiente. No se requiere modificar Apps Script.

- **Cierre de la jornada (20/12/2026):** PR #61 integrado en `main` (commit `69bba6b72cc3f1237f59eba6899a04bdbaf0a9bb`). GitHub Pages completó correctamente la compilación y despliegue (ejecución 50633615169); comprobados por HTTP el HTML de Soporte, CSS y los tres módulos JavaScript de la reversión. Se aprobaron 11 pruebas automatizadas con datos ficticios. El responsable expresó conformidad con el resultado; no consta una prueba autenticada detallada de reversión ni la salida de terminal de sincronización de su laptop. Desarrollo y publicación cerrados; comprobación operativa y visual a criterio del responsable. No se tocaron datos reales.

## 2026-12-20 — PENDIENTE DE DIRECCIÓN · Reversión de Cursada Completa y Egreso

- Propuesta revisada y valorada favorablemente por el responsable, quien consultará con Dirección antes de decidir su implementación. **En pausa, sin autorización de desarrollo ni cambios funcionales.** Retomar únicamente si el responsable lo solicita tras esa consulta.
- **CURSADA_COMPLETA → CURSANDO:** retorno a la matrícula de sexto año (curso, división y grupo originales) y ciclo de origen si sigue vigente; vuelve a quedar disponible para un movimiento. Después de activar el ciclo siguiente, no retroceder automáticamente en el tiempo: requerir revisión institucional especial de matrícula.
- **EGRESADO → CURSADA_COMPLETA:** restaurar la condición ACTIVO y la asignación anterior, anular la fecha de egreso vigente sin borrar su evidencia de auditoría, y restablecer acceso solo si la cuenta existe y cumple condiciones de acceso. Permitir la reversión del egreso aun después de activar otro ciclo, previa verificación de identidad, situación institucional y ausencia de baja global. No volver directamente de EGRESADO a CURSANDO: primero revertir el egreso y después, si corresponde, Cursada Completa.
- El código actual de Cursada Completa conserva curso y grupo y asigna el ciclo siguiente; el egreso marca INACTIVO, registra fecha de egreso y deja nulos curso, año, división, nombre y grupo. Por eso, para egresos anteriores sin origen documentado se deberá exigir selección y confirmación manual de los datos reales, sin inferirlos. En nuevos movimientos guardar instantánea de origen y destino y auditoría privada de aplicación/reversión con actor y fecha de servidor.
- Propuesta de interfaz: ampliar **Soporte → Estudiantes → Cambio de ciclo lectivo → Movimientos realizados**; reversión individual, confirmación explícita, motivo/registro y revalidación de estado, curso, ciclo y sesión. Mantener calificaciones, asistencias, informes, documentos y permisos vigentes. No permitir revertir una Baja Global definitiva ni recrear automáticamente una cuenta eliminada.
- Antes de implementar: verificar el alcance de los estados heredados, identidad de Authentication y coordinación con el backend de Baja Global (evitar una reversión concurrente con una eliminación); diseñar auditoría para egresos de ciclos anteriores sin reabrir ni alterar registros de ciclos cerrados. Revisar reglas Firestore y Apps Script solo si resultara necesario, con pruebas ficticias, responsive, ambos temas y publicación coordinada. Alcance sujeto a aprobación de Dirección.
- **Estado actual:** no implementado. La reversión vigente del PR #61 continúa limitada a promoción y repitencia antes de activar el siguiente ciclo.

## 2026-12-20 — Seguimiento de pendientes al cierre

- **Consulta a Dirección:** reversión Cursada Completa/Egresado (propuesta anterior); migración parcial de Apps Script a Firebase, si vuelve a plantearse. No implementar sin decisión expresa.
- **Puesta en marcha 2027:** conservar la decisión del 19/12 sobre Listas de Estudiantes y Mis compañeros; verificar su comportamiento con la matrícula efectiva tras la activación. No activar, repetir migración ni limpiar asistencias históricas por anticipado. Comprobar respaldos y restauración, asignaciones/horarios, matrícula, períodos, Documentación Académica, S.I.M.E. y consultas históricas (procedimiento de continuidad previamente registrado).
- **Pruebas operativas diferidas:** REC-09/Recuperatorios de Taller, EST-01/EST-02 (movilidad y Si.R.A.), permisos/revocación Drive de Docentes de Apoyo, roles/reemplazos temporales y demás comprobaciones históricas sin constancia de cierre. Verificar períodos reales y fechas administrativas cuando corresponda; no generar datos ficticios en producción.
- **Seguimiento técnico:** AUD-01 (auditoría institucional de seguridad y servicios; cuotas y permisos), RESP-01 (primeras ejecuciones y cobertura de restauración de respaldos) y ALTA-02 (correo diario consolidado y primera revisión real), en cuanto no cuenten con confirmación posterior. Mantener la revisión de S.I.M.E. pendiente en los términos de sus entradas históricas. No se declaran fallos confirmados por la mera existencia de un pendiente.
- **Mejoras en pausa:** mostrar reemplazante vigente debajo del titular en Referentes Institucionales y Asignaciones Docentes, según decisión del 16/12; retomar solo a solicitud. Análisis de Proyectos, Galería y limpieza conservadora de archivos conforme a las entradas previas, sin ejecutar limpieza ni cambios no solicitados.
- Documentación Académica por ciclo y consulta de Programas de Examen: conservar la mejora publicada y confirmada del 19/12, sin reabrir como pendiente su implementación. Baja Global masiva: cerrada según confirmación del responsable. Revocar egreso/Cursada Completa sigue siendo una propuesta diferenciada, no modifica la Baja Global.
- El presente listado resume antecedentes para continuidad, no sustituye los detalles ni los criterios de cierre de cada entrada histórica. Priorizar según indicaciones del responsable y Dirección. No se realizaron cambios de código, reglas o datos en este cierre documental.

## 2026-12-21 — Reversión masiva de movimientos de estudiantes (Soporte)

- Se amplía **Estudiantes → Cambio de ciclo lectivo → Movimientos realizados** con casillas individuales, selección de todos los visibles, contador, filtro **Grupo actual** y botón **Revertir seleccionados**. La selección se descarta al cambiar filtros o consultar nuevamente; no se incluyen filas ocultas ni movimientos bloqueados. Se conserva la reversión individual del PR #61.
- Se admiten de 2 a 225 movimientos por operación, exclusivamente promociones/repitencias de estudiantes ACTIVO/CURSANDO del ciclo siguiente, siempre que regresen al mismo curso, grupo y ciclo de origen. Pueden coexistir destinos diferentes. Si existen orígenes registrados incompatibles, se bloquea la selección; nunca se sobrescribe el origen registrado. Si hay movimientos anteriores sin registro, se exige confirmar expresamente el origen común real (curso y grupo, incluso sin grupo) y que no sean asignaciones iniciales. El grupo actual se muestra como referencia, no como prueba del origen.
- Confirmación única con nómina seleccionada, destino actual y curso/grupo/ciclo a restaurar. Se revalidan matrícula, auditoría, cursos y ciclo en una transacción Firestore para todos los seleccionados, sin escrituras parciales. Cada reversión mantiene su auditoría privada, responsable y fecha de servidor. Se recarga el listado tras la operación y no se reintenta automáticamente ante un error.
- **Validación:** 23 pruebas automatizadas satisfactorias (11 regresiones previas, 8 casos de selección/operación masiva y 4 de interfaz con DOM simulado). Incluye 17 movimientos heredados, mezcla de registros, cancelación, filtros, orígenes distintos, cambios concurrentes y preservación de otros datos. Revisión estática de HTML, CSS responsive y selectores de tema claro/oscuro; no se pudo realizar una comprobación visual en Chromium porque falta el binario del navegador. Pendiente validación autenticada en producción por el responsable; no se realizaron escrituras sobre estudiantes reales.
- Se reutilizan las reglas de Firestore publicadas el 20/12 y la colección privada existente; no se modifican reglas ni Apps Script. No se altera la decisión sobre Listas de Estudiantes / Mis compañeros, no se activa 2027 y la reversión de Cursada Completa y Egreso permanece en pausa hasta la consulta con Dirección.

## 2026-12-21 — Listas de Estudiantes (Docentes): matrícula del ciclo correspondiente

- A pedido expreso del responsable, se modifica únicamente la decisión del 19/12 relativa a Listas de Estudiantes del Portal Docente; **Mis compañeros del Portal Alumno permanece sin cambios**.
- No se incorpora sección, configuración anual ni selector nuevo. Al consultar, se verifica el ciclo institucional vigente y la matrícula activa CURSANDO del siguiente ciclo; si existen estudiantes del siguiente ciclo en al menos un curso asignado al docente para ese mismo ciclo, todas sus listas utilizan exclusivamente las asignaciones y la matrícula de ese ciclo. Los cursos propios todavía sin matrícula siguiente aparecen vacíos. Mientras no exista matrícula siguiente en sus cursos asignados, se utiliza el ciclo vigente. No se mezclan ciclos ni se trasladan asignaciones entre ciclos. El criterio es dinámico y no está fijado a 2027.
- Las matrículas heredadas sin ciclo corresponden solo al vigente; los valores explícitos inválidos no se infieren. Se excluyen egresos, bajas y Cursada Completa, incluso si existe un valor heredado contradictorio de situación de revista. Los reemplazos de Taller/EF se limitan a su ciclo y fechas vigentes. Se mantiene el diseño, la copia de nombres y la identificación de preceptoría; la vista indica el ciclo consultado.
- **Validación:** 9 pruebas automatizadas con datos ficticios, incluidas la transición 2026→2027, 2027→2028, ausencia de matrículas o asignaciones futuras propias, filtros de estado y cambios del ciclo durante la consulta; sintaxis y marcado revisados. No se modifican CSS/estructura visual (solo se indica el ciclo), reglas, Apps Script, datos reales, Si.R.A., calificaciones ni configuración institucional de ciclo. Pendiente validación autenticada y visual por el responsable.
- **Gestión:** se mantiene la solicitud de añadir filtro y columna de ciclo y una columna de promoción/repitencia para Dirección, Secretaría, Asistente Administrativo y Preceptoría. La consulta del tipo requiere un diseño de proyección mínima autorizada sin exponer auditoría privada; los movimientos heredados no tienen origen verificable. Pendiente confirmar ese criterio y coordinar reglas; no se modifica Gestión en este cambio ni se agrega configuración a Soporte.

## 2026-12-21 — Gestión: consulta separada de matrícula por ciclo lectivo (primera etapa)

- El responsable confirma que las listas docentes ya se visualizan correctamente. Se completa el filtro en Estudiantes del portal compartido por Preceptoría, Secretaría, Asistente Administrativo y Dirección, conservando sus permisos, filtros y acciones. El selector muestra el ciclo oficial por defecto y permite consultar el siguiente y otros ciclos presentes en las matrículas sin mezclarlos. Documentos heredados sin ciclo se interpretan como del vigente; valores inválidos se distinguen. La tabla indica el ciclo y el PDF generado desde Gestión respeta el ciclo elegido; Soporte conserva su comportamiento.
- Pruebas automatizadas de transición y registros heredados satisfactorias; comprobación de sintaxis y revisión estática responsive y de estilos existentes claro/oscuro. La comprobación visual autenticada queda pendiente (el ejecutable de Chromium no está disponible). No se modifican matrículas, reglas, Apps Script, configuración del ciclo, listas docentes ni Mis compañeros.
- La columna de PROMOCIÓN/REPITENCIA se completa en una segunda etapa: requiere separar una proyección mínima de la auditoría privada y publicar reglas antes de desplegar escrituras nuevas, sin inferir movimientos que no consten en el historial.

## 2026-12-21 — Gestión: tipo de movimiento interanual (segunda etapa)

- Columna Movimiento en la misma tabla de Estudiantes. PROMOCIÓN/REPITENCIA solo cuando la matrícula activa CURSANDO del ciclo y curso coincide con un registro aplicado. SIN REGISTRO identifica movimientos sin respaldo verificable, incluso los anteriores a la auditoría; errores se indican como No disponible. No se abren nuevas secciones ni se modifica la experiencia docente.
- Colección mínima `resumen_movimientos_ciclo_estudiantes` con clave por estudiante/ciclo, tipo, ciclo/curso destino y estado; sin nombres, correos, actores, fechas, origen ni historial. Lectura para los cuatro roles de Gestión y Soporte, escritura solo Soporte; auditoría original permanece privada. Aplicación y reversión individual/masiva actualizan matrícula, auditoría y resumen en una misma transacción. La reversión sustituye el resumen por un marcador revertido. Límite de 150 estudiantes por operación para mantener margen en transacciones de tres escrituras por estudiante.
- Al consultar Movimientos realizados en Soporte, si existen registros auditados del ciclo en transición sin resumen actualizado, se ofrece sincronizarlos previa confirmación. Revalidación transaccional del ciclo, matrícula y auditoría; no altera matrículas ni historial. Los movimientos anteriores sin auditoría no se infieren. No se activa 2027.
- **Validación:** 28 pruebas automatizadas de regresión y criterios (transición, aplicación/reversión, privacidad de proyección, sincronización, consultas tardías, permisos, interfaz simulada); revisión estática de responsive, claro/oscuro y sintaxis. Pendiente prueba autenticada y visual real; Chromium no dispone de ejecutable. No se modificaron datos reales ni Apps Script. Cambios preparados en rama/PR: fusionar y desplegar únicamente después de que el responsable respalde y publique las nuevas reglas de Firestore. Mis compañeros y listas docentes quedan intactos.

- **Confirmación de publicación (21/12):** el responsable informa que respaldó y publicó las reglas y sincronizó su laptop con la primera etapa. Se autoriza integrar la segunda etapa en `main`. Para comprobar registros ya auditados, consultar Movimientos realizados desde Soporte, confirmar la actualización de resúmenes si aparece el aviso y volver a consultar Estudiantes en Gestión. La prueba autenticada continúa pendiente; no se efectuó ninguna escritura de prueba sobre matrículas reales.

## 2026-12-21 — Primera asignación: movimiento INGRESANTE

- El responsable confirma el funcionamiento de la consulta de Gestión y solicita clasificar a los ingresantes desde la asignación de curso, división, grupo de Taller y ciclo en Soporte. El formulario y la función de alta de Usuarios quedan idénticos. Se incorpora Movimiento → INGRESANTE solo para la primera asignación de un ALUMNO activo y CURSANDO a 1° año del ciclo vigente o siguiente. La selección es explícita y opcional. No se deduce REPITENCIA para estudiantes que todavía permanecen en el ciclo anterior: requiere un movimiento aplicado.
- La matrícula y su resumen mínimo INGRESANTE se guardan juntos en una transacción; se revalidan curso activo de primer año, ciclo, ficha sin asignación y ausencia de auditoría/resumen previo. Se utiliza la colección existente de lectura autorizada a Gestión; no se inventa un curso de origen ni se amplían los permisos de lectura. Las reglas permiten crear INGRESANTE únicamente a Soporte y para primer año; su marcador no puede sustituirse por una reversión. La columna Movimiento de Gestión muestra INGRESANTE en el ciclo de ingreso, también tras una corrección de división. Los ingresantes figuran en Movimientos realizados, identificados y bloqueados para reversión individual/masiva, con verificación transaccional adicional. La aplicación y sincronización de promociones/repitencias siguen intactas.
- La asignación anticipada no sincroniza calificaciones del ciclo anterior. Las correcciones de división/grupo antes de activar el ciclo mantienen el resumen, sin modificar calificaciones del vigente. Una vez vigente, se conserva el procedimiento institucional de movilidad. El año y ciclo del ingreso registrado no se modifican desde esta edición: rectificar un ingreso marcado por error en otro ciclo requiere revisión específica; no se inventa ni elimina el historial. La asignación ordinaria sin marcar INGRESANTE conserva su comportamiento.
- **Validación:** 37 pruebas automatizadas aprobadas (regresión, primera matrícula, privacidad de proyección, ciclos, errores, concurrencia, corrección anticipada, bloqueo de reversión, interfaz simulada). Alta de Usuarios HTML y JS verificada idéntica al commit de base. Sintaxis y responsive/modos claro y oscuro revisados estáticamente con estilos del modal existentes; no pudo realizarse prueba visual autenticada, ejecutable Chromium no disponible. No se escribieron matrículas reales. No se modifican Docentes, Mis compañeros, Apps Script ni la configuración de ciclo. No se activa 2027.
- Preparado en PR pendiente de que el responsable respalde y publique las reglas actualizadas de Firestore; fusionar y comprobar GitHub Pages después de la confirmación. Luego verificar con una primera asignación real de 1° año del ciclo correspondiente.

### Ampliación previa a publicación — DE OTRA ESCUELA (21/12/2026)

- El responsable indica que todavía no publicó las reglas y solicita integrar en el mismo cambio la primera matrícula de estudiantes provenientes de otra escuela de 2° a 6° año. En el desplegable Movimiento de Asignar curso, la opción habilitada depende del año seleccionado: INGRESANTE para 1°, DE OTRA ESCUELA para 2° a 6°, más Sin registrar. Cambiar el año limpia una selección incompatible. Sigue siendo explícita y solo para alumnos activos CURSANDO sin curso previamente asignado, ciclo vigente o siguiente. El alta de Usuarios conserva exactamente su HTML y función JS.
- Se reutiliza la proyección mínima y la transacción anterior; DE_OTRA_ESCUELA conserva además el año de destino para validar la etiqueta en Gestión incluso al corregir la división en el mismo año/ciclo. No se inventa origen ni se agregan datos personales. Las reglas validan la clasificación con el año del curso activo, restringen la creación a Soporte y protegen ambos marcadores frente a sustitución/reversión. En Movimientos realizados ambos ingresos se identifican por separado y quedan excluidos de reversión simple y masiva, inclusive al revalidar la transacción. Calificaciones del ciclo anterior permanecen intactas al asignar o corregir anticipadamente. Corregir un año/ciclo de ingreso equivocado requiere revisión específica; la movilidad habitual se mantiene una vez activado el ciclo. No se altera la asignación ordinaria ni las listas docentes o Mis compañeros.
- **Validación conjunta:** 44 pruebas automatizadas aprobadas, incluida la nueva etiqueta, 2° a 6°, incompatibilidades, ciclos futuros, corrección de división/grupo, bloqueo de reversiones y DOM simulado. Revisión estática de sintaxis y estilos existentes para responsive y claro/oscuro; pendiente prueba visual y autenticada real. No se escriben matrículas reales. PR #67 actualizado, sin fusionar: publicar una sola versión consolidada de reglas que contemple ambas clasificaciones y luego desplegar cambios. Apps Script y configuración de ciclo no se modifican.

- **Confirmación de publicación (21/12):** el responsable confirma que publicó las reglas consolidadas de Firestore para INGRESANTE y DE OTRA ESCUELA (blob `38afa343`). Se habilita la fusión de la PR #67 en `main` y el despliegue de GitHub Pages. La validación con una primera asignación real queda pendiente; no se realizaron escrituras de prueba sobre estudiantes reales. La sincronización de la laptop se hará después de la fusión.

### 21/12/2026 — Trayectoria de estudiantes y preparación segura del ciclo (mejora aprobada)

- Base auditada: `76e9e1038f21034b0ebd1f44da2fb5658398380a`. El responsable autoriza las mejoras de alta masiva, protección de matrículas, cambios de sección, nóminas y activación; el alta individual de Usuario queda idéntica.
- **Importar Usuarios / Importar cursos de alumnos:** se conserva la plantilla y las pantallas actuales. Se selecciona una vez el ciclo vigente o siguiente y se confirma que las primeras matrículas son incorporaciones reales. Se registra INGRESANTE en 1° y DE OTRA ESCUELA de 2° a 6°. Nueva cuenta y matrícula con resumen se crean atómicamente; si la cuenta ya existía sin matrícula se asigna por el mismo procedimiento. Es posible dar de alta usuarios sin curso para asignarlos después. Se comprueban correo/DNI repetidos (DNI cuando informado), rol, curso activo, grupo y estado. La planilla maestra no sobrescribe curso, año, ciclo, grupo, situación académica ni estado de alumnos existentes; los cambios académicos se realizan en las herramientas correspondientes. Importar cursos admite primeras matrículas y cambios dentro del mismo año y ciclo explícitamente confirmados. Las matrículas incompatibles se protegen; se informa el resultado de cada operación y los errores; repetir el archivo no reemplaza movimientos existentes. Procesamiento acotado concurrente, operaciones atómicas por estudiante, no por archivo completo.
- **CAMBIO DE SECCIÓN / CAMBIO DE GRUPO:** un estudiante que promocionó de 2° A a 3° A y pasa a 3° B conserva PROMOCION. Se registra un nuevo evento CAMBIO_SECCION (si sólo cambia grupo, CAMBIO_GRUPO) con origen, destino, actor y fecha en la colección privada `cambios_seccion_estudiantes`. La proyección mínima de Gestión conserva la clasificación de ingreso y muestra además el último cambio. Durante la preparación se actualiza el destino efectivo en la auditoría interanual, conservando el destino original; permite revertir individual o masivamente al curso/grupo de origen real. Tras activar un ciclo se conserva la auditoría interanual cerrada sin reescribirla y se mantienen los controles EST-01 del primer trimestre y el traslado seguro de Taller. No se inventan movimientos para legados sin registro.
- **Nóminas:** se filtra por ciclo en Taller y nuevas asistencias Si.R.A.; la asistencia existente y recuperatorios conservan la nómina registrada. Se impide reconstruir desde perfiles actuales la nómina del ciclo de origen cuando ya hay movimientos de salida hacia el siguiente; una alta anticipada clasificada no bloquea por sí sola. No se reescriben notas o asistencias históricas de preparación de ciclo.
- **Activación:** chequeo previo desde servidor y nueva comprobación inmediatamente antes de la transacción. Bloquea matrículas cursando del año anterior, sin curso o inconsistentes; informa conteos y exige revisar expresamente las matrículas legadas sin clasificación. Cursada Completa, Egresados, bajas/inactivos y exceptuados de Taller no se confunden con pendientes. No iniciar la activación en paralelo con operaciones de otros operadores (la consulta general de matrícula y la transacción de configuración no constituyen una única transacción de consulta en el SDK Web).
- **Reglas:** conservar la totalidad de las reglas publicadas y agregar la auditoría privada de sección, append-only, sin borrado, con escritura solo de Soporte en vigente/siguiente y proyección mínima para Gestión. No se guardan detalles ni actor en los perfiles de usuario. El historial privado de sección se conserva, como la auditoría interanual, independiente de Baja Global. Antes de fusionar/desplegar, respaldar reglas en Firebase y publicar el archivo completo de la rama. No se despliega código que dependa de reglas no publicadas.
- **Validación local:** 123 pruebas automatizadas aprobadas (regresión de ciclo, movilidad, listas, reversiones, ingresos, importaciones, cambio de sección/grupo, activación, protección de nóminas). Sintaxis JavaScript y diff comprobados; revisión estática de responsive y modos claro/oscuro, reutilizando SweetAlert y contenedor con desplazamiento horizontal de Gestión. No se realizó prueba autenticada real ni compilación en emulador de reglas (ejecutable del navegador y emulador no disponibles). Validar en consola de Firebase y probar con usuario ficticio tras publicar.
- 2027 sigue PREPARADO, NO ACTIVADO según la bitácora previa; no se modifica configuración, matrículas ni datos reales, Apps Script, Listas de Estudiantes de Docentes, Mis compañeros ni decisión pendiente de reversión de Cursada Completa/Egreso.
- **Publicación de reglas (21/12/2026):** el responsable confirma expresamente que publicó en Firebase las reglas entregadas para esta mejora. Se autoriza la fusión del PR #68 con `main` y el despliegue de GitHub Pages, previa verificación del estado de la rama. La comprobación funcional autenticada queda pendiente de prueba con cuenta ficticia. No se activa el ciclo 2027 ni se modifican datos reales.

### 22/12/2026 — Soporte: filtro de estudiantes sin curso asignado

- Solicitud del responsable tras el alta masiva confirmada de 100 ingresantes sin matrícula. En Soporte → Estudiantes → Curso se añade «Sin asignar» (independiente de las opciones de cursos activos): visualiza alumnos ACTIVO/CURSANDO aptos para una primera asignación, sin datos de curso o grupo. Excluye bajas, inactivos, egresados, Cursada Completa, matrículas existentes y perfiles con datos académicos parciales que requieren revisión.
- Al seleccionar «Sin asignar», el filtro Ciclo lectivo pasa temporalmente a Todos los ciclos y queda deshabilitado para que los pendientes no desaparezcan por la selección anterior de 2026/2027. Al elegir otro curso se restaura el ciclo previo si está disponible. La búsqueda y el estado conservan sus filtros. Al recargar la lista, se mantiene la opción elegida incluso cuando no quedan pendientes. Los perfiles sin matrícula ni ciclo informado muestran «Sin ciclo» en lugar de atribuirles el vigente; se mantiene el criterio de compatibilidad de ciclo para los demás perfiles.
- Es un cambio de consulta local, sin escrituras en Firestore, modificaciones de reglas, Apps Script, altas, asignaciones, movimientos, PDF ni otros portales. Se conserva la decisión previa sobre Listas de Estudiantes y Mis compañeros. No se activa 2027 ni se atribuye un movimiento al usuario hasta su asignación efectiva.
- Validación: 6 casos nuevos con DOM simulado y 285 pruebas locales aprobadas en total, incluida simulación de 100 pendientes, cambio de filtros, recarga, exclusiones, salida al asignar y regreso a los filtros originales. Sintaxis y diff comprobados. Se reutiliza el selector nativo, la cuadrícula responsive existente y los estilos de claro/oscuro, incluido el estado deshabilitado. Revisión visual autenticada pendiente (Chromium no operativo en el entorno); no se accedió a datos de estudiantes reales. Se actualiza la versión de admin.js en HTML para evitar caché previa.


### 22/12/2026 — PWA institucional: alcance aprobado y primera base responsive

- El responsable aprueba una única PWA para todos los roles, acceso directo al portal, logo institucional, instalación opcional, persistencia voluntaria en dispositivos personales, 12 horas de inactividad para docentes/alumnos que opten por persistencia, 15 minutos para Soporte y Gestión, sin caché persistente de datos académicos, actualizaciones que no interrumpan operaciones y conservación de las funciones actuales. Se agrega revisión responsive integral, con prioridad para los docentes que ingresan a Si.R.A. y calificaciones desde su celular sin tener que elegir reiteradamente la cuenta de Google.
- Base verificada en `main`: `f1cc41e5f4bde6be2dc828a7a7525548338f3fbf`. El ZIP histórico no se utiliza como base del cambio. La autenticación vigente sigue con Firebase `browserSessionPersistence`, `signInWithPopup`, prompt `select_account` y cierre por inactividad de 15 minutos. No se ha habilitado persistencia nueva.
- Primer bloque exclusivamente visual: capa móvil compartida `assets/css/portales/responsive-pwa-2027.css` (hasta 770 px), incorporada después de los estilos vigentes en los cinco portales (incluido Docentes de Apoyo), login y siete páginas públicas. Ajusta áreas táctiles de la barra superior y controles de ingreso, tamaño de campos de formulario para evitar zoom automático de iOS, ancho de filtros de Si.R.A./calificaciones y espacio inferior del menú cuando el navegador informa un inset. Excluye controles dentro de tablas; conserva colores, grillas existentes, scroll de tablas, botones aprobados, atributos de visibilidad y controles por rol. No se activa `viewport-fit=cover` todavía.
- Validación: 14 pruebas automatizadas estáticas aprobadas; comprobación adicional byte a byte de los 13 HTML, idénticos salvo el enlace CSS. No se modifican scripts, reglas de Firestore, configuración institucional, ciclo lectivo ni datos. No fue posible realizar pruebas visuales locales porque Chromium no dispone del binario ejecutable; quedan pendientes pruebas reales de ambos temas, 320/360/390/430/768 px y escritorio, modales, teclado, orientación y navegación autenticada. El bloque se prepara en rama de desarrollo; no fusionar ni publicar sin validar.
- Próximo bloque: manifiesto, íconos, instalación opcional y operación sin datos privados en caché; posteriormente persistencia de sesión, revalidación al retomar/abrir, actualización segura y pruebas en Android/iPhone/escritorio. El Manual de Usuario se actualizará al validar el comportamiento final.

### 22/12/2026 — PWA institucional: manifiesto, instalación y caché mínimo (bloque 02)

- Continuación de la PR #70 en la rama de desarrollo `pwa/base-responsive-2027`, base del bloque anterior `4d03f18be948f0a0fa432b5b0c01e061466d2d8a`. Un único manifiesto enlazado desde las 13 pantallas existentes; nombre corto EETP 495, idioma es-AR, identidad estable, alcance de la raíz y arranque directo en login.html, modo standalone. Rutas relativas compatibles con alojamiento en raíz o subruta. Favicon y tratamiento navideño existentes se mantienen.
- Íconos PNG institucionales 192 y 512 px, maskable 512 px y Apple Touch Icon 180 px; derivados del escudo oficial no estacional de alta resolución (`assets/img/logo.png`, blob `ef276f9d787f104f0525985d8f9f1224c3d97abb`), sobre fondo blanco y con margen seguro para recortes.
- Instalación opcional: botón en portada, login y pie del menú lateral de los cinco portales; dispara la oferta nativa cuando Chromium la proporciona e indica la instalación manual en iPhone/iPad y Safari de macOS compatible. Queda oculto en modo instalado, después de instalación confirmada o si no hay mecanismo disponible. Las restantes páginas públicas conservan la interfaz nativa del navegador. No se modifica el acceso actual ni se solicita una instalación obligatoria.
- Service Worker `sw.js` de nombre estable con registro seguro y scope relativo. Únicamente precachea `offline.html` sin credenciales; las navegaciones institucionales explícitas consultan red sin almacenar sus respuestas en Cache Storage. No intercepta operaciones de escritura, Firebase/OAuth, PDF, APIs, recursos externos ni archivos JS/CSS. Si falla la red al navegar, entrega exclusivamente pantalla estática sin información privada. La activación espera el cierre de los clientes anteriores y elimina solo caches anteriores propios del mismo scope; no fuerza recargas.
- Validación: 41 pruebas estáticas y simuladas aprobadas (14 de responsive, 27 de manifiesto, recursos, instalación, rutas, registro y caché, entre otras). Sintaxis de ambos JS verificada. Vista de los íconos revisada. No hay binario de Chromium local; falta probar instalación, responsive y autenticación en dispositivos reales. Protocolo en `docs/PWA_VALIDACION.md`. No se modificó Firebase Authentication, reglas, roles ni datos; se mantiene `browserSessionPersistence` y expiración actual de 15 minutos hasta el bloque de sesiones. El SW no resuelve por sí solo una pérdida de conexión mientras un portal ya está abierto; el control de operaciones pendientes y la revalidación se deben completar antes de publicación.
- No fusionar ni desplegar aún. Próximo bloque: sesión personal opcional docente/alumno, 12 horas de inactividad según propuesta aprobada, conservar 15 minutos para roles privilegiados, revalidación al reabrir/retomar y cierre seguro; luego actualizaciones y conexión/operaciones activas.

### 22/12/2026 — PWA institucional: sesión personal voluntaria y revalidación (bloque 03)

- Continuación de PR #70, commit base `df507c4ef719150e49dd7927f550ba7d1efcd38e`. Se agrega opción desmarcada por defecto al login: «Mantener mi sesión iniciada en este dispositivo». Advertencia de usarla solo en equipos personales protegidos.
- Se conserva el flujo Google existente (`signInWithPopup` y selección de cuenta), inicialmente con `browserSessionPersistence`. Solo después del ingreso explícito y comprobar perfil ACTIVO desde servidor, se permite `browserLocalPersistence` para cuentas de rol exclusivo DOCENTE, DOCENTE_APOYO o ALUMNO, vigentes y sin permisos administrativos; ante duda de Preceptoría temporal, conservar sesión temporal. Cualquier cuenta con Soporte, Dirección, Secretaría, Asistente Administrativo o Preceptoría (incluida temporal) mantiene 15 minutos. No se persiste la verificación de solicitudes de alumnos. Si falla el almacenamiento personal se conserva la sesión temporal cuando es posible; nunca se copia contraseña/token manualmente.
- `sesion-portal.mjs` almacena exclusivamente marca de UID, inicio de autenticación, modo y última actividad; Firebase conserva sus propias credenciales. Sesión personal 12 h de inactividad y no de duración fija; sesión normal 15 min. Se comprueba el reloj real antes de extender o retomar, sin reiniciar el plazo al recargar, cambiar de pantalla, desbloquear o reabrir. Caducidad, pérdida de marca o retroceso del reloj impiden continuar. Las sesiones anteriores sin marca deberán iniciar Google una vez tras publicar. El control de inactividad es del cliente; las reglas de Firestore siguen siendo la autorización real. No se alteran reglas ni configuración de Firebase.
- En los cinco portales, una pantalla de verificación cubre el acceso inicial, la reanudación, regreso de BFCache y desconexión. Se comprueba el perfil y permisos contra servidor (no caché), estado, vencimiento, rol y datos de matrícula. Para sesiones personales docentes se comparan ciclo, asignaciones directas y reemplazos vigentes desde servidor; para Docentes de Apoyo, vínculos activos autorizados. La firma se conserva únicamente en memoria. Se mantiene la lógica de reemplazante limitado de los ingresos convencionales. Si cambia una autorización se exige nuevo ingreso para evitar mostrar datos de una vista anterior. En caso de desconexión/error transitorio se bloquea la interacción y se reintenta sin recargar ni descartar la pantalla abierta. El cierre explícito o por vencimiento elimina las marcas y el usuario local; la credencial la elimina Firebase. No se cambia el registro de asistencia/calificaciones ni la preparación del ciclo 2027.
- Validación: 59 pruebas locales estáticas y simuladas (41 anteriores + 18 de política, login, temporizadores, cambio de rol/asignaciones, solicitud de acceso, retorno, expiración, desconexión y bloqueo) aprobadas. Sintaxis JS verificada. Prueba autenticada real pendiente: no se han escrito registros de prueba en producción. La revalidación requiere lecturas de servidor al volver al portal; controlar uso de Firestore en pruebas reales.
- Bloques restantes: actualizaciones seguras, tratamiento concreto de escrituras pendientes al desconectar durante una operación y validación visual/autenticada en dispositivos físicos (en particular OAuth en iPhone). No fusionar ni desplegar. Corregir cualquier problema en rama de desarrollo antes de publicar. Se ampliará el manual cuando el comportamiento final sea validado.

### 2026-12-22 — Validación de instalación y ajuste del ingreso móvil

- El responsable probó la rama PWA en una copia local independiente (Linux Mint/Chrome). Confirmó instalación, funcionamiento en ventana independiente, ícono institucional en la barra de tareas, opción de sesión desmarcada y retirada del botón Instalar al abrir como aplicación. Sin iniciar sesión ni afectar producción.
- En ventana angosta la portada ocupaba demasiado alto y WhatsApp cubría parcialmente el botón de Google; después de desplazar, el resto de controles se veía. Se compacta el encabezado móvil, se elimina únicamente la descripción institucional redundante del encabezado en esa resolución, se reduce el espacio del formulario y se coloca el contacto flotante en el flujo al pie para evitar superposición. La composición de escritorio y autenticación quedan intactas. Se permite el salto de línea del botón de solicitud de acceso y se conservan los mensajes no vacíos.
- Se añade prueba automatizada de la capa móvil exclusiva del login. Pendiente confirmar en la misma ventana angosta y luego en un dispositivo físico, incluidos modos claro y oscuro; no se fusiona ni publica.

### 2026-12-22 — Bloque 04: validación de sesión real y actualizaciones no intrusivas

- El responsable confirmó desde Linux Mint que el ajuste del ingreso compacto se ve sin superposiciones en la resolución probada (captura). Probó detener el servidor de localhost y recargar: aparece la página institucional Sin conexión a Internet, sin mostrar credenciales ni información académica. Reinició el servidor y realizó un ingreso con su propia cuenta institucional, de rol exclusivamente DOCENTE, eligiendo mantener la sesión. Cerró las ventanas de prueba y volvió a abrir la PWA: ingresó directamente al Portal Docente sin volver a seleccionar Google. Se registra la prueba real en Chrome; no se solicitó ni modificó ningún registro académico para esta validación.
- La revisión del service worker se incrementa en cada publicación que deba anunciarse. Continúa la estrategia de navegación por red y caché exclusiva de offline.html. Al detectar un worker actualizado en espera se informa en el flujo de la pantalla (sin superponer controles, en claro u oscuro); la persona debe terminar el trabajo, confirmar guardados y cerrar todas las ventanas del origen antes de reabrir. La comprobación se solicita también al volver al primer plano o reconectar, con un intervalo de 5 min mientras la pantalla esté visible y un mínimo de 1 min entre consultas. El primer registro no se anuncia como actualización. No se fuerza skipWaiting, clients.claim ni recarga/cierre de una pantalla abierta. La actualización se aplica al terminar el uso de los clientes anteriores, gestionada por el navegador; recursos JS/CSS revisados conservan parámetros de versión explícitos.
- El mensaje de pérdida de conexión en portales indica esperar confirmación del guardado, sin repetir ni cerrar la operación. Firestore puede mantener escrituras en memoria y completarlas al reconectar; la PWA no agrega almacenamiento persistente de datos académicos, no intercepta escrituras, no cancela peticiones ya enviadas y no puede garantizar que una operación se complete si se cierra el navegador o caduca la sesión. No se modifica el código de guardado de cada módulo ni se simulan escrituras productivas.
- Validación: 63 pruebas automatizadas superadas (60 anteriores + 3 de aviso, primera instalación, detección, cadencia y ausencia de recarga forzada); sintaxis verificada. Pendientes antes de publicar: validar cierre manual, actualización en navegador real, vista autenticada a dimensiones móviles (Si.R.A., calificaciones y herramientas habituales), Android/iPhone y roles privilegiados. Mantener PR en borrador y main intacta.

### 2026-12-22 — Validación responsive de Docentes y actualización segura

- El responsable comprobó la notificación de actualización en ventana completa y angosta, cerró y reabrió; el aviso desapareció y se conservó el ingreso automático. Se observó la pantalla de revalidación de acceso durante aproximadamente un segundo tanto en PWA como en navegador. Inicio de Docentes visualmente comprobado en Chrome, emulando 375×667 e iPhone 16 (393×852). No equivale a prueba en Safari/iOS físico.
- Pantalla inicial de Si.R.A. visualizada en emulación móvil: fecha, clase disponible y botón Cargar estudiantes se adaptan en una columna. El responsable informa que el ciclo terminó y no se puede probar registro de asistencia. No se altera el ciclo, no se reabre ninguna asistencia ni se modifica matrícula/calificación. La prueba de tablas con datos ficticios o durante un ciclo autorizado queda pendiente.
- Se traslada el contacto WhatsApp y Volver arriba de los portales, únicamente en resoluciones de hasta 770 px, al final del contenido, evitando que se superpongan al trabajar en listas, calificaciones y acciones. Se agrega meta mobile-web-app-capable conservando la variante Apple anterior; se observó la advertencia de Chrome en consola. También se observó advertencia ReCAPTCHA/App Check en localhost: revisar desde el dominio institucional, sin desactivar ni cambiar la protección. 
- 64 pruebas automatizadas superadas; validación visual del nuevo ajuste pendiente. No se toca main ni la configuración ni los datos del ciclo lectivo.

## 2026-12-23 — PWA: optimización de lecturas y nuevo ícono institucional

- El responsable aprobó reducir las consultas repetidas al alternar aplicaciones y mejorar el ícono. Validación visual anterior: Listas de estudiantes se adapta correctamente; Documentación académica muestra formulario responsive, pero el backend de documentos rechaza App Check/reCAPTCHA en localhost. Se conserva la protección y queda pendiente comprobar dicho módulo desde un origen HTTPS autorizado. No se añaden dominios ni tokens de depuración a producción.
- En los portales, solo una sesión personal ya validada (rol exclusivo DOCENTE, DOCENTE_APOYO o ALUMNO) puede reutilizar en memoria su última autorización completa durante menos de 60 segundos, desde la confirmación real del servidor. No se renueva el plazo por reutilizarla. Se exige misma identidad de Firebase, rol, sesión local vigente, fecha, cuenta elegible, pantalla visible y conexión; al ingresar/reabrir una ventana, tras el plazo, BFCache, error, reconexión o reintento se verifica contra el servidor. La ventana no se aplica a sesiones temporales ni privilegiadas. La pérdida de conexión invalida también una validación iniciada antes de la desconexión. Se agrupan eventos simultáneos de foco/visibilidad evitando consultas duplicadas; los reintentos explícitos y reconexiones son excepción.
- Se unifican las dos consultas de asignaciones activas (ACTIVA/ACTIVO) mediante `in`, acotando al mismo docente y ciclo tal como las reglas permiten. Si el entorno no admite esa consulta, se usan las dos consultas individuales anteriores sin ampliar permisos; la decisión alternativa se mantiene solo en memoria. El caso habitual de docente personal sin preceptoría temporal pasa de seis a cinco solicitudes de validación, no necesariamente cinco lecturas facturables, pues se cuentan documentos y lecturas requeridas por las reglas. No se cambia la consulta de reemplazos históricos ni el registro de último ingreso. No se tocan reglas, configuración ni datos de Firestore. Dentro del minuto el cambio remoto de permisos puede no reflejarse inmediatamente en la interfaz; las reglas de servidor siguen controlando las operaciones.
- Nuevo ícono: fondo azul institucional #0b2346, tile de esquinas redondeadas en tamaños 192/512, escudo original no navideño completo con su geometría, textos y colores preservados. Se exploró una propuesta gráfica de alto contraste, pero se priorizó no alterar el escudo oficial ni la silueta de las islas. Variante adaptativa 512 con fondo opaco y escudo dentro del círculo seguro, Apple Touch 180 opaco para el recorte del sistema. Versionado de URL de íconos sin modificar id/scope/start_url del manifiesto, ni el favicon/logo normal del sitio. El sistema operativo puede tardar en actualizar el ícono de una instalación existente.
- 71 pruebas automatizadas superadas; siete nuevas sobre ventana no deslizante, retorno breve y reconexión, sesiones temporales, asignaciones/fallback, eventos simultáneos, desconexión durante la comprobación y expiración. PNG verificados visualmente y por dimensiones/canales; no se realizaron pruebas autenticadas nuevas ni de consumo real en producción. Pendiente validar nueva versión en Chrome, cierre manual y teléfonos físicos. PR en borrador, sin fusionar ni desplegar.

### 23/12/2026 — PWA: revalidación al recuperar foco, situación de asistencia y altas de estudiantes por lote

- El responsable informa nuevas verificaciones al alternar Chrome/PWA y cerrar Captura de pantalla. Para perfiles ordinarios elegibles, ya autenticados y verificados (DOCENTE, DOCENTE_APOYO, ALUMNO, tanto personales como temporales), se amplía a 5 minutos desde la última confirmación real la reutilización en memoria al volver de segundo plano. No se desplaza el plazo por reutilizar; no se modifican los límites de inactividad de 12 h/15 min. Se diferencia la pérdida de foco sin ocultar el documento de una salida real: los diálogos breves del SO no inician una verificación solo por recuperar foco; una ausencia solo de foco de 5 min (30 s para perfiles privilegiados/no verificables), fecha cambiada, sesión inválida, fallo o desconexión requieren comprobar. Para privilegiados/limitados se conserva verificación completa ante retorno real de visibilidad, sin ventana de reutilización. Se mantiene comprobación completa al abrir/recargar, BFCache, reconectar y al reintentar. No hay sondeo nuevo de Firestore. La ventana ordinaria implica que los cambios remotos pueden tardar en reflejarse en la interfaz; las reglas de servidor siguen aplicándose en todas las operaciones. La cantidad real de lecturas facturables no se ha medido.
- Docentes → Situación de Asistencia, tanto la consulta general como el selector de detalle: filtrar la nómina ACTIVO/CURSANDO por el ciclo institucional vigente y el curso seleccionado. Los estudiantes ya matriculados para 2027 no integran la nómina de 2026; si el curso queda vacío se informa sin consultar historial innecesariamente. Se conserva la convención existente para registros legados sin ciclo (inferir vigente), se excluyen ciclos explícitos inválidos y se mantiene la consulta histórica por identidad estable. No se cambian asistencias históricas, promociones, repitencias, activación de ciclo, Listas de estudiantes ni Mis compañeros. Se revalida el ciclo al consultar y se comprueba matrícula de alumno al pedir detalle individual (una lectura de documento adicional solo en esa acción), sin añadir consultas al alternar ventanas por este módulo. Se mantiene una única consulta de curso, con filtrado de ciclo local compatible con legados y reglas actuales; puede leer perfiles de otro ciclo aunque no los muestre.
- Soporte → Estudiantes → Curso: Sin asignar: columna de casillas para altas ACTIVO/CURSANDO sin datos de curso, ciclo, grupo ni matrícula, selección total de elegibles visibles, contador, botón Asignar curso a seleccionados. La selección se limpia al filtrar o recargar para evitar altas ocultas. Reutiliza modal de asignación individual con destino común (año/división, ciclo vigente o siguiente, grupo G1/G2 u opción vacía/exceptuado de Taller y movimiento opcional explícito INGRESANTE/DE OTRA ESCUELA en el año correspondiente). Se pide confirmación del destino/cantidad antes de guardar. Las altas parciales o matrículas existentes no se admiten en el lote; se revalida la condición dentro de la transacción original, no se reemplazan movimientos ni datos de usuarios existentes. Procesamiento concurrente acotado a 3, transacción por estudiante (sin atomicidad del lote completo), resultado individual de no confirmados y una recarga de la lista al finalizar; se actualiza calificaciones como máximo una vez para el ciclo vigente, con las protecciones actuales de transición. Sin nuevas reglas, colecciones o cambios de configuración. El flujo individual y la importación se conservan.
- Validación: 82 pruebas locales estáticas y simuladas aprobadas, sintaxis JS comprobada. No se han realizado escrituras ni cambios de matrícula en Firebase; falta prueba visual y funcional del lote con altas ficticias aisladas, y reproducción de cambio de ventanas en Linux Chrome. Se versionan recursos y revisión offline v5. PR #70 en borrador: sin fusionar ni publicar en producción.

### 23/12/2026 — Aprobación de publicación PWA institucional

- El responsable confirma que la aplicación instalada en su laptop (Linux Mint/Chrome, copia aislada en localhost) funciona correctamente y autoriza expresamente publicar el conjunto completo de mejoras de la PR #70 en producción, actualizar la bitácora y sincronizar su copia principal.
- Se valida nuevamente el bloque de 82 pruebas automatizadas sobre la versión aprobada `a65e83ff67c8741938b3ad60126137093d5a3363`. La comparación de la rama con `main` confirma que `firestore.rules` y `firebase.json` permanecen idénticos; no requiere publicación de reglas ni modificación de Firebase, Apps Script o datos institucionales. No activar el ciclo 2027.
- La publicación comprende la PWA institucional opcional, ícono, sesión personal voluntaria y expiración/seguridad por rol, actualización sin recarga forzada, pantalla offline sin información académica, adaptación responsive, optimización de verificaciones, Situación de Asistencia por ciclo vigente y asignación inicial masiva en Soporte. Se conserva el acceso convencional vía navegador.
- El despliegue autorizado se realiza integrando la PR #70 en `main` (origen de GitHub Pages). La instalación de localhost es independiente del dominio HTTPS de producción; instalar desde el dominio institucional y seleccionar la cuenta institucional la primera vez. No se traslada la sesión de localhost. La primera sesión de la migración requiere volver a autenticar si no cuenta con la marca de sesión válida.
- Validación posterior en producción: instalar desde el sitio institucional, comprobar acceso y cierre de sesión, alternar ventanas, documentación académica con App Check, presentación y autenticación en Android/iPhone físicos, y observar métricas de lecturas. No se presume que la prueba local cubra todos los dispositivos o el consumo real; no se realizan escrituras de prueba sobre matrículas reales. El manual podrá incorporar los pasos de instalación después de comprobar estas plataformas.

### 23/12/2026 — Validación Android y contraste del estado en Referentes Institucionales

- El responsable confirma que la PWA instalada en su teléfono Android funciona perfectamente desde producción. Se mantiene pendiente la comprobación en iPhone físico y la medición del consumo real de Firestore.
- En Soporte → Referentes Institucionales → Gestionar asignaciones, se observa que el texto ACTIVO del modal tiene poco contraste en modo oscuro: una regla genérica de SweetAlert2 para `span` reemplaza el color semántico de la etiqueta. Se restablecen específicamente, solo dentro de ese modal y en tema oscuro, las combinaciones existentes: ACTIVO verde oscuro sobre verde claro, INACTIVO rojo oscuro sobre rojo claro. Contrastes calculados 5,82:1 y 6,15:1 respectivamente; se conserva el resto del diseño, modo claro y lógica de asignaciones.
- Versionado del CSS de Soporte y revisión offline v6 para notificar actualización segura. Dos nuevas pruebas de regresión estáticas sobre ámbito y contraste, 84 pruebas automatizadas aprobadas. Comprobación visual del ajuste en la PWA de producción pendiente por parte del responsable. Sin cambios en datos, reglas, permisos ni lógica de Firebase.

### 23/12/2026 — Documentación académica: acceso a documentos en celulares

- El responsable informa desde la PWA en Android que la tabla de Documentos disponibles (Portal Docentes) queda recortada y no permite alcanzar «Ver». La tabla conservaba un ancho mínimo de 700 px incluso en pantallas pequeñas.
- Hasta 770 px se presenta cada documento como tarjeta vertical, con tipo, espacio curricular, ciclo lectivo o título/tema según corresponda, fecha de carga y acciones de ancho completo. El texto largo admite salto de línea. Se preservan encabezados semánticos, mensajes sin resultados, filtros, modo claro/oscuro, los identificadores y los manejadores de Ver y Eliminar (solo cuando ya está permitido). En escritorio se conserva la tabla habitual. El ajuste no alcanza otros módulos.
- Se versionan CSS y JS de Docentes y revisión offline v7, con actualización no intrusiva. 88 pruebas automatizadas aprobadas (cuatro nuevas, con renderizado simulado de documentos ficticios y comprobaciones estáticas de estilos y semántica); sintaxis JS correcta. Queda pendiente confirmar la presentación visual y abrir un PDF en el teléfono del responsable: no está disponible el binario de Chromium para validar visualmente desde el entorno local. No se alteran autenticación, permisos, filtros de datos, Firestore ni servicios de documentos.

### 23/12/2026 — PWA: actualización explícita desde la aplicación

- El responsable aprueba reemplazar la instrucción de cerrar/reabrir mediante un único botón «Actualizar ahora», sin opción «Más tarde». El aviso permanece en el flujo del documento y no obliga a pulsar el botón. Se advierte guardar el trabajo y verificar su confirmación antes de actualizar.
- Se incorpora el protocolo de mensaje explícito al service worker en espera. Solo se autoriza la activación inmediata (`skipWaiting`) para una solicitud de una ventana institucional identificada cuando no hay otra ventana/pestaña abierta del mismo scope; las demás aplicaciones fuera del scope no impiden actualizar. Si existen otras ventanas, se indica guardar y cerrarlas antes de reintentar. No se usa `clients.claim`, no se ordena cerrar ventanas ni se recarga por `controllerchange` sin clic. La ventana solicitante espera respuesta afirmativa y estado activado; luego se recarga en su misma ventana (sin cierre ni nuevo inicio de sesión voluntario). Si la versión ya se activó y el aviso sigue en la página, el usuario puede recargarla al pulsar. El clic se deshabilita mientras se confirma; fallo, reemplazo del worker, desconexión detectada o timeout de 15 s dejan posibilidad de reintentar.
- El cambio abarca las trece páginas que cargan la PWA; estilos claro/oscuro y botón táctil de 44 px como mínimo; en móvil ocupa el ancho disponible. JS v3, CSS v4, revisión offline v8. El primer cambio desde la interfaz anterior requiere cerrar y abrir una vez si aún muestra el aviso antiguo. Se mantiene la detección de actualización actual, caché exclusiva de offline.html y seguridad de sesiones. No se modifica Firebase, reglas, permisos, intervalos de revalidación, datos ni servicios; la recarga realiza las verificaciones habituales. No existe detección universal de formularios/escrituras pendientes; se debe aguardar confirmación de guardado antes de pulsar. No se puede garantizar la reconexión si la red falla justo durante la recarga.
- 94 pruebas automatizadas aprobadas (incluidas las nuevas simulaciones de solicitud, rechazo por ventanas múltiples, activación antes/después de respuesta, clic duplicado, timeout, error y desconexión); sintaxis JS comprobada. Pendiente confirmar la activación real del worker y diseño móvil en Chrome/Android/iOS; no hay binario de Chromium disponible en el entorno local. Protocolo actualizado en `docs/PWA_VALIDACION.md`. Sin escrituras de prueba en producción.

### 23/12/2026 — Soporte: Documentación Académica adaptable a celulares

- El responsable informa desde la PWA Android que la cabecera «Documentos cargados» deja un espacio vacío excesivo y que «Cargar documentación» desborda su botón. Se identifica la base flex de 520 px aplicada en una columna y una regla posterior que restablece dos columnas de acciones aun en móviles.
- Hasta 980 px la descripción ocupa solo su altura natural, se compacta la separación, se permite ajustar el texto de los botones y se asegura el desplazamiento horizontal dentro del contenedor de resultados. Hasta 620 px los dos botones quedan en filas independientes de igual ancho, debajo de la descripción; en escritorio se conserva el diseño vigente. Se mantienen estilos claro/oscuro, formulario, filtros, acciones, IDs, permisos y datos; sin cambios en Firebase ni Apps Script.
- Se versiona el CSS de Soporte y se incrementa a v9 la revisión offline de la PWA para anunciar la mejora con «Actualizar ahora», sin cambiar su mecanismo de actualización ni almacenamiento.
- Validación previa: 84 pruebas aprobadas (cuatro nuevas regresiones estáticas de Soporte, más suites PWA, responsive y sesión institucional); `node --check sw.js` correcto. El binario Chromium no está disponible en el entorno de pruebas, por lo que queda pendiente la comprobación visual y el desplazamiento táctil en el teléfono del responsable. No se realizaron operaciones con datos reales.

### 23/12/2026 — Classroom en Documentación Académica (preparación, no publicado)

- El responsable aprueba añadir «Aula virtual de Classroom» en la carga exclusiva de Docentes, con enlace HTTPS oficial y selección de uno o varios destinos del mismo espacio curricular; los PDF conservan su formulario, rutas, visibilidad y permisos. No se incorpora Classroom al formulario de carga de Soporte ni al Portal Gestión.
- Una publicación por ciclo lectivo, curso, espacio y grupo cuando corresponda; Taller determina G1/G2 a partir de los horarios activos del ciclo y del docente titular autorizado. Se excluyen destinos ambiguos sin cursoId/grupo de taller autorizado. El alumno recibe solo su curso exacto, grupo en Taller y ciclo vigente (perfil heredado sin ciclo: vigente); Cursada Completa conserva solo programas de examen. No se automatiza el acceso ni la inscripción en Google Classroom.
- Backend privado «DocumentacionAcademica-Classroom.gs», basado en la copia «DocumentacionAcademica-Soporte-estudiantes-programas.gs» del 19/12; verificar coincidencia con la implementación vigente antes de sustituirla. Se añade colección privada `aulas_classroom`, sin acceso directo desde los clientes y sin archivos en Drive. Identificador SHA-256 determinista por destino; commit atómico con precondición exists:false que impide duplicados incluso concurrentes y evita altas parciales. El backend autentica y verifica rol/estado, App Check, asignaciones, ciclo y URL. Las acciones de PDF no se modifican.
- Docente publica/consulta sus aulas habilitadas, sin edición o eliminación; Soporte consulta todos los ciclos y elimina con confirmación de pedido del docente, sin borrar el aula de Google. La eliminación usa revisión y precondición updateTime para impedir borrar una publicación nueva desde un listado desactualizado. Si un docente desea reemplazar un enlace, Soporte elimina la fila/destino correspondiente y el docente publica el nuevo.
- La UI solicita por separado los enlaces y muestra errores de Classroom sin perder el listado de PDF; se versionan HTML/JS/CSS y se prepara revisión PWA v10. El backend no se publica en GitHub; la rama web queda en revisión hasta instalar y verificar el Apps Script en su implementación existente. No se escribieron datos reales ni se modificaron reglas o credenciales.
- Validación local: 89 pruebas web (5 nuevas de Classroom; incluye suites PWA, responsive, sesión y regresión móvil Soporte), 7 pruebas backend simuladas (autorización, grupo/curso/ciclo, duplicados, atomicidad, URL y eliminación con revisión), sintaxis JS y GS correcta. Pendiente instalar backend en Apps Script, comprobar el recorrido real con cuentas de prueba y confirmar visualización móvil y despliegue de Pages; verificar inclusión de la nueva colección en el proceso de respaldo institucional.

### 23/12/2026 — Classroom: actualización del backend y publicación web autorizada

- El responsable aportó el Apps Script vigente; la comparación byte a byte con la copia del 19/12 coincide salvo el salto de línea final. Confirma la instalación de `DocumentacionAcademica-Classroom.gs` y la actualización de la implementación existente.
- La URL vigente de Apps Script responde a las acciones nuevas `obtener_opciones_classroom` y `obtener_aulas_classroom_soporte`, y a la acción existente `obtener_documentos_docente`. Las tres solicitudes sin token fueron rechazadas con «No se recibió el token de sesión», sin acceder a datos ni realizar escrituras. Se repitieron las 89 pruebas web y las 7 pruebas simuladas del servidor; todas aprobadas, sintaxis correcta.
- Se autoriza integrar la PR #75 en main con revisión PWA v10. Se comprobará el despliegue de Pages mediante los archivos servidos; queda pendiente la prueba funcional autenticada Docente → Alumno → Soporte, incluida eliminación y republicación de un enlace de prueba. No se presupone funcionamiento con cuentas reales hasta que el responsable lo confirme. No ejecutar cambios sobre registros académicos reales para probar.


### 23/12/2026 — Manual de Usuario del Portal Institucional: edición 4.0

- El responsable revisó y aprobó expresamente la edición 4.0. Se reemplaza el PDF enlazado desde el login y se actualiza su fuente Markdown y el parámetro de versión del enlace.
- Contenido: 13 páginas, índice, acceso y seguridad por rol, instalación y actualización PWA, portales, Classroom y documentación académica, matrícula y cambio de ciclo, importaciones y administración. Se conserva el PDF anterior en el historial Git. No se cambian permisos, datos académicos, código de backend, reglas Firestore ni service worker: el login y los PDF se consultan por red y el enlace lleva nueva versión.
- Validación previa: se abrió el PDF de 13 páginas, se extrajo texto de todas ellas y se revisaron visualmente las páginas renderizadas. Se comprobó la coincidencia del blob binario con el PDF aprobado. La comprobación HTTP de producción se realizará después del despliegue de Pages.

- Publicación del manual comprobada: PR #76, merge `dfc0a325d081dd8f4c147321ae000fa1b2abd501`, ejecución de Pages 51442797638 exitosa; login de producción enlaza edición 4.0 y el PDF de 13 páginas coincide byte a byte con el aprobado.

### 23/12/2026 — Corrección de Inglés Técnico de 5° año (preparación)

- Aprobada por el responsable. Se conserva el identificador histórico `5-lengua-extranjera-ingles` y se cambia exclusivamente la etiqueta de 5° en el catálogo inicial, currículo público y PDF del plan. No modificar los demás años ni la clasificación de formación. Se versionan los recursos afectados y revisión PWA v11.
- Se preparan en privado el alias de S.I.M.E. (la etiqueta histórica y la nueva representan una sola materia de 5°; no se reescriben inscripciones ni PDF emitidos), la compatibilidad del almacenamiento de Documentación Académica (identificador de registro, carpeta y nombre de archivo internos históricos con etiqueta/nombre de descarga actualizados), y la función de corrección controlada de Firestore y hoja MATERIAS. La vista previa no escribe datos; la aplicación requiere una vista previa vigente, ausencia de ambigüedades, respaldo privado, precondiciones updateTime y verificación posterior. La hoja MATERIAS conserva ID y resto de columnas; se modifica solo la celda del nombre. Firestore y Sheets no comparten transacción; una nueva vista previa verifica y permite completar cualquier pendiente sin duplicar.
- Validación previa local: 13 pruebas simuladas de backend, migración y conservación de identidad y 2 pruebas web de regresión; sintaxis JS/GS correcta. PDF de plan: se comparó texto de las tres páginas (única sustitución 5°) y se inspeccionó visualmente. No se hicieron escrituras sobre producción. Falta confirmar GS vigente de S.I.M.E., instalar y verificar ambos backends en sus implementaciones, ejecutar vista previa contra datos reales y comprobar la aplicación. No integrar esta rama hasta confirmar esas etapas.

### 24/12/2026 — Inglés Técnico de 5° año: corrección verificada en producción

- El responsable confirmó el GS vigente de S.I.M.E. (coincidencia byte por byte con la copia del 09/12) y la actualización de las implementaciones existentes de S.I.M.E. y Documentación Académica el 23/12, conservando sus URL. La vista previa inicial identificó 20 registros más una fila de MATERIAS, sin bloqueos. La segunda vista previa del 23/12 fue rechazada por Firestore (HTTP 429, cuota diaria de lecturas agotada; capturas aportadas por el responsable); se suspendió la operación sin aplicar cambios de datos.
- Tras renovar la cuota, el 24/12 a las 10:13 (hora argentina) la vista previa confirmó los mismos 20 cambios y ausencia de bloqueos. A las 10:14 se ejecutó la corrección y el registro del Apps Script devolvió `estado: VERIFICADO`: 1 espacio curricular, 6 asignaciones docentes, 12 horarios y 1 documento académico en Firestore, más la celda del nombre en MATERIAS de S.I.M.E. Se excluyeron 143 registros de otros años; no se modificaron inscripciones históricas ni PDF emitidos. El script generó su respaldo privado en Drive y comprobó que no quedaban cambios pendientes en el alcance consultado. El identificador histórico del espacio se conserva.
- Se repitieron 91 pruebas web y 13 pruebas simuladas del backend/migración; todas aprobadas. Sintaxis de JS y service worker correcta. Se verificó que los archivos del cambio web y el PDF del plan coinciden con los objetos Git de la PR #77 y que la rama deriva del main vigente (manual edición 4.0). Sin cambios en reglas ni configuración Firebase.
- Con la migración verificada, se autoriza integrar la PR #77 y publicar la revisión PWA v11. Se comprobarán el despliegue en Pages, catálogo inicial, plan público y PDF servidos; queda pendiente la comprobación visual autenticada en Soporte, Docentes, Alumnos y S.I.M.E. por el responsable. No ejecutar nuevamente la corrección ni publicar el script privado; conservar el respaldo.

- Publicación web comprobada el 24/12: PR #77 integrada en `main` (merge `8a68e8c4af655e0eeefd7fe8c869c51986d453c0`), Pages 51592828280 finalizado con éxito. Se descargaron desde el dominio institucional y se verificaron byte a byte contra Git los seis archivos públicos modificados, incluida la revisión offline v11 y el PDF del plan de tres páginas: Inglés Técnico en 5° y 6°, Lengua Extranjera: Inglés en 1° a 4°. Esta verificación es de recursos públicos, no de sesiones autenticadas. El registro de ejecución del responsable confirmó la corrección de datos; queda pendiente su comprobación desde los portales. La sincronización automática de contactos del 24/12 a las 02:27 falló por cuota 429 antes de la renovación; se analizará como tarea independiente.

### 24/12/2026 — Centralización y recuperación de respaldos institucionales

- El responsable confirmó visualmente en Soporte la corrección de Inglés Técnico de 5° año. Conservó el respaldo privado de la migración y retiró el GS excepcional de corrección; no se vuelve a ejecutar.
- Aprobada la organización de Drive institucional y la recuperación de sus respaldos. Auditoría previa de propietario, privacidad e inventario: 22 JSON de `System_BackUp` y 23 PDF en cada una de las tres carpetas de validación (69 PDF históricos). Se centralizaron bajo la carpeta existente `Respaldos Institucionales`: `2026` (estructura operativa por año/mes/tipo, conservada), `System_BackUp` (misma carpeta e identificador), `Validaciones históricas` (las tres carpetas originales completas, mismos identificadores y nombres), `Validaciones` (destino exclusivo de futuras pruebas) y `Correcciones y migraciones` (respaldo privado de Inglés Técnico y copia exacta del GS PDF anterior). Se comprobó el inventario después de mover las carpetas, sin eliminar archivos durante la reorganización ni ampliar permisos. El auxiliar manual de traslado y prueba se retiró al terminar.
- Diagnóstico del backend de respaldos: el proceso semanal del 19/12 fue rechazado por Firestore HTTP 429 (cuota agotada). El PDF diario del 23/12 registraba tareas pendientes pero finalizaba como completado; se detectaron 10 pendientes. Se ajustó exclusivamente el módulo privado `Respaldos_Institucionales.gs`: raíz estable por ID y validaciones separadas; revisión de los 14 días completos anteriores; deduplicación por tipo/fecha o período; eliminación de pendientes al completar; interrupción del lote ante HTTP 429 u otros errores HTTP no recuperables sin repetir llamadas, conservando las tareas restantes, y registro resumido del estado/error sin datos personales. No se modificó el código principal del backup JSON, las reglas de Firestore, el diseño de los PDF ni los datos académicos. Se conserva el código anterior en Drive privado; no se publica en Git.
- Los tres activadores existentes se editaron y guardaron (zona horaria GMT-03:00): JSON semanal los sábados de 06:00 a 07:00; PDF SiRA diario de 07:00 a 08:00; PDF mensual de pizarra y listados el día 1 de 08:00 a 09:00. Se comprobó que permanecen exactamente tres activadores, sin duplicados. Se eligieron ventanas posteriores a la renovación de la cuota diaria y se mantienen los intervalos separados.
- Pruebas en Apps Script con código original respaldado: `PRUEBAS_OK` (ruta central, subcarpeta de validación, 14 fechas distintas desde el 23/12, un solo intento en error 429 simulado, deduplicación y consulta real de solo lectura de Firestore exitosa). A las 10:55, el respaldo diario real devolvió `COMPLETADO`, 14 tareas completadas, 0 pendientes, sin bloqueo. A las 10:58, `generarBackupProgramado` finalizó correctamente y se constató en el destino el nuevo JSON automático fechado 24/12, de 4,2 MB. No se hizo una restauración de datos ni se forzó la generación mensual para no reemplazar PDF existentes ni gastar cuota innecesariamente; deberá verificarse la primera ejecución programada del 01/01/2027. La sincronización de contactos es independiente y no se modificó.
- Los cambios operativos se hicieron en Apps Script y Drive de la cuenta institucional. En el repositorio web solo se documenta esta intervención, sin cambio funcional ni actualización de PWA. Verificar el despliegue de esta modificación exclusivamente documental.

### 24/12/2026 — Manual de Usuario en los cinco portales

- Aprobada la incorporación de «Manual de Usuario» en la barra lateral izquierda, inmediatamente encima de «Sitio público», para Soporte, Gestión, Docentes, Docentes de Apoyo y Alumnos. El enlace apunta al mismo PDF de edición 4.0 que ofrece el login (versión `20261223-4`), sin duplicar ni modificar el PDF ni su acceso original. Se abre en una pestaña nueva con `noopener noreferrer`, sin interferir con las rutas internas, los permisos o la sesión del portal.
- Se conserva el diseño del menú lateral e incorpora un icono de libro, nombre accesible, área táctil mínima de 44 px, foco visible y contraste de texto/hover en modo claro y oscuro. Estilo limitado al nuevo enlace; recurso CSS versionado en los cinco portales. Revisión PWA v12 para anunciar la actualización, sin cambios en la política de caché ni en Firebase.
- Pruebas previas: 98 pruebas automatizadas del conjunto web, incluidas siete nuevas sobre el manual, todas aprobadas. Se cotejó el PDF local de 13 páginas con el blob Git vigente: coincide exactamente. Comprobación de estructura del enlace, rutas en raíz/subruta, seguridad de apertura externa y reglas de contraste. La prueba visual interactiva local no se pudo ejecutar porque faltaba el binario Chromium del entorno; queda pendiente la comprobación visual autenticada en dispositivos reales. No se realizaron operaciones sobre datos de producción.
- Se integrará mediante PR y verificará publicación en Pages; no requiere actualizar Apps Script ni ejecutar migraciones.

- Publicación verificada: PR #80 integrada en `main` (merge `18c168be001a7ce85abba5ba4afd34b81146ab1f`), ejecución Pages 51603349879 exitosa. Se recuperaron desde el dominio institucional los nueve recursos (los cinco HTML de portales, CSS, service worker v12, login y PDF edición 4.0), todos HTTP 200 y coincidentes byte por byte con la versión probada. El PDF y el login mantienen su contenido anterior. Se confirma el despliegue técnico; queda pendiente el control visual autenticado en escritorio/celular/PWA por el responsable.

### 24/12/2026 — M.E.T. en día de Mantenimiento

- Aprobado por el responsable el cambio exclusivo de la denominación «Docentes libres de Taller» a «M.E.T. en día de Mantenimiento» en Soporte y Gestión: menú, acceso existente, encabezados, botones, mensajes y título del reporte PDF. Se conservan ubicación, diseño, estilos, identificadores internos, lógica de consulta, filtros, permisos, datos y comportamiento del reporte.
- Manual de Usuario edición 4.0: se reemplazan únicamente las dos menciones en su fuente y PDF (páginas 9 y 10); se comprobaron el texto de las 13 páginas, la identidad visual de las otras 11 y la presentación de las dos páginas modificadas. No se modifica ninguna instrucción ni el acceso al manual; se versiona la URL del mismo PDF en el login y los cinco portales.
- Se versionan los tres JS afectados y se incrementa la revisión PWA a v13, sin modificar la política offline. Pruebas previas: 101 pruebas web aprobadas, incluidas tres específicas de denominación, anclajes y versiones; sintaxis JavaScript y service worker correcta. No se realizan escrituras sobre Firestore ni cambios en Apps Script. Publicación mediante PR y comprobación de los recursos en el dominio institucional; comprobación visual autenticada pendiente del responsable.

- Publicación verificada: PR #82 integrada en `main` (merge `d9ebec7a72142f856c3c4987bc5663a327a22e68`); Pages 51610157870 finalizó con éxito. Los 11 recursos públicos modificados (seis HTML, tres JS, service worker v13 y PDF) se descargaron del dominio institucional y coincidieron byte por byte con los objetos probados. No se realizaron consultas ni escrituras autenticadas en Firestore; queda pendiente la confirmación visual del responsable en Soporte y Gestión.

### 25/12/2026 — S.I.M.E.: modalidades ONLINE y PRESENCIAL

- Aprobado por el responsable: Soporte selecciona ONLINE o PRESENCIAL en la configuración existente de S.I.M.E. y confirma al guardar. Si no existe la clave `MODALIDAD_INSCRIPCION`, el servidor conserva ONLINE; una versión antigua del portal que no envíe la clave no la sobrescribe. Se respetan el ciclo, turno, fechas y estado de apertura ya configurados.
- ONLINE conserva el circuito de inscripción propia del estudiante. PRESENCIAL, durante el período vigente, bloquea tanto el formulario alumno como su acción de servidor; el portal informa que debe acercarse a la escuela en el turno tarde. En ambas modalidades se mantienen Mis inscripciones y la consulta, descarga e impresión de permisos existentes.
- Gestión: solo DIRECCION y SECRETARIA con cuenta activa y rol efectivo asignado pueden registrar inscripciones presenciales, y solo en período abierto y modalidad PRESENCIAL. Búsqueda exacta por DNI o correo autorizado (consulta acotada, sin descargar padrón), confirmación de identidad, curso de origen, año cursado y selección de materias. Se reutilizan catálogo, registro y generación/custodia del PDF, a nombre y correo del estudiante, no del operador. El permiso queda disponible en la cuenta del estudiante. No se solicita su contraseña.
- Validaciones del lado servidor: identidad Firebase y perfil activo, permisos, período y modalidad actual, fechas inclusivas de Argentina, vigencia del período consultado y materias válidas. Bloqueo de concurrencia al guardar configuración/inscribir; no se admite repetir una materia de una inscripción activa del mismo estudiante, ciclo, turno, curso y año cursado, incluso entre modalidades; se conservan las demás materias e inscripciones históricas. La trazabilidad del operador se guarda como nota del nuevo ID en la planilla (si Google Sheets permite escribirla), sin cambiar columnas ni formato del PDF. No se modifica `PERMISO_DRIVE_URL`. No se realizaron escrituras en Firestore ni cambios en reglas.
- Backend privado de S.I.M.E.: Apps Script versión 28 publicada correctamente sobre la implementación y URL existentes (anterior: versión 27, disponible para reversión). Diagnóstico real de solo lectura: ONLINE, período cerrado, encabezado 14 PERMISO_DRIVE_URL, pruebas=true; se ejecutó de nuevo tras el ajuste. Se preservan configuración e inscripciones reales; no se activó PRESENCIAL ni se generaron permisos de prueba con cuentas reales.
- Manual de Usuario edición 4.0 actualizado al 25/12/2026 (13 páginas): instrucciones de Alumno, Gestión y Soporte, acceso por el mismo PDF versionado en login y cinco portales. Revisión visual de las páginas modificadas y comprobación de márgenes. Revisión PWA v14, sin cambiar política de caché.
- Pruebas previas: 105 pruebas web aprobadas (101 existentes y cuatro específicas); 15 pruebas simuladas de backend aprobadas, incluyendo cuenta/rol, modo, fecha, búsqueda acotada, identidad del titular del permiso, duplicados e integridad de la planilla. Validación sintáctica JS/GS/SW aprobada. La prueba funcional completa con un estudiante de prueba autenticado queda pendiente de una ventana controlada autorizada, sin alterar hoy el estado real de inscripciones. Publicación web mediante PR y verificación de Pages.
- Verificación del endpoint público tras publicar v28: `ping` HTTP 200 y respuesta ok=true; la acción presencial sin sesión devuelve HTTP 200 con ok=false («No se recibió una sesión válida»), sin consultar datos personales ni crear registros.

- Publicación web verificada: PR #84 integrada en `main` (merge `999fc4ad12c57437dcdd8355860afc53e24a6343`), GitHub Pages 51796763167 concluido con éxito. Se descargaron los 12 recursos públicos modificados desde el dominio institucional (seis HTML, tres JS, CSS, service worker v14 y PDF); todos HTTP 200, coincidentes byte por byte con la versión probada. La prueba autenticada de altas y permisos reales sigue pendiente de una ventana controlada; la modalidad permanece ONLINE y el período cerrado según el diagnóstico, sin cambiar fechas, datos ni inscripciones.

### 25/12/2026 — Ajuste visual del selector de modalidad S.I.M.E.

- Por pedido del responsable, ONLINE y PRESENCIAL se distribuyen en dos columnas de igual ancho que, junto con su separación, ocupan el ancho completo de la columna del formulario (igual al campo Fecha de apertura). Contenido centrado, altura táctil mínima de 44 px y dimensiones adaptables a pantallas estrechas. Se conservan colores, radios, texto, posición, selección, accesibilidad y lógica de guardado.
- Cambio limitado al CSS del selector; se versiona el recurso compartido en Soporte y Gestión y se incrementa la revisión PWA a v15. No se modifica el backend, Firestore, las fechas, la modalidad vigente ni el manual.
- Pruebas anteriores y nueva prueba de distribución, versiones y estilos: 106 pruebas web aprobadas; sintaxis del service worker correcta. El entorno local no dispone del ejecutable Chromium funcional; la revisión visual autenticada queda pendiente del responsable. Publicación desde PR con verificación de los archivos públicos.

- Publicación verificada: PR #86 integrada en `main` (merge `447416cf777f9c0c1f5f6c3d40574749b91ee49b`), Pages 51798243772 exitosa. Los cuatro recursos públicos modificados (HTML de Soporte y Gestión, CSS y service worker v15) se descargaron del dominio institucional: HTTP 200 e identidad byte por byte. Queda pendiente la confirmación visual autenticada del responsable.

### 25/12/2026 — Separación de paneles S.I.M.E. en Gestión

- Por pedido del responsable, separación vertical de 20 px entre «Inscripción presencial» y «Sistema de Inscripción a Mesas de Examen». Regla CSS acotada a S.I.M.E. de Gestión y solo cuando el panel presencial está visible (Dirección/Secretaría); no se reserva espacio para los roles que no lo ven. Se conserva el resto de la interfaz, incluidos temas claro/oscuro, contenidos y permisos.
- Se versiona el CSS compartido y se incrementa la revisión PWA a v16; no se modifica la lógica de inscripción, el backend, Firestore, datos ni manual. 107 pruebas web aprobadas, incluida una nueva prueba de separación condicionada a la visibilidad. Sintaxis del service worker correcta. Revisión visual autenticada pendiente del responsable; el navegador local no cuenta con un ejecutable Chromium funcional.

- Publicación web verificada: PR #88 integrada en `main` (merge `d85e8adb6b7db0fa15ee03d607ac4fc6567e512f`), Pages 51799302828 exitosa. Los cuatro recursos públicos modificados (HTML de Soporte y Gestión, CSS y service worker v16) HTTP 200 e idénticos byte por byte a las versiones probadas.

### 25/12/2026 — Nomenclatura del permiso PDF de S.I.M.E.

- Por indicación del responsable, la escritura institucional es siempre «N° 495», sin punto, con el signo °. Se corrigen las tres menciones de la plantilla vigente de permisos PDF de S.I.M.E.: encabezado, texto de la solicitud y pie de página. Aplicable a las dos modalidades y a permisos de una o varias materias. Las plantillas históricas del mismo backend ya utilizaban la forma correcta. No se modifican inscripciones, permisos PDF previamente emitidos, datos, fechas, permisos de acceso ni el diseño.
- Se comprobó igualdad exacta del código respecto de v28 salvo esas tres sustituciones. 17 pruebas locales aprobadas (15 de regresión del backend, 2 de sustitución y HTML generado para permisos de 1, 2 y 12 materias). Apps Script v29 publicada sobre la misma implementación/URL, sin alterar acceso ni configuración. Ping HTTP 200, ok=true; acción presencial sin sesión HTTP 200, ok=false. No se emitieron permisos de prueba nuevos ni se modificaron los anteriores. Queda pendiente comprobación visual del próximo permiso emitido.

## 2026-12-25 — Reversión individual de EGRESADO a CURSADA COMPLETA (Soporte)

- El responsable confirmó la decisión de Dirección y aprobó exclusivamente **EGRESADO → CURSADA_COMPLETA**. Se descarta la reversión de Cursada Completa a Cursando. Las reversiones de promoción y repitencia y la Baja Global conservan sus recorridos.
- En Soporte → Estudiantes → Cambio de ciclo lectivo, junto a la finalización de Cursada Completa, se incorpora **Ver egresados**, búsqueda por nombre/correo y acción individual **Revertir egreso**. La consulta se realiza bajo demanda y desde servidor. La confirmación verifica identidad, autorización vigente, tipo de vínculo y ausencia de Baja Global iniciada. No se modifica el ciclo lectivo, las calificaciones, asistencias, informes, documentación ni inscripciones de S.I.M.E.
- Los nuevos egresos conservan una instantánea de curso, división, grupo y ciclo en la colección privada `auditoria_egresos_estudiantes`, identificada mediante SHA-256 del correo y fecha de creación del perfil; cada operación conserva actor y fecha. Egreso y auditoría se escriben juntos de forma atómica (hasta 225 por selección). Para egresos anteriores sin instantánea se exige que Soporte verifique explícitamente el curso/grupo anterior, o que confirme que realmente no tenía matrícula asignada. No se infieren datos ni se recrean cuentas. Se conserva la fecha de egreso previa en auditoría y se anula la fecha vigente al revertir.
- Se reutiliza el proyecto privado **Baja Global Usuarios EETP495**: nuevo archivo `ReversionEgreso.gs` y cambios mínimos en Código.gs (versión, capacidad, enrutador y marca persistente antes de iniciar una baja destructiva para un egresado). Todas estas operaciones usan el mismo ScriptLock que la Baja Global; las escrituras Firestore incorporan precondiciones de actualización y la vista previa vence en diez minutos. Ante una baja global iniciada, aunque quede incompleta, se bloquea la reversión. Para bajas fallidas anteriores a esta mejora, que no disponen de marca, Soporte debe verificar expresamente que no se inició la eliminación. No se amplían roles ni se modifican reglas Firestore; la colección no permite acceso de navegador. Validar su inclusión en respaldos institucionales automáticos en una revisión posterior.
- Backend privado publicado en la implementación existente, **Apps Script versión 11**, código `2026-12-25-PRODUCCION-9-REVERSION-EGRESO`; versión 10 anterior disponible para recuperación. URL y configuración de ejecución/acceso sin cambios. Se verificó igualdad exacta de ambos archivos con el código probado. Ping HTTP 200, ok=true, versión correcta; solicitud revertir_egreso sin sesión HTTP 200, ok=false. No se ejecutaron operaciones sobre estudiantes reales. Código GS y pruebas privadas permanecen fuera de GitHub.
- Validación previa: 42 pruebas automatizadas aprobadas con datos ficticios (12 de backend, 4 de interfaz, 26 regresiones de baja masiva y movimientos); comprobación de sintaxis y revisión del diff. No se realizaron pruebas autenticadas ni visuales reales de la nueva reversión; el responsable deberá validar con una cuenta de ensayo antes de utilizarla con alumnos reales. Revisión PWA v17 y cache-busting limitado a los módulos afectados. Pendiente comprobar despliegue de GitHub Pages.

- **Publicación y cierre técnico (25/12/2026):** PR #90 integrado en `main` (merge `2c8811fce4b74e7fdea316b7f7f57baeeaec9b62`). GitHub Pages completó correctamente la ejecución 51803951980; cuatro comprobaciones HTTP dieron coincidencia byte a byte del HTML de Soporte, ambos módulos JavaScript y service worker v17 con la versión probada. El backend sigue en Apps Script v11, sin modificar los permisos ni la URL. Se guardó una copia privada del código y las pruebas en `Baja-Global-EETP495-Produccion-9.zip` en el espacio del proyecto.
- **Respaldo de auditoría:** se inspeccionó el proyecto Backend Backup EETP495: `generarBackupFirestore_` descubre todas las colecciones raíz mediante `documents:listCollectionIds` paginado e incluye los documentos de cada una. Por tanto, `auditoria_egresos_estudiantes` quedará incluida en el próximo respaldo general una vez que exista. No fue necesario modificar el backend de respaldos ni ejecutar uno adicional (evita lecturas innecesarias). Verificación del próximo archivo real y recorrido autenticado con cuenta de ensayo pendientes.

## 2026-12-26 — Corrección de la reversión de egresos: ficha institucional y Authentication

- Incidencia: la validación anterior exigía obligatoriamente una cuenta existente en Firebase Authentication, incluso cuando había una ficha institucional válida en Firestore. Se confirmó en la consola de producción mediante dos búsquedas exactas, sin modificar registros, que los dos casos reportados no tenían cuenta Auth registrada. El responsable ratificó que la existencia de la ficha institucional es el criterio, independientemente de si el alumno inició sesión.
- Se autoriza únicamente EGRESADO/INACTIVO → CURSADA_COMPLETA/ACTIVO. Se ajusta `egresoAuth_` para admitir la ausencia confirmada de cuenta Auth sin crear ninguna cuenta. Una cuenta existente deshabilitada, no verificada o de identidad inconsistente sigue bloqueando; una consulta fallida no equivale a ausencia y tampoco permite revertir. Se revalida la identidad (UID o ausencia de UID), la ficha y la auditoría al confirmar. Permanecen los controles de Soporte, vigencia de acceso, identidad institucional, baja global iniciada, matrícula previa, bloqueo compartido y registro de auditoría; se conserva el historial. No se modifica Authentication, Firestore directamente, reglas, roles, interfaz ni PWA.
- Validación: 47 pruebas locales aprobadas (17 backend, 4 interfaz, 26 regresiones de baja masiva y movimientos). Se comprobaron escenarios con y sin cuenta Auth, bloqueos, consulta fallida, cambios de identidad entre vista previa y confirmación, y bajas globales. Código.gs solo cambia la versión; ReversionEgreso.gs solo cambia la función de validación indicada. Ambos archivos del editor coinciden en longitud y huella con los probados localmente.
- **Producción:** Apps Script confirmó la actualización de la implementación existente a **versión 12**, código `2026-12-26-PRODUCCION-10-REVERSION-EGRESO`, sin cambios de URL ni de permisos. Consulta GET del servicio: HTTP 200, ok=true, versión correcta. No se realizaron reversiones sobre estudiantes reales; la prueba funcional autenticada queda pendiente con cuenta de ensayo. Una prueba POST de reversión en producción no se ejecutó por precaución operativa. Se mantiene la versión 11 anterior en el historial y se guardó el respaldo privado `Baja-Global-EETP495-Produccion-10.zip` con código y pruebas, fuera de GitHub.

## 2026-12-26 — Ajuste visual de Egresados y modal de reversión (Soporte)

- Se elimina la columna de acciones vacía en Egresados: «Ver egresados» queda al extremo derecho en escritorio y ocupa el ancho del listado en celular. Se separa el buscador y se mantiene el desplazamiento horizontal contenido en la tabla en pantallas estrechas.
- El modal de reversión se organiza en tres bloques: identidad y transición, matrícula anterior y confirmaciones; con separación, bordes, contraste, etiquetas y casillas táctiles. Curso y grupo se presentan en dos columnas en escritorio y en una en celular. El modal se abre desde el encabezado, permite desplazarse verticalmente y mantiene accesibles ambas acciones aun en pantallas de poca altura. Se conserva el estilo institucional claro/oscuro y se limita el CSS al listado y modal afectados.
- No se modifica la lógica de EGRESADO → CURSADA_COMPLETA, las validaciones, el backend Apps Script v12, datos o reglas Firestore. Los controles y sus identificadores permanecen intactos; solo cambia la composición visual y el foco inicial. Se versionan los recursos web y se eleva la revisión del service worker a v18 para anunciar «Actualizar ahora» en la PWA cuando detecte la nueva publicación. La corrección anterior fue exclusivamente de backend y bitácora, sin revisión del service worker.
- Pruebas previas a la publicación: 33 pruebas de interfaz/regresión y 17 de backend con datos ficticios, sintaxis JS y SW correcta. Pruebas reales de renderizado Chromium con SweetAlert2 11.26.26 y CSS del portal: 10 combinaciones de viewport y tema (1440×900, 1024×768, 390×844, 320×568 y 844×390; claro/oscuro), 20 aperturas de modal con matrícula registrada o manual. Comprobados alineación, contención horizontal, scroll, acceso a los botones y foco inicial; inspección de capturas. No se accedió a datos reales ni se efectuaron reversiones. Pendiente comprobación autenticada por el responsable en sus dispositivos tras el despliegue.

## 2026-12-27 — Si.R.A. sin conexión (MEJORA 2027-01 anticipada; preparación)

- El responsable aprobó anticipar la primera mejora de 2027. Base remota `main` comprobada: `b12bbb77337dcbfc51d8831edc0af02a85887316`, PWA v18. El resto de los portales y módulos conserva la exigencia de conectividad. Se prepara revisión PWA v19 en una rama aislada, sin activar producción.
- Se incorpora un shell estático separado para el registro local de Si.R.A. con recursos explícitamente permitidos por el service worker; no se cachean los portales privados, login, API, PDF ni respuestas de Firebase. No se activa persistencia general de Firestore. La preparación del día se realiza a demanda con el botón correspondiente y aprovecha también la carga individual de una clase en sesión personal habilitada. Se conserva la lógica de clases, horarios, reemplazos, matrícula y recuperatorios, y la ruta en línea sin preparación.
- IndexedDB separa por UID/fecha/clase y conserva las asistencias guardadas antes de reconocerlas como pendientes. La pantalla requiere identidad Firebase restaurada, sesión institucional vigente, autorización previa ordinaria del docente verificada en línea y nómina del día. La sesión personal permite reapertura mientras siga vigente; en sesión temporal solo se habilita con preparación expresa y mientras subsista la sesión. No se guardan contraseñas, ni se permite cambiar de cuenta offline. La autorización local caduca como máximo al cambiar el día argentino o vencer la sesión/acceso; los pendientes se conservan hasta confirmación o descarte explícito. Las listas no pendientes de otras sesiones/fechas se limpian; no se exige ni garantiza cifrado local: sólo dispositivo personal protegido. El borrado deliberado de datos del sitio puede eliminar todo lo local.
- Guardado pendiente: P/A/T, modo lluvia y observaciones; fecha académica y momento local de toma se preservan. Se utiliza ID actual determinístico/histórico y operación única; al volver al portal con red se comprueban perfil/sesión, asignación, reemplazo, período, nómina y huella de la asistencia. La transacción rechaza modificaciones concurrentes; los registros divergentes quedan en revisión sin sobrescribir al servidor. Se distingue hora local declarada de marcas de tiempo del servidor. La cola se retira sólo tras confirmación o descarte explícito; la cuota/red interrumpen el lote. Se añaden indicadores de pendientes y opción de sincronización/revisión. Sin ampliar reglas, permisos, colecciones ni modificar Apps Script/Firebase.
- Manual común edición 4.0 actualizado al 27/12/2026 (13 páginas, instrucciones en página 4, portada y fecha; mismos enlaces con revisión de caché). Se conserva diseño y paginación. Se incorpora matriz de aceptación en `docs/PWA_VALIDACION.md`.
- Validación local: 409 pruebas web/Node, 405 aprobadas y 4 fallas anteriores reproducidas sobre la base exacta (3 de Documentación Académica móvil y 1 del orden CSS móvil de Soporte); 15 nuevas pruebas específicas de Si.R.A. aprobadas y nueva prueba SW aprobada. Se actualizan aserciones de versiones de PWA/manual. El sincronizador se ejecutó con Firestore simulado y datos ficticios (éxito, respuesta perdida, conflictos, nómina/asignación cambiada, cuota y sesión no autorizada). Sintaxis y diff verificados. No se ejecutaron pruebas de reglas en emulador ni pruebas reales de navegador/IndexedDB/Firebase: el entorno no dispone de Chromium funcional. El PDF se renderizó y se verificaron páginas modificadas. No hubo lecturas/escrituras sobre la base de producción.
- **No publicar todavía**: realizar matriz de aceptación con dispositivo y cuenta de ensayo, entorno autorizado y datos ficticios, sin reabrir ciclo lectivo, y verificar Android/iOS/escritorio y modo claro/oscuro antes de integrar y desplegar. Mantener v18 en producción hasta validar el recorrido.

### 27/12/2026 — Autorización expresa de publicación v19 y cierre de pruebas previas

- El responsable confirma que el ciclo lectivo finalizado impide el registro con cuenta de ensayo y solicita publicar ahora, con la validación autenticada diferida al inicio del ciclo 2027. Esta autorización sustituye la condición de espera anterior; no implica que la matriz de dispositivos y Firebase real esté aprobada. No se reabre el ciclo ni se registran asistencias ficticias en producción.
- Revisión adicional: guardas de identidad y generación de sesión en lecturas asíncronas del shell, protección contra cambios concurrentes de preparación, comprobación de identidad en cada intento de transacción y confirmación de guardado solo tras acuse oficial. Se repara la caché del shell al navegar en línea. Se agregan pruebas del flujo de interfaz simulado, persistencia de cola, cambio de cuenta durante la lectura y vencimiento.
- Resultado final previo a desplegar: 412 pruebas Node, 408 aprobadas y las mismas cuatro fallas preexistentes ya identificadas; las 18 pruebas específicas Si.R.A. y la prueba adicional del service worker funcionan correctamente. Sintaxis JS/SW y diff sin errores. No se alteran reglas Firestore, Apps Script ni datos de producción. No hay comprobación visual real en navegador funcional ni prueba integrada con Auth, IndexedDB y Firestore reales; quedan pendientes según `docs/PWA_VALIDACION.md` para 2027.
- Publicar la PR #94 y verificar la ejecución de GitHub Pages y los recursos públicos. Si el docente elimina los datos del sitio antes de sincronizar, no se garantiza recuperar la cola local; debe conservarla hasta la confirmación oficial. Mantener el mecanismo normal en línea cuando no se haya preparado una clase.

- **Publicación verificada (27/12/2026):** PR #94 integrada en `main` (merge `702a82ede5e3e471eb4c258408e6ec7ac583f9b7`), GitHub Pages ejecución 52146577423 completada con éxito. Se descargaron los 15 recursos públicos modificados del dominio institucional (HTML de los seis accesos/portales, pantalla offline y shell Si.R.A., CSS, cuatro JS/módulos, service worker v19 y PDF del manual); todos HTTP 200 e idénticos byte por byte a los probados. La revisión v19 queda publicada sin modificar datos ni ciclo lectivo. Aceptación real diferida a 2027 por decisión del responsable, según la matriz de `docs/PWA_VALIDACION.md`.

## 2026-12-27 — Regularización de cuatro pruebas de regresión web

- El responsable solicita identificar y corregir las cuatro pruebas preexistentes que fallaban al validar PWA v19. Se revisa `main` publicado (`47a7ccb193291ff4564b2dcaea21937b30e9d4bd`). Las fallas no demostraban errores de ejecución en el portal: dos pruebas de Documentación Académica Docente ejecutaban funciones aisladas sin las dependencias reales de Classroom incorporadas el 23/12; una exigía la antigua versión de caché de material-estudio.js, reemplazada por la revisión Classroom; la última exigía que la hoja móvil general fuera siempre la última de Soporte, sin contemplar la capa específica de Egresados publicada el 26/12.
- Actualización exclusivamente de pruebas: el entorno simulado carga las funciones Classroom reales; las comprobaciones de recursos versionados ya no dependen del sufijo de una edición anterior, y se verifica el script como módulo. Se incorpora un caso adicional de aula virtual, ciclo lectivo, metadatos escapados, enlace HTTPS seguro, ausencia de controles PDF y rechazo de enlace inválido; se comprueba el área táctil CSS de Classroom. Se conserva la condición estricta del orden CSS de todos los portales, con una única excepción explícita para egresados-admin.css al final de Soporte, preservando su precedencia visual ya validada.
- Resultado: 32/32 pruebas focalizadas aprobadas y **413/413 pruebas web/Node aprobadas**, sin fallas ni omitidas dentro de esta suite. No se ejecutan pruebas del emulador de reglas Firestore ni validación autenticada real de Si.R.A.; continúan diferidas a 2027. Se verificó que todos los archivos locales de la base disponibles coinciden con los objetos remotos salvo los dos archivos de pruebas modificados antes de documentar.
- No se modifica HTML, CSS, JavaScript de producción, reglas, datos, manual ni Apps Script. No corresponde incrementar la revisión PWA: continúa v19 y se conserva el diseño aprobado. Cierre mediante PR exclusivamente de pruebas y documentación técnica.

## 2026-12-27 — Si.R.A. v20: confirmaciones institucionales y acciones uniformes

- El responsable detecta en la PWA instalada que «Preparar clases de hoy» abre una confirmación nativa del navegador y solicita reemplazarla; también solicita tres acciones de igual tamaño que ocupen el ancho completo del panel. Se verifica la base publicada `0b6a2f90b948641540943533874ff34377b7515f`.
- **Criterio permanente:** no incorporar `alert()`, `confirm()` ni `prompt()` del navegador para interacciones de la aplicación. En los portales usar el modal institucional SweetAlert2; en una interfaz sin conexión usar un diálogo interno con estilos institucionales y sin depender de CDN. El aviso propio del sistema/navegador al cerrar una ventana con trabajo sin guardar no es reemplazable por un modal web; mantener esa protección de salida.
- Preparación online: confirmación SweetAlert2 con título, advertencia de dispositivo protegido, botones Cancelar/Preparar clases y foco inicial en Cancelar. No hay fallback nativo; si falta SweetAlert2 se informa y no se autoriza. Se revalida identidad, sesión y conectividad después de la confirmación. Se exige completar la actualización de PWA antes de preparar el shell actualizado.
- Se sustituyen también los dos `confirm()` del shell offline (cambio de clase y descarte definitivo) por un diálogo HTML de aplicación con fondo, controles, contraste en ambos temas, foco, Escape/cancelación y confirmación explícita. Cambio de sesión durante el diálogo cancela la acción; se revalida la identidad/operación y la conectividad antes de descartar. No se altera la lógica de persistencia ni la cola de pendientes.
- Los tres controles de preparación forman una cuadrícula de tres columnas de igual ancho, 100% del panel, altura mínima 48 px, texto centrado y salto de línea. A 640 px o menos se apilan con ancho y altura iguales. Estilos acotados al panel; se conserva la paleta del portal para tema claro y oscuro.
- Se versionan el CSS específico, el módulo docente y los recursos estáticos offline v2, se actualiza su lista de comprobación y caché, y se incrementa la revisión PWA a v20. IndexedDB, Firebase, ciclo lectivo, reglas, Apps Script, permisos y manual no se modifican (las instrucciones siguen vigentes).
- Validación: 23/23 pruebas específicas Si.R.A. (cinco nuevas) y **418/418 pruebas web/Node aprobadas**. Se comprobó con datos ficticios la confirmación/cancelación/Escape, el descarte con cambio de red o cuenta, la verificación post-modal en el portal, la distribución CSS, las versiones y el servicio offline simulado. Sintaxis y diff sin errores. No se dispone de Chromium funcional para renderizado real local; la aceptación visual en el equipo del responsable y la prueba autenticada integrada de Si.R.A. siguen pendientes. No realizar registros de prueba en producción.

- **Publicación verificada:** PR #97 integrada en `main` (merge `e9001aabd84c050e12ea47672f719b33ebde50f3`), ejecución GitHub Pages 52148256164 exitosa. Los siete recursos públicos modificados (HTML docente, CSS docente, JS docente, HTML, CSS y JS offline, SW v20) responden HTTP 200 y coinciden byte por byte con sus versiones probadas. La interfaz real queda a confirmación del responsable tras pulsar «Actualizar ahora»; no se modificó el ciclo ni se hicieron registros en producción.

## 2026-12-27 — Retiro de Si.R.A. sin conexión (PWA v21)

- Por decisión expresa del responsable, se descarta completamente el desarrollo de Si.R.A. sin conectividad (PR #94 y #97). La preparación previa y posterior revalidación de horarios, nóminas y permisos agrega complejidad y consultas Firestore que no se justifican frente al uso previsto y las cuotas. No se introduce preparación futura ni sincronización adicional. **Esta decisión sustituye los pendientes de aceptación offline para 2027.**
- Se restaura el comportamiento en línea de la base publicada del 26/12/2026 (`b12bbb77337dcbfc51d8831edc0af02a85887316`): código de registro docente y protección de portales idénticos por hash a esa versión. Se retiran los botones/avisos, shell, módulos, estilos y pruebas específicos de la mejora. La pantalla pública de error de conexión y la PWA instalable vuelven a su política anterior, sin caché de páginas privadas, nóminas, SDK de Si.R.A. ni API.
- Se mantiene v21 como nueva revisión monotónica para notificar a las instalaciones v19/v20. Al activarse el service worker elimina las antiguas cachés públicas de su propio alcance, conservando otras aplicaciones y sesiones; solo guarda la pantalla genérica de error de red. Se versionan los enlaces al JS restaurado y al PDF para evitar respuestas de caché mezcladas. No se realiza eliminación automática de IndexedDB ni de datos locales de usuarios: si hubiera un pendiente inesperado en una instalación anterior, conservar sus datos y consultar a Soporte. El código vigente no lee ni escribe esa base local. El responsable indicó que el ciclo estaba cerrado y no se podían registrar asistencias de ensayo; no hubo registros de prueba por parte del desarrollo.
- Se restaura el manual 4.0 del 25/12/2026, PDF original `99a7eb9fca8849beea0a8f55771666d138acbb83` y fuente Markdown. Los seis accesos apuntan a la edición restaurada. Se sustituye la matriz offline de la guía PWA por la política vigente. Se preserva íntegramente la historia de la bitácora, las cuatro pruebas regularizadas de Classroom/Egresados y el criterio permanente de no utilizar alertas o confirmaciones nativas del navegador para acciones del portal.
- Resultado previo a publicación: **395/395 pruebas web/Node aprobadas** (funcionalidades activas, incluida una nueva prueba de retirada y limpieza de cachés v19/v20); se retiran 23 pruebas del módulo descartado y una del shell de Si.R.A. No se alteraron reglas Firestore, datos, permisos, ciclo lectivo, Apps Script ni servicios externos. No se ejecutaron pruebas autenticadas con Firestore real ni de emulador; no se reabre el ciclo. Verificar Pages y recursos públicos después de integrar.

- **Publicación verificada (27/12/2026):** PR #99 integrada en `main` (merge `061353874c796eeab4f90cdbb0521017c04fdf71`), ejecución GitHub Pages 52150987623 exitosa. Los 11 recursos públicos restaurados (seis accesos, pantalla genérica offline, SW v21, protección de sesión, JS Si.R.A. docente y PDF original) respondieron HTTP 200 e idénticos byte por byte a la versión probada. Las seis URL comprobadas del shell y recursos retirados respondieron HTTP 404. Se confirma el retiro de Si.R.A. sin conexión; permanece solo el registro en línea original. Actualizar las PWA instaladas para aplicar la limpieza de cachés. No borrar los datos del sitio si existe algún pendiente inesperado de una versión anterior; consultar a Soporte.

## 2026-12-28 — Documentación Académica Docente: recuadros independientes (PWA v22)

- El responsable detecta en móvil (Samsung Galaxy A55, 360 × 800, tema oscuro) una sucesión de recuadros anidados que reduce innecesariamente el ancho útil. Base actual de `main` comprobada: `e2a8feac867bc21e4d3224aaea55b8420a75781f`.
- Se separan estructuralmente «Subir documentación» y «Documentos disponibles» como dos recuadros hermanos del mismo panel. Ambos mantienen el ancho completo y la misma superficie, borde y espaciado institucional. Se retiran los marcos, fondos y rellenos redundantes de la barra de consulta y del contenedor de tabla. En escritorio se mantiene la cuadrícula de tres controles y la tabla; hasta 900 px los controles se apilan y aprovechan todo el ancho. Hasta 770 px los registros conservan sus etiquetas y acciones táctiles, con separadores en lugar de tarjetas anidadas; el estado vacío no tiene marco interno. Se aplican valores compatibles con los temas claro y oscuro.
- Capa CSS específica y versionada, limitada a la sección de Docente. Se preservan el formulario, la tabla semántica, todos los identificadores/eventos, los filtros, PDF y Classroom. Sin modificaciones en JavaScript de negocio, reglas, datos, permisos, consultas Firestore, Apps Script ni otros portales. El Manual de Usuario 4.0 sigue vigente porque no cambia ninguna funcionalidad. Se incrementa la revisión PWA a v22 sin recuperar el desarrollo de Si.R.A. offline.
- Validación previa: **397/397 pruebas web/Node aprobadas** (58/58 focalizadas; dos nuevas de estructura y CSS). Se verifica el HTML parseado con ambos recuadros hermanos, la precedencia de estilos, el diseño adaptado por media queries, los modos claro/oscuro, las acciones/etiquetas de los documentos y Classroom con datos ficticios, y la limpieza de cachés antiguas. Sintaxis SW y diff correctos. No se dispone de Chromium ejecutable en el entorno local: el renderizado real en móvil/escritorio y la aceptación visual autenticada quedan pendientes de comprobación por el responsable. No se realizaron consultas ni escrituras en Firestore de producción.

- **Publicación verificada (28/12/2026):** PR #101 integrada en `main` (merge `5b347329a7e4e339cd10798fb9234872edf2b663`), ejecución GitHub Pages 52277319033 completada con éxito. Se descargaron el HTML Docente, la hoja CSS específica y el service worker v22 del dominio institucional; los tres respondieron HTTP 200 y coincidieron byte por byte con las versiones probadas. Pendiente únicamente la confirmación visual autenticada en los dispositivos del responsable. Actualizar la PWA instalada mediante «Actualizar ahora».

## 2026-12-28 — Revisión integral del Manual de Usuario (edición 4.1, PWA v23)

- El responsable solicita contrastar el manual vigente con producción. Base remota de `main`: `4f71abcfc3317ab1981f368c171c02d3039abd37`. Los HTML del sitio público, login y los cinco portales, el SW v22 y el PDF de la edición 4.0 se descargaron del dominio institucional (HTTP 200, coincidencia byte por byte con los archivos de la base). Se comparan índice, secciones/menús, permisos y recorridos descritos con HTML, JavaScript, pruebas vigentes y bitácora. No se realizan operaciones autenticadas ni consultas a la base de producción.
- Se encuentra una omisión de la edición 4.0: no describe la finalización de Cursada Completa ni la reversión individual de egreso publicada el 25/12. Se incorpora el procedimiento en 7.1 (página 11): Ver Cursada Completa, Marcar como Egresados, Ver egresados, búsqueda individual, Revertir egreso, revisión de matrícula, confirmación de que no se inició una Baja Global y confirmación final. Se explicita la única transición permitida (EGRESADO a CURSADA COMPLETA/ACTIVO, no CURSANDO) y la conservación del historial. Se diferencia de la reversión de promociones/repitencias y Baja Global.
- Se aclara en página 4 que todos los portales, incluido Si.R.A., necesitan conexión; no se promete almacenamiento o sincronización offline. Se agrega orientación sobre Inscripciones del sitio público y modos claro/oscuro. En página 7, se explican los dos recuadros independientes Subir documentación y Documentos disponibles, el botón de consulta y sus filtros y acciones en móvil/escritorio. Se preservan las demás instrucciones del manual, incluido Classroom, S.I.M.E., roles, sesión, ciclos y matrícula.
- Edición 4.1 del 28/12/2026; PDF y fuente Markdown actualizados en el repositorio. Se conserva identidad gráfica, 13 páginas, índice, enlaces y contenido de capítulos no modificados. Se versiona el enlace al mismo PDF desde login y los cinco portales (`v=20261228-edicion-4.1`) y se eleva la revisión PWA a v23 para que las instalaciones reciban la actualización. No se altera lógica de negocio, reglas, permisos, datos, CSS, Apps Script ni política de conexión.
- Validación: **398/398 pruebas web/Node aprobadas** (una nueva de coherencia manual/interfaz y actualización de las comprobaciones de revisión PWA y vínculo PDF). Se comprueban las 13 páginas del PDF, contenido sin alteraciones en capítulos no intervenidos, enlaces originales, fecha/edición, ausencia de los controles retirados de Si.R.A., páginas modificadas renderizadas y sin recortes ni solapamientos; sintaxis SW y diff correctos. La revisión de coherencia se hizo contra el código publicado y sus pruebas, no mediante sesiones autenticadas con datos reales.

- **Publicación verificada (28/12/2026):** PR #103 integrada en `main` (merge `88c88aa35eab67898213631932599577847101ed`), GitHub Pages ejecución 52279317464 completada con éxito. Los ocho recursos públicos modificados (seis accesos, PDF edición 4.1 y SW v23) respondieron HTTP 200 y coincidieron byte por byte con las versiones probadas. Manual vigente disponible en todos los portales y login. No se accedió a datos reales; la revisión funcional fue documental y contra el código publicado. Actualizar las PWA instaladas cuando aparezca «Actualizar ahora».

## 2026-12-28 — Corrección de asignación inicial masiva de estudiantes (PWA v24)

- El responsable informa que una primera matrícula con curso, división, ciclo e INGRESANTE funciona individualmente, pero no al seleccionar varios estudiantes. Se revisa la base actual de `main` (`1b700cbdb25300bf383c6dbb398dd836a752b851`): el recorrido masivo abre un SweetAlert2 de confirmación mientras permanece visible el formulario institucional `.modal-edicion` (z-index 9999); la confirmación queda en una capa inferior. La asignación individual no abre esa confirmación intermedia.
- Se asigna una clase específica al contenedor del SweetAlert2 masivo para elevarlo por encima del formulario, con foco inicial en Cancelar. Se conservan la selección y los valores del formulario al cancelar; no se cambian los componentes ni sus estilos de tema/responsive, ni se afecta a otros modales. Al confirmar se mantiene la transacción existente por estudiante, sus validaciones de primera matrícula sin datos académicos previos, auditoría y concurrencia acotada. Se conserva el resumen individual y la sincronización de calificaciones solo cuando corresponde. No hay consultas ni escrituras adicionales a Firestore ni cambios de reglas, permisos, datos, Apps Script, movimientos individuales o inventario.
- Se versionan exclusivamente el CSS y JavaScript de Soporte en su HTML; PWA v24. El Manual de Usuario 4.1 conserva las instrucciones vigentes de asignación a seleccionados, por lo que no requiere cambios.
- Validación: base **398/398 pruebas web/Node aprobadas**, versión corregida **400/400 aprobadas**. Dos pruebas nuevas: prioridad de la capa de confirmación, estilos existentes y versiones; y dos ingresantes con destino 1° A, G1, ciclo siguiente 2027, cancelación sin escrituras, confirmación individual de ambos y ausencia de sincronización del ciclo de origen. Se actualizaron las comprobaciones de caché v24 y CSS versionado sin reducir la cobertura anterior. Sintaxis JS/SW correcta. No se efectuaron operaciones sobre estudiantes reales. La comprobación de estilos es estática; no hay Chromium funcional en el entorno, por lo que queda pendiente la visualización/autenticación real por parte del responsable en móvil y computadora.
- **Publicación verificada (28/12/2026):** PR #105 integrada en `main` (merge `708670c0dd9e244c4ea8333a99f9a6f939364bee`), ejecución GitHub Pages 52356326121 completada con éxito. Se descargaron del dominio institucional los cuatro recursos modificados (HTML Soporte, CSS y JavaScript de Soporte, SW v24): todos HTTP 200 e idénticos byte por byte a la versión probada. Actualizar las PWA instaladas mediante «Actualizar ahora». Queda pendiente confirmar el flujo autenticado con el responsable; no se modificaron datos reales.


## 28/12/2026 — Inventario institucional, integración de prueba (NO PUBLICADA)

- Validación e importación real desde la planilla oficial corregida: 1.060 bienes (1.002 activos y 58 bajas), 42 estados de conservación «Sin especificar», 32 dependencias; sin códigos duplicados. Se creó y verificó la planilla privada de Soporte, con CONFIG, BIENES_BASE, ORIGEN y EVENTOS; origen intacto. No se realizaron escrituras de inventario en Firestore.
- Apps Script Inventario Institucional EETP 495: diagnóstico e inicialización completados. OAuth autorizado por el responsable institucional. La implementación web quedó pendiente al devolver Google un 404 en el retorno de la última autorización. No repetir inicialización; no publicar hasta validar URL /exec.
- Borrador frontend conserva diseño, flujo del piloto y conmutador claro/oscuro; permisos por dependencia, historial, búsqueda, filtros, CSV/PDF, enlaces Soporte/Docente/Docente de Apoyo/Gestión. Alumno excluido. Acceso total Soporte y responsable Taller de su propia dependencia. Catálogos y permisos centralizados. Los responsables aún no se configuraron.
- Revisión PWA v25 preparada, sin datos en almacenamiento local ni caché. Manual 4.1 vigente en producción; guía de prueba en docs/inventario/INTEGRACION.md. Actualizar PDF definitivo al publicar.
- Pruebas: 406/406 en el borrador (400 regresiones + 6 nuevas de integración), 9/9 backend con fuente real en entorno aislado. Pendientes: pruebas de sesión real, endpoint, visual responsive/modos y PDF real, respaldo/operación, publicación y verificación en producción. El navegador de pruebas local no arrancó por binario Chromium ausente; no se declara revisión visual completada.
- Este cambio debe permanecer en una rama de prueba. main y producción mantienen la revisión v24 y el manual edición 4.1 hasta validar y aprobar la integración.

### Continuación — autorización y servicio verificados

- La implementación Web App se completó correctamente después del 404 de retorno, con versión 1 de Apps Script. La llamada API GET sin sesión devolvió HTTP 200 y `{ok:true,version:2026-12-28-INVENTARIO-1}`. POST anónimo que intentó listar como Soporte devolvió HTTP 200 y `{ok:false,error:Acceso no autorizado.}`; se verificaron cabeceras CORS con origen del sitio institucional. La planilla sigue privada y sin cambios de permisos.
- Se configuró URL pública del servicio (no es la URL de la base privada) en inventario/inventario.js y se repitieron 406/406 pruebas. El borrador ya permite prueba local con la sesión institucional; quedan pendientes pruebas autenticadas y visuales, actualización del manual y publicación. No modificar ni mezclar main hasta aprobar.


### 28/12/2026 — Integración de prueba autorizada para producción

- El responsable probó desde la laptop en `localhost:8765/inventario/`: se reconoció el portal Soporte, pero App Check devolvió `appCheck/recaptcha-error`. Se decidió expresamente probar directamente en el dominio institucional, sin agregar excepciones de localhost, tokens de depuración ni alterar App Check/Firestore, autenticación o reglas de seguridad. Se mantiene la integración identificada como prueba; las operaciones reales se harán únicamente con autorización institucional.
- Se habilitan enlaces Inventario institucional en Soporte, Docente, Docente de Apoyo y Gestión; Alumno excluido. Se conserva comportamiento, diseño, tema institucional, CSV y PDF. No se modifican los módulos académicos ni los datos preexistentes. Se mantiene la base privada ya importada (1.060 bienes) y los permisos de servidor. Se añade `noindex` a la vista de inventario.
- Manual de Usuario edición 4.2 (28/12/2026), 14 páginas: capítulo 9 de inventario en integración de prueba, índice/paginación/edición actualizadas, diseño anterior preservado; enlaces versionados en login y cinco portales. Guía Markdown actualizada. Revisión PWA v25 para esta publicación; el inventario continúa sin almacenamiento de bienes ni datos privados en caché.
- Validación previa: 406/406 pruebas web/Node (400 regresiones + 6 integración) y 9/9 del backend en entorno aislado, sintaxis de JS y SW correcta. PDF 14 páginas verificado, cuerpo de páginas 3–12 idéntico y capítulos originales conservados. GET de Apps Script confirmado y POST anónimo rechazado. Las pruebas autenticadas de sesión real, permisos, responsive/modos y exportación PDF quedarán a cargo del responsable desde producción. El entorno local de ejecución no dispone de navegador Chromium funcional. No realizar altas, bajas o traslados ficticios sobre bienes reales.
- Publicación de la fase de prueba autorizada por el responsable el 28/12/2026; queda pendiente verificación de GitHub Pages en producción y validación funcional con Soporte.

- **Publicación verificada (28/12/2026):** PR #107 fusionada en `main` (merge `6cafa67c8fda74d058d1b1a38dc54b71de0f1ab7`), ejecución GitHub Pages `52372562523` completada con éxito. Se descargaron diez recursos del dominio institucional (HTML/JS de inventario, los cinco portales, login, SW y Manual PDF 4.2): todos HTTP 200 e idénticos byte por byte a los archivos probados. Apps Script v1 respondió GET con versión y POST anónimo con acceso no autorizado. La integración está disponible en producción, en fase de prueba. Se requiere validación interactiva autenticada de Soporte y posteriormente demás roles, PC/celular, ambos temas y PDF; no se realizaron escrituras reales. Las PWA instaladas deberán aplicar «Actualizar ahora» para v25.


## 2026-12-28 — Corrección de autenticación del inventario (Apps Script v2)

- El responsable ingresó desde la PWA en producción con rol Soporte. El inventario mostró «No se pudo validar la autorización institucional». El servicio de inventario recibía la solicitud, pero la comprobación de identidad con la clave web devolvía HTTP 403 (`PERMISSION_DENIED`, `ACCESS_DENIED`). Se reprodujo desde Apps Script con un token ficticio, sin consultar datos reales.
- Se contrastó el patrón de los servicios institucionales existentes: S.I.M.E. utiliza una clave de servidor distinta de la del sitio, almacenada en propiedades privadas. Se configura `FIREBASE_API_KEY` en las propiedades del Apps Script de inventario, sin modificar las propiedades de los servicios existentes ni `INV_STORE_ID`. La comparación con el token ficticio devuelve ahora HTTP 400 `INVALID_ID_TOKEN`, el rechazo esperado; no se exponen claves ni se registran tokens. El servicio mantiene el envío de App Check, la validación de identidad, revocación y perfil, y las reglas de acceso existentes. Se diferencian fallas de identidad, perfil y consulta con mensajes que solo contienen etapa y estado HTTP; no se incluye contenido de respuestas ni credenciales. Se retira la función temporal de diagnóstico.
- Se valida **408/408 pruebas web/Node** (dos nuevas de configuración de clave, rechazo seguro y conservación de los encabezados Firebase) y **9/9 pruebas del backend** en entorno aislado. No se modifican bienes, permisos institucionales, datos, reglas de Firestore, módulos académicos, diseño, PWA v25 ni manual edición 4.2.
- **Implementación verificada:** Apps Script `2026-12-28-INVENTARIO-2` publicado como versión 2 sobre la misma URL `/exec`, con el mismo propietario y acceso de llamada. GET devuelve versión 2; POST anónimo sigue rechazado con «Acceso no autorizado». Pendiente comprobación autenticada del responsable desde PWA mediante «Actualizar inventario» y posterior validación de los demás roles y operaciones.


## 2026-12-28 — Inventario: responsables múltiples, cuota de Firestore y contraste (PWA v26)

- El responsable confirma la visualización inicial del inventario desde producción y comunica que se agotó la cuota diaria de Firestore; no se atribuye el agotamiento al inventario sin medir el consumo del proyecto. Se acuerda que una dependencia puede tener varios responsables docentes de Taller, manteniendo acceso total de Soporte, consulta global y edición/traslados solo en dependencias autorizadas. Gestión y demás docentes siguen en consulta; el resto solicita traslados por correo a Soporte.
- El modal de Permisos permite seleccionar varios docentes con casillas, búsqueda local y contador de seleccionados; desmarcar retira el permiso. La tabla presenta todos los responsables y permite buscar por cualquiera. Se conserva el diseño del piloto, el botón sol/luna y los modales institucionales. Responsables actuales, incluidos los de eventos v1/v2, se interpretan como listas sin reescribir ni borrar historial. Se guarda un único evento bajo el mismo bloqueo y revisión; una versión anterior no puede sustituir accidentalmente una lista múltiple. Las designaciones admisibles se limitan defensivamente a 50 por dependencia.
- Cuota: los bienes y responsables permanecen en la planilla privada; no se realiza ninguna escritura de inventario en Firestore. Filtros, búsqueda, paginado y exportaciones siguen trabajando con los datos en memoria. La lista de docentes elegibles se reutiliza hasta 10 minutos en memoria de la sesión de Soporte (actualización manual disponible); el servidor verifica solo las nuevas designaciones, compartiendo una lectura del ciclo para todas ellas. Las consultas institucionales de autenticación/perfil y la comprobación activa de Taller de cada responsable se mantienen, sin cachear autorizaciones. No se realizaron lecturas/escrituras reales de Firestore para estas pruebas.
- Por pedido adicional del responsable, se refuerza el contraste: texto principal blanco en tema oscuro, texto oscuro en tema claro, secundarios, encabezados, etiquetas, avisos, enlaces, formularios, estados y botones legibles. Se mantiene la paleta semántica; controles nativos adopten el tema con color-scheme. Se comprueban estáticamente contrastes de texto de al menos 4,5:1 en los pares de superficies comprobados y adaptación responsive de lista/scroll. Sin navegador local funcional, la revisión visual real de PC/celular y temas queda pendiente con el responsable.
- Manual edición 4.3, 14 páginas, diseño conservado y capítulo 9 actualizado; enlaces versionados en seis accesos. PWA v26. Pruebas: **413/413 web/Node** y **9/9 backend** aisladas, incluidas compatibilidad de historial, acceso de dos responsables, retiro de permisos, costo de validaciones nuevas, reutilización temporal de lista y contraste. No se modifican módulos académicos, reglas de Firestore, cuentas, ni bienes reales.
- Apps Script v3 publicado en la misma URL con propietario/acceso de llamada sin cambios. GET HTTP 200 reporta `2026-12-28-INVENTARIO-3`; POST anónimo rechazado. Pendiente verificación de GitHub Pages y prueba autenticada con Soporte cuando se restablezca la cuota.

- **Publicación verificada (28/12/2026):** PR #110 integrada en `main` (merge `c9a1b9c1f2010821a65365e62afa4824c28bb598`), GitHub Pages ejecución 52408937575 completada con éxito. Los diez recursos públicos comprobados (HTML y JS de Inventario, SW v26, PDF edición 4.3 y seis accesos al manual) respondieron HTTP 200 y coincidieron byte por byte con los archivos probados. Backend v3 verificado sin autenticación: GET informa versión y POST anónimo es rechazado. Sin lecturas/escrituras reales de Firestore ni modificación de bienes durante estas pruebas. Pendiente aceptación visual y funcional autenticada en PC/celular una vez restablecida la cuota, y medición del consumo real. Actualizar PWA con «Actualizar ahora».


## 2026-12-28 — Inventario: acceso único y responsables por designación (PWA v27)

- El responsable detecta dos enlaces en Portal Docente: «Inventario Escolar» exclusivo de Taller apuntaba a la planilla original, y «Inventario institucional» apuntaba a la integración nueva en el pie del menú. Se confirma que debe quedar un único enlace lateral en la posición original, «Inventario Escolar», disponible para todos los docentes; también se coloca en el menú lateral de Gestión y Docente de Apoyo, retirando los duplicados del pie. La tarjeta antigua de inicio docente también apunta a la nueva integración (nunca a la planilla original), mediante navegación normal en la misma ventana/PWA. Soporte conserva su acceso y Alumno no tiene enlace ni autorización. El buscador de herramientas incluye el enlace de Docente de Apoyo; no se modifican las demás herramientas de los portales.
- Tras aclarar expresamente el alcance, el responsable decide que Soporte pueda designar individualmente a cualquier integrante activo del personal institucional: docente de Taller o de otras asignaturas, Docente de Apoyo, Gestión y Soporte. Únicamente edita/solicita/recibe traslados en las dependencias designadas; quien carece de designación consulta y exporta PDF/CSV, y solicita traslados por correo a Soporte. Soporte mantiene acceso total y exclusividad para designar responsables y administrar catálogos. Alumno, cuentas inactivas/vencidas y perfiles incompatibles quedan excluidos. No se designa automáticamente a nadie: se preservan los responsables existentes, ahora vinculados a la cuenta activa independientemente de sus asignaciones de Taller. Se mantiene el historial y los múltiples responsables, con el mismo máximo preventivo de 50.
- Backend v4 (`2026-12-28-INVENTARIO-4`), misma URL y propiedades privadas. Cada petición valida identidad, App Check, perfil activo y rol institucional; las dependencias autorizadas se obtienen de los responsables registrados en Sheets. Se eliminan las lecturas del ciclo y asignaciones de Taller para controlar edición. La nómina de personal se obtiene solo al abrir el formulario de Permisos, con una consulta Firestore por los roles `rol`/`roles`, proyección limitada y filtro de elegibilidad; no consulta estudiantes ni asignaciones. Se conserva caché de interfaz de 10 minutos y actualización manual, verificación de perfiles nuevos al guardar y validación viva por operación. No se amplían reglas Firestore ni se escriben bienes o permisos en Firestore. No se realizaron lecturas/escrituras reales de Firestore ni cambios en bienes o designaciones durante la prueba.
- El modal permite buscar por nombre, correo o rol y muestra los roles institucionales. Conserva diseño, temas, modal, PDF y procedimientos de traslados/bajas. Manual edición 4.4, 14 páginas, con capítulo 9 y accesos ajustados; revisión PWA v27. Validación: **415/415 pruebas web/Node y 9/9 backend** aisladas, navegación única, roles y consulta de solo lectura, aislamiento por dependencia, revocación, filtros de nómina y contraste; visual del PDF revisada. No se dispone de Chromium local funcional: aceptación interactiva en PC/celular y verificación de la consulta real de perfiles/consumo pendientes hasta recuperar cuota.
- Apps Script v4 guardado y publicado en la implementación existente; código privado coincide byte por byte con el probado. GET HTTP 200 informa versión 4; POST anónimo HTTP 200 devuelve «Acceso no autorizado». Pendiente verificación de GitHub Pages.

- **Publicación verificada (28/12/2026):** PR #112 integrada en `main` (merge `c730207bf7271830e3f9592ae2ba02ee6fea0416`), GitHub Pages ejecución 52412476824 completada con éxito. Once recursos públicos (seis accesos, Inventario HTML/JS v3, navegación Docente de Apoyo, PDF edición 4.4 y SW v27) respondieron HTTP 200 y coincidieron byte por byte con las versiones probadas. La prueba anónima del backend v4 confirmó que conserva el rechazo de solicitudes no autorizadas. Sin lecturas/escrituras reales de Firestore; pendiente prueba autenticada de la nómina, edición y consulta PDF en PC/celular, y medición de cuota cuando se restablezca. Actualizar la PWA instalada con «Actualizar ahora».


## 2026-12-28 — Aviso de actualización PWA: corrección responsive y contraste (v28)

- El responsable muestra una captura del ingreso en celular: el aviso «Actualización disponible» se superpone con el selector de tema y el botón aparece sin el estilo institucional. El aviso se insertaba antes de `.login-card`, dentro de `.login-form-side`, cuyo selector sol/luna tiene posición absoluta. La hoja CSS publicada v4 sí contiene los estilos; no se puede confirmar la causa de que el dispositivo no los aplicara (posible caché o carga incompleta).
- Se incorpora un ancla explícita para el aviso en el ingreso, dentro de la tarjeta luego de la fila del escudo y antes del contenido de acceso, fuera del área del sol/luna. El fallback también contempla HTML anterior sin ancla. Inventario obtiene su propia ancla dentro del contenido y carga la hoja común PWA que faltaba en esa pantalla. Los demás portales conservan la ubicación antes del área de trabajo.
- Aviso en flujo normal, ancho limitado, fondo, borde y texto de alto contraste en ambos temas, sin solapar formularios; botón institucional con altura táctil mínima de 48 px, ancho completo en pantallas de hasta 770 px y texto adaptable. Se versionan CSS v5 y JS v4 en las catorce páginas que registran la PWA, para evitar reutilizar las versiones anteriores del navegador. Se conserva el botón único «Actualizar ahora», los mensajes de guardado, la confirmación de activación, los reintentos y las protecciones frente a múltiples ventanas. Sin cambios de autenticación, datos, Inventario, reglas de Firestore ni comportamiento de recarga. El manual edición 4.4 permanece vigente por ser un ajuste visual.
- Validación: **417/417 pruebas web/Node** (40/40 específicas de PWA). Dos regresiones nuevas sobre anclas, fallback, versiones, flujo, tamaños táctiles y contraste mínimo 4,5:1 en ambos temas. Se validan los recorridos previos de actualización y limpieza de cachés, con revisión v28. No se dispone de Chromium local ejecutable: pendiente confirmación visual interactiva del responsable en móvil y escritorio; no se consumió cuota de Firestore. Pendiente publicar y verificar recursos públicos.

- **Publicación verificada (28/12/2026):** PR #114 integrada en `main` (merge `7cb5144e1345175535deb9bcb4663fe18993668f`), GitHub Pages ejecución 52413950908 completada con éxito. Los 17 recursos públicos comprobados (14 HTML, CSS PWA v5, JS PWA v4 y SW v28) respondieron HTTP 200 y coincidieron byte por byte con las versiones probadas. No se realizaron operaciones autenticadas ni consultas a Firestore. La revisión visual interactiva del nuevo aviso queda pendiente para una actualización posterior a la carga de estos recursos, en celular/computadora y ambos temas.


## 2026-12-29 — Inventario: mantenimiento de catálogos, PDF por dependencia y acceso privado

- Soporte administra las cuatro listas (Descripciones, Procedencias, Dependencias y Estados de conservación) desde Catálogos: Agregar, Editar y Eliminar con modales institucionales y validación tanto en cliente como en servidor. Comparación de nombres insensible a mayúsculas, minúsculas, tildes y espacios repetidos; conservación dinámica, sin modificar las situaciones patrimoniales Activo/Trasladado/Baja. Eliminar una opción en uso exige reemplazo existente y registra el cambio en los bienes afectados, incluso históricos. Una dependencia con bienes, traslados o responsables no se elimina, y editar su nombre conserva el código. Se mantienen roles y designaciones existentes.
- Operaciones compactas y atómicas en EVENTOS de la base privada Sheets, bajo bloqueo y revisión; BIENES_BASE, ORIGEN e historial previo intactos. No se agregan consultas a Firestore ni se escriben bienes allí. Se preservan autenticación y App Check. El servidor devuelve la URL de la nueva planilla privada solo para Soporte; botón Abrir Google Sheets abre en otra pestaña, sin modificar la compartición. La planilla es un registro técnico de base/eventos; usar la interfaz para cambios operativos.
- **Corrección real verificada:** normalizarPrograma39 (8:21) eliminó una variante «programa 39» del catálogo, actualizó 1 bien, 499 registros quedaron con «Programa 39», total 1.060 sin cambios; revisión 13. La planilla original no fue alterada. actualizarAulaNorteBis (8:24): comprobó que AINb no tenía bienes ni traslados; cambió la dependencia a «Aula Norte Bis», código AUB, conservó sus 2 responsables, total 1.060 registros; revisión 14. Primer correlativo AUB - 0001. Ambos eventos quedan registrados y son idempotentes; no se consumió cuota Firestore para las migraciones.
- PDF: exporta todos los resultados filtrados (no únicamente los de la página visible), separados por dependencia con título, código, recuento y encabezado repetible; sin forzar saltos de página entre espacios. CSV sin cambios. Controles de catálogo adaptados a pantallas pequeñas y colores institucionales claro/oscuro. Manual edición 4.5, 14 páginas, capítulo 9 actualizado; PWA v29. Apps Script versión 6 en la misma implementación, código privado verificado por SHA-256 f91c34a857b27964fe072fc2000de64fc8ac9e445f820ab74aec519d5b4f94b0, sin cambiar permisos.
- Validación aislada: **421/421 pruebas web/Node y 13/13 backend** (incluidas regresiones de permisos, catálogos, historial, numeración, reubicación de dependencia, filtrado y agrupación PDF, enlaces exclusivos y PWA). PDF de manual revisado visualmente. Pendiente prueba visual interactiva del PDF de inventario, catálogos y enlace privado en sesiones reales de PC/celular; no se dispone de Chromium local ejecutable. Pendiente publicación y verificación GitHub Pages.

- **Publicación verificada (29/12/2026):** PR #116 integrada (merge d376539789f753c24836a5a21c8c8593a90a6d71), GitHub Pages ejecución 52510656599 completada con éxito. Diez recursos públicos (Inventario HTML y JS, seis portales/ingreso, SW y manual PDF) HTTP 200 y coincidencia byte a byte con lo probado. Backend v6 GET HTTP 200 y POST anónimo rechazado, sin lecturas de Firestore.

## 2026-12-29 — Inventario oficial del ciclo lectivo 2027

- Por decisión del responsable, el nuevo inventario es el registro oficial desde 2027. Se cambia la leyenda de integración de prueba por «Inventario institucional · Registro oficial» y «Vigente desde el ciclo lectivo 2027»; mismo criterio en el pie de los PDF y capítulo 9 del Manual de Usuario, edición 4.6 (14 páginas). Se ajusta la fila superior del inventario para que título y botones se apilen correctamente en celulares, con ancho legible y controles táctiles. No cambia el almacenamiento, permisos, traslados, números de pieza ni dato alguno. PWA v30, inventario.js v5. **422/422 pruebas web/Node aprobadas**, 13/13 backend aisladas; manual revisado visualmente. Pendiente verificación de publicación y aceptación interactiva del responsable.

- **Publicación verificada (29/12/2026):** PR #117 integrada en main (merge 89173ed606a511bb4c017e3964e292736f1e0082); GitHub Pages ejecución 52511194110 completada con éxito. Los 10 recursos públicos (HTML/JS del Inventario, seis accesos, SW v30, PDF edición 4.6) respondieron HTTP 200 y coincidieron byte por byte con lo probado. Prueba aislada adicional del informe completo sobre la copia de importación: 1.060 filas, agrupadas en las 11 dependencias con bienes, sin omisiones por paginación. Pendiente aceptación visual interactiva en dispositivos y prueba autenticada de las operaciones de catálogo/enlace/PDF. No se consumió cuota Firestore en estas verificaciones.
- **Pendiente de conciliación al inicio de 2027 (acordado con Soporte):** comparar la planilla histórica oficial con la instantánea ORIGEN preservada durante la importación, identificar altas/cambios posteriores por número de pieza y dependencia (contemplar la equivalencia AINb→AUB y las procedencias normalizadas), contrastar con los eventos ya registrados en la nueva base; revisar las diferencias con Soporte antes de importar exclusivamente las altas o modificaciones validadas. No reemplazar la base nueva, no eliminar bienes por ausencia en la planilla antigua, no revertir traslados/bajas/designaciones. Tras la conciliación, cerrar el registro anterior y utilizar exclusivamente el Inventario institucional como definitivo. No se ejecutó importación adicional.

## 2026-12-29 — Vista legible de Inventario en Google Sheets

- Aprobado por Soporte: la acción «Abrir Google Sheets» lleva a INVENTARIO ACTUAL, dentro de la misma base privada, con 24 columnas de consulta, orden por dependencia/número, filtros, cabecera fija y fecha/revisión de actualización. Se incluyen bajas y traslados para conservar la trazabilidad. Las cuatro hojas técnicas CONFIG, BIENES_BASE, ORIGEN y EVENTOS permanecen ocultas sin eliminar ni alterar sus datos. Protección de advertencia para la vista; las modificaciones se realizan desde la aplicación. No se cambió la compartición: continúa privada de Soporte.
- Se implementó la proyección de la revisión ya reconstruida, al guardar los eventos y con recuperación al consultar desde Soporte, sin lecturas/escrituras adicionales de Firestore; si falla la vista, no se pierde el evento registrado. No se agregan disparadores ni permisos. Se conserva el endpoint y la autenticación de la versión anterior. Sin modificar la lógica de alta, traslado, baja, catálogos o responsables.
- Inicialización real y comprobación visual en Sheets: revisión 15, 1.060 registros, 1.002 activos, 58 bajas, 0 trasladados; las 4 hojas técnicas ocultas, 24 columnas y filtros. Se desplegó Apps Script v7 (29/12/2026); misma URL. No se hizo una alta/baja/traslado ficticio en producción. Prueba aislada de proyección con todos los registros importados y 24 campos: 14/14 backend; regresión portal 424/424. PDF manual edición 4.7 (14 páginas) revisado visualmente; PWA v31 y enlaces actualizados. Se mantiene pendiente conciliación con planilla anterior al iniciar 2027. Pendiente confirmación autenticada de actualización posterior a un movimiento real desde Soporte y verificación Pages.

- **Publicación verificada (29/12/2026):** PR #119 integrada en main (merge 1d51fbbcd1a97a73ec50b4bd0523c2a01f927f9a), GitHub Pages ejecución 52518502812 completada con éxito. Ocho recursos actualizados (SW v31, seis páginas de acceso y PDF edición 4.7) HTTP 200 y coincidencia byte a byte. Servicio Apps Script v7 GET HTTP 200, POST sin autorización rechazado sin consultas Firestore. La vista real de Sheets quedó comprobada con cuenta Soporte: 1.060 registros, filtros y cuatro hojas técnicas ocultas; compartición privada. Pendiente la prueba de sincronización posterior a una operación real (no se alteró el inventario para probar).
- **Prueba real confirmada por Soporte (29/12/2026, 09:16:15):** el responsable registró un alta desde el portal; se comprobó directamente en la hoja privada INVENTARIO ACTUAL el cambio de revisión 15 a 16 y de 1.060 a 1.061 registros, actualizado automáticamente. Las cuatro hojas técnicas siguen ocultas. No se agregó ningún bien de prueba ni se disparó ninguna consulta Firestore adicional para comprobar la vista. Queda validada la actualización automática tras un alta real.

## 2026-12-29 — Separación visual de Reemplazos Docentes en Gestión

- A pedido de Soporte, se agregó separación vertical únicamente entre los tres recuadros visibles «Registrar reemplazo temporal», «Reemplazos de Preceptoría» y «Reemplazos registrados» del Portal Gestión: 24 px en escritorio y 16 px hasta 770 px. No cambia la estructura de los formularios, sus identificadores, distribución interna, permisos, consultas ni datos. El CSS usa hermanos visibles para respetar los paneles ocultos por permisos.
- Verificación local en Chromium sobre el HTML y CSS del portal, con scripts y red externa desactivados y vista de prueba sin datos autenticados: 1440 y 390 px, modo claro y oscuro, separación exacta 24/16 px sin desbordamiento de contenedores y conservando el desplazamiento interno de la tabla; también se comprobó el caso de un panel intermedio oculto. **425/425 pruebas web/Node aprobadas**. Se versiona el CSS y la PWA pasa a v32. No corresponde actualizar el Manual 4.7 porque no cambia ninguna funcionalidad ni los pasos de uso. Sin operaciones Firestore. Pendiente verificación de GitHub Pages.

- **Publicación verificada (29/12/2026):** PR #122 integrada en main (merge a09522db667fdc36951c1c026519aa550a999170), GitHub Pages ejecución 52525904047 completada con éxito. Portal Gestión HTML, CSS de Gestión y SW v32 respondieron HTTP 200 y coincidieron byte a byte con los archivos probados. Pendiente aceptación visual desde la sesión real de Asistente Administrativo; no se realizaron operaciones autenticadas ni se consumió Firestore durante la verificación.

## 2026-12-29 — Gestión múltiple de cursos de Preceptoría desde Soporte (PWA v33)

- Pedido acordado: una única preceptoría activa por curso. Soporte selecciona una persona, marca los cursos que tiene a cargo y desmarca los que deja; no hay reasignación automática. Para trasladar una responsabilidad, primero desasigna el curso de la persona anterior, guarda y después lo asigna a la nueva. Los cursos ocupados indican quién los tiene y están bloqueados hasta su desasignación.
- Desde «Gestionar» en el listado o seleccionando cargo Preceptor/a y persona en el formulario, se abre el modal institucional con casillas agrupadas por año, selección vigente y resumen de altas/bajas. Las asignaciones desmarcadas pasan a INACTIVO sin eliminar documentos, las anteriores inactivas se reactivan cuando corresponde; sólo se crean registros nuevos si no existe uno reutilizable. Las autoridades y demás referentes mantienen su recorrido anterior.
- Se utiliza el catálogo y listado ya cargados; al guardar, una consulta fresca al servidor sobre referentes verifica el estado y los conflictos, y sólo cuando hay altas se comprueba el perfil de la persona. Se escribe un único lote atómico limitado a los documentos modificados; no se relee la colección después del guardado. No se cambian reglas de Firestore, perfiles, otros módulos ni datos existentes. El flujo está diseñado para que Soporte realice las asignaciones secuencialmente; la validación previa no constituye un bloqueo global entre dos sesiones de Soporte concurrentes.
- Pruebas: **432/432 aprobadas**, 7 nuevas sobre planificación de asignaciones (traspaso manual, conflictos, cambios de estado, historial, perfiles inactivos, registros legados y duplicados preexistentes). Chromium local con Firebase simulado, sin operaciones reales: recorrido completo de desmarcar, guardar, abrir otra persona, marcar y guardar, verificando dos lotes y dos consultas frescas, una comprobación de perfil, 1440 × 900 y 390 × 844, temas claro y oscuro; controles visibles y sin desbordamiento horizontal. Se conserva el modal institucional, sin diálogos nativos.
- Manual de Usuario actualizado a edición 4.8 del 29/12/2026 (14 páginas; instrucciones de Preceptoría en página 12 y enlaces de todos los portales versionados); PWA v33. Pendiente verificación del despliegue GitHub Pages.

- **Publicación verificada (29/12/2026):** PR #124 integrada en main (merge 05c9c64f33e993073eee5411e28fac9d0f6fb0e6), GitHub Pages ejecución 52531218040 completada con éxito. HTTP 200 y coincidencia byte por byte para los seis HTML con el acceso al manual, JavaScript de Referentes, módulo de planificación, CSS específico, SW v33 y PDF edición 4.8 (11 archivos). No se realizaron consultas ni escrituras en Firestore de producción; queda pendiente la aceptación del responsable desde una sesión autenticada de Soporte.

## 2026-12-29 — Orden alfabético del filtro Dependencia de Inventario (PWA v34)

- El responsable solicita ordenar por nombre las opciones de «Dependencia» en los filtros de Bienes registrados. Se aplica orden en español, sin distinción de mayúsculas/acentos y con orden numérico natural para aulas (Aula 2 antes de Aula 10), exclusivamente sobre una copia del catálogo cargado. «Todas las dependencias» permanece al principio; se conservan los valores/códigos, selección previa, filtro efectivo, permisos y demás desplegables.
- No se modifica la planilla privada, Apps Script, datos, códigos de las dependencias, catálogos ni Firestore; no se introduce ninguna consulta. El manual 4.8 permanece vigente porque no cambia ninguna funcionalidad ni paso de uso. Se versiona inventario.js?v=6 y PWA v34.
- Validación: **433/433 pruebas web/Node aprobadas** (una nueva para orden español y numérico, opción inicial, selección, consulta por código, roles y no mutación del catálogo/orden de traslados). Chromium local con datos simulados (sin petición a producción) en 1440 × 900 y 390 × 844, claro/oscuro: orden y filtrado correctos, desplegable dentro del viewport sin desbordamiento horizontal. Pendiente verificación del despliegue GitHub Pages.

- **Publicación verificada (29/12/2026):** PR #126 integrada en main (merge 7290c6c193dc34b2f43ac5b01ed0f3f0f6dd2ab6), GitHub Pages ejecución 52585624916 completada con éxito. Los tres recursos públicos (HTML del Inventario, JavaScript v6 y SW v34) respondieron HTTP 200 y coincidieron byte por byte con los probados. No se accedió a datos reales ni se consumió Firestore; queda la aceptación visual del responsable en su sesión.

## 2026-12-29 — Altas múltiples de bienes iguales y dependencias ordenadas en Alta (PWA v35)

- Pedido acordado: en el modal Alta de bien, desplegable Cantidad del 1 al 10, por defecto 1. El número automático muestra el código o rango previsto y el botón indica cuántos bienes se registrarán. Cada alta conserva el comportamiento individual para cantidad 1; Editar no contiene el selector. Las dependencias autorizadas aparecen ordenadas por nombre en español y orden numérico natural, conservando la preselección anterior. No cambia el diseño general ni la política de permisos.
- Se implementa en Apps Script v8 la acción independiente alta-multiple para 2–10 enteros estrictos; aviso de capacidad altaMultiple en respuesta autenticada para evitar que una interfaz nueva envíe una operación a un backend anterior. Se valida una vez la autorización y los campos, bajo el bloqueo de script y revisión existentes. Se asignan correlativos desde el máximo histórico de la dependencia, sin reutilizar bajas o traslados. Un evento compacto en una sola fila conserva los campos comunes y las identidades individuales; al reproducirlo cada bien tiene UUID, número, ficha e historial propios, de modo que se puede editar/trasladar/dar de baja de forma independiente. Idempotencia existente y actualización de la vista una vez; no se cambia Firestore, la planilla de origen, los datos ni sus permisos. Las versiones anteriores a v8 no pueden interpretar nuevos eventos múltiples: conservar su reproducción ante cualquier reversión.
- Backend v8: se coteja código del proyecto real con repositorio (excepto ID de origen privado), se guarda y despliega la versión 8 en la misma URL y con los mismos permisos. GET HTTP 200 confirma 2026-12-29-INVENTARIO-8; POST anónimo HTTP 200 con ok:false y Acceso no autorizado. No se ejecutaron altas reales ni migraciones; no se consumió Firestore de producción.
- Validación: **438/438 pruebas web/Node aprobadas** (5 nuevas, incluyendo correlativos e identidad individual, edición posterior, permisos y validación estricta, hasta 10 con texto extenso y evento compacto, relectura, una fila/idempotencia/revisión, orden y compatibilidad del modal). Chromium local con backend simulado, 1440×900 y 390×844, claro y oscuro: cantidad 1–10, previsión de 5 correlativos, cambio de dependencia, acción única, alta singular, edición sin cantidad y opciones autorizadas; sin desbordamiento horizontal del modal. Manual 4.9 (14 páginas, página 14 y vínculos de los portales actualizados); PWA v35. Pendiente publicación y comprobación de GitHub Pages.

- **Publicación verificada (29/12/2026):** PR #128 integrada en main (merge 00e57aa394e6ffe843fa78eb5e32d2a9da89dca6), GitHub Pages ejecución 52589507756 completada con éxito. HTTP 200 y coincidencia exacta de los diez recursos públicos: HTML/JS de Inventario, SW v35, seis accesos al manual y PDF edición 4.9. Backend v8 verificado en la misma URL. Pendiente aceptación del responsable en una sesión real, sin altas de prueba en la base oficial ni consultas autenticadas a Firestore.

## 2026-12-29 — Corrección definitiva del código de Aula Norte Bis (ANB)

- Corrección solicitada por Soporte: Aula Norte Bis mantiene su nombre, pero el código pasa de AUB a ANB. Se utiliza el catálogo de la base privada, sin modificar los datos de la planilla de origen ni los portales. La función exclusiva de mantenimiento `corregirCodigoAulaNorteBis` valida bajo bloqueo la ausencia de bienes y traslados (incluido historial) y la inexistencia de colisión del destino; conserva las designaciones. Registra una sola fila de eventos con los tipos existentes del backend v8 y es idempotente.
- **Ejecución real comprobada (15:57):** Apps Script informó ok:true, 1.066 registros íntegros, 2 responsables conservados, revisión 24, vista privada actualizada y siguiente número ANB - 0001. Sin altas de prueba ni operaciones sobre Firestore. Equivalencia para la conciliación futura: AINb → AUB → ANB.
- **440/440 pruebas web/Node aprobadas**, dos nuevas para corrección, conservación, rechazo ante dependencias no vacías o colisiones, idempotencia y correlativos. Se mantiene la implementación web v8, PWA v35 y Manual 4.9: no cambia la funcionalidad, la interfaz ni el diseño responsive/modos de color. El nuevo código de mantenimiento queda versionado; no requiere despliegue nuevo de Apps Script porque la versión activa reproduce los tipos de eventos empleados. Producción: base privada corregida y verificada mediante relectura y registro; pendiente aceptación visual de Soporte en la aplicación real.

## 2026-12-30 — Gestiones Alumnos (PWA v36)

- A pedido de Soporte, se incorpora «Gestiones Alumnos» en Recursos del Portal Alumnos, disponible para todos los estudiantes autorizados, sin distinción de curso, grupo o ciclo (incluida Cursada Completa). Tres tarjetas estáticas enlazan a los PDF indicados por el responsable: Ficha Médica, Ficha Adhesión Familiar y Ficha Rematriculación. Se abren en pestaña nueva con aislamiento del origen. Los permisos sobre el archivo siguen dependiendo de Google Drive; se comprobó que los tres archivos existen y son PDF mediante metadatos, no se modificó la compartición y queda pendiente confirmar con una cuenta de alumno.
- Se reutilizan los estilos de Gestiones Docentes, con tres columnas en escritorio, dos en pantallas intermedias y una en móviles, ajuste de contraste del subtítulo y reglas de tema oscuro y foco. Se añade el panel al adaptador de navegación existente, con búsqueda del menú y navegación por hash. No se cambia la seguridad, perfil, reglas, servicios, Apps Script, datos o consumo de Firestore; no se ejecutaron operaciones contra la base real.
- Manual edición 5.0 (30/12/2026, 14 páginas): instrucciones de las tres fichas en página 5, edición y fecha actualizadas en PDF y Markdown, e índice de Inventario corregido para reflejar su condición de registro oficial. Vinculación versionada en los seis accesos; PWA v36, con política de caché sin cambios.
- Validación previa a publicación: **446/446 pruebas web/Node aprobadas** (seis nuevas: navegación y selección, enlaces exactos y aislados, acceso general incluido Cursada Completa, estilos/responsive/manual, ejecución del adaptador con DOM simulado y contraste AA de título y subtítulo). PDF de 14 páginas verificado por extracción y revisión visual de las páginas y encabezados. No se pudo ejecutar Chromium local por ausencia de su binario; queda pendiente la revisión visual interactiva en un dispositivo autenticado, así como los permisos efectivos de los tres PDF desde una cuenta de estudiante. Pendiente comprobar publicación GitHub Pages.

- **Publicación comprobada (30/12/2026):** PR #131 integrada en main (merge ddd1e1407436992e41f52c3feca442bfe91e8edc); GitHub Pages ejecución 52751032202 completada con éxito. Los 20 archivos del commit se cotejaron con sus hashes locales y la base de main sin diferencias ajenas al cambio. En el dominio de producción, la apertura sin sesión de /alumnos/ redirigió correctamente al login, que ya muestra el vínculo al Manual de Usuario con edición 5.0. No fue posible comprobar la revisión del SW directamente en el navegador por una restricción del cliente. Queda pendiente la aceptación interactiva del alumno, la comprobación visual real y la apertura de las tres fichas con sus permisos de Drive.

## 2026-12-30 — Baja Global: limpieza definitiva de registros individuales (Producción 11 / PWA v37)

- Soporte verificó el bloqueo de matrícula causado por documentos de resumen e historial de cuentas de prueba previamente eliminadas. Se acordó extender la Baja Global a todos los roles habilitados, conservar la baja administrativa como procedimiento distinto y preservar los documentos institucionales compartidos.
- Se preparó en el proyecto privado de Apps Script **Baja Global Usuarios EETP495**, sin implementar una versión nueva, el módulo `LimpiezaDefinitiva.gs` y su integración en los cuatro cierres (ALUMNO individual/masivo, DOCENTE, DOCENTE_APOYO e institucional/multirrol). La nueva versión de código borrador es Producción 11; se comprobó tras recargar el editor la coincidencia integral de ambos archivos guardados. La implementación anterior era la versión de Apps Script 12 del 26/12, backend Producción 10.
- La propuesta busca por claves SHA-256 exactas de los ciclos admitidos hasta el vigente, mediante consultas acotadas por ID; consulta también solicitudes, accesos, asignaciones, referentes, apoyos y reemplazos por campo de identidad. Revoca únicamente el acceso temporal de Preceptoría que referencia un reemplazo eliminado. El cierre exige perfil inactivo, misma identidad/creación, Auth ausente y precondición de actualización de cada documento: elimina en un commit el perfil y la auditoría de egreso de esa misma encarnación, junto a los vínculos individuales detectados. Reconsulta y no confirma éxito si persisten rastros o la lectura falla. Un lote atípico que excede el límite conservador queda bloqueado.
- No se amplían reglas de Firestore ni se exponen endpoints nuevos. Se mantienen las protecciones de cuentas especiales, bloqueo compartido, confirmaciones, autorización temporal de la baja masiva y conservación de informes/documentos académicos y asistencias compartidas según los recorridos existentes. No se purgan respaldos ni se borran calificaciones, documentos oficiales o historial de otros estudiantes; las autorías históricas necesarias se conservan. La auditoría egreso de encarnaciones anteriores no se puede localizar únicamente por correo sin fecha de creación; la limpieza de huérfanos preexistentes queda como revisión separada. No se garantiza anonimización absoluta.
- Interfaz: vista previa individual y masiva muestra los registros/vínculos detectados por el backend nuevo, sin sumar dos veces sus cifras; el resultado exige la verificación de ausencia cuando el nuevo backend devolvió ese plan. Se mantiene compatibilidad con Producción 10, sin nuevos estilos ni cambios de navegación. **449/449 pruebas web/Node aprobadas** (tres nuevas) y **19/19 pruebas específicas del módulo/patch privado** con Firestore y Auth simulados. No se pudo ejecutar el conjunto de reglas con emulador. Las pruebas reales controladas y la actualización de documentación y PWA se registran a continuación; no se realizaron bajas de cuentas reales.

- **Validación controlada real (30/12/2026):** se registró un alumno ficticio, matrícula 2° A/G1/ciclo 2027 con movimiento DE OTRA ESCUELA, cambio a G2, ingreso Google realizado por Soporte con la cuenta de ensayo y baja administrativa. La función privada de prueba, limitada al perfil ficticio inactivo y a su identidad exacta, ejecutó la misma ruta de backend que la baja individual. Primer ensayo: tres documentos detectados (resumen de ingreso, cambio de sección/grupo y acceso reciente); dos eliminados en el cierre atómico, el acceso en una etapa previa. Resultado: cero documentos individuales restantes, perfil ausente y Authentication ausente (existía antes). Se volvió a registrar y matricular el mismo correo sin conflicto, repitió el cambio de grupo y la baja; segundo ensayo: dos registros detectados y eliminados, cero restantes, perfil/Auth ausentes. La función temporal se retiró del editor antes del despliegue y se verificó el módulo original. No se incluyen identificadores de las cuentas de prueba en el repositorio.
- Manual edición 5.1 (14 páginas), capítulo 7.1 y seis enlaces versionados; PWA v37 y versión de recursos JS actualizada. Pruebas automatizadas web/Node 449/449 y módulo privado 19/19; el emulador de reglas no está disponible. Los recorridos de otros roles y de egresados se probaron con simulaciones, no con cuentas reales. La prueba no implica anonimización de registros oficiales compartidos o respaldos ni auditorías huérfanas de encarnaciones previas.

- **Implementación backend:** Apps Script confirmó la actualización de la implementación activa a versión 13 del 30/12/2026, backend Producción 11. Se conservó la URL de ejecución y los permisos existentes. Módulo exacto verificado mediante longitud y huella antes de publicar; función de ensayo retirada.

- **Publicación web comprobada (30/12/2026):** PR #133 fusionada en main (merge 2ca84b09701b5aa13e6801b1b59fb1b914a9822e), GitHub Pages ejecución 52801266141 completada con éxito. Se comprobó la coincidencia de los 19 blobs de main con los archivos locales verificados. El login público muestra el enlace versionado al Manual 5.1. La consulta GET directa del backend redirigió al contexto de Google y devolvió 404 en el navegador de verificación; Apps Script confirmó versión 13 en la URL de implementación existente y los dos ensayos reales se ejecutaron en el editor. No pudo inspeccionarse directamente el SW desde el navegador por restricción del cliente; v37 confirmado en main y en el despliegue exitoso. No se realizó una tercera baja ni se modificaron cuentas ajenas a la prueba.
