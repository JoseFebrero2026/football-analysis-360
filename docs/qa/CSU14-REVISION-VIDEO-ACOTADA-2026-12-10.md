# CSU14 — Revisión del vídeo dentro del estudio

## Problema que se intenta resolver

Los enlaces temporales de la PR #113 abren YouTube, pero no ofrecen una secuencia acotada dentro de la plataforma. El usuario sigue sin obtener el visionado de la acción que solicitó. Esta entrega conecta las referencias documentales existentes con un reproductor oficial y un límite de revisión.

## Cambio funcional

En «Preguntas para el visionado», «Ver vídeo · 27 s» abre un diálogo con el reproductor oficial de YouTube. Conserva los accesos externos y el registro estadístico. Hay controles para repetir, cerrar y compartir una revisión concreta. No requiere pegar enlaces ni subir un archivo por partido.

El controlador se adapta del trabajo de la PR #109. Su contrato de clips visualmente verificados permanece separado y no se modifica. Tampoco se cambia el manifiesto de referencias documentales ni se declara una nueva verificación audiovisual.

| Referencia documental | Inicio solicitado | Fin de la ventana técnica | Duración nominal |
| --- | --- | --- | --- |
| Nemil 67′, `s_1y72I1` | 1:40:44 (6044 s) | 1:41:11 (6071 s) | 27 s |
| Chiki 90+4′, `s_0r5BuC` | 2:07:18 (7638 s) | 2:07:45 (7665 s) | 27 s |

**El final se calcula exclusivamente para limitar la revisión. No es el final observado de la jugada.** La página informa de que falta comprobar que la ventana contiene la acción completa. Las posiciones iniciales siguen siendo las de la transcripción del replay oficial `mqe2MK5Flw0`, registradas en la PR #113.

## Reproducción y límites

- Usa la IFrame Player API oficial, con `loadVideoById({videoId,startSeconds,endSeconds})`; no utiliza `seekTo` después de fijar el final.
- Mantiene los controles nativos, reproducción dentro de la página y origen de la plataforma. La integración no descarga ni altera el archivo de YouTube.
- Distingue carga, pausa, avance real del reloj, bloqueo de reproducción automática y error. La aparición del iframe y el evento de disponibilidad no se presentan como reproducción conseguida.
- Una comprobación adicional pausa al final del intervalo y ante saltos fuera de rango. Se solicitan 27 segundos para dejar margen respecto a los 30 segundos pedidos: YouTube documenta que el inicio puede ajustarse al fotograma clave anterior. Este margen y las guardas no sustituyen la comprobación audiovisual.
- Cerrar u ocultar la página pausa la reproducción. Las respuestas de una instancia anterior no reabren un diálogo ni reinician el vídeo.
- El enlace `?review=eventId` abre la revisión sin iniciar reproducción automática. Un clic del usuario permite solicitarla; si el navegador la rechaza, se indica que debe pulsar el control nativo.
- Si el reloj no avanza durante 15 segundos, muestra un aviso de espera sin retirar el reproductor ni sus guardas temporales. La falta de avance no se presenta como un error confirmado de YouTube. Los errores comunicados por la API, una duración incompatible o el cierre sí retiran el reproductor.
- Los fallos del reproductor no impiden consultar los datos o abrir las referencias documentales externas.

## Fuentes técnicas primarias

- [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference): carga por objeto con inicio y fin, eventos de reproducción, bloqueo automático y códigos de error.
- [Parámetros del reproductor](https://developers.google.com/youtube/player_parameters): inicio en fotograma clave y reproducción inline.
- [Identificación del cliente](https://developers.google.com/youtube/terms/required-minimum-functionality): referente y política `strict-origin-when-cross-origin`.

## Validación

Las pruebas controladas verifican el comportamiento del reproductor mediante una API simulada. **No son una prueba de reproducción del partido ni del contenido de las jugadas.** La PR de esta entrega registra el resultado del CI, el despliegue y la comprobación con el reproductor real en la página pública.

El requisito completo solo podrá darse por resuelto al comprobar imágenes de la jugada, conservar su contexto dentro de 30 segundos y verificar la parada en la ruta real de visionado.

## Corrección de la espera de reproducción — 10 de diciembre

La primera versión publicada (PR #114) destruía el iframe después de 15 segundos sin avance. Ese comportamiento impedía continuar una carga lenta aunque YouTube no hubiera comunicado un error. Se cambia por un aviso que permite esperar, usar el control nativo o reintentar. El reproductor y la comprobación de inicio y final permanecen activos; el avance posterior devuelve el estado normal. Esta corrección no cambia las marcas documentales ni acredita el contenido de las imágenes.

### Comprobación independiente de la integración

En el navegador cloud se compararon la [grabación oficial desde la referencia de Nemil](https://www.youtube.com/watch?v=mqe2MK5Flw0&t=6044s) y el [vídeo de ejemplo de Google](https://www.youtube.com/watch?v=M7lc1UVf-VE), abierto directamente en YouTube desde el inicio. En el control se pulsaron los botones nativos de pausa y reproducción.

| Observación del elemento de vídeo | Partido ISL | Control de Google |
| --- | --- | --- |
| Duración anunciada | 7.885 s | 1.344 s |
| Tiempo real del elemento | 0 s | 0 s |
| Estado de preparación (`readyState`) | 0 | 0 |
| Datos almacenados en el búfer | Ningún intervalo | Ningún intervalo |
| Anchura de imagen decodificada | 0 | 0 |
| Error del elemento | Ninguno comunicado | Ninguno comunicado |
| Resultado visual | Fondo negro y carga | Fondo negro y carga |

El control siguió sin avanzar tras la interacción nativa. El fallo también existe en una página ajena al código de FA360, con una fuente distinta; por tanto, el diagnóstico de reproducción en este entorno queda limitado. No se identifica una causa de red, publicidad, geografía, permisos o automatización a partir de estos resultados. No se han modificado esas condiciones ni se han descargado los vídeos.

Las pruebas controladas de esta corrección deben cubrir la carga lenta, el avance posterior, la parada al final, una interrupción durante la revisión, el cierre y los errores comunicados por YouTube. La validación audiovisual de ambas jugadas sigue pendiente en un navegador que reciba las imágenes.
