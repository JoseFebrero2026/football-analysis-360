# ISL 2026/27 — Evidencia de tablas oficiales, 10/12/2026

Consulta: **2026-12-10T08:23:13Z** (09:23:13 Madrid). Corte conciliable: **09/12/2026**. La web no publica hora de actualización.

## Fuentes abiertas y revisadas

- [standings](https://www.indiansuperleague.com/standings)
- [shots](https://www.indiansuperleague.com/stats/944-129-shots-club-statistics)
- [chances_created](https://www.indiansuperleague.com/stats/944-198-chances-created-club-statistics)

## Filas comprobadas

| ID ISL | Club oficial | Puesto | PJ | V | E | D | GF | GC | Puntos | Remates | Ocasiones | PJ remates | PJ ocasiones |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 656 | Bengaluru FC | 1 | 7 | 6 | 1 | 0 | 13 | 5 | 19 | 115 | 63 | 7 | 7 |
| 1874 | Mohun Bagan Super Giant | 2 | 9 | 6 | 1 | 2 | 13 | 9 | 19 | 182 | 113 | 9 | 9 |
| 504 | NorthEast United FC | 3 | 9 | 4 | 3 | 2 | 13 | 7 | 15 | 139 | 87 | 9 | 9 |
| 496 | FC Goa | 4 | 8 | 4 | 2 | 2 | 15 | 11 | 14 | 125 | 75 | 8 | 8 |
| 505 | Chennaiyin FC | 5 | 8 | 3 | 3 | 2 | 12 | 9 | 12 | 152 | 100 | 8 | 8 |
| 498 | Kerala Blasters FC | 6 | 6 | 3 | 2 | 1 | 10 | 7 | 11 | 94 | 63 | 6 | 6 |
| 1252 | Punjab FC | 7 | 7 | 3 | 2 | 2 | 9 | 10 | 11 | 108 | 67 | 7 | 7 |
| 3234 | Sporting Club Delhi | 8 | 7 | 2 | 3 | 2 | 13 | 11 | 9 | 103 | 62 | 7 | 7 |
| 1102 | East Bengal FC | 9 | 6 | 2 | 1 | 3 | 14 | 10 | 7 | 133 | 79 | 6 | 6 |
| 1101 | Churchill Brothers SC | 10 | 7 | 2 | 0 | 5 | 7 | 16 | 6 | 98 | 60 | 7 | 7 |
| 1499 | Odisha FC | 11 | 6 | 0 | 2 | 4 | 8 | 13 | 2 | 81 | 50 | 6 | 6 |
| 506 | Mumbai City FC | 12 | 7 | 0 | 2 | 5 | 4 | 12 | 2 | 91 | 54 | 7 | 7 |
| 2354 | Inter Kashi | 13 | 7 | 0 | 2 | 5 | 5 | 16 | 2 | 53 | 30 | 7 | 7 |

## Método y límites

Se recuperó el HTML público de las tres URLs (HTTP 200) y se comprobó la tabla visible en navegador. Remates y ocasiones muestran inicialmente 12 clubes; se pulsó el botón inferior **More** y se comprobó Inter Kashi: 7 PJ, 53 remates y 30 ocasiones. No se arrastró esa fila de la instantánea anterior.

Todos los PJ de remates y ocasiones coinciden con la clasificación. Suman 94 apariciones, equivalentes a 47 partidos; GF y GC suman 136. Se conserva el puesto oficial explícito. El integrador volvió a calcular los balances desde las 47 filas del paquete diario y comprobó los 13 clubes por ID: PJ, V/E/D, GF/GC y puntos coinciden, sin discrepancias. La consulta del paquete de resultados está fechada 10/12/2026 08:08:57.542 UTC.

La fecha de corte procede de la conciliación de partidos, no de un sello de actualización en la web. `checked_at` es la consulta; `source_updated_at` queda nulo. La primera verificación del contenido empezó antes del sello final consignado; este sello corresponde al cierre de la lectura.

No hay permiso de extracción programada acreditado. Esta entrega es una lectura documentada actual para su incorporación, sin proponer scraping automático ni acceso a APIs privadas. No se localizaron en esta revisión una descarga CSV oficial ni una API pública documentada para automatizar estas métricas.

No se actualizan posesión, xG, mapas o redes de pases con esta evidencia. Las cronologías de goles conservan el corte 06/12. Tampoco se afirma una verificación independiente de las métricas por otro proveedor.

## Variaciones verificadas frente al corte 06/12

| Club | PJ anterior → actual | Remates anterior → actual | Ocasiones anterior → actual |
|---|---|---|---|
| Bengaluru FC | 6 → 7 | 104 → 115 | 55 → 63 |
| Mohun Bagan Super Giant | 8 → 9 | 171 → 182 | 108 → 113 |
| FC Goa | 7 → 8 | 110 → 125 | 66 → 75 |
| Odisha FC | 5 → 6 | 57 → 81 | 36 → 50 |


## Integración en la plataforma

Se conserva intacta la instantánea del 07/12, con corte 06/12, como base de las cronologías de goles. El nuevo archivo inmutable del 10/12 se referencia mediante `data/verified/isl-club-totals-current.json`.

El motor común comprueba el manifiesto, la temporada, los 13 identificadores, las fechas, el puesto publicado y la cobertura de cada métrica antes de aceptar el nuevo corte. Los consumidores son la tabla de estadísticas, las barras, el comparador, el radar, los indicadores colectivos del Rival y la tarjeta que informa del corte avanzado en Piloto. Si no puede validar la copia actual, recupera una instantánea completa anterior y muestra su fecha y el aviso; nunca combina partidos nuevos con métricas antiguas.

Los bloques de resultados y cronologías archivados del Piloto quedan rotulados como corte de goles 06/12. Las fechas de la cabecera del comparador y del pie de Estadísticas se obtienen del documento cargado.

## Validación de publicación

- Conciliación del nuevo documento con 47 resultados: 13 clubes y cero discrepancias en balances.
- Relectura por el integrador de las tablas visibles de remates y ocasiones: 13 filas en cada una, incluida Inter Kashi.
- Contrato de carga, rechazo de coberturas incompatibles, conservación del último documento válido y compatibilidad del corte archivado: pruebas dirigidas y CI del cambio antes de integrar.
- Comprobación posterior del sitio publicado en navegador: clasificación, comparación de Goa y Odisha, radar, indicadores de Rival y conservación del corte 06/12 para las cronologías. La comprobación de Chromium no acredita Safari en el iPad físico.

La integración y sus resultados definitivos de CI y despliegue quedarán enlazados en la PR correspondiente. No se afirma que la lectura documentada del 10/12 sea una extracción automática futura de la web oficial.
