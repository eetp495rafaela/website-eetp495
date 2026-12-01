# REC — Recuperatorios de Taller y cierre trimestral

## REC-09 — validación funcional parcial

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

## REC-09 — procedimiento vigente

- Soporte inicializa el registro del ciclo vigente con los tres trimestres abiertos, sin notas. Las fechas de asistencia no vencen la carga ordinaria de un trimestre abierto.
- Cada docente modifica las notas de su Taller. Guardar admite carga parcial y, en recuperatorios, ratifica o rectifica las calificaciones visibles habilitadas. Las notas faltantes no convocan por sí solas. La aprobación es desde 6.
- Los resultados TRIM son revisables en la tabla. Confirmar cada trimestre consolida el resultado automático o manual de todo el curso. Se requiere la matrícula validada y todas las notas de las tres áreas; el titular que confirma cierra el trimestre para todos. Soporte es el único que puede reabrirlo, mientras el registro no tenga Final cerrado.
- Se mantiene la protección durante recuperatorios: sólo se rectifican notas ya cargadas del 3° trimestre de los convocados habilitados. Las notas faltantes se pueden completar como carga ordinaria. El docente registra manualmente la nota de un ausente, de 1 a 10.
- Si se detecta una nueva desaprobación después de preparar la nómina, se utiliza la misma acción Preparar recuperatorios y se amplía la convocatoria sin quitar convocados existentes. La gestión administrativa no extiende el período de asistencia. Se conserva la protección contra cierre anticipado de un 3° trimestre con recuperatorios aún en curso.
- Con los tres trimestres cerrados, CALIF. FINAL propone exactamente el 3°TRIM y permite correcciones en la columna. Confirmar CALIF. FINAL guarda y cierra todo el registro. No hay botones individuales por estudiante.
- Si.R.A. muestra los convocados por nombre de A a Z, sin cambiar la pertenencia a la nómina ni las asistencias históricas.
- Ciclo 2027 no activado ni modificado.

## REC-08 — referencia histórica (reemplazada por REC-09)

1. Soporte prepara la base por curso del ciclo vigente. El cálculo usa las notas por área de los tres trimestres e incluye las desaprobadas y las notas pendientes del tercer trimestre. Cuando un TRIM desaprobado carece de un área desaprobada identificable, el docente del área o Soporte puede asignarla al confirmar o ampliar la convocatoria.
2. Docentes confirman o amplían su área para ambos grupos. Si.R.A. usa la convocatoria vigente para nuevas asistencias por curso, área y grupo. Una ampliación conserva la nómina de cada asistencia ya registrada. Una aprobación durante el período conserva al estudiante en esa nómina. Las asistencias nuevas omiten DNI y las ediciones conservan los datos históricos.
3. Durante el recuperatorio y su plazo administrativo, la edición de área se limita a notas del 3° trimestre incluidas en la convocatoria obligatoria. El titular o reemplazante vigente puede confirmar la nota previa o registrar una aprobatoria. El 1° y el 2° trimestre permanecen bloqueados durante el recuperatorio.
4. Después del período se consolida el TRIM y se cierra el trimestre con el procedimiento habitual. Con los tres trimestres cerrados y dentro del plazo, un titular puede cargar las notas finales y cerrar Final una vez completada la nómina. La nota final se carga explícitamente.
5. Diciembre y Febrero quedan fuera de las tablas y los PDF. Las escrituras de ambos campos dejan de estar habilitadas y se conservan sus valores históricos.

Una base anterior puede adaptarse al nuevo criterio sin cambiar fechas, grupos ni obligaciones previas. Las convocatorias ya confirmadas pueden ampliarse durante el plazo, manteniendo a los estudiantes incluidos. Soporte puede validar la matrícula para cierre si coincide con los grupos de la base. El alcance aprobado es de 15 convocados por grupo y área. Una nómina superior se rechaza completa para revisión.

## Referencia histórica hasta REC-07


Base de integración: `4004a7a8e3bf6218ac218617b916e2857e52193b` (`main`). Fecha: 30/11/2026.

**Estado: implementación local consolidada; validaciones automatizadas y ajustes visuales de Soporte aprobados el 30/11/2026. Publicación y verificación operativa real pendientes.** No activar 2027 ni alterar la preparación aprobada.

## Flujo operativo

1. Soporte → Períodos de asistencia: configurar inicio y fin de recuperatorios y plazo administrativo de cada trimestre. Para 2026: 30/11 al 11/12 inclusive. El fin de carga y cierre del tercer trimestre debe ser posterior al 11/12; fijar institucionalmente el día. El plazo no prolonga la asistencia. No se precargan ni escriben fechas reales.
2. Soporte → Registro de Calificaciones → Ver registros: preparar la nómina base de cada curso del ciclo vigente (una escritura por curso). La base se calcula con las tres notas individuales del 3° trimestre; incluye notas inferiores a 6 y faltantes. No duplica las notas. El acto congela las notas de las áreas del 3° trimestre hasta finalizar el recuperatorio. Preparar únicamente después de cargar las notas previas definitivas. Se conserva la matrícula certificada de G1/G2.
3. Docentes → Registro de Calificaciones → Gestionar recuperatorios: revisar ambas divisiones de grupo del curso en una sola ventana del área, agregar convocados manuales y confirmar. Los obligatorios no se pueden desmarcar. Soporte puede confirmar en nombre del docente. La confirmación es única; una nómina vacía confirmada no es una nómina sin confirmar. No modificar las fechas de recuperatorios ni la matrícula de los cursos una vez preparada la base.
4. Si.R.A. toma la nómina fija correspondiente al área y grupo durante el período. No hay registro si no hay estudiantes convocados. En otras fechas conserva el comportamiento normal; las asistencias existentes reabren con su propia nómina histórica. EF no usa calificaciones de Taller. Desde el día siguiente al fin del tercer trimestre no se crean clases nuevas, aunque se seleccione una fecha previa. Se conservan consultas y correcciones de registros existentes de fechas válidas.
5. Al finalizar el 11/12, desde el 12/12 se habilita la carga de notas hasta la fecha administrativa configurada. No se reabren ni modifican automáticamente trimestres anteriores. El cierre conjunto sigue siendo manual: deben estar completas las tres áreas y TRIM de todos los cursantes. No se exige aprobar. Antes de finalizar el recuperatorio sólo se permite cerrar anticipadamente si todas las notas están completas y las tres convocatorias confirmadas están vacías. Si el período está en curso, los TRIM deben estar ya consolidados; no se escriben notas durante las dos semanas. Las notas y criterios vigentes no se duplican ni recalculan fuera de las reglas previas.

## Seguridad y decisiones técnicas

- `configuracion_periodos/{ciclo}`: cinco campos opcionales nuevos (recuperatoriosInicio/Fin y trimestreNCargaFin); plazos no configurados conservan el fin trimestral. No se agregan colecciones. La ventana de carga no admite solaparse con el inicio del siguiente trimestre, porque la planilla actual edita un solo trimestre a la vez. Los nuevos registros de asistencia sólo se crean para el ciclo institucional vigente.
- `calificaciones_taller/{ciclo}__{curso}`: `alumnosObligatorios`, `alumnosExceptuados`, `recuperatoriosBase` (listas obligatorias y grupos) y `recuperatorios` (confirmación por área con listas G1/G2, auditoría, fechas). La base la certifica exclusivamente Soporte, que ya administra estructura y matrícula. Docentes sólo pueden confirmar su área o reemplazo autorizado, sin cambiar notas. Las confirmaciones no pueden modificarse desde esta versión.
- La certificación de matrícula permite verificar la completitud del cierre en Firestore Rules con conjuntos de IDs; los registros históricos requieren validación explícita de matrícula por Soporte antes del nuevo cierre. Si quedan entradas nulas de exalumnos, la regla bloquea preventivamente el cierre hasta analizar un procedimiento seguro; no se borra historial para resolverlo.
- Si.R.A. durante recuperación realiza lectura puntual de configuración y del documento de calificaciones, además de la consulta existente de asistencia y la verificación del ciclo vigente (en memoria durante un minuto). Usa los datos de los alumnos del registro de calificaciones sin consultas individuales. No se implementa caché persistente para evitar nóminas desactualizadas. No hay escrituras de convocatorias por día. La política validada limita las convocatorias a 15 estudiantes por área, curso y grupo. Si se supera ese alcance, se rechaza la confirmación sin truncar la lista y se solicita intervención de Soporte. No se limita la asistencia habitual.
- Las previsiones muestran horarios, no estados de asistencia. Se agrega una aclaración durante recuperatorios y se ocultan las clases previstas después del fin. No se concede a Gestión acceso a las notas de Taller. Los resúmenes, partes, accesos históricos y la integración Apps Script de apoyo conservan su formato de datos; su funcionamiento con recuperatorios reales queda sujeto a verificación operativa controlada.

## Validación previa y publicación

- REC-05.8: 54/54 comprobaciones de seguridad, en dos ejecuciones consecutivas del emulador; 18/18 del núcleo.
- REC-06.1: 78/78 pruebas generales ejecutadas (incluyen las 18 del núcleo); git diff --check correcto.
- REC-06.2: 66/66 verificaciones de Docentes de Apoyo y ciclo institucional, 17/17 de integración de migración y 7/7 de limpieza interrumpida. Total de los conjuntos enumerados: 222 comprobaciones aprobadas, sin contar la segunda ejecución de REC-05.8.
- REC-06.3: el responsable aprobó los ajustes visuales de Soporte. El intento de preparar recuperatorios desde localhost contra Firebase de producción fue rechazado por permisos; no constituye una validación operativa de la nueva versión. La publicación de reglas y sitio debe coordinarse.
- Antes de publicar: comprobar/restablecer la configuración real de períodos 2026 y preservar una referencia verificable a la versión de reglas vigente. No activar el ciclo 2027, no repetir migraciones ni ejecutar limpieza.
- Tras publicar: comprobar el sitio, reglas, período real, plazo administrativo acordado, un curso piloto con matrícula real y notas previas completas, convocatorias por área y grupo (incluida nómina vacía), Si.R.A. e informes. No registrar asistencias o notas ficticias en producción; no afirmar validación de operaciones no realizadas. Registrar los resultados y el despliegue efectivo en la bitácora.


### REC-05.8 — Alcance operativo acordado (30/11/2026)

El titular aprobó 15 convocados por grupo y área de Taller en una toma de asistencia. Las variantes anteriores superaron 35 casos, pero agotaron el presupuesto de 1000 expresiones con 20 convocados. Se rechaza explícitamente una nómina superior sin truncarla, se avisa a Soporte y se mantiene sin límite nuevo la asistencia habitual. La convocatoria de un mismo estudiante en distintas áreas es independiente y no admite duplicación dentro de una clase. La preparación de 2027 permanece intacta. REC-05.7 llegó a 47/53; se separa ahora la autorización y el despacho del cierre docente, conservando las verificaciones de notas completas, calendario, auditoría, asignación directa y ciclo vigente. Para el cierre se exige que el correo registrado coincida también con una asignación directa activa; si no coincide, Soporte debe sincronizar el registro. Se preserva la exclusión de perfiles DOCENTE_APOYO en la autorización compacta.

Emulador: 54 comprobaciones de seguridad aprobadas en dos ejecuciones consecutivas. Política: proyección directa de IDs y estados.


### REC-06.3 — Ajustes visuales de Soporte (30/11/2026)

- Acciones de Calificaciones de Taller: cuatro iconos de 36 × 36 px, títulos accesibles, colores institucionales y eliminación diferenciada.
- Recuperatorios: Inicio, Fin y Guardar períodos alineados en escritorio; adaptación a pantallas pequeñas. El botón sigue guardando todos los períodos.
- Sin cambios de lógica, permisos, datos ni preparación del ciclo 2027. Ajustes visuales aprobados por el responsable el 30/11/2026.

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
