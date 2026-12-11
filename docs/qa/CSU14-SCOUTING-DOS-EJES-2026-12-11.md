# FA360 · Comparador individual en dos ejes

Revisión: 11 de diciembre de 2026 (Europa/Madrid). PR: [#127](https://github.com/JoseFebrero2026/football-analysis-360/pull/127).

## Resultado y recorrido

En `scouting.html#islCurrentPlayers` y `directorio-jugadores.html#islCurrentPlayers`, abrir «Mapa comparativo de jugadores · dos métricas». Los ejes permiten elegir dos categorías publicadas distintas. El gráfico comparte los filtros de club, posición y jugador del listado y utiliza todos los resultados filtrados, no solo la página visible de la tabla.

Al seleccionar un punto, se muestran los jugadores que lo componen y se pueden añadir a la comparación existente, que mantiene el máximo de cinco identidades. El selector «Marcadores» permite alternar escudos y puntos. Los jugadores con valores idénticos comparten un marcador numerado y conservan sus nombres e IDs en el detalle.

## Datos y límites

Se utiliza la instantánea ya publicada `data/verified/isl-player-metrics-2026-12-10.json`, con 239 IDs de jugadores. Esta revisión no añade ni altera observaciones estadísticas.

| Cruce | Jugadores con ambas cifras y PJ compatibles |
|---|---:|
| Goles / asistencias | 33 |
| Goles / remates | 71 |
| Goles / ocasiones creadas | 68 |
| Asistencias / remates | 69 |
| Asistencias / ocasiones creadas | 70 |
| Remates / ocasiones creadas | 181 |

La cobertura depende del par de métricas y de los filtros. Los valores ausentes se excluyen y contabilizan; un cero explícitamente publicado sí se representa. Si los PJ de los dos ejes de un jugador difieren, ese par queda excluido. En la instantánea indicada no hay conflictos de PJ entre estas parejas.

Los PJ pueden diferir entre jugadores. Su igualdad entre ejes tampoco acredita minutos iguales ni un corte de partidos sincronizado. Se muestran totales publicados, sin tasas por 90 ni clasificación de calidad deportiva. La fuente no declara un corte global de resultados. La fecha de consulta y las dos fuentes se mantienen visibles.

## Escudos e interacción

Se reutiliza `assets/fa360-club-theme.js`: diez SVG locales, el PNG de Goa ya incorporado y las dos URL oficiales existentes de Churchill Brothers y Sporting Club Delhi. La relación se resuelve por ID oficial de club. No se descargan ni se inventan escudos nuevos. Un recurso no disponible conserva un punto seleccionable y el nombre del club.

La revisión con la muestra real detectó que un área de interacción mayor podía interceptar el centro de un marcador vecino. Se ajusta el tamaño visual a la separación entre coordenadas y la pulsación resuelve el marcador más cercano. La navegación por teclado sigue la identidad del punto enfocado. Añadir o quitar desde el detalle conserva el foco del botón.

## Validación reproducible

Pruebas dirigidas:

```sh
node --test tests/isl-player-current-engine.test.mjs tests/isl-player-scatter.test.mjs
node --test tests/isl-player-current-browser.test.cjs tests/isl-player-scatter-browser.test.cjs
```

La primera orden comprueba datos, identidades, ceros, N/D, exposición, fuentes y los seis cruces reales. Las pruebas de navegador cubren cambio de ejes, filtros, selección, alternativa de marcadores, fallo de imagen, foco y selección entre puntos vecinos de la muestra real. La aceptación en las dos páginas genera capturas en `warehouse-qa`, incluidas en el artefacto `fa360-visual-qa` de CI.

El SHA candidato, la ejecución completa de CI y la revisión de las capturas se registran en la PR. No debe confundirse la prueba automatizada con un ensayo físico en Safari del Mac o iPhone del usuario.

## Decisión de alcance

La búsqueda de categorías adicionales de porteros se documenta como una adquisición independiente. No se mezcla esa consulta posterior con los datos del 10 de diciembre ni se presenta como incorporada por esta PR.
