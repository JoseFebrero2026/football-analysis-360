# CSU14 — Todos los partidos del equipo en el selector

## Petición y cambio de comportamiento

El usuario señaló que Estudio de partido ofrecía Goa–Kerala y pidió un desplegable con todos los encuentros del equipo seleccionado. El selector anterior utilizaba únicamente el catálogo de dos estudios avanzados. Esa lista describe la disponibilidad de remates y mapas, no el calendario del club.

La página incorpora un selector de equipo y otro de partidos. Las opciones se limitan al club elegido, tanto como local como visitante, y se agrupan entre encuentros con resultado y encuentros sin resultado registrado. La entrada genérica espera una elección; el acceso específico al caso Goa–Kerala conserva su ejemplo. Los enlaces desde Piloto y Rival permiten abrir todos los partidos de cualquier club reconocido, aunque no tenga un estudio avanzado. El enlace genérico desde Scouting o Directorio conserva el filtro de club elegido explícitamente, además de jugadores, métrica, base y origen de la comparación.

## Fuentes y cobertura observada

- [Resultados diarios](https://github.com/JoseFebrero2026/football-analysis-360/blob/data/weekly/warehouse/current/isl-2026-27.json): 48 resultados de 13 clubes, consultados por el proceso de datos el 11/12/2026 a las 09:02:49.763 UTC; último resultado incluido, 10/12/2026.
- [Calendario semanal](https://github.com/JoseFebrero2026/football-analysis-360/blob/data/weekly/warehouse/live/leagues/IND_1_super-league.json): 108 encuentros sin resultado, con actualización propia del 10/12/2026 a las 20:34:44.850 UTC.
- [Catálogo de análisis avanzados](../../data/verified/isl-match-study-catalog.json): dos estudios, con identidad, fecha y capacidades propias.

La combinación observada tiene 156 encuentros y 24 por club. Para Goa son ocho resultados y 16 registros de calendario sin resultado. Es la cobertura del proveedor en esas consultas; no certifica por sí sola el calendario oficial completo. Un encuentro con fecha pasada sin marcador sigue figurando como pendiente de resultado. No se le asigna cero ni se deduce aplazamiento o cancelación.

Los datos se siguen consultando desde `data/weekly`; los recuentos anteriores son una observación fechada, no constantes del código. La página muestra las fechas de ambas fuentes y avisa cuando alguna no está disponible o no ha podido renovarse.

## Identidad de cada encuentro

Los resultados usan IDs del almacén, mientras que los estudios usan IDs ISL. Por ejemplo, el resultado Goa–Kerala tiene `IND_1_super-league_0d6bfd4f78014970e01a` y su estudio `194669`. Los clubes se resuelven mediante el registro explícito de 13 IDs oficiales. La asociación exige coincidencia única de temporada, fecha, local, visitante y marcador; un ID oficial disponible también debe ser consistente.

No se une por parecido de nombres. Un marcador, ID o localía contradictorios conservan una sola fila factual y bloquean el análisis avanzado. El catálogo no vuelve a introducir ese estudio por una vía alternativa. Los resultados diarios prevalecen sobre un registro pendiente del mismo encuentro. Los IDs de calendario se conservan en las claves `fixture:<id>`; los estudios enlazados mantienen sus URLs numéricas anteriores.

## Disponibilidad y navegación

Un partido con resultado pero sin estudio muestra fecha, equipos, marcador, fuente y análisis avanzado N/D. Un partido pendiente muestra su calendario y ausencia de resultado. Cambiar a cualquiera de ellos elimina los mapas, eventos, texto, vídeo e impresión del estudio anterior. Los registros de un encuentro no se reutilizan para completar otro.

Cambiar de equipo retira el partido y la referencia de vídeo seleccionados. Equipo y partido quedan en la URL cuando se eligen; la recarga conserva esa elección. Los retornos al club y a la comparación individual mantienen sus ámbitos propios. Una URL con club y partido incompatibles pide una selección válida y no abre Goa por defecto.

La consulta del calendario es independiente de la carga de mapas. Una fuente espacial lenta no mantiene bloqueados los selectores. Las peticiones del estudio tienen un plazo de 12 segundos y se cancelan al cambiar de selección; las respuestas tardías no recuperan contenidos antiguos. Si no se puede leer el calendario, permanecen los estudios acreditados y un aviso de cobertura incompleta, con reintento.

## Validación

Las pruebas unitarias verifican ámbito, cobertura superior a ocho, identidad, duplicados, conflictos, fuentes parciales y enlaces de club. Las pruebas de navegador utilizan un calendario sintético identificado como tal para comprobar filtrado, cambio de tipo de encuentro, recarga, retorno, fallo y recuperación de fuentes, carga tardía y uso a 390 px. Esa muestra de prueba no se publica como evidencia deportiva.

Los resultados completos de CI, el commit aceptado, la publicación y la comprobación del calendario real se registran en la PR. La disponibilidad del análisis avanzado y la validación audiovisual de los clips conservan sus propios límites.
