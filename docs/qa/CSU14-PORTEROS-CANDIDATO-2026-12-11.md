# FA360 · Adquisición candidata de porteros ISL 2026/27

Consulta: 10/12/2026 a las 23:08:55 UTC (11/12/2026 en Madrid e India). Estado: **candidato sin integrar en la web**.

## Evidencia capturada

Las páginas oficiales de [paradas](https://www.indiansuperleague.com/stats/944-140-saves-player-statistics) y [porterías a cero](https://www.indiansuperleague.com/stats/944-141-clean-sheets-player-statistics) identifican la temporada 2026-27 y el ID 944. Se han contrastado URL, encabezado, leyenda, columna estadística e identidades enlazadas; el selector genérico de categoría recuperado muestra Goals y no se utiliza para inferir la métrica.

| Control | Resultado |
|---|---:|
| Jugadores únicos | 19 |
| Clubes identificados | 13 |
| Filas de paradas | 19 |
| Filas de porterías a cero | 13 |
| Pares por ID con PJ coincidentes | 13 |
| Ausencias de porterías a cero conservadas como null | 6 |
| Suma de control de paradas | 340 |
| Suma de control de porterías a cero | 23 |

Estas sumas comprueban la transcripción; no representan una comparación ajustada ni una clasificación de rendimiento. Todos los minutos permanecen null.

## Dos representaciones de las fuentes

Se conserva la primera representación junto a la segunda. Nora Fernandes, Mohammad Nawaz, Amrinder Ranjit Singh y Anuj Kumar presentan cifras o PJ distintos entre ambas lecturas. El objeto source_drift del candidato registra cada diferencia. La fuente no declara un corte global y no puede atribuirse el cambio a una actualización en directo: puede intervenir la caché. Los valores del candidato activo proceden de una segunda consulta conjunta de las dos categorías, no de una selección de cifras entre versiones.

## Alcance y siguiente integración

- Las 19 y 13 filas se han contrastado en la interfaz interactiva (23:13 UTC). Los filtros muestran club ALL, temporada 2026-27 y las categorías SAVES / CLEAN SHEETS. La última fila va seguida del pie del sitio y no hay control de cargar más; el botón denominado More abre el panel de filtros. Se registra pagination_exhausted=true respecto de esas tablas publicadas, sin convertirlas en un censo completo de porteros.
- No se calculan porcentajes de paradas ni tasas por 90: faltan tiros a puerta recibidos y minutos.
- No se interpreta el volumen de paradas como calidad aislada del portero. Los PJ y la exposición difieren entre jugadores.
- Esta carpeta no cambia el manifiesto actual, los archivos verified ni las cuatro métricas del comparador publicado. No hay ingestión automática desde candidates.
- Antes de integrar: añadir las nuevas métricas al contrato de validación y mostrar las fechas de sus fuentes sin atribuirles el corte de la instantánea del 10/12.

## Fuentes adicionales investigadas

El dashboard oficial enlaza Interceptions y Successful Passes para 944, pero sus tablas no se recuperaron mediante la consulta textual de esta sesión. Eso no demuestra que la web carezca de datos. No se han incorporado cifras de esas categorías ni de minutos, duelos o precisión de pase.

## Verificación interactiva posterior

El 10/12/2026 a las 23:13 UTC (11/12 en Madrid) se abrieron ambas páginas públicas y sus paneles de filtros. Los 19/13 jugadores, clubes, PJ y valores coinciden con la segunda representación guardada. La primera se conserva como evidencia histórica de la diferencia entre consultas. Se añade verified_at sin sustituir el checked_at de adquisición ni inventar un corte global. La primera representación conserva sus límites originales.
