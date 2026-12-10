# CSU14 · Tres Manvir Singh en el comparador público

Fecha: 10 de diciembre de 2026. Temporada ISL 2026/27. Prueba sintética del motor y renderizador de `main` con el manifiesto y la colección reales. No es validación Safari/iPad. Blobs motor `76f0965c03218cb9580abbaf05d6e7e8c7ff3e7e`, vista `f94f79ae938985e3d16194995af210d3e7feaa7c` y datos `a7f7bb5ab6a83652aaca5d4b4d2d0d7f3b5eaf83`.

| ID ISL | Equipo | Dorsal | Remates | PJ del ranking de remates |
| --- | --- | --- | ---: | ---: |
| 32021 | Mohun Bagan | 11 | 14 | 9 |
| 69865 | Inter Kashi | 9 | 4 | 6 |
| 233865 | Churchill Brothers | 75 | 1 | 1 |

Fuentes: [colección oficial referenciada por FA360](https://github.com/JoseFebrero2026/football-analysis-360/blob/main/data/verified/isl-player-metrics-2026-12-10.json), [acta de los dos primeros](https://www.indiansuperleague.com/matchcentre/194676) y [plantilla oficial de Churchill](https://www.indiansuperleague.com/clubs/1101-churchill-brothers-sc-profile/squad). Son totales publicados, no comparaciones por 90. Los minutos están N/D para los tres.

**Resultado:** Buscar «Manvir Singh» y añadir los tres mantiene sus tres IDs. La tabla distingue sus clubes, pero las tres fichas, las barras, la lectura y los nombres accesibles de añadir/quitar no los distinguen. En la prueba, los tres controles de quitar tenían «Quitar a Manvir Singh». Quitar mediante el botón de la fila `233865` y pulsar «Recargar datos» conserva únicamente `32021` y `69865`; no se comprobó persistencia tras recargar toda la página.

**Criterio para la mejora:** añadir el club a las etiquetas ambiguas, incluidas las accesibles y la lectura táctica, mantener el ID como clave, quitar solo a Churchill y comprobar que las otras dos identidades permanecen tras «Recargar datos». Repetir con una selección mixta y con el caso Nemil–Chiki. Es un problema de identificación visible, no de cruce erróneo de métricas. No se toca la interfaz en esta entrega.
