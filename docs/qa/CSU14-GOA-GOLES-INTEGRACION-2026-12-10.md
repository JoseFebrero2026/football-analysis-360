# CSU14 — Integración de cronologías de Goa

Revisión: 10/12/2026. Corte de resultados conservado: **06/12/2026**.
Origen de la propuesta: [PR #90](https://github.com/JoseFebrero2026/football-analysis-360/pull/90), HEAD `d0cdc977e00e9e3275450769c8df00c227a0f1ed`.

## Resultado y alcance

Se incorporan seis actas al archivo `data/verified/isl-goal-events-2026-12-06.json`.
Pasa de 9 fichas/28 goles a **15 fichas/44 goles**. No contiene todos los eventos de los encuentros ni todos los partidos de la liga.

| Equipo | Cronologías / PJ al corte | GF | GC | Puntos de la muestra |
|---|---:|---:|---:|---:|
| FC Goa | 7/7 | 10 | 8 | 11 |
| Odisha FC | 5/5 | 5 | 8 | 2 |
| NorthEast United FC | 3/9 | 1 | 4 | 1 |
| Sporting Club Delhi | 1/7 | 1 | 1 | 1 |
| East Bengal FC | 0/6 | N/D | N/D | N/D |

Los datos posteriores al 06/12 quedan fuera para mantener el mismo corte que los totales de los 13 clubes. `reviewedOn` identifica la revisión, mientras `checkedOn` conserva el corte compatible con el motor existente.

## Procedencia de las altas

| Acta oficial | Fecha | Marcador | Cronología adoptada |
|---|---|---|---|
| [194635](https://www.indiansuperleague.com/matchcentre/194635) | 10/10 | Goa 1–1 Chennaiyin | Irfan 63′; Chiki 75′ |
| [194651](https://www.indiansuperleague.com/matchcentre/194651) | 28/10 | Goa 1–1 Delhi | Peña 51′; Vallejo 90+5′ |
| [194656](https://www.indiansuperleague.com/matchcentre/194656) | 01/11 | Kashi 1–2 Goa | Franchu 34′; Passi 51′; Chiki 66′ |
| [194659](https://www.indiansuperleague.com/matchcentre/194659) | 06/11 | Goa 1–2 Bengaluru | Borja 12′; Franchu 17′; Varshneya 90+3′ |
| [194665](https://www.indiansuperleague.com/matchcentre/194665) | 21/11 | NorthEast 0–1 Goa | Nemil 1′, conversión explícita de 34 segundos |
| [194669](https://www.indiansuperleague.com/matchcentre/194669) | 29/11 | Goa 2–3 Kerala | Freddy 37′; Kosovic 46′; Nemil 67′; Ranawade 80′; Chiki 90+4′ |

La consulta directa actual del Matchcentre acredita fecha, equipos y resultado, pero no devuelve play-by-play. Las cronologías de cinco altas se han contrastado con el contenido indexado de esas mismas páginas oficiales. Para NorthEast–Goa, la [crónica oficial](https://www.indiansuperleague.com/news/nemil-strike-hands-fc-goa-1-0-win-over-wasteful-northeast-united-fc) publica los 34 segundos. No se afirma que todas las fichas vivas expongan ahora los eventos.

Se registran discrepancias entre cronología y crónica: [Irfan 63′/64′](https://www.indiansuperleague.com/news/fc-goa-fight-back-to), [Peña 51′/52′](https://www.indiansuperleague.com/news/fc-goa-snatch-stoppage-time-draw-against-sporting-club-delhi) y [Franchu 34′ frente a 35′ en entradilla/32′ en cuerpo](https://www.indiansuperleague.com/news/franchu-chiki-strike-as-fc-goa-beat-inter-kashi-to-secure-first-win-of-mg-isl-2026-27-campaign). Se prioriza la cronología oficial; ninguna discrepancia cambia de franja de 15 minutos.

## Identidad y presentación

- Se agrupa `Chiki` bajo `Chiki Borrego` y `Nebojša Kosović` bajo `Nebojsa Kosovic`, conservando el valor recibido en `sourceScorer`.
- Goa: Chiki 4, Nemil 3, Franchu 2, Vallejo 1. Kerala no divide a Kosovic en dos filas.
- Piloto concilia Goa y Odisha con sus referencias del mismo corte; conserva `reference` para consumidores anteriores y añade `references`.
- El comparador deriva el número de fichas de los datos y comparte una escala de barras entre ambos equipos y entre GF/GC. Mantiene muestras parciales y N/D.
- Las páginas renuevan la versión de sus módulos para evitar caché antigua. No se modifica la cobertura espacial ni se promueven los datos pendientes de #77.

## Comprobaciones

Con el motor del proyecto se concilian las 15 fichas con los 45 marcadores del [almacén semanal](https://github.com/JoseFebrero2026/football-analysis-360/blob/data/weekly/warehouse/live/leagues/IND_1_super-league.json), blob `ba0c53a1dfe11b3befe3e203e7b8d4fd2809a5b8`: **15 coincidencias, 0 conflictos y 0 fichas sin pareja**. Esto verifica consistencia entre archivos, no equivale por sí solo a una comprobación independiente de fuentes.

Pruebas unitarias locales de goles y cobertura: **18/18**. Sintaxis de módulos y pruebas de navegador comprobada. Las pruebas de navegador añadidas verifican la proporcionalidad, contador dinámico, pareja completa, muestra parcial, N/D y el Piloto con Goa en viewport de tableta. Se ejecutan en CI antes de publicar; el lanzador Chromium local carece de binario. Una prueba Chromium con viewport de tableta no acredita Safari en el iPad físico del usuario.
