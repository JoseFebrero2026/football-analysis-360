# FOOTBALL ANALYSIS 360° — Registro de cobertura ISL

Fecha de verificación: **2026-12-02** (Europe/Madrid).
Estado: **prueba de proveedor completada para una muestra; importación histórica pendiente**.

## Origen y alcance

- Proveedor: PitchAPI, consultado a través de la Edge Function `pitch-data` con una sesión autorizada de la plataforma.
- Liga consultada: `l_1qpFVw` (Indian Super League).
- Herramienta: `historico-isl.html`, comprobación manual por el propietario.
- Las cifras siguientes son **resultados comunicados por el usuario** a partir de la respuesta en la interfaz; no constituyen una auditoría independiente del contenido de todos los partidos.

## Verificaciones

| Temporada solicitada | Partidos devueltos | Finalizados informados | Resultado |
| --- | ---: | ---: | --- |
| `2025/2026` | 86 | 86 | Consulta `matches` correcta |
| `2024/2025` | Sin cifra | Sin cifra | `HTTP 502` en la Edge Function; PitchAPI rechazó la petición con `providerStatus: 403` |
| `2026/2027` | — | — | No evaluada en esta sesión de diagnóstico |

Consulta `2025/2026`: `2026-12-02T09:03:11.363Z`, `quotaRemaining: 14998`.

### Cobertura de bloques para una muestra

Partido `m_15slFC` identificado por el diagnóstico al consultar `2025/2026`.

Los tres endpoints devolvieron una **respuesta con contenido**:
1. `players` — estadísticas individuales.
2. `heatmaps` — mapas de calor.
3. `advancedPlayers` — métricas avanzadas individuales.

**Límites:** los resultados `con contenido` indican solamente respuesta no vacía, sin validar esquema, coordenadas, jugadores ni granularidad. No prueban cobertura en los otros 85 encuentros. El diagnóstico selecciona un partido de prueba automáticamente; la fecha, los equipos y el estado definitivo de ese partido no se verificaron de forma independiente.

## Decisiones de implementación

1. **No asumir** que la temporada `2024/2025` está disponible ni que es de pago: un 403 no identifica por sí solo la causa del rechazo.
2. **No dar por importada** `2025/2026`: las pruebas consultan al proveedor; no escriben en las tablas `fa360_*`.
3. Diseñar la carga histórica de forma **idempotente**, con separación estricta `source + leagueId + season + matchId + userId`; conservar procedencia y estado de validación.
4. Antes de importar, revisar el contrato de `pitch-storage` y la política de autorización/escritura.
5. Validar disponibilidad y semántica de `players`, `heatmaps`, `advancedPlayers` por partido; ausencias = no disponible, nunca cero inventado.
6. Evitar exponer la API key de PitchAPI o tokens de sesión; el conector existente usa secretos del servidor.
7. No extender el uso/comunicación de datos a terceros sin revisar los derechos del proveedor.

## Pendiente

- Inspeccionar código de `pitch-storage` y esquema real de datos antes de integrar un importador histórico.
- Importación completa de `2025/2026` y comprobación cuantitativa por partido/bloque.
- Diagnóstico de acceso `2024/2025` sin reducir medidas de seguridad.
- Verificación de radares, mapas y PDF en cliente Safari con datos importados reales.


## Actualización verificada a las 13:26 del 02/12/2026

El usuario aportó captura de la auditoría general de Supabase realizada desde `historico-isl.html`:
- **2025/2026**: 86/86 partidos revisados y con 9/9 bloques de contenido cada uno.
- **774/774** bloques presentes y **0** vacíos.
- **774/774** bloques con `validation_status: pending`: la validación del contenido estadístico, unidades, procedencia y consistencia entre fuentes **aún no se ha completado**.
- Se repararon cinco partidos previamente omitidos; el verificador posterior confirmó el almacenamiento integral.
- La auditoría es lectura autenticada desde la base almacenada; no implica licencia comercial ni validación estadística final.

### Estado de la fase

**Cerrada: ingesta y completitud estructural 2025/26.**

**Abierta: validación semántica de datos 2025/26**, definición de métricas comparables y agregaciones por jugador/equipo antes de radares e informes. La temporada 2024/25 continúa sin cobertura verificada (PitchAPI 403).

## Rectificación del denominador oficial · 06/12/2026

La AIFF anunció el 7 de febrero de 2026 una liga de 14 clubes a una vuelta, con 13 encuentros por equipo y 91 encuentros totales. La clasificación final recogida por RSSSF confirma los 14 clubes con 13 partidos cada uno. Por tanto, el 86/86 de la auditoría privada del 02/12 describe **completitud de los registros devueltos**, no completitud oficial de la competición. La diferencia de recuento es de cinco (86/91 ≈ 94,5 %), condicionada a que sean encuentros distintos y compatibles. No se han identificado todavía los cinco cruces concretos ni se ha consultado nuevamente la base privada. Las 774 filas de bloques tampoco certifican validez semántica. Se corrige así la afirmación anterior de ingesta cerrada.

Fuentes: https://www.the-aiff.com/index.php/article/isl-2025-26-fixtures-announced ; https://www.indiansuperleague.com/press-releases/indian-super-league-2025-26-key-facts-and-figures ; https://www.rsssf.org/tablesi/india2026.html .

Comparador ISL → 2025/26 → Auditar solo calendario. Se concilian los 91 cruces teóricos sin orientación de sede, a partir de nombres normalizados y equivalencias explícitas, con consistencia uno-a-uno de los IDs dentro del almacén. No se presume que los IDs del proveedor sean IDs oficiales. Se muestran cruces distintos localizados, no localizados, repetidos e incidencias; la lista de no localizados es provisional hasta revisar el calendario oficial encuentro a encuentro, con fechas y resultados. El botón no solicita bloques ni hace nuevas descargas a PitchAPI. También se incorpora el contraste a la auditoría de temporada. Para 2026/27 no se establece un denominador oficial no contrastado. Siete pruebas sintéticas. Pendiente ejecución con sesión privada real y prueba de navegador.

## Contraste de calendario y reparación selectiva de bloques · 06/12/2026

El comparador incorpora Contrastar calendario con PitchAPI (solo 2025/26): una lectura autenticada de calendario almacenado y una consulta explícita al proveedor mediante pitch-data. Se utiliza el contrato documentado de partidos con ID y equipos anidados, estado final explícito y ámbito de temporada. Los 91 cruces se contrastan por equivalencias explícitas, IDs de partido e identidad de clubes; discrepancias, duplicados e IDs ya almacenados como no finalizados impiden publicar candidatos de recuperación. Se conservan partidos solo almacenados. Los candidatos se pueden exportar como JSON local, con fecha/marcador del proveedor si existen; son propuestas de revisión, no importaciones ejecutadas ni conciliación oficial de fecha/marcador. No se invoca importCalendar porque no se ha verificado un contrato servidor de inserción selectiva. Fuentes: https://pitchapi.dev/docs/leagues y https://pitchapi.dev/guides/football-data-in-duckdb.

Se elimina el denominador fijo 86/774 de la auditoría general de historico-isl.html (se conserva el importador inicial y sus comprobaciones, etiquetado como legado). El nuevo denominador de bloques es 9 × partidos finalizados almacenados, con contraste separado de los 91 cruces. El botón de reparación existente exige auditoría sin incidencias, relee calendario y bloques y solo solicita los tipos ya identificados como ausentes; no sobrescribe vacíos ni añade tipos que hayan cambiado desde la auditoría. Los modos antiguos de importación inicial por lotes siguen sujetos a su muestra de 86 y no se usan para esta recuperación. Ocho pruebas sintéticas. Pendiente comprobar la respuesta real, confirmar política/contrato del almacenamiento de nuevos encuentros y ejecutar la auditoría con sesión autorizada. Sin nuevas descargas o escrituras reales en esta actualización.
