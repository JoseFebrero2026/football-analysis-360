# CSU14 — Preparación del vídeo antes de controlar la ventana

## Observación y alcance

El 10 de diciembre de 2026 el usuario probó el visor en su Mac: aparecía publicidad, llegaba a verse el vídeo y se detenía al pulsar reproducir. El navegador cloud no ha permitido comprobar imágenes reales del encuentro. El síntoma del Mac se conserva como observación del usuario, no como una traza técnica de su navegador.

La lectura del controlador identifica tres rutas compatibles con ese síntoma:

- Una duración temporal menor que la marca solicitada destruía el iframe.
- Un evento PLAYING con reloj provisional próximo a cero activaba el límite inferior y pausaba.
- Un evento ENDED anterior a la ventana podía marcarla como terminada y hacer que el siguiente Play se pausara de inmediato.

No se identifica un anuncio a partir de esos eventos ni se atribuye de forma concluyente la incidencia del Mac a una ruta concreta.

## Corrección

La ventana se considera localizada cuando el reproductor está en PLAYING, la duración coincide con la documental dentro de un segundo y contiene la marca final, y el reloj entra en el intervalo pedido (con la tolerancia de fotograma clave ya existente). Desde esa primera posición se aplican los límites. Anunciar reproducción sigue exigiendo dos avances plausibles del reloj.

Los datos temporales incompatibles durante la preparación mantienen el iframe y permiten que el reproductor continúe. Una duración incompatible posterior suspende la localización hasta recuperar la grabación, conservando el límite superior de la ventana ya iniciada. Si la recuperación devuelve un reloj posterior a ese límite, se detiene. ENDED solo anuncia finalización si la ventana se había localizado y el reloj alcanza su fin; una terminación previa deja disponible la recuperación.

Se mantiene la llamada oficial `loadVideoById({videoId,startSeconds,endSeconds})`. No se añade búsqueda automática de otra posición, recarga automática, detección privada de anuncios ni acceso al contenido de un iframe de otro origen. Cerrar el visor, ocultar la página o recibir un error real de YouTube mantiene su comportamiento de parada y limpieza.

## Publicidad y evidencia

El visor ya usa `https://www.youtube-nocookie.com`. El modo de privacidad mejorada permite anuncios no personalizados; no es una opción para eliminarlos. Fuente oficial: https://support.google.com/youtube/answer/171780

Las marcas y las ventanas de 27 segundos siguen siendo referencias de narración. `playbackVerified` permanece en `false`; no se certifica que incluyan una acción completa. Las pruebas con una API simulada verifican el controlador, no la emisión real ni Safari del usuario.

## Validación

Las pruebas de navegador simulan preparación con reloj cero, duración provisional corta, ENDED previo, recuperación en el mismo iframe y límites después de localizar la ventana. También mantienen las comprobaciones de cierre, visibilidad, errores reales, repetición y selección de otra referencia.

El resultado del CI completo, las referencias de publicación y la comprobación pública se registran en la PR de esta corrección.
