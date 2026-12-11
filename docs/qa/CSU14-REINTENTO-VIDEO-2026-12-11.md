# CSU14 — Reintento manual tras un error de reproducción

## Problema reproducido

El visor público de ventanas documentales se carga desde `match-study-video-references.js` y utiliza `match-study-review-player.js`. Al recibir `onError` con código 5, destruía correctamente el reproductor y cancelaba sus temporizadores, pero deshabilitaba el botón de repetición. El diálogo quedaba sin imagen y sin un reintento disponible. Cerrar y volver a abrir la referencia sí creaba otra instancia.

La reproducción del defecto se hizo con el controlador real y una API de YouTube simulada. No acredita que ese código de error causara la incidencia comunicada desde el Mac del usuario.

## Comportamiento corregido

El código 5 conserva la referencia seleccionada, elimina la instancia fallida y habilita **Reintentar revisión**. Solo una nueva pulsación del usuario crea otro reproductor y solicita el mismo intervalo mediante `loadVideoById({videoId,startSeconds,endSeconds})`. Los callbacks de la instancia anterior quedan invalidados y no pueden alterar el nuevo intento.

Los errores 2, 100, 101, 150 y 153 mantienen su diagnóstico específico y el acceso a la grabación original. La revisión también detectó que ocultar la página borraba ese diagnóstico y habilitaba el botón; ahora esa transición conserva el estado terminal hasta volver a abrir una referencia. No se repiten automáticamente solicitudes ante una restricción de inserción, una fuente ausente o un problema de identificación. El enlace externo sigue indicando que YouTube no limita la duración a la ventana de revisión.

Se actualiza la versión de la cadena de módulos en las dos entradas del estudio para que una visita anterior no conserve el controlador antiguo en caché. Los tiempos documentales y `playbackVerified: false` permanecen en el manifiesto original.

## Fundamento y límites

La [referencia oficial de la API de YouTube](https://developers.google.com/youtube/iframe_api_reference#onError) describe el error 5 como un problema de reproducción HTML5; también distingue los errores de parámetro, disponibilidad, inserción e identificación. Permitir un nuevo intento manual es una decisión de recuperación de FA360, no una garantía de que YouTube pueda emitir el vídeo.

El diagnóstico anterior del navegador cloud obtuvo cero imágenes, búfer vacío y reloj sin avance tanto en el partido como en el vídeo de control de Google. No se atribuye ese resultado a anuncios, región o red. Este cambio no demuestra reproducción real en ese navegador ni en Safari del usuario. Se conserva el alcance de [la revisión del 10/12](CSU14-REVISION-VIDEO-ACOTADA-2026-12-10.md) y [las correcciones de arranque](CSU14-ARRANQUE-VIDEO-2026-12-10.md).

## Validación

La regresión de navegador cubre limpieza tras el error 5, disponibilidad del reintento, creación de una instancia nueva, conservación del intervalo, callbacks antiguos, parada al final de la ventana y cierre. Los errores terminales se comprueban también al ocultar y volver a mostrar la página. Las pruebas usan una API sintética identificada como tal; verifican el controlador, no imágenes del encuentro.

Los resultados del CI completo, las referencias de publicación y la comprobación de los archivos públicos se registran en la PR de esta corrección. La validación audiovisual de las acciones completas sigue pendiente.
