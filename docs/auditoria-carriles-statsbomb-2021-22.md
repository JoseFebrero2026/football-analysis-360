# Auditoría de progresiones por carril — ISL StatsBomb 2021/22
**Corte de auditoría:** 06/12/2026. **Competición:** `IND_1_super-league`. **Temporada de eventos:** 2021/22.

## Hallazgo: no son porcentajes repetidos ni un dato estándar de StatsBomb
Los cinco contadores originales de `data/weekly:warehouse/historic/isl-2021-22/teams.json` varían por club y suman la cifra `progressions` del club. Los porcentajes de las **tres bandas** son un cálculo de FOOTBALL ANALYSIS 360° sobre esos cinco contadores, **no una métrica de carriles publicada oficialmente por StatsBomb**.

El programa `pipeline/normalize.mjs`, función `spatialSummary`, define **acciones progresivas** así:
- Pase **completado**, con coordenadas de inicio y destino válidas, origen `x >= 40`, avance `end_x - start_x >= 10` unidades sobre el campo StatsBomb de 120×80.
- Conducción (`Carry`) con coordenadas de inicio y destino válidas, origen `x >= 40`, avance `end_x - start_x >= 5`.
- El carril se determina por **la media de las coordenadas Y de origen y fin**: cinco franjas de 16 unidades (`Math.floor(y/16)`).
- Agrupación a tres: carril izquierdo = bandas `0+1` (y 0 a 32), central = banda `2` (y 32 a 48), derecho = bandas `3+4` (y 48 a 80).
- El denominador de cada porcentaje son **solo las acciones que cumplen esa definición**. No representa posesión, todos los ataques, distancias reales ni orientación táctica actual. La denominación izquierda/derecha es la convención del campo con ataque hacia la derecha; las flechas del dibujo son ilustrativas, **no trayectorias medidas**.

## Doble comprobación desde el proveedor original (cuatro partidos)
Se consultaron los JSON originales bajo `https://github.com/hudl/open-data/tree/master/data/events`, se filtraron los eventos por `team.id` del proveedor y se recontaron por el algoritmo anterior. Comparados con los expedientes individuales del almacén `data/weekly:warehouse/historic/isl-2021-22/<id>.json`:

| Partido (ID StatsBomb) | Club / ID | Acciones recontadas desde el evento original | Cinco carriles (fuente original) | Archivo FA360 | Veredicto |
| --- | --- | ---: | --- | --- | --- |
| 3817870 | Goa / 7288 | 149 | 36, 25, 14, 38, 36 | 149 / mismos cinco recuentos | Coincide |
| 3817893 | NorthEast United / 7285 | 104 | 32, 19, 14, 17, 22 | 104 / mismos cinco recuentos | Coincide |
| 3817887 | Mumbai City / 7287 | 118 | 38, 20, 15, 20, 25 | 118 / mismos cinco recuentos | Coincide |
| 3827336 | ATK Mohun Bagan / 7282 | 172 | 35, 34, 17, 38, 48 | 172 / mismos cinco recuentos | Coincide |

El recontado independiente de **cuatro encuentros** comprueba sus totales y carriles, **no garantiza por sí solo la calidad de todos los partidos de la temporada**. Las cifras de temporada proceden de agregar los expedientes individuales disponibles.

## Ejemplos reales de temporada: no todos los clubes tienen las mismas cifras
| Equipo histórico ISL 2021/22 | Progresiones verificadas en la agregación | Carril izquierdo (0+1) | Central (2) | Derecho (3+4) |
| --- | ---: | ---: | ---: | ---: |
| Goa | 2909 | 1213 (41,70 %) | 382 (13,13 %) | 1314 (45,17 %) |
| NorthEast United | 1958 | 904 (46,17 %) | 312 (15,93 %) | 742 (37,90 %) |
| Mumbai City | 2288 | 1003 (43,84 %) | 319 (13,94 %) | 966 (42,22 %) |
| ATK Mohun Bagan | 2697 | 1145 (42,45 %) | 356 (13,20 %) | 1196 (44,35 %) |

**Limitaciones:** no hay datos de evento de la ISL 2026/27 que permitan dibujar estos carriles actuales. No trasladar datos históricos a FC Goa actual, ni asumir equivalencia entre `Mohun Bagan Super Giant` actual y `ATK Mohun Bagan` histórico sin verificar identidad. Las flechas simétricas solo muestran el sentido del ataque y no cambian de dirección según el club.

## Medidas de interfaz (PR de corrección)
- Al cambiar de equipo actual, solo sincronizar un club histórico con equivalencia explícita.
- Si no hay equivalencia, vaciar campogramas y redes anteriores en lugar de conservar cifras bajo otra cabecera.
- Mostrar nombre de club histórico, temporada 2021/22, muestra de partidos, número de acciones por carril, definición exacta y enlace a los datos originales de StatsBomb.
- Conservar fallos de suma como «No disponible», nunca sustituir con porcentajes arbitrarios.

**Fuente:** https://github.com/hudl/open-data · **Algoritmo versionado:** `pipeline/normalize.mjs` · **Archivo de agregación:** `pipeline/aggregate-spatial.mjs`.
