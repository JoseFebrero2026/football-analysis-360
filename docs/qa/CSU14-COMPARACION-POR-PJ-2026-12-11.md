# CSU14 · Comparación por partido jugado

## Motivo y alcance

La colección individual conserva los PJ publicados junto a cada métrica. Comparar únicamente sus totales mezcla exposiciones distintas. Se añade una base alternativa, **Por partido jugado (PJ)**, manteniendo Totales como valor inicial y conservando la procedencia de cada cifra. La colección vigente contiene 254 identidades y 593 observaciones: no se añaden jugadores, minutos ni categorías a partir de la nueva investigación.

Base de desarrollo: main `f3b30758a965bd3b77920f9e98ba16bac4abf93d`, ya publicado después de la integración de porteros. El cambio no altera `data/verified/isl-player-metrics-2026-12-11.json`, su manifiesto ni las fechas de sus fuentes.

## Contrato de la medida

- `basis: total | per_appearance`, con `total` por defecto. Ninguna variante habilita por 90 minutos.
- El cálculo usa el total y los PJ **de la misma observación**. No emplea los partidos del equipo ni el PJ de otra categoría.
- `value`, `appearances`, fuente y consulta se conservan; `measuredValue` contiene el valor derivado. La visualización redondea las tasas a dos decimales, pero la ordenación, las posiciones y las barras utilizan el cociente completo.
- N/D sigue siendo una ausencia y no se transforma en cero. Un cero publicado continúa disponible y visible como cero.
- La dispersión mantiene la exclusión de pares con PJ diferentes dentro de un mismo jugador. PJ iguales no acreditan un corte común, minutos iguales ni rivales equivalentes.
- Porterías a cero / PJ no representa porcentaje de paradas. Las paradas por PJ describen intervenciones, sin resolver la dificultad de los remates recibidos.

Ejemplos verificables en la colección conservada: Gurmeet 33 paradas / 9 PJ = 3,67; Nora Fernandes 39 / 8 = 4,88; Albino 18 / 6 = 3,00. Las porterías a cero no publicadas de Albino continúan como N/D. Nemil registra 29 remates / 8 PJ = 3,63; Chiki, 30 / 8 = 3,75.

## Comportamiento de la plataforma

Un selector «Mostrar cifras» sincroniza ordenación, listado, tabla de comparación, barras, lectura para el técnico, dispersión e informe imprimible. La selección de hasta cinco jugadores se conserva al cambiar la base, los filtros o el grupo de porteros.

La URL incorpora `basis=per_appearance`; se conserva en recarga y en los enlaces de ida y vuelta al caso Goa–Kerala. Las URL anteriores siguen mostrando totales. Una base inválida o repetida vuelve a total con aviso y conserva los IDs válidos.

El informe congela la base junto a los datos originales. Su validación reconstruye la fórmula y el escalado; las tasas no se almacenan como si fueran observaciones originales. La revisión de impresión cubre grupos de campo, porteros y selección mixta de cinco jugadores.

## Investigación de métricas adicionales

Se conservan dos expedientes **pendientes de integración**, ajenos al manifiesto publicado:

- [Minutos: GSA y contrastes](../../data/candidates/isl-minutes-research-2026-12-11.json).
- [Pase y defensa: fuentes e incidencias](../../data/candidates/isl-passing-defense-candidate-2026-12-11.json).

Las tablas públicas de [FC Goa en GSA](https://globalsportsarchive.com/en/soccer/team/fc-goa/782/squad) y [NorthEast en GSA](https://globalsportsarchive.com/en/soccer/team/north-east-united-fc/823/squad) identifican ISL 2026/2027 y publican minutos. La muestra recuperada indica Chiki 686 / 8 PJ, Nemil 589 / 8 y Gurmeet 810 / 9. Los resultados de búsqueda de FBref muestran 687, 584 y 810 respectivamente; sus páginas no pudieron abrirse. Esas representaciones no se han unido con las métricas oficiales: quedan por resolver identidad entre proveedores, definición del minuto y partidos cubiertos. Una coincidencia de PJ no resuelve esas condiciones.

El [dashboard oficial](https://www.indiansuperleague.com/stats) enlaza las categorías 944 de pases completados, toques e intercepciones, pero la lectura web de esas tablas falló. La tabla de entradas de clubes no aportó filas recuperables y pertenece a otro ámbito. Los resultados de temporada 614 se excluyeron. Estos límites de recuperación no se interpretan como inexistencia de datos ni como ceros.

## Validación

Las pruebas añadidas comprueban denominadores, ausencia/cero, ordenación sin redondeo, escalas decimales, familia de métricas y contexto de navegación. La integración de navegador comprueba datos reales conservados, cambio entre total y por PJ, persistencia al recargar, enlace de partido, regreso, fuentes y ausencia de desbordamiento de página en móvil e iPad.

Las 62 pruebas locales del conjunto modificado pasan. La primera ejecución completa, [CI 556](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48735580817), sobre `7cdafc9e5e92952b8816ee0be7f0db583819ef1c`, obtuvo 819/820 pruebas aprobadas, sin omisiones. El único fallo fue de impresión: los pies de las secciones 1 y 2 del informe mixto de cinco jugadores por PJ saltaron a páginas independientes. Los cálculos y las pruebas de navegación, filtros, selección y móvil pasaron. La corrección ajusta espacios verticales de impresión, manteniendo el tamaño del texto y el requisito de tres páginas.

La validación final y la publicación se documentan en [PR 129](https://github.com/JoseFebrero2026/football-analysis-360/pull/129), con los identificadores de commit y ejecución efectivos. La captura móvil nueva representa el viewport visible, sin presentar un recorte vertical compuesto como si fuese una captura completa.
