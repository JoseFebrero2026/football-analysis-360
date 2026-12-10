# ISL 2026/27 · métricas individuales verificadas el 10/12/2026

## Datos incorporados

El archivo `data/verified/isl-player-metrics-2026-12-10.json` contiene **239 IDs oficiales únicos**, con representación de los **13 clubes**. La unión procede de cuatro rankings públicos oficiales. No es el censo completo de inscritos, disponibles o participantes de la liga.

| Categoría | Filas capturadas | Paginación More agotada | Fuente oficial |
|---|---:|---|---|
| Goles | 71 | Sí | https://www.indiansuperleague.com/stats/944-138-goals-player-statistics |
| Asistencias | 70 | Sí | https://www.indiansuperleague.com/stats/944-153-assists-player-statistics |
| Remates | 215 | Sí | https://www.indiansuperleague.com/stats/944-139-shots-player-statistics |
| Ocasiones creadas | 205 | Sí | https://www.indiansuperleague.com/stats/944-199-chances-created-player-statistics |

Hay **561 observaciones de métricas**. La ausencia de una categoría en la ficha de un jugador se conserva como `null`; nunca se transforma en cero. Los partidos son las apariciones del jugador que figuran en la tabla de esa categoría, no los partidos del equipo ni titularidades.

## Contrato acordado

- `schema`: `fa360.isl.player-metrics-v1`.
- `competition`: `IND_1_super-league`; `competition_name`: `Indian Super League`.
- `season`: `2026/27`; identificador de temporada de la web oficial: `944`.
- `snapshot_date`: `2026-12-10`; `checked_at` en UTC por fuente y por observación.
- `results_cutoff`: `null`. La fuente no publica un sello global de cierre de resultados. La nota de corte explica el contraste con Odisha 3–5 FC Goa del 09/12/2026.
- `sources` es un objeto con las cuatro claves de categoría. Cada valor contiene `source_url`, `checked_at`, `published_count`, `pagination_exhausted`, `scope` y `coverage_note`.
- `players` se une exclusivamente por `isl_player_id`. Cada jugador conserva nombre, club, perfil oficial y las cuatro categorías en `metrics`.
- Cada observación contiene `value`, `appearances`, `source_url`, `checked_at`.
- `minutes` es `null` para los 239 jugadores. No hay cálculos por 90 minutos.
- `position`, cuando tiene evidencia, es `{value, source_url, checked_at, season}`. La fecha es la revisión previa de plantilla; no se presenta como consulta de hoy.

## Identidades y posiciones

238 de los 239 jugadores se vinculan al directorio original mediante la combinación exacta temporada, club e ID oficial. En remates y ocasiones, el conjunto completo de nombre, ruta de perfil y club coincide con la tabla observada en el navegador; se verificó mediante la huella reproducible del contenido observado. No se hicieron uniones aproximadas por nombre.

El ID **233514**, **JOHN OKOLI**, aparece en Churchill Brothers en los rankings actuales de remates y ocasiones. No tiene correspondencia exacta en el archivo original revisado. Se conserva su identidad tal como se publica y se deja la posición en `null`; no se fuerza una equivalencia. Perfil observado: https://www.indiansuperleague.com/players/forward-233514-john-okoli-profile.

El archivo original de plantillas no se copia en la entrega. No se incluyen edades, países, retratos, escudos, biografías ni otros campos del original.

## Ejemplos visibles para Goa y Odisha

| Jugador | Club actual de la tabla | Apariciones | Goles | Asistencias | Remates | Ocasiones creadas |
|---|---|---:|---:|---:|---:|---:|
| Christian Borrego Isabel, Chiki | FC Goa | 8 | 7 | N/D | 30 | 6 |
| Muhammed Nemil Valiyattil | FC Goa | 8 | 4 | 2 | 29 | 8 |
| Isak Vanlalruatfela | FC Goa | 8 | N/D | 4 | 10 | 13 |
| Francisco Feuillassier Abalo | FC Goa | 5 | 2 | 1 | 11 | 10 |
| Everton Nascimento de Mendonça | Odisha FC | 6 | 2 | N/D | 17 | 8 |
| Mahmoud Eid | Odisha FC | 6 | 1 | N/D | 12 | 2 |
| Giorgi Aburjania | Odisha FC | 6 | 1 | N/D | 6 | 7 |
| Lalthathanga Khawlhring | Odisha FC | 6 | N/D | 2 | 6 | 6 |

N/D significa que el ranking no publica una fila para esa combinación jugador/categoría. No prueba ausencia de la acción.

La unión contiene 18 jugadores de Goa y 18 de Odisha. Esos recuentos se refieren a esta selección de cuatro métricas, no a sus plantillas completas.

## Minutos y perfiles: por qué permanecen nulos

La ficha de Chiki consultada en la interfaz muestra 686 minutos con filtro `ALL`, sin una opción verificada de temporada 2026/27. Además, su bloque de remates muestra 23, mientras el ranking actual publica 30. Coincidir en apariciones o goles no basta para atribuir todos los campos a una misma temporada y actualización.

La ficha de Isak ofrece estadísticas de `2024-25` con 1.643 minutos y no mostró una selección 2026/27. El texto general del pie de página sobre la temporada actual no determina la temporada de ese bloque estadístico.

Por tanto, ninguno de esos minutos entra en el candidato. Los perfiles se ofrecen como enlace de identidad y consulta, no como prueba de minutos actuales. Esta decisión no significa que los minutos no existan en otras fuentes; significa que no se han acreditado para esta entrega.

## Validación y discrepancias preservadas

La auditoría `data/audits/isl-player-metrics-2026-12-10-audit.json` registra cardinalidades, unicidad de IDs, clubes representados, posiciones disponibles, nulos, coincidencias con el directorio, sumas y contraste con el candidato colectivo.

- Las cuatro cardinalidades coinciden con `published_count`.
- No hay IDs duplicados dentro de una categoría ni conflictos de club o perfil entre categorías.
- No hay discrepancias de apariciones entre las categorías publicadas para un mismo jugador.
- Las ocasiones creadas individuales suman exactamente los totales oficiales de los 13 clubes.
- Goles y remates individuales presentan diferencias frente a los totales colectivos: Bengaluru, Chennaiyin, Sporting Club Delhi y Odisha tienen una unidad menos en la suma de jugadores; Inter Kashi tiene dos menos. Se conservan las cifras publicadas. No se atribuye la diferencia a autogoles o errores sin comprobar la causa.
- Goa coincide: 15 goles, 125 remates y 75 ocasiones creadas en la suma de sus filas individuales.
- Odisha suma 7 goles, 80 remates y 50 ocasiones; el candidato colectivo publica 8, 81 y 50 respectivamente.

## Acceso, reutilización y actualización

Las tablas se consultaron gratuitamente, sin iniciar sesión, mediante su interfaz pública y su paginación normal. No se usaron APIs privadas, cabeceras de autenticación ni rutas para eludir bloqueos.

No se ha acreditado una licencia abierta de redistribución, una API pública autorizada ni un compromiso de latencia de actualización. El sitio muestra reserva de derechos. El candidato conserva hechos estadísticos y atribución; no acredita derechos comerciales sobre el conjunto ni sobre materiales de la web. Página oficial de contacto: https://www.indiansuperleague.com/contact-us.

La consulta web indexada mostró algunas categorías con un partido menos que su interfaz pública. Por ello, la fecha de rastreo del buscador no se utiliza como prueba de actualización. Este archivo es una fotografía fechada; no se debe rotular como datos en directo ni prometer que se refresca automáticamente.

Para cada nueva actualización, verificar la temporada seleccionada, el número de apariciones de los jugadores afectados por los últimos partidos, la cobertura de cada categoría y el agotamiento de More. Conservar el candidato anterior si la nueva tabla queda incompleta o presenta una temporada distinta. La importación debe registrar un nuevo corte de consulta y su revisión, manteniendo separada cualquier fecha de cierre de resultados que la fuente no publique.

## Integración y validación de publicación

El panel se incorpora al inicio de Scouting y del directorio. La portada y el acceso principal del Piloto enlazan con el comparador actual; el acceso al histórico privado conserva su sección propia.

El manifiesto `data/verified/isl-player-metrics-current.json` apunta a una instantánea fechada. El motor valida la identidad de la categoría, temporada, fecha, fuente y cantidad de filas; la vista conserva la última copia válida ante un error de consulta. La recarga consulta el archivo publicado; no inicia una extracción de la web del proveedor.

Filtros disponibles: club, jugador/ID, posición documentada y métrica. La comparación admite de dos a cinco jugadores, mantiene el PJ de cada observación y muestra barras de totales; un valor ausente permanece N/D. Las posiciones indican la fecha previa de su fuente.

Las pruebas del cambio cubren errores de procedencia y fechas, identidades, filtros, selección máxima, N/D frente a cero y conservación de datos al fallar la recarga. La CI completa con navegador y la comprobación de las páginas publicadas se documentarán en la PR. No se afirma una prueba física de Safari/iPad.
