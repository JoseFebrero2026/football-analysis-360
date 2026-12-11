# FA360 · Integración de métricas de porteros ISL 2026/27

## Alcance

La colección `isl-player-metrics-2026-12-11.json` amplía las cuatro categorías existentes con **paradas** y **porterías a cero**. Se une la [instantánea del 10/12](../../data/verified/isl-player-metrics-2026-12-10.json) con el [candidato de porteros contrastado](../../data/candidates/isl-goalkeeper-candidate-2026-12-11.json), mediante temporada e ID oficial de jugador. El manifiesto actual apunta a la colección ampliada. Los archivos históricos y las dos representaciones candidatas se conservan.

Esta incorporación permite consultar las métricas de porteros en la misma colección; no recaptura ni actualiza los valores de las cuatro categorías anteriores. La [auditoría de integración](../../data/audits/isl-player-metrics-2026-12-11-audit.json) contiene hashes de las entradas y del resultado, cobertura por categoría, controles de identidad y cruces por pares.

## Identidades y cobertura

| Control | Resultado |
|---|---:|
| Jugadores de la colección anterior | 239 |
| Jugadores del candidato de porteros | 19 |
| IDs ya presentes en ambas entradas | 4 |
| Jugadores nuevos | 15 |
| Jugadores únicos tras la unión | 254 |
| Clubes representados | 13 |
| Observaciones estadísticas publicadas | 593 |
| Registros de paradas | 19 |
| Registros de porterías a cero | 13 |
| Pares paradas / porterías a cero con PJ coincidentes | 13 |
| Porterías a cero no publicadas dentro del grupo de 19 | 6 |
| Suma de control de paradas | 340 |
| Suma de control de porterías a cero | 23 |

Los cuatro solapes son **Gurmeet Singh (55664), Vishal Kaith (26757), Albino Giovanni Gomes (19153) y Prabhsukhan Singh Gill (33958)**. Coinciden ID, nombre, club y URL de perfil; no hay conflictos de identidad. Sus registros originales se conservan y reciben las nuevas métricas. Los 15 nuevos reciben `null` en las cuatro métricas anteriores; no se reconstruyen ceros.

Las sumas de control verifican la transcripción. La población de filas publicadas no equivale a un censo de futbolistas ni de porteros inscritos.

## Fechas y procedencia

| Categoría | Consulta original en UTC | Verificación posterior separada |
|---|---|---|
| Goles | 10/12/2026 08:25:39 | Se conserva su evidencia anterior |
| Asistencias | 10/12/2026 08:27:48 | Se conserva su evidencia anterior |
| Remates | 10/12/2026 08:30:55 | Se conserva su evidencia anterior |
| Ocasiones creadas | 10/12/2026 08:30:55 | Se conserva su evidencia anterior |
| Paradas | 10/12/2026 23:08:55 | Navegador: 10/12/2026 23:13:00 UTC |
| Porterías a cero | 10/12/2026 23:08:55 | Navegador: 10/12/2026 23:13:00 UTC |

La última adquisición sucede el **11/12 en Madrid e India**. Por eso la colección usa `snapshot_date: 2026-12-11`, mientras que `checked_at` conserva `2026-12-10T23:08:55Z`. La comprobación posterior se registra en `browser_verification.verified_at` y `browser_verified_at`; no sustituye la hora de adquisición. Cada métrica mantiene su fecha propia. **`results_cutoff` continúa en `null`**: la fuente no declara un corte global y no se presume sincronización entre categorías.

La nota agregada `results_cutoff_note` describe ahora ese alcance común, para que cualquier selección de jugadores reciba un contexto pertinente. La referencia específica a Odisha–Goa, Chiki y Nemil permanece íntegra en la instantánea del 10/12. Es una corrección de la nota de contexto de la colección ampliada, no una actualización de cifras, fuentes ni fechas.

Fuentes oficiales de la ampliación:

- [Paradas · temporada 944 / 2026-27](https://www.indiansuperleague.com/stats/944-140-saves-player-statistics).
- [Porterías a cero · temporada 944 / 2026-27](https://www.indiansuperleague.com/stats/944-141-clean-sheets-player-statistics).

El candidato conserva la evidencia de URL, encabezado, leyenda, columna estadística y selección interactiva de temporada/categoría. Se verificaron 19 y 13 filas, respectivamente, con club ALL. No había control para cargar más filas al pie: el botón More abría filtros. `pagination_exhausted: true` se limita a estas tablas publicadas. Las notas de cobertura del contrato tienen 135 caracteres cada una.

## Posición, valores ausentes y comparaciones

Los cuatro jugadores ya presentes conservan su posición GK y su evidencia anterior. **Los 15 nuevos mantienen `position: null` y `position_evidence: null`**: no se deduce el campo posición del nombre de la categoría ni del slug de una URL. La colección completa conserva 238 posiciones acreditadas y 16 sin acreditar, contando el caso previo de John Okoli.

El acceso «Comparar porteros · 19 con datos» se apoya en la existencia de paradas o porterías a cero documentadas, mostrando N/D donde el campo posición no está acreditado. Filtrar exclusivamente por `position=GK` solo recuperaría cuatro de los 19 registros disponibles.

Los 254 valores de minutos siguen en `null`. No se calculan tasas por 90 ni porcentaje de paradas: faltan minutos y tiros a puerta recibidos. Los seis valores de porterías a cero ausentes entre los 19 porteros tampoco se transforman en cero.

Los seis cruces anteriores conservan su cobertura: 33 goles/asistencias, 71 goles/remates, 68 goles/ocasiones, 69 asistencias/remates, 70 asistencias/ocasiones y 181 remates/ocasiones. Hay 13 pares paradas/porterías a cero; también cuatro ocasiones/paradas y tres ocasiones/porterías a cero. No hay conflictos de PJ en los pares con ambos valores publicados. La coincidencia de PJ entre métricas de un jugador no garantiza igualdad de exposición entre jugadores ni un corte común entre capturas.

## Diferencia entre representaciones y controles realizados

La primera y segunda representación de las fuentes difieren para Nora Fernandes, Mohammad Nawaz, Amrinder Ranjit Singh y Anuj Kumar. Se conserva `source_drift`, junto con ambos candidatos originales. Los valores incorporados proceden íntegramente de la segunda captura conjunta, posteriormente contrastada en navegador. No se combinan cifras escogidas entre representaciones ni se atribuye la diferencia a una actualización en directo; puede intervenir la caché.

La preparación de datos ha comprobado igualdad estructural de las cuatro métricas y fuentes anteriores, conservación de identidades existentes, ausencia de IDs duplicados, los 15 registros añadidos, los 32 valores nuevos, límites de las notas de cobertura, sumas de control, `null` de minutos y coincidencia de PJ en los 15 cruces posibles. El código de interfaz y sus pruebas se validan en el mismo cambio de integración; este documento no acredita por sí solo un despliegue público ni una prueba en Safari físico.

## Comportamiento integrado

En Scouting y en el directorio, el botón de porteros abre el gráfico de paradas frente a porterías a cero, muestra los 19 registros y conserva la selección existente. Limpia los filtros de club, nombre y posición para evitar una vista vacía por filtros anteriores. Los seis valores ausentes siguen en la tabla y pueden seleccionarse, aunque no se dibujan como coordenadas ficticias.

Los enlaces con `metric=saves` o `metric=clean_sheets` recuperan el grupo de porteros y las identidades elegidas. Volver a todos los jugadores restaura las seis categorías y mantiene la selección. Los escudos, el agrupamiento de coordenadas, la selección de hasta cinco jugadores y los PJ propios se conservan.

Una selección de porteros presenta dos métricas y una lectura centrada en la portería; una selección de campo mantiene sus cuatro métricas y dos focos. Una selección mixta reúne las seis categorías y tres focos. Si se elige una métrica de campo documentada para los porteros seleccionados, también se conservan ambas familias: por ejemplo, Gurmeet y Vishal mantienen sus 1 y 2 ocasiones creadas, con 9 PJ en cada caso. Una métrica sin observaciones no añade una familia vacía, y la vista explica qué métrica muestra la comparación. La colección histórica sin fuentes de porteros conserva su comportamiento anterior. Las fuentes y sus fechas aparecen en el gráfico, la comparación y el informe. La última consulta incluida no sustituye las fechas originales de cada categoría.

El validador rechaza porterías a cero superiores a los PJ publicados. La lectura distingue observaciones de preguntas para el visionado y recuerda que más paradas pueden reflejar más remates recibidos, mientras que las porterías a cero dependen también del trabajo colectivo.

## Validación de la implementación

Las 47 pruebas locales de motor, contexto, dispersión, informe e integración de porteros pasan sin fallos. Las nuevas comprobaciones de navegador cubren Scouting a 1440 px, directorio a 390 px, recuperación desde URL, N/D seleccionable, fechas visibles y ausencia de desbordamiento de la página. El informe incorpora comprobaciones de PDF para dos porteros y cinco jugadores de selección mixta. La ejecución y revisión visual en Chromium quedan sujetas al resultado del control de integración del commit; no se atribuye esta preparación local a una prueba de Safari físico.

El primer control completo, [CI #553](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48732253878), ejecutó 800 comprobaciones: 796 correctas y cuatro incidencias. Las vistas de porteros y sus selecciones funcionaron en escritorio y móvil. Dos incidencias correspondían a aserciones antiguas de las etiquetas de fecha; las otras dos detectaron una cuarta página en los informes de cinco jugadores. Se conservan las comprobaciones de tres páginas y de contenido íntegro mientras se ajusta la distribución de los límites junto a las fuentes. La evidencia móvil también se estabiliza antes de medir el área de captura, para evitar que la barra de desplazamiento altere el recorte. Estas correcciones requieren una nueva ejecución completa.
