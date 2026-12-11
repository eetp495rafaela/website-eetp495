# E.E.T.P. N° 495 — Website institucional 2027

Sitio institucional de la E.E.T.P. N° 495 “Malvinas Argentinas”, Rafaela, Santa Fe.

## Estado actual

- **ALTA-02 (10/12/2026):** recordatorio diario único con cantidad de solicitudes PENDIENTE a las 08:00 Argentina, en reemplazo de ALTA-01. Reutiliza infraestructura existente. Desplegado en producción; 20/20 pruebas aprobadas y conteo real confirmado. Primera revisión diaria consolidada del 11/12/2026 confirmada por el responsable mediante recepción del correo. Ver [guía ALTA-02](workers/alta-01/README.md).

- **EST-02 (10/12/2026):** continuidad de historial de asistencia por identidad del estudiante, con curso/grupo histórico visible; Soporte y Gestión acumulan todas las clases del período para la nómina vigente y Docentes solo sus clases autorizadas. Diez casos con datos ficticios aprobados; validación de navegador y traslado real pendientes. Ver [MOVILIDAD_ESTUDIANTES.md](MOVILIDAD_ESTUDIANTES.md).

- **CONT-01 y CONT-02 (09/12/2026):** planillas de asistencia de Contactos Institucionales con selección múltiple de Departamentos/Cursos, separación por hoja y orden escolar de PrimeroA a SextoC seguido de otras categorías alfabéticas. Formato original conservado; funcionamiento aprobado por el responsable en producción. Módulo compartido por Soporte y Gestión. Ver [bitácora](BITACORA_DESARROLLO.md).

- **SIME-01 (09/12/2026):** revisión funcional aprobada sin cambios de código. Turno Febrero 2027 configurado en Soporte, del 12 al 15/02/2027, con apertura/cierre sujetos a fechas y bloqueo fuera del período confirmado por el responsable. S.I.M.E. conserva configuración independiente del ciclo institucional. Observación sobre tipos de fecha de Sheets registrada en la bitácora.

- **RESP-01 (09/12/2026):** activadores de respaldos PDF diarios de Si.R.A. y mensuales de horarios/listados instalados; respaldo JSON semanal conservado. Primeras ejecuciones PDF automáticas pendientes de comprobar.
- **DOC-01 a DOC-04 (09/12/2026):** correcciones de contraste, cursos destinatarios únicos y agrupación en backend aprobadas; ciclo institucional dinámico comprobado en 2026. Criterio DOC-04 aprobado: planes y materiales del ciclo vigente, programas de examen de todos los ciclos, historial completo para Soporte. Implementación y validación operativa de DOC-04 pendientes de confirmación. Ver [bitácora](BITACORA_DESARROLLO.md).

- **EST-01:** movilidad individual durante el primer trimestre del ciclo vigente, 188/188 comprobaciones aprobadas; reglas desplegadas, publicación del sitio mediante GitHub Pages. Ver [MOVILIDAD_ESTUDIANTES.md](MOVILIDAD_ESTUDIANTES.md).

- **REC-09 parcialmente cerrado:** publicado y validado parcialmente el 01/12/2026. Continuidad funcional desde el 12/12/2026.

- **REC-09:** trimestres abiertos hasta confirmación, guardado general, confirmación compartida, Final editable y nómina alfabética de recuperatorios. Las instrucciones están en [Recuperatorios de Taller](RECUPERATORIOS_TALLER.md).

- **Versión vigente en el repositorio:** Website 2027, rama `main`, raíz.
- **Dominio:** `https://eetp495rafaela.edu.ar/`.
- **Integraciones 1 a 39:** finalizadas.
- **Integración 40 (11/11/2026):** Si.R.A. en Soporte y Gestión: previsión inicialmente oculta, consulta mediante «Actualizar», y una sola tabla agrupada primero por Taller y después por Educación Física. Se conservan los datos de horarios, docentes y reemplazos. Comprobado por el responsable del proyecto en ambos portales. Commit `6c4fc55`.
- **Integración 41 (12/11/2026):** Portal Docentes de Apoyo (`DOCENTE_APOYO`), con vínculos individuales por estudiante, consultas de informes en solo lectura, pizarra de horarios completa, Agenda Institucional con directorio general de docentes y filtro por curso, y resumen de asistencia Si.R.A. limitado a estudiantes vinculados. Soporte administra vinculaciones. El backend Apps Script vigente fue actualizado manualmente, sin cambiar la URL, y las reglas de Firestore fueron publicadas. El usuario comprobó accesos, agenda, visualización de informes y persistencia de vinculaciones. **Observación pendiente:** durante una resincronización de permisos se detectó HTTP 429; aún falta comprobar revocación efectiva de permisos en Drive y el comportamiento ante errores de cuota. Ver `DOCENTES_APOYO_INTEGRACION.md`.
- **Integración 42 (13/11/2026):** mejoras de legibilidad en Informes, Agenda y Si.R.A. del Portal Docentes de Apoyo (tablas, enlaces y controles). Selector de Si.R.A. por período: Anual, 1°, 2° o 3° trimestre, con cálculo a cargo de Apps Script usando `configuracion_periodos`, conservando el aislamiento por estudiantes vinculados. Google Apps Script actualizado manualmente en la implementación vigente, sin cambiar la URL. **Verificado:** interfaz en entorno local por el responsable del proyecto. **Pendiente:** validar con registros reales los conteos diferenciados de los cuatro períodos; siguen abiertos los controles de revocación Drive y diagnóstico 429 de la Integración 41.
- **Integración 43 (13/11/2026):** Baja Global incorporó compatibilidad con el rol exclusivo `DOCENTE_APOYO`. El responsable actualizó manualmente la implementación vigente del Apps Script de Baja Global y confirmó que la cuenta de ensayo fue eliminada correctamente. Se ajustó en Soporte el nombre del rol y el resumen de vínculos/permisos a retirar. Los informes y registros históricos se preservan por diseño. **Comprobación pendiente:** revisión independiente de la revocación efectiva de permisos Drive (incluidos heredados), y control de posibles errores por cuota HTTP 429. Ver `BAJA_GLOBAL_DOCENTE_APOYO.md`.
- **Integración 44 (13/11/2026):** mejoras visuales en Asignaciones de Docentes de Apoyo (Soporte); en Informes del Portal Docentes se muestra bajo el DNI el nombre y correo de cada DAI activo vinculado, cuando corresponda; en Gestión se incorporó una tabla de solo lectura con DAI y estudiantes asociados, **consultada exclusivamente al pulsar «Ver docentes de apoyo»**. El responsable confirmó la visualización en el entorno local; 10 pruebas automatizadas de los componentes web superadas. El backend de Informes sigue en Apps Script, con implementación vigente actualizada en el proyecto según el flujo de trabajo. **No se afirmó comprobación independiente de todos los datos reales**; ver `INTEGRACION_44_VISIBILIDAD_DAI.md`. La posible migración parcial a Firebase queda únicamente para evaluación de Dirección en 2027, sin decisión de ejecución.
- **Integraciones 45–47 (14/11/2026):** tema claro/oscuro unificado para sitio público 2027, acceso y cinco portales (Alumnos, Docentes, Docentes de Apoyo, Gestión y Soporte), con preferencia local compartida. El responsable revisó el modo oscuro en Docentes, Soporte, Alumnos y Gestión mediante pruebas en su laptop y aprobó los últimos ajustes de contraste. Se corrigieron selectores, modales, tablas, bloques de Horario de Aula, Mesas de Examen, avisos de Si.R.A. y tarjetas de referentes; se retiró «Volver al inicio» únicamente en Mesas de Examen de Docentes y Alumnos. CSS institucional actualizado hasta `v47` en las pantallas afectadas. Pruebas de regresión de tema en `tests/publico/` (ejecutar `node --test tests/publico/*.test.cjs`). Documentación: `INTEGRACION_45_MODO_OSCURO_PUBLICO.md`. Esta etapa no cambia reglas, permisos, datos, Apps Script ni autenticación. La integración en `main` no equivale a una auditoría de permisos ni certifica por sí sola la propagación del despliegue público.
- **Validación institucional:** Dirección probó y autorizó el funcionamiento actual, según confirmó el responsable del proyecto.

## Estructura vigente

- `index.html`: portada 2027.
- `login.html`: ingreso institucional 2027.
- `alumnos/index.html`: Portal Alumnos.
- `docentes/index.html`: Portal Docentes.
- `admin/index.html`: Portal Soporte (rol `SOPORTE`).
- `gestion/index.html`: Portal Gestión.
- `vista-2027/`: secciones públicas y recursos de la versión 2027 (**en uso; no eliminar**).
- `assets/js/` y `assets/css/`: recursos funcionales vigentes, incluidos módulos reutilizados del sistema anterior (**no eliminar por su nombre o fecha**).

## Pendientes autorizados para análisis

1. Mejorar la sección pública **Proyectos**.
2. Mejorar la **Galería** pública.
3. Continuar la limpieza conservadora, revisando referencias y dependencias antes de retirar archivos.

## Documentación y seguridad

Las bitácoras internas `BITACORA_MIGRACION_EETP495_2027.md` y `ESTADO_ACTUAL.md` se conservan **localmente**, excluidas del repositorio público mediante `.gitignore`. Cada cambio debe consignar fecha, motivo, estado de verificación y alcance.

Publicar un cambio no sustituye las pruebas de acceso, visualización y permisos. Mantener como único origen de despliegue la rama `main` de GitHub Pages.

**No ejecutar `firebase deploy` como parte de la limpieza:** `firebase.json` contempla reglas de Firestore, que quedan fuera del alcance. No modificar datos operativos, reglas, permisos ni módulos aprobados sin intervención expresamente autorizada.
