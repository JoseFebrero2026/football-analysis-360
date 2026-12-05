# FOOTBALL ANALYSIS 360° — Almacén semanal de fútbol

**Versión:** 2026-12-05 | **Código:** `feature/weekly-data-warehouse-2026-12`  
**Interfaz:** `warehouse.html` | **Almacén:** rama `data/weekly` / carpeta `warehouse/`  
**Frecuencia programada:** lunes a las 07:17 UTC (08:17 Madrid en invierno y 09:17 en verano), GitHub Actions.

## Qué hace la automatización

1. **Explora automáticamente el índice vigente de open-matchday**, donde se han identificado 101 carpetas de competiciones con `results_2627.csv`, incluidos LaLiga, Segunda División e Indian Super League. Descarga resultados, calendarios y registros de gol cuando existen, sin asumir la presencia de nombres de futbolistas.
2. **Normaliza partidos y equipos**, mantiene el identificador de competición y una clave de encuentro determinista; guarda GF, GC, puntos, tiros, tiros a puerta, córners, faltas y cobertura por indicador. Los datos no facilitados se conservan como `null`.
3. **Contrasta calendarios** contra `openfootball/football.json` bajo licencia CC0 para ocho campeonatos. No une registros por nombres ambiguos ni elimina discrepancias.
4. **Descarga eventos StatsBomb Open Data** de todos los equipos de la ISL 2021/22, hasta 90 partidos nuevos por ejecución (115 en el índice de origen). Calcula cinco carriles, distribución 12×8, protagonistas y redes de pase completado por partido **y acumulados por equipo/temporada**. La muestra histórica nunca se confunde con la temporada actual.
5. **Actualiza el catálogo de enlaces del canal oficial Indian Super League** desde YouTube Data API si existe su secret `YOUTUBE_API_KEY`; sin él intenta el feed oficial Atom de publicaciones recientes. Guarda únicamente metadatos/URL de vídeos y miniaturas enlazadas; no descarga contenido protegido ni fotogramas.
6. **Publica JSON versionados en `data/weekly`**. Los archivos permanecen accesibles para el explorador web sin alterar la aplicación existente. Incluye manifiesto con fecha, origen, número de partidos, cobertura por fuente y errores. Si una liga no responde, se conserva su última copia válida y se marca `stale`.
7. **Realiza pruebas antes de actualizar**. El proceso se detiene si no hay resultados válidos de competición o el manifiesto declara menos de 20 competiciones.

## Fuentes y permisos

| Fuente | Datos | Cobertura/condición |
|---|---|---|
| [open-matchday](https://github.com/oladeeayo/open-matchday) | Resultados, tiros, córners, calendarios y gol cuando existe | Información pública de atribución obligatoria, no comercial; la cobertura de jugadores no es completa |
| [openfootball/football.json](https://github.com/openfootball/football.json) | Resultados y calendarios alternativos | CC0 |
| [StatsBomb/Hudl Open Data](https://github.com/hudl/open-data) | Eventos con coordenadas, jugadores, pases, tiros y xG | Competiciones y temporadas incluidas explícitamente, con crédito a StatsBomb |
| [Canal oficial ISL](https://www.youtube.com/@IndianSuperLeague) | URL, título, fecha y miniaturas externas del vídeo | Solo metadatos y enlaces; no se guardan vídeos |
| Sportian / MediaCoach | Información federativa de acceso condicionado | **No se descarga automáticamente** sin autorización y exportación/API oficial |
| API-Football, Soccer Data, YouTube Data API | Fuentes opcionales según plan y permisos | Requieren claves, cuotas y acceso contractual; nunca se incluyen claves en GitHub |

## Estructura de datos

```
data/weekly
└── warehouse
    ├── manifest.json
    ├── live
    │   ├── index.json
    │   ├── crosscheck-openfootball.json
    │   └── leagues/{competition_id}.json
    ├── historic
    │   └── isl-2021-22
    │       ├── index.json
    │       ├── teams.json  (perfiles por club 2021/22)
    │       └── {match_id}.json
    └── videos
        └── isl-catalog.json
```

La web lee el manifiesto y luego descarga solo los detalles solicitados, para evitar cargar todos los partidos de golpe. Los partidos históricos proporcionan el material visual real, con fecha, coordenadas y fuente.

## Estado y límites

Este código configura un **almacén automático de fuentes públicas**, no una promesa de cobertura individual en todas las ligas. No hay proveedor público único que ofrezca por completo todos los jugadores, redes de pase y vídeos de los 101 campeonatos actuales. Tampoco se pueden inferir desplazamientos sin balón a partir de eventos de pase.

**Es obligatorio comprobar la primera ejecución del flujo en GitHub Actions** para considerar activada la actualización semanal. No afirmar datos cargados hasta que exista `warehouse/manifest.json` en la rama `data/weekly`.

Se puede ampliar la ingesta con fuentes autorizadas en el futuro sin alterar las tablas ni el contrato visual. Las credenciales pertenecen a Secrets de GitHub/Supabase y jamás a HTML o repositorios públicos.

## Registro de cambios

- **v0.1 (2026-12-05):** nuevo motor modular, 101 ligas detectadas, eventos históricos ISL, enlaces a YouTube oficial, pruebas automáticas y visor responsive en `warehouse.html`.
- **Pendiente:** integración directa con tablas de Supabase y conectores individuales con cobertura verificable; evaluación formal de licencias de redistribución, fuentes RFEF, métricas físicas y videoanálisis de secuencias actuales.

## Ampliación v0.2 — Archivo espacial de todos los clubes ISL 2021/22

- Fuente original: [StatsBomb/Hudl](https://github.com/hudl/open-data/blob/master/data/matches/1238/108.json), **115 partidos indexados** y **11 clubes**. La cifra de partidos efectivamente importados figura en `warehouse/historic/isl-2021-22/index.json`.
- Motor `pipeline/aggregate-spatial.mjs`: suma únicamente eventos reales por club, jugador y dirección de pase, con deduplicación de ID de partido. Deja los campos espaciales como faltantes si no constan y no calcula minutos jugados a partir de acciones.
- Nuevo acceso `warehouse-season.html`: selector de club con mapa de calor (acciones con balón, 96 celdas), 5 carriles de progresión, red dirigida de pase y tabla de participación/goles/xG. Separa explícitamente los datos de **2021/22** de los equipos actuales de **2026/27**.
- Proceso semanal: `MAX_EVENT_MATCHES=90` acelera la primera carga. En las siguientes ejecuciones los partidos ya almacenados se omiten, conservando el resultado previo.
- Necesaria verificación de la primera ejecución del nuevo pipeline y de la apertura del nuevo visualizador para considerar esta ampliación desplegada.

## Control de calidad: identidad histórica del club (corrección v0.2.1)

Al cruzar los 115 archivos de partido de StatsBomb se detectó una discrepancia real del proveedor: algunos metadatos renombraron retrospectivamente **Hyderabad FC** como **SC Delhi** (identificador StatsBomb 7289). También aparece **ATK Mohun Bagan** bajo su nombre actual **Mohun Bagan Super Giant** (ID 7282). Esto puede dejar sin contabilizar eventos si se cruzan partidos y acciones por nombres de texto.

La corrección preserva el **ID del equipo** en cada partido y en su resumen, empareja los eventos por ese ID y aplica el nombre que corresponde a 2021/22. Se guardan también los nombres recibidos del proveedor para auditar el cambio. La primera ejecución reconstruye los 115 partidos con `identity_version=2`, después vuelve a calcular mapas y acumulados. **Los totales anteriores a esa reconstrucción no deben usarse para un informe técnico.**

Verificación de procedencia: [evento de la final ISL 2021/22 (ID 3827767)](https://github.com/hudl/open-data/blob/master/data/events/3827767.json), donde el equipo 7289 figura como Hyderabad aunque el índice de partidos muestre SC Delhi.

## Ampliación: catálogo de jugadores por club y temporada

- Nueve plantillas existentes, procedentes de una copia académica fechada del **05/12/2026**: ocho clubes de LaLiga (Racing, Barcelona, Real Madrid, Atlético, Athletic, Betis, Deportivo, Málaga) y FC Goa.
- Archivo semanal: `warehouse/live/players/index.json` más `warehouse/live/players/rosters/{club_id}.json`. Los futbolistas conservan nombre, demarcación, dorsal, club, temporada declarada, minutos/goles/asistencias únicamente si la fuente los facilita, y enlace a la ficha pública original.
- El identificador interno `fa360_...` **no es un identificador de proveedor**. El campo `provider_player_id` permanece `null` cuando el origen no informa de ID.
- El refresco semanal recupera una copia versionada por el proyecto y comprueba su integridad. **No equivale a actualizar las altas/bajas o estadísticas directamente desde la web de cada club**; la plataforma muestra `original_snapshot_date` y `checked_at` por separado.
- No se copian fotografías de jugadores ni vídeos; las fuentes oficiales de las fichas permanecen vinculadas.
- Este paso ofrece datos individuales donde realmente existen y cubre un subconjunto de las 101 competiciones. La expansión a más ligas requiere fuentes con datos individuales descargables y permisos claros.

## Ampliación: analítica avanzada LaLiga + ISL con fecha de origen (v0.4)

- `warehouse/advanced/index.json` y `warehouse/advanced/{competition_id}.json`: dos instantáneas de la **temporada 2026/27** guardadas por fuente, fecha, periodo de muestra y equipos.
- **LaLiga:** 20 equipos, xG, goles, remates, remates a puerta, grandes ocasiones y posesión a partir de [OrcaScore](https://orcascore.com/en/league/laliga?tab=stats), instantánea del **05/12/2026**.
- **ISL:** FC Goa y Mumbai City, **6 partidos previos** al partido Goa–Mumbai del 5 de diciembre. No se combinan con la clasificación posterior de 7 partidos.
- La pantalla Base de datos viva muestra un **gráfico comparativo goles/xG**, tiros, posesión y muestra del jugador/club cuando está documentada, evitando asignar mapas posicionales ficticios.
- `pipeline/advanced.mjs`: comprueba semanalmente la integridad de las copias originales que conserva el proyecto y normaliza sus registros; **NO vuelve a conectarse al proveedor OrcaScore ni garantiza cifras frescas semanalmente**. La fecha pública `original_capture_date` se conserva de forma independiente de `checked_at`.
- Futuro paso de producción: **API/exportación oficial licenciada**, con IDs estables, renovaciones automáticas y verificación cruzada con la temporada de origen antes de publicar decisiones tácticas.
