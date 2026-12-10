# CSU14 · Descubrimiento diario de vídeos oficiales de la ISL

Fecha: 10/12/2026. Petición: evitar que el usuario tenga que aportar cada partido de la liga.

## Problema observado

El proyecto disponía de un catálogo de metadatos de YouTube en `data/weekly`, pero su actualización dependía de la ingesta semanal general. La comprobación diaria de resultados no actualizaba vídeos. La agenda de Odisha utilizaba exclusivamente las asociaciones documentales de su corte del 6 de diciembre.

La revisión del catálogo remoto el 10/12/2026 encontró 49 enlaces y una última actualización declarada el 08/12/2026 a las 15:18:38 UTC. No contenía publicaciones identificadas por título como Goa–Kerala ni Odisha. Este dato describe ese corte; no prueba ausencia de vídeos en el canal.

## Alcance del cambio

1. Consultar el canal oficial mediante su feed público, sin exigir una clave nueva al usuario. Si ya existe una clave de YouTube, conservar la ruta de API y utilizar el feed como alternativa ante errores.
2. Ejecutar el catálogo con las dos comprobaciones diarias existentes, independientemente de que la fuente de resultados funcione.
3. Conservar el último catálogo válido y registrar el resultado de cada intento por separado. Una respuesta HTML, una identidad de canal incorrecta o una fecha inválida no acreditan un catálogo actualizado.
4. Proponer asociaciones con partidos conocidos a partir de identidades explícitas de clubes, temporada y tipo de publicación. Una propuesta sigue pendiente de revisión; no acredita el visionado.
5. Mostrar las publicaciones candidatas en la agenda sin sobrescribir trabajo del analista ni reutilizar los segundos de otra grabación.

## Límites deliberados

El feed cubre publicaciones recientes. La acumulación de resultados permite conservar enlaces, pero no garantiza recuperar todos los partidos de temporadas anteriores ni todas las publicaciones entre comprobaciones. Una repetición anunciada en un título no demuestra que el vídeo esté completo o disponible para reproducirse en cualquier contexto.

Este cambio descubre y organiza metadatos y enlaces oficiales. No descarga archivos audiovisuales, no ejecuta análisis táctico automático de imágenes y no convierte minutos de partido en segundos del reproductor. Los cortes de hasta 30 segundos del caso Goa–Kerala siguen su validación independiente en la PR #109.

Las dos comprobaciones diarias son las existentes del proyecto, a las 07:17 y 19:17 UTC (08:17 y 20:17 en Madrid durante diciembre). Se trata de consultas programadas, no de seguimiento en directo; GitHub puede demorar su ejecución.

## Verificación

Las pruebas focalizadas han pasado: 33 de ingesta/actualización/almacén y 20 de motor/agenda, sin fallos. Cubren la conservación del catálogo ante fallos reales simulados de red o respuesta, recuperación posterior, identidad de canal, paginación, límites de tamaño y preservación de acciones y tiempos ya trabajados. No son pruebas de reproducción del partido.

La agenda consulta la rama de datos publicada, con un máximo de ocho segundos para las consultas audiovisuales; su evidencia documental sigue disponible si esa consulta falla. Solo declara el catálogo actualizado cuando la fecha del diagnóstico coincide con la del catálogo. La versión de los recursos del iPad se actualiza para cargar el panel nuevo.

Pendiente de registrar en la PR el commit definitivo, su validación integral y la primera ejecución real del refresco. No se presenta la configuración como actualización ejecutada hasta comprobar sus salidas.

## Primera ejecución real y corrección de compatibilidad

La implementación inicial se incorporó mediante la [PR #110](https://github.com/JoseFebrero2026/football-analysis-360/pull/110), tras 572 pruebas correctas (0 fallos, 0 omitidas) en `f7db89170b695ac7eba0b3edc624710ce4346f05`. GitHub Pages publicó correctamente el árbol probado.

La primera [comprobación diaria real](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48541587489) encontró `Official feed channel identity mismatch`. El mecanismo conservó exactamente el catálogo de 49 enlaces y publicó un diagnóstico `stale`; no presentó datos antiguos como recién comprobados.

La lectura directa del feed público de YouTube confirmó el origen del error: el `yt:channelId` de la raíz es `Jk-aQ7NZtqYtpcqKDt_vZg`, mientras las quince entradas contienen el ID completo `UCJk-aQ7NZtqYtpcqKDt_vZg`. El título de canal es MG Indian Super League. La validación inicial suponía que ambos campos tenían el prefijo `UC`.

La corrección admite en la raíz únicamente el ID esperado completo o su forma sin ese prefijo. Todas las entradas siguen exigiendo el ID completo del canal oficial. No se aceptan otros canales ni se infiere identidad por el título. Se añade una prueba del formato observado y se mantiene el rechazo de una raíz ajena. La validación integral de la corrección y el siguiente refresco real se registrarán en su PR.

## Referencias primarias

- [Notificaciones Atom por canal de YouTube](https://developers.google.com/youtube/data/guides/push_notifications): identificación mediante `yt:videoId` y `yt:channelId`. El mecanismo push requeriría un servidor callback; esta implementación reutiliza las consultas programadas existentes.
- [Identificación del reproductor incrustado](https://developers.google.com/youtube/terms/required-minimum-functionality#embedded-player-api-client-identity).
- [API oficial del reproductor](https://developers.google.com/youtube/iframe_api_reference): preparación, estados y errores no equivalen a revisión visual de una acción.
