# CSU 9 · Aceptación de campogramas actuales y PDF

**Caso:** ISL 2026/27 → Odisha FC (ISL 1499) → [Mohun Bagan 3–2 Odisha](https://www.indiansuperleague.com/matchcentre/194658), 5 de noviembre de 2026. Match de PitchAPI `m_2yiD4P`. La prueba usa un export autorizado del proyecto, no una copia de ese export en GitHub.

| Vista situada debajo de las estadísticas de Rival | Resultado esperado |
|---|---|
| Remates a favor | 16 de Odisha, todos localizados. |
| Remates en contra | 29 de Mohun, todos localizados. |
| Calor colectivo | 620 acciones de Odisha registradas en una malla 16 × 12; no es seguimiento continuo. |
| Red de pases | 11 nodos, 72 conexiones dirigidas, 176 pases hasta el primer cambio de Odisha (60:05). |
| Progresiones por carril | No disponibles: faltan trayectorias verificadas; no derivarlas de remates, posiciones medias o franjas del mapa. |

- Cobertura comprobada al corte: 1 de 5 partidos de Odisha; no rotular los mapas como agregados completos de temporada.
- En campogramas separados, cada equipo ataca hacia x = 105 tal como vienen normalizadas sus acciones. Si ambos se muestran en un solo campo, transformar una sola vez el equipo que deba verse en sentido opuesto. Conservar los remates bloqueados separados y no convertirlos en tiros a puerta por el indicador bruto.
- Pruebas de contexto: Odisha → club sin export → Odisha; temporada actual → referencia histórica individual → actual; filtro con partido → filtro vacío. El club sin cobertura o el filtro vacío deben limpiar los cuatro gráficos. Sin datos no equivale a cero.
- PDF: imprimir desde la misma selección de Rival. Revisar nombre del club, liga, temporada, periodo, fuente y tamaño de muestra, leyendas y paginación en Safari de Mac e iPad. No reutilizar la cabecera fija de Goa ni permitir que el PDF cambie de selección.
- StatsBomb histórico: mantenerlo para consulta individual; no usarlo como sustituto del análisis colectivo actual.

Este documento es para QA e integración, no certifica que los cambios estén desplegados ni que Safari haya pasado la prueba.
