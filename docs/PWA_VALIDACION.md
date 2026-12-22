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
- Probar una versión posterior del worker con dos ventanas abiertas: la nueva versión espera hasta que las anteriores dejen de utilizarla. No debe recargar una pantalla ni cancelar una carga de datos. Cerrar las ventanas cuando no haya cambios pendientes.
- Para pruebas automatizadas: `node --test tests/publico/responsive-pwa.test.cjs tests/publico/pwa.test.cjs`.

## Pendientes de los bloques siguientes

El bloque 03 incorpora persistencia opcional y bloqueo de la vista al desconectar; no sustituye los controles de escrituras ya iniciadas de Firestore. El manejo final de actualizaciones de interfaz y las pruebas físicas/autenticadas siguen pendientes antes de publicar.

Las pruebas de navegador y dispositivo físico son requisito para validar y fusionar la PR. No publicar ni editar reglas o datos productivos para simular casos.

## Bloque 03: sesión personal y seguridad

- En inicio de sesión, comprobar que la opción se ofrece desmarcada. Elegirla solo para un dispositivo de prueba personal protegido.
- Verificar con cuenta ficticia autorizada DOCENTE, DOCENTE_APOYO y ALUMNO: cerrar y abrir aplicación, validar que no vuelve a pedir Google mientras la sesión sea válida; verificar que no se extiende por una simple recarga o desbloqueo y que el límite es 12 h de inactividad real.
- Sin seleccionar la opción, verificar 15 min de inactividad y pérdida de sesión al cerrar la sesión de navegación; comprobar lo mismo en roles de Soporte/Gestión y cuentas DOCENTE con rol privilegiado o Preceptoría temporal, incluso con la opción seleccionada. Firebase sincroniza las sesiones locales entre pestañas del mismo origen: no asumir aislamiento entre instalaciones del mismo navegador.
- Probar cierre manual, cambio de cuenta, expiración durante bloqueo, desactivación, modificación de asignaciones/vínculos/ciclo/rol y regreso de una pestaña antigua: debe bloquear y salir si cambió la autorización; la selección de rol guardada no otorga permisos.
- Desconectar mientras un portal está abierto sin cambios pendientes; verificar que la pantalla se bloquea y al recuperar conexión revalida sin recrear la vista ni obligar a elegir Google si la autorización no cambió.
- Con cuentas ficticias, verificar que la solicitud de acceso de alumnos conserva su flujo y nunca usa sesión persistente. Las cuentas autenticadas antes de esta versión, sin marca de sesión, requieren un nuevo ingreso una vez.
- Verificar en especial que las operaciones ya iniciadas y las escrituras pendientes no se anuncien como confirmadas hasta la respuesta del backend. Este punto y la interfaz de actualización son pendientes del siguiente bloque: el bloqueo de la vista no cancela peticiones de Firestore ya enviadas.
- Ejecutar las pruebas conjuntas: `node --test tests/publico/responsive-pwa.test.cjs tests/publico/pwa.test.cjs tests/publico/sesion-pwa.test.mjs`.
