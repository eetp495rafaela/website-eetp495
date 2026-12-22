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

La instalación no modifica aún la persistencia de Firebase Authentication ni el cierre de sesión. Tampoco sustituye los controles de conectividad y escritura de Firestore dentro de una vista ya abierta: comprobar y resolver esa situación antes de publicar la PWA. El manejo de actualizaciones de interfaz y los casos de inactividad, bloqueo/desbloqueo, usuarios desactivados, cambio de rol, cierre de sesión y cuenta institucional/Google en iOS y Android se validarán en los bloques siguientes.

Las pruebas de navegador y dispositivo físico son requisito para validar y fusionar la PR. No publicar ni editar reglas o datos productivos para simular casos.
