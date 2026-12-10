# CSU14 — Coherencia de resultados actuales, 10/12/2026

## Problema observado en la web publicada

Tras incorporar el corte colectivo del 09/12 y el comparador individual, la cabecera de Rival y el ejemplo de FC Goa de la portada aún calculaban sus balances desde el archivo anterior, rotulado al 06/12. Mostraban 7 partidos y 10–8 goles, mientras los indicadores colectivos actualizados mostraban 8 partidos y 15–11. La diferencia estaba fechada, pero obligaba al lector a reconciliar dos resúmenes dentro de la misma vista.

## Cambio

El balance, los últimos resultados, la evolución y la interpretación de Rival utilizan el mismo paquete diario que Piloto y Estadísticas. La portada obtiene también su ejemplo de FC Goa de ese paquete. El contrato de validación y conservación se comparte mediante `fa360/isl-current-results-engine.js`.

Se mantienen los identificadores oficiales al determinar si el equipo juega en casa o fuera. Los valores del selector continúan siendo compatibles con los enlaces de FC GOA, Churchill Brothers e Inter Kashi.

Cada marcador incorpora su fuente. La vista distingue el último resultado incluido, la consulta de la copia y el último intento del actualizador. El paquete usado en esta entrega tiene 47 resultados: el archivo del proveedor llega al 06/12 y las fichas oficiales verificadas aportan los resultados del 09/12. Una nueva consulta del archivo no implica una nueva comprobación de esas fichas.

La recarga conserva la última copia válida y avisa si no puede renovarla. Al cambiar de competición se retiran los resultados de la anterior. Las ligas distintas de la ISL mantienen su fuente y cobertura propia.

Las estadísticas colectivas avanzadas mantienen su manifiesto fechado; las cronologías de goles conservan su corte del 06/12 y las muestras espaciales conservan sus partidos. No se amplía la cobertura de esas fuentes a partir de los nuevos marcadores.

## Corrección de presentación

La revisión visual del comparador individual detectó texto blanco sobre fondo claro al pasar el puntero por «Recargar datos». Se fija un fondo oscuro en ese estado y se actualiza la versión del CSS en Scouting y Directorio.

## Verificación

- Revisión independiente del contrato con el paquete real de 47 resultados: los 13 clubes recuperan su ID y su balance; FC Goa da 8 PJ, 14 puntos y 15–11 goles.
- Las pruebas dirigidas comprueban identidades, conservación ante fallo, cambio de competición, balance y fuente por resultado, además de la compatibilidad con los consumidores actuales.
- La CI del commit exacto y la comprobación de las páginas publicadas se documentan en la PR. No se declara una prueba física de Safari/iPad.

Esta entrega conecta los resúmenes a la actualización diaria existente. No añade una extracción programada de estadísticas individuales o avanzadas de la web oficial.
