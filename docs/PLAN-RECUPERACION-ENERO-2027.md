# FOOTBALL ANALYSIS 360° — recuperación para el 11 de enero de 2027

Revisión: 16 de diciembre de 2026, Europe/Madrid. Responsable del proyecto: José Ángel Febrero. Identidad de referencia para nuevos materiales: azul petróleo #124B59, blanco, gris y azul marino.

## Objetivo

La reunión de Madrid ha señalado dos problemas concretos: escasez de datos en muchas pantallas y una presentación que no transmite suficiente profesionalidad. La siguiente versión debe permitir completar tareas de un entrenador con información trazable: estudiar un equipo, comparar jugadores, preparar un rival y abrir un informe con evidencias.

La ampliación prioriza ISL 2026/27. El criterio de incorporación es la cobertura comprobada por partido y métrica. Una respuesta descargada no acredita que todos sus campos sean correctos o estén disponibles. Los históricos de otras temporadas se mantienen identificados como históricos.

## Balance verificable de esta revisión

| Área | Situación anterior | Resultado preparado en esta revisión |
| --- | --- | --- |
| Resultados ISL | El flujo existente ya contenía 53 partidos hasta el 14/12 | Se usan como base de conciliación; no se atribuyen como partidos nuevos |
| Tablas oficiales de clubes | Corte de partidos anterior, hasta el 09/12 | Tres tablas completas de 13 clubes, hasta el 14/12: clasificación, remates y ocasiones creadas |
| Mapas individuales | 7 partidos | 38 partidos; 31 incorporaciones; 13 clubes representados |
| Registros de esos mapas | Catálogo anterior limitado | 1.168 registros jugador-partido, 276 IDs distintos del proveedor y 51.530 acciones |
| Adquisición avanzada | Cobertura dispersa | 53 partidos × 7 familias capturadas con fuente, fecha y huella SHA-256 |
| Estadísticas individuales | Pendientes de consolidación | 2.106 registros candidatos, 331 IDs del proveedor; 1.631 filas con minutos explícitos y 475 sin ese campo |
| Fuentes investigadas | Referencias repartidas | Catálogo de 26 fuentes con cobertura, acceso, coste, restricciones y siguiente paso |
| Pantallas | Repetición de espacios sin gráficos y presentación ligada a diciembre | Gráficos respaldados por datos, carencias resumidas, selección de partidos con cobertura y portada de trabajo |

Los 276 y 331 IDs no son un censo reconciliado de personas. Un jugador puede tener varios IDs y un identificador incorrecto puede aparecer en una alineación. No se agrupan jugadores sólo por compartir nombre.

### Datos colectivos

Se extrajo el JSON incluido en cuatro páginas HTML públicas de la ISL. El parser trabaja sobre las capturas guardadas, sin ejecutar JavaScript ni consultar las rutas internas excluidas por robots. Las tres tablas aportan 13 equipos cada una. Se comprobaron IDs, partidos jugados y consistencia global: 106 participaciones-equipo, 152 goles a favor y 152 en contra, 1.666 remates y 1.027 ocasiones creadas. Los resultados coinciden con los 53 partidos finalizados del corte.

La captura ocurrió el 15 de diciembre en UTC y el 16 en Madrid. El nombre del snapshot conserva la fecha UTC del contrato existente. La fecha deportiva del corte es el 14 de diciembre. La hora de actualización que ofrece la web, sin zona horaria, se conserva como texto de origen.

Fuentes: [clasificación ISL](https://www.indiansuperleague.com/standings), [remates](https://www.indiansuperleague.com/stats/944-129-shots-club-statistics), [ocasiones creadas](https://www.indiansuperleague.com/stats/944-198-chances-created-club-statistics), [calendario](https://www.indiansuperleague.com/schedule-fixtures). Auditoría reproducible: `data/audits/isl-club-totals-2026-12-15-audit.json`.

### Mapas y discrepancias

Los mapas incorporados son mapas de acciones con balón según la definición del proveedor. No describen desplazamientos continuos. Se comprobaron acta, fecha, equipos, marcador, huella del archivo, dimensiones 16 × 12, orientación declarada y las 192 celdas de cada equipo contra la suma de sus jugadores. Los siete mapas originales se conservan sin cambios.

Se excluyeron siete capturas porque las acciones del equipo y de los jugadores no cuadraban: partidos 194641, 194645, 194651, 194664, 194677, 194682 y 194685. La auditoría conserva los motivos y magnitudes. No se completaron las diferencias asignándolas a jugadores o zonas.

La revisión del lote adicional deja ocho partidos más como candidatos consistentes. Requieren incorporar un alias de equipo documentado por ID: Mohun Bagan SG → Mohun Bagan Super Giant únicamente para `t_3p0lpu`. La propuesta combinada alcanzaría 46 partidos, 1.411 registros jugador-partido, 286 IDs y 62.538 acciones. Esa propuesta no forma parte del catálogo de 38 de esta entrega.

Auditorías: `data/audits/isl-player-map-coverage-2026-12-16.json` y `data/audits/isl-player-map-exclusions-2026-12-16.json`. Evidencia del lote completo: [ejecución de adquisición](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/49674346482).

### Datos descargados que aún necesitan validación

Las estadísticas individuales se han normalizado conservando las ausencias. De 2.106 registros, 475 no tienen minutos explícitos. Hay discrepancias entre IDs de alineaciones, sustituciones y estadísticas; en particular, un ID de alineaciones aparece asociado a varias personas. No debe calcularse el dato por 90 minutos ni consolidarse una temporada con una identidad o denominador dudosos.

Las redes de pases de PitchAPI infieren receptores y pueden terminar en el primer cambio. El promedio de coordenadas corresponde al origen de pases completados; no acredita la posición media del jugador. La orientación del endpoint de red necesita aclaración antes de dibujar el campo. Los remates y otras familias están capturados, pero esta entrega no amplía automáticamente sus estudios publicados.

Fuentes: [documentación avanzada](https://pitchapi.dev/docs/advanced), [contrato OpenAPI](https://pitchapi.dev/openapi.json), [estadística de jugadores](https://pitchapi.dev/docs/player-stats). El importador conserva las respuestas y sus metadatos de adquisición para repetir la revisión.

## Cómo cambia la experiencia de uso

La portada presenta el trabajo de análisis, scouting e informes sin referencias al día 14 ni duraciones de demostración. Mantiene sus enlaces y rutas. FC Goa aparece como ejemplo identificado; la selección de otro equipo conserva su contexto.

En el análisis de varios partidos, los gráficos aparecen cuando hay evidencia compatible. La cobertura se resume de forma compacta y permite localizar partidos con datos del equipo elegido. Las carencias siguen visibles con su causa. La tarjeta individual aparece al seleccionar un jugador. La metodología queda disponible mediante un desplegable y la distribución de tarjetas se adapta a anchuras pequeñas.

Estos cambios evitan que la pantalla prometa una visualización inexistente. No convierten una métrica ausente en cero ni añaden redes, porcentajes o posiciones estimados a partir de otras estadísticas.

## Fuentes: orden de trabajo

El catálogo completo está en `docs/research/source-catalog-2026-12-16.json` y en el CSV de la Biblioteca. Las 26 entradas son fuentes investigadas; no son 26 integraciones terminadas.

| Prioridad | Fuente o grupo | Utilidad comprobada y decisión |
| --- | --- | --- |
| Inmediata | Web oficial ISL | Tablas de clubes y actas conciliadas; fuente principal para el corte actual |
| Inmediata | PitchAPI | Adquisición real de siete familias para 53 partidos; validar cada familia antes de incorporarla |
| Inmediata | Canal oficial ISL / YouTube | Catálogo, enlaces y reproducción oficial; comprobar disponibilidad y correspondencia temporal de cada clip |
| Siguiente | OpenLigaDB | Muestra Bundesliga 2026/27 con 117 partidos finalizados y 409 goles; necesita contraste oficial antes de publicar |
| Investigación | StatsBomb, Wyscout/Pappalardo, SkillCorner, Metrica | Material útil para desarrollar y probar análisis con temporadas históricas identificadas; no cubre por sí solo ISL actual |
| Libia | Federación, GSA/DSG y proveedores con cobertura declarada | Falta una muestra actual completa de minutos y métricas individuales; validar tres partidos antes de comprometer una integración |
| Consulta o acceso específico | GioScore, FotMob, Sofascore, BeSoccer, Soccerway | Verificar cobertura real y vía de uso de cada servicio; la visualización pública no garantiza descarga masiva autorizada |

La muestra gratuita de OpenFootball de Premier 2026/27 revisada sólo tenía resultados hasta septiembre: no sirve como fuente actual sin otra comprobación. FBref retiró su conjunto avanzado en enero de 2026; no se ha supuesto que siga ofreciendo ese contenido. StatsBomb incluye ISL histórica 2021/22 en el catálogo revisado, no la temporada objetivo. Su acuerdo de datos no equivale a CC0 ni a permiso general para redistribuir un producto comercial.

No se ha contratado un proveedor de pago. La autorización de rastreo y las condiciones de reutilización se registran por separado. El proveedor puede permitir usar su respuesta sin conceder derechos sobre imágenes, vídeos o datos de terceros.

## Trabajo desde el iPad: 25–35 minutos

La guía de dos páginas `FA360_Revision_iPad_11_Enero_2027.pdf` contiene enlaces directos. El usuario puede hacer esta revisión desde Safari y enviar aquí capturas o comentarios; no necesita terminal.

1. Abrir la portada y el piloto. Seleccionar Goa y otro equipo; comprobar que encabezados, datos y gráficos mantienen el club elegido.
2. Abrir el estudio Goa–Kerala y elegir un gráfico. Explicar en una frase qué decisión deportiva permite tomar; señalar lo que no se entiende sin ayuda.
3. Buscar a Nemil y Chiki en el directorio. Comprobar identidad, competición, temporada y cómo se expresan las métricas. Una tasa por partido y una tasa por 90 no deben confundirse.
4. Abrir un informe, usar Compartir → Guardar en Archivos y probar un enlace de vídeo. Anotar si abre, reproduce y corresponde a la acción descrita.
5. Girar el iPad. Si una tabla, selector o campo obliga a desplazarse lateralmente de forma incómoda, enviar captura y URL.

Formato breve para una incidencia: **pantalla y URL · equipo/partido · acción realizada · qué ocurrió · qué esperaba ver**. Añadir captura cuando ayude.

Tres decisiones deportivas pueden resolverse por dictado: quién usará la plataforma, qué tarea necesita completar primero y qué liga/equipo debe centrar la reunión de enero. También conviene recoger tres críticas literales del cliente y elegir un caso con un equipo, un rival y dos jugadores. Estas respuestas afinan la prioridad; el trabajo técnico ya iniciado no queda condicionado a ellas.

## Hitos propuestos hasta la reunión

Este calendario es un plan de trabajo y revisión; no representa tareas programadas automáticamente.

| Fechas | Resultado objetivo | Criterio para darlo por terminado |
| --- | --- | --- |
| 16–20 diciembre | Base ISL y interfaz coherentes | Catálogos conciliados, carencias explicadas y recorridos principales sin errores |
| 21–27 diciembre | Comparación de jugadores y rival elegido | Identidades y minutos verificados; métricas comparables; conclusiones vinculadas a evidencia |
| 28 diciembre–3 enero | Informe profesional y vídeo | PDF completo, fuentes y fecha, enlaces funcionales y clips correctamente ubicados |
| 4–8 enero | Revisión desde iPad y ordenador | Navegación, exportación y lectura revisadas con casos reales; incidencias críticas cerradas |
| 9–10 enero | Ensayo del caso de cliente | Recorrido breve reproducible, copia de los informes disponible y límites explicados |
| 11 enero | Reunión con el cliente | Mostrar una tarea deportiva resuelta con datos verificables y mejoras medibles |

## Automatización y criterio de calidad

El flujo de resultados que ya existía continúa separado de la adquisición avanzada. El nuevo workflow de evidencia es manual y de sólo lectura: captura y genera artefactos, sin modificar por sí mismo el almacén publicado. La publicación de mapas o métricas requiere revisión y pruebas. Esto evita que un cambio de formato del proveedor se convierta en cifras erróneas visibles.

Una tarea está lista cuando identifica competición, temporada, fecha, equipo/jugador, fuente, denominador y cobertura; cuando sus cifras concilian; y cuando un entrenador puede usarla en una decisión concreta. Los mapas, redes y clips deben representar evidencia real. La calidad también exige que un dato ausente se reconozca de inmediato y que una limitación no bloquee el resto del trabajo disponible.

## Registro de cambios de esta revisión

- Parser reproducible de tablas oficiales desde capturas HTML.
- Importador de siete familias por partido con límites, estados de ausencia/error y huellas de origen.
- Snapshot oficial de 13 clubes y mapping de 53 actas.
- Ampliación del catálogo individual de 7 a 38 partidos y auditoría de siete exclusiones.
- Simplificación de portada y de la presentación de cobertura en análisis múltiple.
- Catálogo de 26 fuentes y paquete de evidencias preservado para revisión.
- Guía de revisión desde iPad y calendario hasta el 11 de enero.

Propuesta de integración: [PR 141](https://github.com/JoseFebrero2026/football-analysis-360/pull/141). La validación y el despliegue de la revisión se verifican sobre el commit concreto antes de darla por publicada.
