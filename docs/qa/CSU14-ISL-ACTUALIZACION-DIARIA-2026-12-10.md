# CSU14 — Seguimiento diario de resultados ISL

## Motivo y decisión

El usuario señala el 10/12/2026 que la ISL disputa partidos casi a diario. El flujo existente comprobaba todo el almacén los lunes, mientras los gráficos principales consumían archivos verificados con corte 06/12. Consultar más veces un archivo no implica disponer de partidos nuevos.

Se añade un proceso ligero exclusivo de resultados ISL, dos veces al día a las **07:17 y 19:17 UTC**. Son horarios programados de comprobación, sujetos a ejecución de GitHub Actions. En diciembre corresponden a **08:17 y 20:17 de Madrid**. No requiere acceso al Mac del usuario, claves nuevas ni un proveedor de pago.

## Datos y fuentes

- Base: [CSV público ISL de open-matchday](https://github.com/oladeeayo/open-matchday/blob/master/data/IND_1_super-league/results_2627.csv), con atribución y uso informativo/académico no comercial.
- Consulta inicial: 45 resultados, último partido incluido en el CSV el 06/12.
- Suplemento oficial comprobado el 10/12: [Odisha–Goa 3–5, acta 194679](https://www.indiansuperleague.com/matchcentre/194679) y [Mohun Bagan–Bengaluru 0–1, acta 194680](https://www.indiansuperleague.com/matchcentre/194680), ambos FT del 09/12.
- El [calendario oficial](https://www.indiansuperleague.com/schedule-fixtures) pasa del 06/12 al 09/12 y después al 10/12. Los encuentros programados no se incorporan como resultados.

La combinación inicial contiene **47 partidos y 13 clubes**, con última fecha representada 09/12. Esa fecha no garantiza por sí sola que todos los partidos de cualquier jornada estén cubiertos.

| Club afectado por el 09/12 | PJ | V | E | D | GF | GC | Puntos |
|---|---:|---:|---:|---:|---:|---:|---:|
| FC Goa | 8 | 4 | 2 | 2 | 15 | 11 | 14 |
| Odisha FC | 6 | 0 | 2 | 4 | 8 | 13 | 2 |
| Mohun Bagan Super Giant | 9 | 6 | 1 | 2 | 13 | 9 | 19 |
| Bengaluru FC | 7 | 6 | 1 | 0 | 13 | 5 | 19 |

Son balances calculados con resultados incluidos, no una nueva clasificación oficial. No se asigna puesto a partir de criterios de desempate no comprobados.

## Separación de fechas y métricas

El paquete `warehouse/current/isl-2026-27.json` distingue `checked_at`, `source_results_through` y `latest_result_date`. Cada resultado oficial conserva su `sourceMatchId`, URL y `verified_at`; comprobar el CSV no equivale a volver a verificar esas actas.

El panel en Piloto y Estadísticas muestra la consulta, el último resultado, las fuentes y el corte independiente de estadísticas avanzadas. La selección de club presenta su balance básico y últimos resultados. Permite recargar el almacén y vuelve a consultarlo cuando la pestaña se reactiva tras quince minutos.

Se conserva el corte común **06/12** del comparador, remates, ocasiones, radar y cronologías de goles integradas en #102. No se dividen remates antiguos por nuevos partidos ni se inventan eventos de los encuentros añadidos. Los mapas continúan identificados por su partido documentado. La promoción de un corte avanzado nuevo requiere cifras compatibles y verificadas para los clubes comparados.

## Publicación y conservación

- `.github/workflows/fa360-isl-daily.yml` publica solamente el paquete ISL y su estado en `data/weekly`.
- Comparte `concurrency: fa360-data-weekly` con el proceso semanal. Ambos se serializan para evitar sobrescribir commits de datos.
- El flujo semanal mantiene su cron y ejecución manual. El nuevo worker diario se excluye de su disparo por cambios de código; editar únicamente el YAML semanal no inicia una ingesta completa.
- Un error de red, formato, identidad, duplicado, fecha futura, marcador o balance conserva exactamente el último paquete válido. El estado registra el fallo y el workflow termina con error visible.
- La desaparición de resultados o un cambio de marcador previo requiere revisión. Cuando el CSV incorpora un resultado ya suplementado, se deduplica y conserva su referencia oficial.
- Los suplementos son resultados FT posteriores al corte base, con comprobación fechada y enlace oficial exacto. No se obtienen mediante extracción automática de la web oficial.

## Validación de esta entrega

Pruebas unitarias locales: **17/17**, sobre balances, alias, calendario, fechas, ausencia de métricas, conciliación, duplicados, conflictos, conservación ante fallos y recargas concurrentes. El día de partido se valida en hora de India tanto en ingesta como en interfaz.

Comprobación de contenido con el CSV real recuperado y las dos actas: 47 resultados, 13 clubes y los balances de la tabla. El transporte utilizado para esa comprobación fue simulado con el cuerpo real recuperado; no se presenta como una ejecución programada.

Las pruebas de navegador cubren selección, fechas independientes, N/D, conservación de copia, escucha única del selector y recarga al regresar a la pestaña. Antes de publicar se exige CI del commit propuesto. Después de publicar se comprueba la primera ejecución real del nuevo workflow y la disponibilidad de ambos JSON. Safari del iPad físico requiere la revisión del usuario; las pruebas Chromium no se presentan como pruebas de Safari.

## Verificación posterior a la publicación

- PR #103 integrada en `b337778e806c2eb6e2defca8e45bd7bd2f18a5f0`. El árbol coincide con el HEAD probado `0222b73feac8a1298065386a66901809084ca915`.
- [CI 48501505542](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48501505542): **505 pruebas aprobadas, 0 fallos, 0 omitidas**, incluidos los dos casos de navegador del seguimiento diario.
- [Primera ejecución real 48501867315](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48501867315): descarga, validación y publicación correctas; commit de datos `89cd092669132e313dcbb10d93e8b035ba7cf785`.
- JSON públicos comprobados después de esa ejecución: `status: ok`, 47 partidos y 13 clubes; consulta **10/12/2026 09:08:57 Madrid**, último resultado incluido 09/12 y CSV base hasta 06/12. Coinciden los cuatro balances de la tabla anterior.
- [Despliegue Pages 48501867355](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48501867355): completado correctamente.
- Interfaz pública revisada en Chromium: Piloto cambia entre Goa y Odisha y conserva el club al pulsar «Recargar datos»; Estadísticas usa su selector propio y muestra el mismo balance de Goa. Las tres fechas se muestran separadas.
- En esa revisión se detectó que el marcador inicial del selector, sin atributo `value`, podía aparecer como nombre de club en la cronología antes de elegir equipo. Se asigna `value=""` a esa opción de carga para mantener la vista neutral. No altera datos, fuentes ni filtros.
