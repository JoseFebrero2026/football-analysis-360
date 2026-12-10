# FA360 · Acceso a estudios desde el equipo

Fecha: 10 de diciembre de 2026. Base publicada: `2c0697ea7bd4d96ec7a018f547b0a5a892a25a7d` (PR #121).

## Problema y comportamiento

Los estudios reutilizables existían como una ruta independiente. El analista que elegía un club en ISL Piloto o Rival necesitaba acceder al encuentro correspondiente sin repetir la búsqueda ni perder el equipo al volver.

Un panel común en ambas fichas consulta el catálogo validado y ofrece solo partidos del club seleccionado, en la misma competición y temporada. Cada tarjeta identifica fecha, marcador y capacidades; sus recuentos están rotulados como datos del partido completo, de ambos equipos. La falta de estudios es un estado explícito de cobertura, no un enlace al partido predeterminado.

El enlace transporta `match`, `studyTeam` y `studyFrom`. El estudio valida el contexto, centra inicialmente los remates y la pareja individual en el club de origen y conserva un retorno local a su ficha. El visitante utiliza sus propios IDs de equipo y jugador. Las preguntas específicas de Goa quedan limitadas a su contexto y a la entrada directa de demostración. Las tarjetas y el retorno de comparación de temporada mantienen su contrato previo, con `compare`, `metric` y `from` independientes.

Si se cambia a otro partido sin el club de origen, se muestra el encuentro completo y se explica el alcance. El retorno sigue identificado con el club original. Un parámetro desconocido o duplicado no crea un destino externo ni activa una selección de Goa.

## Cobertura utilizada

| Club seleccionado | Estudio disponible | Remates del club al abrir | Cobertura total del partido |
|---|---|---:|---|
| FC Goa | Goa 2–3 Kerala, 29/11/2026, ISL 194669 | 18 | 30 remates, 30 mapas individuales, 1.208 acciones |
| Kerala Blasters FC | Goa 2–3 Kerala, 29/11/2026, ISL 194669 | 12 | La misma evidencia del encuentro, con foco visitante |
| Mohun Bagan Super Giant | Mohun Bagan 3–2 Odisha, 05/11/2026, ISL 194658 | 29 | 45 remates, 30 mapas individuales, 1.382 acciones |
| Odisha FC | Mohun Bagan 3–2 Odisha, 05/11/2026, ISL 194658 | 16 | La misma evidencia del encuentro, con foco visitante |

Fuentes: `data/verified/isl-match-study-catalog.json` y los dos archivos de remates/rejillas a los que remite. Los registros de datos no se modifican en esta revisión. Las mitades y el marcador por acción de Mohun–Odisha continúan N/D; tres remates conservan su vínculo individual pendiente. Los mapas no acreditan minutos, tracking ni una temporada completa.

## Aislamiento y fallos

- Un catálogo que termina de cargar después de cambiar de club se representa con la selección vigente.
- Cambiar competición, temporada o disponibilidad del selector retira los enlaces anteriores.
- Fallar el catálogo deja su panel sin tarjetas, con reintento; no altera el motor de resultados diarios.
- Piloto restaura `team` únicamente si aparece una vez y coincide con una opción del catálogo cargado; conserva el respaldo diario si falla el semanal.
- Los destinos de retorno se limitan a Piloto o Rival. No se admiten URLs externas ni nombres aproximados de clubes.

## Validación

Comprobaciones locales antes de CI: **446 pruebas de módulos ES** y **38 pruebas dirigidas de Piloto, presentación y Rival**, todas aprobadas y sin omitir. Revisión independiente del foco visitante, limpieza de contexto y conservación del comparador, sin defectos bloqueantes. La corrección del atributo `hidden` en enlaces evita que el estilo del toolbar muestre un retorno que no corresponde.

Las pruebas nuevas de navegador recorren entrada desde Piloto y Rival, vuelta al mismo club, cambio a un partido ajeno, retirada de enlaces sin cobertura, respuestas tardías y recuperación de un error del catálogo. Los controles de resultados pueden usar un fixture exclusivo de navegación; las acciones y rejillas del estudio proceden de los archivos reales del repositorio. Los metadatos de QA deben distinguir ese fixture de la fuente publicada.

La CI completa del candidato exacto, su revisión visual y la comprobación de Pages se registran en la PR antes de dar por terminada la publicación. No se certifican Safari físico, reproducción de vídeo ni impresión en el Mac del usuario con estas pruebas.
