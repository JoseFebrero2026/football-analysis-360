# CSU14 — Análisis de uno, varios o todos los partidos

## Objetivo y entrada de la demostración

El usuario pidió seleccionar un partido, varios encuentros, todos los del equipo o la competición y observar cómo cambia la muestra de los campogramas. La entrada pública es [Análisis de partidos](../../analisis-partidos.html), accesible desde la acción principal de la portada y desde el paso 05 de [su recorrido visible](../../presentacion-csu14.html#guion-demo).

La vista utiliza competición, temporada, equipo y modo de selección comunes. Distingue los encuentros elegidos de los que aportan cada familia de datos. «Todos» describe la selección del catálogo consultado; no acredita cobertura espacial completa de la temporada. Las estadísticas del comparador individual y su base por PJ conservan su propio ámbito.

El estudio detallado de un partido permanece en `estudio-partido.html` y `caso-goa-kerala.html`. Sus remates, filtros, preguntas de visionado y vídeo no se convierten en un relato de varios encuentros. Desde una selección singular compatible se ofrece el enlace a ese estudio.

## Ejemplos con evidencia real

| Ejemplo | Selección inicial | Resultado que debe poder comprobarse |
| --- | --- | --- |
| Goa–Kerala | ISL 2026/27, FC Goa, `single`, `194669` | Un partido con mapas individuales y remates; acceso al estudio detallado. |
| Punjab | ISL 2026/27, Punjab FC, `selected`, `194648,194672` | Dos partidos con mapas individuales. La selección de uno o de ambos debe cambiar la muestra y las acciones representadas. Remates de esta muestra: N/D. |
| ISL completa | ISL 2026/27, todos los equipos, `all` | Cobertura por familia: siete partidos con mapas individuales y dos con remates en los catálogos revisados, contando cada encuentro una sola vez. |
| Libia | Premier League 2026/27 | Sus resultados y cobertura propia; campogramas N/D cuando no existen coordenadas acreditadas. |

La acción principal abre toda la competición sin preseleccionar Goa. El paso 05 del recorrido abre Goa–Kerala con Nemil y Chiki como contexto de comparación de temporada. Un enlace adicional visible abre directamente la muestra de Punjab. La selección de temporada viaja como contexto de navegación: no se vinculan IDs oficiales de jugadores a identidades PitchAPI por el nombre.

## Catálogos y límites

La evidencia espacial no cambia con esta navegación. Las fuentes locales que delimitan el alcance son:

- [Catálogo de mapas individuales](../../data/verified/isl-player-map-catalog.json): siete encuentros, con rutas, huellas SHA-256, identidades oficiales y del proveedor, fechas de captura o exportación y revisión propias.
- [Evidencia espacial colectiva](../../data/verified/isl-current-spatial-evidence-2026-12-07.json): dos encuentros con calor colectivo y remates.
- [Catálogo de estudios avanzados](../../data/verified/isl-match-study-catalog.json): Goa–Kerala `194669` y Mohun Bagan–Odisha `194658`, con capacidades declaradas por partido.

Los siete partidos con mapas individuales son `194648`, `194658`, `194660`, `194661`, `194663`, `194669` y `194672`. Punjab aparece en `194648` y `194672`; Goa solo en `194669`. Seleccionar todos los partidos de Goa no convierte esa única muestra espacial en un mapa de temporada.

Los mapas describen acciones con balón documentadas. No representan GPS, tiempo de ocupación ni movimientos sin balón. Los datos ausentes son N/D: no se les asigna cero. No se infieren remates, redes de pases ni progresiones a partir de las celdas de calor. Para la competición completa, los remates son los de la muestra; no se duplican sumando las vistas a favor y en contra de los dos equipos.

La base de mapas `mapBasis=total|per_match` es independiente de `basis=per_appearance` del comparador. Una media por partido debe usar la exposición documentada del indicador y mostrar su denominador. No equivale a una tasa por 90 minutos ni permite deducir minutos individuales.

## Contrato de navegación

La nueva vista recibe parámetros acotados:

| Parámetro | Uso |
| --- | --- |
| `league` | `IND_1_super-league` o `LBY_1_premier-league`. |
| `season` | `2026/27`. |
| `team` | Nombre canónico del equipo; ausencia para toda la competición. |
| `mode` | `single`, `selected` o `all`. |
| `matches` | IDs separados por comas. ID ISL para las muestras acreditadas; `fixture:<id>` para un registro del calendario sin estudio. |
| `mapBasis` | `total` o `per_match`, sin sustituir la base del comparador. |
| `compare`, `metric`, `basis`, `from` | Contexto de Scouting o Directorio, conservado hasta el estudio detallado y su regreso. |
| `studyTeam`, `studyFrom` | Regreso validado a ISL Piloto o Rival; no contienen una URL de redirección. |

Los accesos «Analizar uno o varios partidos» de Piloto y Rival usan el equipo elegido explícitamente y el modo `all`. Permanecen disponibles para un club ISL válido aunque falle el catálogo de estudios avanzados o ese club no tenga uno. Las tarjetas y el selector anterior de partidos mantienen su comportamiento.

En el estudio singular, `#studyMultiAnalysis` lleva el encuentro seleccionado, el equipo y el contexto de regreso. Si no hay encuentro elegido, ofrece todos los del ámbito actual. El enlace se actualiza al cambiar de club o partido; una selección de calendario conserva su clave `fixture:`. El acceso desde el archivo StatsBomb 2021/22 anuncia el cambio a 2026/27 y no traslada el jugador histórico a otro proveedor.

Los módulos de navegación modificados se publican con versión `20261211-multi-scope`. El workflow de Pages exige la nueva HTML, el motor, la vista y su CSS antes de publicar, y comprueba sus cuatro URLs públicas después del despliegue. Los cambios futuros en la nueva página o CSS activan la comprobación de regresión.

## Validación y evidencia pendiente

El motor supera 16/16 pruebas unitarias. Comprueban suma exacta de las 192 celdas, denominadores por familia y jugador, conflictos de identidad, aislamiento de competición/temporada, selección vacía, cero observado y xG ausente. La ausencia de una fuente no autoriza a sustituir sus datos por ceros.

Unión comprobada con los archivos reales de `data/weekly`: resultados consultados el 11/12/2026 a las 10:02, hora de Madrid (blob `ce9baaee08da9288a99d12d2eeb8c09937ed3a78`), y calendario consultado el 10/12/2026 a las 21:34 (blob `93a1bb5ad16f150d01e2e4c07f70347915fd2cb3`). El índice contiene 156 encuentros, 48 con resultado y 108 sin resultado, con 13 clubes. Los siete mapas y los dos estudios se vinculan sin conflictos ni duplicados.

| Selección real comprobada | Encuentros elegidos | Encuentros que aportan mapas | Acciones documentadas | Remates localizados |
| --- | ---: | ---: | ---: | --- |
| Punjab, un partido `194648` | 1 | 1 | 692 | N/D |
| Punjab, un partido `194672` | 1 | 1 | 720 | N/D |
| Punjab, ambos | 2 | 2 | 1.412 | N/D |
| Punjab, todos | 24 | 2 | 1.412 | N/D |
| Goa, todos | 24 | 1 | 661 | 18 a favor y 12 recibidos; un encuentro |
| Competición, todos | 156 | 7 | 9.375 | 75, de dos encuentros; 6,39 xG |

El cargador verifica las huellas SHA-256 de los mapas antes de utilizar sus celdas. Un fallo de hash no activa el respaldo de otro catálogo. Si el catálogo de mapas no está accesible, un estudio completo puede acreditar sus propias rejillas mediante el contrato de identidad y cobertura del estudio. Una fuente espacial incompatible se retira íntegramente de los remates y se mantiene el calor validado de forma independiente, con aviso y opción de reintento.

La prueba `tests/csu14-demo-route-browser.test.cjs` se adapta al recorrido real: portada → comparación por PJ → acceso del paso 05 → nueva vista → `#analysisDeepStudy` → estudio del encuentro → regreso al comparador → informe. Verifica los parámetros de Goa y del ejemplo de Punjab, la conservación de jugadores, métrica y base, y añade la captura `05b-campogramas-goa.png` a las evidencias del recorrido. Los controles y comprobaciones del estudio detallado se conservan.

Antes de ejecutar CI, las pruebas de navegador y la revisión visual siguen pendientes. El entorno local no dispone de Chromium ejecutable; una comprobación de sintaxis o de enlaces no acredita el aspecto ni la interacción en el navegador.

Comprobación local de la navegación: sintaxis de los dos módulos modificados y de la prueba del recorrido correcta; 26/26 pruebas de los contratos de contexto de equipo y comparación superadas, sin omisiones; enlaces y versiones de las seis entradas HTML comprobados; YAML y sintaxis shell de los workflows correctos. Estos resultados no sustituyen las pruebas del motor nuevo ni las de navegador.

Para cerrar la entrega deben registrarse en la PR el commit comprobado y el resultado de CI, junto con:

- Capturas reales de Goa, Punjab con uno y dos partidos, competición completa y Libia sin mapas; revisión de legibilidad en escritorio y móvil.
- Comprobación de recarga y retorno, incluidos selección múltiple, origen del club y comparación por PJ.
- Cobertura visible ante fuente ausente y cambio de selección sin arrastrar gráficos anteriores.
- Publicación de los cuatro activos nuevos y coincidencia de los archivos servidos con el commit integrado.

La comprobación audiovisual de las ventanas de Goa–Kerala continúa pendiente de ver las imágenes completas de cada acción. Esta ampliación del selector no acredita sincronización ni análisis nuevo del vídeo.
