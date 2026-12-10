# Liga Libia en FOOTBALL ANALYSIS 360°

## Alcance incorporado

La Premier League de Libia, temporada **2026/27**, es una segunda liga del proyecto junto a India. Su identificador es `LBY_1_premier-league` y su entrada pública es `liga-libia.html`. La consulta del conjunto de fuentes se realizó el **10/12/2026**.

- 28 clubes en dos grupos; clasificación publicada por Global Sports Archive y contraste del grupo 1 con Sofascore. Se conserva el orden de la fuente y el ajuste de −2 puntos de Al Watan y Shabab Al Ghar.
- 25 registros individuales de los rankings públicos de GioScore; 23 con minutos publicados. No constituyen un censo estadístico de la competición.
- 356 registros de pertenencia a plantillas publicadas de 20 clubes. Se mantienen como registros de temporada, no como prueba de inscripción actual. No se fusionan identidades entre GSA y GioScore por coincidencia de nombre.
- En las fichas de plantilla hay 355 enlaces de perfil GSA, 347 edades publicadas, 350 posiciones, 59 alturas y 13 registros de pie preferido. Se conservan las discrepancias detectadas de club y edad; cuatro diferencias de club entre GSA y GioScore y tres posibles variantes de nombre requieren confirmación de identidad o pertenencia.
- 13 resultados documentados de GSA, conservados como muestra; no se recalcula la clasificación a partir de esos 13 partidos.
- Recursos de vídeo y contexto: canal, archivo de Copa 2025, programas de análisis 2026/27 y crónicas con vídeo anunciado. Ninguno acredita la reproducción íntegra de los partidos actuales ni la sincronización de eventos.

Cada registro conserva temporada, fuente y fecha. Los vacíos y las discrepancias pendientes son `null`, mostrados como N/D. Un cero exige una cifra publicada sin discrepancia pendiente. Los eventos espaciales, xG, redes de pases y carriles permanecen N/D; no se derivan de goles o resultados.

**Revisión de comparaciones del 10/12.** Los 23 registros con minutos quedan identificados como publicados, pendientes de conciliar; los otros dos carecen de minutos. Por tanto, las tasas por 90 de esta entrega son N/D en tabla, ficha, ordenación, comparación y CSV. Se exige conciliación explícita y un ámbito compatible antes de habilitarlas. Los diez valores /90 que publicaba la fuente se conservan por separado como observaciones de auditoría, sin usarlos como tasas aprobadas. La incidencia concreta de Hamdou (90 minutos en su perfil y 96 en la página del partido) y la diferencia de asistencias de Fiston/Ezoo (ranking vacío, perfil 0) quedan documentadas.

## Recorrido del usuario

El selector «Ligas del proyecto» conecta portada, espacio de trabajo, piloto ISL, Scouting, directorio, análisis y almacén. Elegir Libia abre su módulo con contexto propio; el cambio de liga no arrastra el club anterior. Los enlaces explícitos con `?league=LBY_1_premier-league&team=...` conservan únicamente un equipo del catálogo libio.

La página incluye clasificación por grupos, ficha imprimible de equipo, resultados documentados, búsqueda y filtros de jugadores, fichas individuales, comparación de dos a cinco jugadores, exportación CSV de la selección visible, comparación de equipos y fuentes audiovisuales. La tabla de plantillas y la de métricas son conjuntos distintos y lo declaran en pantalla. El comparador conserva los tamaños de muestra y presenta barras descriptivas; una diferencia de totales no acredita superioridad táctica.

El panel «Cobertura de jugadores por equipo» muestra los 28 clubes y permite filtrar los que no tienen estadísticas incorporadas. Cuenta por separado registros de plantilla, registros estadísticos y fichas con minutos publicados. El archivo inicial contiene estadísticas de 12 clubes y una ficha sin club verificado. Esta última pertenece al total general, pero no se asigna a una fila arbitraria. Los estados de plantilla y estadísticas son siempre parciales o sin registros: no se presume un tamaño oficial de plantilla ni se suman ambos conjuntos como personas únicas.

## Datos y actualización

`data/verified/libya-2026-27.json` es un corte versionado. No se anuncia como directo ni como una actualización automática del proveedor. Contiene `teams`, `standings`, `player_stats`, `roster_players`, `roster_coverage`, `matches`, `video_resources`, fuentes y conflictos documentados.

Para actualizar, se incorpora una captura nueva de la misma competición y temporada, se revisan procedencia y contradicciones y se ejecuta la validación antes de publicar. Las clasificaciones alternativas no se combinan con la elegida. Una fuente histórica no se introduce como cobertura actual. No es necesario alterar la rama `data/weekly` ni los procesos diarios de India.

### Incorporación de jugadores por lotes

`pipeline/import-libya-player-batch.mjs` recibe un fichero JSON de datos facilitados por un club o una liga, licenciados por un proveedor o con licencia abierta. Cada lote incluye una referencia de autorización; guardarla no certifica por sí mismo los derechos de uso. La herramienta no realiza consultas de red ni extracción de páginas. No se añade un proceso automático de adquisición de Libia.

La [plantilla vacía](../data/templates/libya-player-batch.template.json) documenta la cabecera. Debe completarse antes de importar; `players: []` es deliberadamente un lote no válido. Un lote contiene entre 1 y 1.000 filas de un solo tipo (`statistics` o `roster`), fuente, competición y temporada.

| Campo de cabecera | Requisito |
|---|---|
| `schema` | `fa360.libya-player-batch-v1` |
| `record_type` | `statistics` o `roster` |
| `competition_id` | `LBY_1_premier-league` |
| `season` | `2026/27` |
| `source_name` | Nombre identificable del proveedor o entidad |
| `source_url` | URL HTTPS de la fuente, sin credenciales |
| `retrieved_at` | Fecha ISO real o fecha y hora UTC; no es una fecha común de cierre de partidos |
| `reuse_authorization.kind` | `club-supplied`, `league-supplied`, `provider-licensed` u `open-license` |
| `reuse_authorization.reference` | Referencia no vacía al permiso, acuerdo o licencia |
| `players` | Filas del mismo tipo y ámbito |

Cada fila exige `name`, `team_id` del catálogo (o `null` explícito si está pendiente) y una identidad de origen: `provider_player_id` estable o `profile_url` individual inequívoca. Las coincidencias de nombre se señalan para revisión y no fusionan personas. `position` y `nationality` son opcionales.

Para estadísticas, `appearances`, `starts`, `minutes`, `goals` y `assists` aceptan enteros no negativos, blanco o `null`; debe existir al menos una cantidad declarada. Blanco significa desconocido y se convierte en `null`; un cero explícito se conserva. `starts` no puede superar a `appearances` cuando ambos existen. En un lote de plantilla, las cinco cantidades deben estar ausentes, en blanco o a `null`.

Los minutos importados se identifican como publicados pendientes de conciliar, o no disponibles. Las tasas /90 siguen bloqueadas. El primer importador añade identidades y omite duplicados idénticos; una identidad existente con cifras contradictorias rechaza el lote completo. Las correcciones o actualizaciones de una identidad requieren revisión explícita y una nueva captura: esta versión no sobrescribe automáticamente valores previos.

```bash
node pipeline/import-libya-player-batch.mjs \
  --snapshot data/verified/libya-2026-27.json \
  --batch /ruta/al/lote-autorizado.json \
  --output /ruta/nueva/libya-candidate.json \
  --report /ruta/nueva/libya-import-report.json
```

Las dos salidas deben ser archivos nuevos. El candidato conserva el resto del proyecto y se valida con `validateLeagueData`; el informe detalla la incorporación y las coincidencias que exigen revisión. No se sustituye el archivo publicado al ejecutar este comando. Antes de publicar el candidato hay que contrastar su procedencia y ámbito, resolver los conflictos y superar las pruebas del repositorio.

La [auditoría de cobertura del 10/12](qa/CSU14-LIBIA-COBERTURA-JUGADORES-2026-12-10.md) explica el origen de los 25 registros, los huecos por club y las fuentes de ampliación investigadas. La existencia de este importador no acredita que se hayan recibido 400 estadísticas ni que las plantillas parciales estén completas.

## Validación

```bash
node --test tests/libya-league.test.mjs tests/libya-player-coverage.test.mjs tests/libya-player-import.test.mjs tests/libya-league-browser.test.cjs
```

La primera suite valida identidades, grupos, balances, sanciones, tasas por 90, filtros, CSV, ausencias y separación de ligas. La suite de navegador verifica filtros, fichas, comparación, móvil y navegación sin heredar datos ISL. En CI se exige un navegador ejecutable mediante `FA360_REQUIRE_BROWSER=1`. El despliegue de Pages valida el paquete antes de subir y comprueba sus rutas públicas.

Los datos originales y motores ISL permanecen en sus rutas previas. La ampliación no modifica el visor de vídeo de Goa–Kerala ni las revisiones en curso del CSU.

El registro `docs/qa/CSU14-LIBIA-COMPARACIONES-2026-12-10.md` detalla la revisión de fuentes, el control de tasas y la decisión de mantener una única página de Libia tras integrar el trabajo de «Fuentes de scouting».
