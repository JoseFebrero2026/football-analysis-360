# FOOTBALL ANALYSIS 360° — Plan de presentación CSU
Fecha objetivo: lunes 14 de diciembre de 2026
Versión del plan: 1.0, 5 de diciembre de 2026
Rama de trabajo: codex/csu-demo-14-diciembre-2026
Criterio: trabajo en rama. Nada en main ni en GitHub Pages sin autorización expresa.

## Diagnóstico del repositorio (5 de diciembre)
El index.html de la web principal requiere autenticación Supabase y contiene once secciones principales: Dashboard, Proyecto universitario, Análisis del rival, Equipo propio, Scouting, Data Analytics, Videoanálisis, ABP, Informes profesionales, Base de conocimiento e Integraciones. Numerosos subapartados muestran un editor genérico sin contenidos mientras no haya notas del usuario en Supabase.

Existe otra experiencia de trabajo en demo-ipad/index.html con siete secciones: Inicio, Cobertura y métricas, Jugadores e IDs, Contraste de fuentes, Comparador y web, Equipo y plan de partido y Scouting histórico. Incluye lógica de CSV locales y la opción de cargar datos ficticios; para el día de la exposición no se deben confundir esas cifras con datos reales.

La web principal contiene módulos de mayor desarrollo: casos FC Goa/Mumbai para scouting y estadísticas, histórico y comparador, fuentes internacionales, biblioteca de vídeo y almacenamiento privado. No constituyen prueba de disponibilidad actual de los proveedores o de la veracidad de cualquier cifra si no hay su fuente adjunta.

## Objetivo del 14: mínimo producto demostrable (MPD)
Que una persona que abre la demostración vea inmediatamente contenido útil y siga tres recorridos sin introducir credenciales ni datos de prueba improvisados.

### Recorrido A — análisis profesional del rival (prioridad 1)
1. Ficha del partido y equipos: FC Goa / Mumbai City, referencia de competición y fecha, con fuente identificada.
2. Observaciones tácticas por momentos con balón y sin balón, transiciones y ABP, claramente clasificadas como observación/interpretación/propuesta.
3. Evidencias y referencias con minuto y enlace solo cuando exista vídeo válido.
4. Plan de partido con decisiones asociadas a evidencias.
5. Vista visual / informe imprimible con identidad FA360 y opción de identidad FC Goa.

### Recorrido B — Data Analytics y scouting (prioridad 1)
1. Panel con datos reales de origen y temporada explícitos: comenzar con StatsBomb Open Data histórico, que ya tiene herramientas integradas, sujeto a sus condiciones de atribución.
2. Filtros de equipo, jugador y partido; al menos un gráfico y una comparativa que respondan a una pregunta de fútbol.
3. Ficha de jugador, radar/comparación únicamente con métricas observadas y definiciones comparables; si faltan datos, enseñar ausencia en lugar de inventar.
4. Explicar claramente que datos de 2021/22 no representan rendimiento actual de la ISL 2026/27.

### Recorrido C — cobertura, fuentes y método (prioridad 2)
1. Mapa lógico de competiciones objetivo: Primera Federación G1/G2, Segunda Federación G1 (resto de grupos como expansión) e ISL India; declarar cobertura confirmada, por verificar o no disponible.
2. Ficha de proveedores: oficial, abierto, privado/contractual, API y exportación. Mostrar permisos y actualización.
3. Comparación de dos fuentes solo si las definiciones son equiparables.
4. Registro académico CSU: objetivos, metodología, arquitectura, decisiones y próximos desarrollos.

## Interfaz recomendada para la exposición
- Inicio/Dashboard completo: misión y subtítulo, estado REAL de los contenidos, enlaces claros a 3 recorridos, cifras derivadas de datos cargados (nunca KPIs fabricados), foto / escudo solo con derecho de uso.
- Menú visible de seis áreas: Inicio, Análisis del rival, Data Analytics, Scouting, Fuentes y cobertura, Proyecto CSU. Agrupar Videoanálisis, ABP y otros servicios en 'En desarrollo' o incorporarlos solo donde funcionen. La arquitectura completa de 11 módulos se conserva.
- Modo demostración de solo lectura y con datos públicos/consentidos, independiente de la cuenta Supabase privada. El trabajo profesional sigue protegido por inicio de sesión.
- Etiquetas por conjunto de datos: 'Dato real · fuente · fecha', 'Muestra didáctica', 'Pendiente de validar', 'Función experimental'. No mezclar.
- Navegación con vuelta a Inicio y sin controles que no funcionen. Diseño navy #061747, amarillo #ffbc00, blanco y logotipo aprobado.

## Inventario priorizado de módulos
| Módulo existente | Estado técnico observado | Entregable para 14 |
|---|---|---|
| Dashboard | Navegación y estado académico; contenido general | Portada con 3 casos visitables y datos no inventados |
| Proyecto universitario | Memoria editable en notas Supabase | Presentación visual de objetivo, arquitectura, metodología, hitos y limitaciones |
| Análisis del rival | Formularios/notes y dossier avanzado en otra interfaz | Caso FC Goa/Mumbai conectado y exportable |
| Equipo propio | Apartados genéricos editables | Modelo de juego / caso de estudio sencillo enlazado al plan |
| Scouting | Perfiles de rival y parte genérica | 1–2 perfiles de ejemplo con origen, foto autorizada y evaluación |
| Data Analytics | Visualizaciones, histórico y comparador ya desarrollados | Una sesión estable con datos abiertos citados y filtros |
| Videoanálisis | Visor avanzado en rama específica | Solo enlace demostrativo; no bloquear otros módulos |
| ABP | Apartados genéricos | Uno o dos ejemplos de pizarra/tarea con procedencia |
| Informes profesionales | Apartados genéricos | Galería de 2 informes visuales y exportación |
| Base de conocimiento | Fuentes + apartados genéricos | Catálogo de fuentes, metodología y glosario |
| Integraciones | Fuentes, algunas llamadas a Supabase y proveedores | Estado real de conexiones y permisos, sin suponer acceso |

## Secuencia de trabajo
- 5 diciembre: inventario, ruta de demostración, separar datos reales/muestras, construir lista de tareas.
- 6–7 diciembre: dashboard y navegación del modo presentación, archivos de ejemplo y procedencia.
- 8–9 diciembre: completar recorrido A (rival → evidencias → plan → informe visual).
- 10–11 diciembre: completar recorrido B (estadística → scouting → comparación), fuentes y método.
- 12 diciembre: integración, revisión responsive Mac/iPad, casos de error y entorno sin login.
- 13 diciembre: ensayo del recorrido completo, enlaces y exportaciones; congelar versión.
- 14 diciembre: presentación. El despliegue requerirá autorización previa del usuario.

## Criterios de aceptación para la demostración
- Un enlace de entrada único, con menú intuitivo y contenido visible desde el primer clic.
- Al menos tres recorridos coherentes entre módulos y dos entregables visuales.
- Ninguna pantalla de la demostración con una tarjeta vacía o gráfico engañoso; indicar estado 'En desarrollo' cuando corresponda.
- Todo dato numérico visible acompañado de competición, temporada, fuente y fecha de extracción (o etiquetado inequívoco como ficticio).
- Uso de datos públicos o de cuya presentación se disponga de permiso; no exponer CSV privados Sportian, claves ni IDs personales.
- Funcionar aunque fallen servicios externos: indicadores de indisponibilidad, muestras abiertas incluidas localmente con licencia compatible, enlaces documentados.
- Comprobación manual de Safari y Chrome, pantalla de presentación, móviles/tablet y exportación HTML/PDF.
- La web pública actual sigue operativa hasta autorización específica para nueva publicación.

## Próxima acción técnica
Preparar un Dashboard de demostración con contenido trazable en una rama separada, y enlazar los tres recorridos profesionales. Revisar primero la disponibilidad de materiales reales para cada ficha. No asignar estadísticas de temporada actual a muestras antiguas.
