# CSU14 · Cobertura de mapas individuales ISL · 10/12/2026

## Resultado y alcance

Se incorporan cinco muestras de mapas individuales que ya se habían obtenido en la ejecución auditada del 8 de diciembre. Con las dos muestras publicadas anteriormente, el catálogo contiene **7 partidos, muestras de los 13 clubes, 217 registros jugador-partido, 206 IDs únicos de PitchAPI y 9.375 acciones con balón**.

Cada mapa describe un jugador en un partido. Los 13 clubes tienen alguna muestra; esto **no acredita plantillas completas, minutos, seguimiento sin balón ni cobertura de temporada**. Punjab dispone de dos encuentros y 32 registros de 21 jugadores: son dos muestras seleccionables, no un agregado automático.

El catálogo de estudios con remates mantiene los dos encuentros `194669` y `194658`. Las cinco incorporaciones solo aportan rejillas individuales; no se fabrican remates, xG, redes de pase, minutos o contextos de marcador.

## Procedencia comprobada

- [Run de adquisición 48091875187](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48091875187), 08/12/2026, 16:18 de Madrid. Job `147567399075`.
- Commit productor `dc02b5123a3f97557a300cce16f36b8b72c7f5ab`. El importador y el workflow no habían cambiado al revisar la adquisición sobre `2c0697ea7bd4d96ec7a018f547b0a5a892a25a7d`.
- Artifact `16181882759`, `fa360-isl-player-acquisition-review`, 26.444 bytes. Conservado por GitHub hasta 15/12/2026, 16:18 de Madrid.
- SHA-256 del ZIP comprobado: `36abc1ba49e5cd21f054d48bf3f9acba96ae60446276702192ea920b826e25d1`.
- Los cinco archivos de `data/verified/player-maps/` conservan exactamente los bytes del artifact, incluidos nombres originales, IDs, celdas y tiempos. Cada fuente tiene su SHA-256 en el catálogo y en la auditoría.
- La auditoría conserva el texto original de `acquisition-report.json` y su hash. La captura contiene exportaciones normalizadas e informe de identidad; no se presenta como una copia íntegra de las respuestas originales de la API.

Registro completo: `data/audits/isl-player-map-coverage-2026-12-10.json`. Catálogo de consumo: `data/verified/isl-player-map-catalog.json`.

### Nuevos encuentros

Los recuentos se muestran en orden local / visitante.

| ISL / PitchAPI | Fecha | Encuentro | Jugadores con mapa | Acciones |
|---|---|---|---:|---:|
| `194648` / `m_0WZxaO` | 25/10/2026 | Churchill Brothers 2–3 Punjab | 14 / 16 | 535 / 692 |
| `194660` / `m_3hUnSj` | 07/11/2026 | Inter Kashi 0–3 Sporting Club Delhi | 16 / 16 | 770 / 583 |
| `194661` / `m_2Rk4GQ` | 07/11/2026 | Chennaiyin 5–3 East Bengal | 16 / 16 | 642 / 717 |
| `194663` / `m_44Inzk` | 20/11/2026 | Bengaluru 2–0 Mumbai City | 16 / 16 | 706 / 745 |
| `194672` / `m_3bMF64` | 30/11/2026 | NorthEast United 3–0 Punjab | 15 / 16 | 675 / 720 |

Estas cinco muestras añaden **157 registros jugador-partido, 146 IDs únicos y 6.785 acciones**, correspondientes a nueve clubes.

## Cobertura consolidada por club

| Club | ID oficial / proveedor | Partidos de la muestra | Registros | IDs únicos | Acciones |
|---|---|---|---:|---:|---:|
| Bengaluru FC | `656` / `t_0J0C1F` | `194663` | 16 | 16 | 706 |
| Chennaiyin FC | `505` / `t_1951NX` | `194661` | 16 | 16 | 642 |
| Churchill Brothers SC | `1101` / `t_3ZGFQS` | `194648` | 14 | 14 | 535 |
| East Bengal FC | `1102` / `t_1VMgwm` | `194661` | 16 | 16 | 717 |
| FC Goa | `496` / `t_2KWKFi` | `194669` | 15 | 15 | 661 |
| Inter Kashi | `2354` / `t_1ZNrIo` | `194660` | 16 | 16 | 770 |
| Kerala Blasters FC | `498` / `t_2DvCDD` | `194669` | 15 | 15 | 547 |
| Mohun Bagan Super Giant | `1874` / `t_3p0lpu` | `194658` | 14 | 14 | 762 |
| Mumbai City FC | `506` / `t_1JhxSx` | `194663` | 16 | 16 | 745 |
| NorthEast United FC | `504` / `t_115a7W` | `194672` | 15 | 15 | 675 |
| Odisha FC | `1499` / `t_31fJv8` | `194658` | 16 | 16 | 620 |
| Punjab FC | `1252` / `t_1LbDuV` | `194648`, `194672` | 32 | 21 | 1412 |
| Sporting Club Delhi | `3234` / `t_2YlYYn` | `194660` | 16 | 16 | 583 |

Los IDs son del proveedor, no equivalencias de jugadores oficiales ni de otros proveedores. No se asigna un jugador por coincidencia de nombre. Los recuentos se obtienen de los archivos efectivamente leídos, nunca de la mera existencia de una entrada en el catálogo.

## Términos y nombres de club

Los [términos oficiales de PitchAPI](https://pitchapi.dev/terms), consultados el 10/12/2026, mantienen la versión del 29/11/2026. Permiten el uso de los datos devueltos en productos comerciales, herramientas internas, investigación, publicación, redistribución y obras derivadas, sin exigir atribución. No limitan ese uso a los dos partidos iniciales. La atribución se mantiene para trazabilidad. Su sección de datos no concede exclusividad ni derechos sobre materiales de terceros; esta incorporación trata únicamente métricas y geometrías, sin escudos o retransmisiones.

La auditoría previa `data/audits/isl-2026-27-issue-50-audit-2026-12-07.json` ya documentaba esa cláusula. El texto de revisión pendiente en el importador no se interpreta como una prohibición externa vigente. Los cinco archivos `isl-player-stats-*.json` del artifact solo registran `endpoint_available` y explican que el payload estadístico se omitió: **no se incorporan ni se convierten en estadísticas vacías**.

El alias `SC Delhi` se resuelve por `t_2YlYYn` → club oficial `3234`, Sporting Club Delhi. Esa equivalencia ya figuraba en la auditoría anterior y coincide con el [acta oficial 194660](https://www.indiansuperleague.com/matchcentre/194660): Inter Kashi–Sporting Club Delhi, 07/11/2026, 0–3, comprobada nuevamente. El archivo original conserva `SC Delhi`. También se conservan los nombres originales Churchill Brothers y Northeast United FC, con sus nombres oficiales de presentación y sus IDs explícitos en el catálogo.

## Fechas y validación

`sourceExportedAt` copia exactamente `source.source_exported_at`, cuando existe. En las cinco fuentes nuevas registra el final de la normalización dentro del run; no se afirma que sea la recepción HTTP exacta. `fetchedAt` conserva `source.fetched_at` solo cuando el documento original lo contiene; en las cinco incorporaciones permanece `null`. `reviewedOn=2026-12-10` identifica esta revisión, no una descarga nueva.

La validación compartida comprueba competición, temporada, partido y equipos por ID, nombre original, fecha, fuente, marco `acting_ltr`, cuadrícula 16×12, celdas enteras no negativas sin duplicados y sumas de jugador/equipo/muestra. El cargador y el generador de cobertura comprueban además los bytes mediante SHA-256. Esta validación estructural no sustituye un contraste de cada acción con el partido.

## Separación de catálogos y actualización de cobertura

`data/verified/isl-player-map-catalog.json` enlaza las dos fuentes originales y las cinco nuevas del subdirectorio `player-maps/`. El generador de estudios de partido sigue leyendo su colección espacial y no descubre estas fuentes sin remates como si fueran estudios completos.

`pipeline/isl-player-coverage.mjs` lee el catálogo revisado y resuelve cada club por `islClubId` y el ID del proveedor documentado. Ya no depende de una búsqueda de archivos en la raíz ni de igualdad entre nombres. Su API de auditoría recibe clubes con IDs, muestras y el catálogo explícito. Una auditoría parcial conserva sus cantidades parciales y declara los IDs de las muestras que faltan.

La auditoría añade `catalog_matches_expected`, `all_catalog_samples_loaded`, `missing_catalog_match_ids` y los IDs oficiales/proveedor/partidos por club. `all_catalog_samples_loaded` solo indica que se han leído las siete muestras del catálogo; nunca significa temporada completa. `squad_complete`, `minutes_complete` y `season_complete` permanecen en `false`. La fecha `checked_at` corresponde a la revisión del catálogo y permite comprobar la salida de forma determinista.

La cola preserva los nueve huecos iniciales en `initial_gap_clubs`; `gap_clubs=[]` significa que esos clubes ya tienen una muestra individual revisada. Los cinco registros incorporados incluyen ruta y proveedor. Permanecen pendientes el censo completo, minutos individuales, remates/xG de las nuevas muestras y cobertura de toda la temporada.

## Comprobaciones reproducibles

```sh
node pipeline/isl-player-coverage.mjs --check
node pipeline/build-isl-study-catalog.mjs --check
node --test tests/csu10-isl-player-coverage.test.mjs tests/csu10-isl-player-acquisition-queue.test.mjs tests/csu10-isl-acquire-player-samples.test.mjs
```

Resultado local: **15 pruebas superadas, 0 fallos, 0 omitidas**. Se verifican el recuento parcial de una sola muestra, la conservación de las dos originales, el total de siete, la deduplicación de Punjab, la equivalencia de Delhi por ID, los hashes y el rechazo de archivos alterados sin sobrescribir el informe previo. El catálogo de estudios conserva exactamente dos partidos. Las pruebas de adquisición usan un proveedor simulado; no se han realizado nuevas consultas al proveedor en esta incorporación.

La comprobación de interfaz y la publicación de la versión se registrarán con el resultado del CI y el despliegue. Esta nota no atribuye una prueba física a Safari del Mac o del iPad.

## Integración en el recorrido público

Rival incorpora «Ver mapas individuales del equipo» junto a los controles de contexto. El enlace lleva al bloque de partido, jugador y comparación. Los equipos con una sola muestra identifican ese encuentro; Punjab requiere elegir uno de sus dos partidos. Cambiar club, partido, competición o temporada retira selecciones y mapas anteriores. Cada carga comprueba SHA-256 antes de mostrar la evidencia y ofrece reintento si la fuente falla.

El mensaje de estudios pendientes distingue la falta de remates localizados de la disponibilidad de mapas individuales. Los cinco campogramas colectivos mantienen sus contratos actuales: disponer de nuevas rejillas individuales no crea redes de pase, remates ni progresiones colectivas.

Verificación local conjunta: **461 pruebas de módulos ES y 23 pruebas dirigidas de mapas y Rival**, todas aprobadas, sin omisiones. La nueva aceptación de navegador utiliza las fuentes reales del repositorio y una fixture de resultados exclusiva de navegación; sus capturas se recortan al panel individual y conservan metadatos de esa distinción. El resultado completo del candidato se registra en su PR.
