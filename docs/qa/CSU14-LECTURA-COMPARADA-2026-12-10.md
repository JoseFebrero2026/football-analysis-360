# CSU14 · De la comparación al contexto de partido

Fecha: 10 de diciembre de 2026. Base de trabajo: `fed7b0b97036c03bcfa2826a7365eb20e22cd214`.

## Motivo y alcance

El comparador público ya permitía seleccionar jugadores y consultar las cifras publicadas, pero no ofrecía un guion de evaluación para el cuerpo técnico. El caso Goa–Kerala mostraba sus remates y mapas, aunque no el marcador vigente en cada acción, y las preguntas de revisión no incluían el gol de Chiki.

Esta entrega une la selección de dos a cinco jugadores con una lectura orientada al entrenador y completa el contexto del mismo caso de partido. Mantiene separados los hechos registrados, las preguntas de observación y las propuestas de trabajo pendientes de comprobar.

## Comparador público

- Dos focos de revisión: remate y finalización; creación y último pase.
- Cada dato conserva su jugador, métrica, apariciones y fuente. Una categoría ausente sigue siendo N/D.
- Las apariciones no equivalen a minutos ni a tiempo de juego homogéneo. El corte común de partidos no está acreditado; no se calculan porcentajes entre categorías, puntuaciones, percentiles ni tasas por 90 minutos.
- Las posiciones generales publicadas no acreditan funciones tácticas. La lectura no proclama un ganador ni asigna un rol a partir de los totales.
- El acceso a Goa–Kerala aparece cuando la selección contiene los IDs oficiales de Chiki (`186472`) y Nemil (`157105`). Se identifica como evidencia de un partido, sin mezclar sus cifras con las de temporada.
- Un botón carga la pareja Nemil–Chiki por esos dos IDs cuando ambos existen en la colección validada. Evita depender de buscar el apodo de Chiki, cuyo nombre publicado es Christian Borrego Isabel, y conserva los nombres de origen.
- Las tarjetas se actualizan con la selección; el directorio y Scouting usan el mismo componente.

Fuentes: `data/verified/isl-player-metrics-current.json` y la instantánea que referencia, validadas mediante el contrato existente. La colección actual representa jugadores presentes en al menos una tabla oficial, no un censo completo de inscritos. No se modifican las cifras de origen en esta entrega.

## Contexto de marcador del caso Goa–Kerala

Los cinco goles del archivo documentado reconstruyen el resultado final 2–3. El marcador es un cálculo derivado de esos registros, no una nueva observación de vídeo.

| Gol | Antes (Goa–Kerala) | Después |
|---|---:|---:|
| Kerala, 37′ | 0–0 | 0–1 |
| Kerala, 46′ | 0–1 | 0–2 |
| Nemil, 67′ | 0–2 | 1–2 |
| Kerala, 80′ | 1–2 | 1–3 |
| Chiki, 90+4′ | 1–3 | 2–3 |

La cronología usa periodo, minuto y añadido acreditado. El orden de los elementos en el archivo no acredita el orden dentro de un minuto. En particular, el remate de Sanan al 37′ comparte minuto con el primer gol; su marcador previo no puede fijarse sin conocer cuál ocurrió antes. El gol de ese minuto sí tiene contexto único porque el otro remate no modifica el marcador.

La nueva tarjeta compara los goles de Nemil y Chiki: ambos redujeron una desventaja de dos goles en momentos distintos. Sus botones abren registros estadísticos. La pregunta examina recepción, oposición y opciones de pase; la propuesta de dos opciones a distinta altura y cobertura ante pérdida queda expresamente condicionada a revisar las secuencias.

Fuentes: `data/verified/isl-current-spatial-evidence-2026-12-07.json` y `data/verified/isl-player-action-heatmaps-194669.json`, vinculados por los IDs de proveedor ya acreditados. Acta del encuentro: <https://www.indiansuperleague.com/matchcentre/194669>. La [crónica oficial del 29 de noviembre](https://www.indiansuperleague.com/news/kerala-blasters-hold-off-goa-to-secure-3-2-win), consultada de nuevo el 10 de diciembre, confirma autores, minutos y orden de los cinco goles. Esta comprobación es documental; no constituye visionado de las secuencias.

## Límites que permanecen

El estudio comprende un partido. No acredita un rol estable, una causa táctica, el encaje de un fichaje ni el comportamiento de toda la temporada. No se añaden minutos individuales. El acceso automático al catálogo de vídeos publicado previamente continúa funcionando por separado; esta entrega no afirma que la repetición bloqueada ya se reproduzca ni activa clips sin tiempos verificados. El borrador de reproductor de la PR #109 queda fuera de esta entrega.

## Verificación y publicación

Revisión independiente completada sin bloqueos: recálculo de los marcadores desde los datos reales, independencia del orden de las filas, preservación de PJ distintos entre categorías y separación de datos ausentes frente a cero. Las pruebas locales de los motores pasan: 15 del comparador y 12 del estudio de partido, sin fallos ni omisiones. La sintaxis de las vistas y de las pruebas de navegador y la comprobación de espacios del diff son correctas.

El navegador local no llegó a abrir el puerto de Chromium; no se atribuye a esa ejecución una validación de interfaz. La regresión completa con navegador se ejecutará en CI antes de integrar. Incluye selección, cambio y retirada de jugadores, el acceso directo al caso, navegación al registro de Chiki, marcador incierto y ausencia de desbordamiento en los tamaños comprobados. Los resultados, enlaces de ejecución definitivos y revisión de la versión publicada se conservarán en la descripción de la solicitud de integración correspondiente.

La revisión del navegador de escritorio y la emulación de anchura de iPad, cuando se completen, no equivaldrán a una prueba en Safari de un iPad físico.
