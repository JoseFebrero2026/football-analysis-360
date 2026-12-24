# Reproducción consecutiva en la videoteca · PR 183

En la revisión de 7118bb2 con WebKit táctil a 390 px, el primer corte con audio terminó a los 29,997 s. El segundo se quedó en 0 s con el mensaje «Toca ▶ para reproducir tu corte». Los archivos cortos de prueba podían ocultar este fallo.

La videoteca conserva ahora el mismo elemento de vídeo activado por el usuario durante toda la secuencia local. Si cambia la grabación, actualiza la fuente. Si coincide, salta al inicio del siguiente intervalo. El control de final usa el menor valor entre el final del intervalo y el inicio más 30 s, con un margen ajustado a la velocidad de reproducción. Se mantiene el control manual si el dispositivo deniega el inicio. [Política de reproducción de WebKit](https://webkit.org/blog/7734/auto-play-policy-changes-for-macos/).

## Comprobación en navegador

Ejecutar con Chromium instalado y Node 24 desde la raíz.

    node tests/abp-library.test.mjs
    node tests/abp-library-browser.test.cjs
    ffmpeg -f lavfi -i testsrc2=size=160x90:rate=15 -f lavfi -i sine -t 36 -c:v libx264 -g 15 -c:a aac /tmp/test.mp4
    python -m http.server 8124 --bind 127.0.0.1

Abrir /videoteca-abp.html?view=goals&team=FC+Goa en un perfil nuevo. Vincular el MP4 a dos acciones distintas. Seleccionar «Sin anuncios · mis vídeos». Verificar 1:00 en la cola. Pulsar reproducir una vez y observar durante 64 s sin intervenir. Registrar cada evento playing, el elemento y su fuente. Muestrear currentTime cada 10 ms durante la reproducción, ya que al cambiar la fuente se reinicia el reloj. Deben reproducirse dos fuentes distintas en un único elemento, sin silenciarlo, y aparecer «Fin de la selección» sin un segundo toque.

## Resultados en Linux

Pasaron las 29 pruebas de lógica y las 12 de navegador. La prueba automatizada de archivo local genera dos archivos WebM, comprueba la identidad del reproductor y confirma que se limpia la opción de retomar al terminar. La prueba independiente con MP4 H.264 y audio AAC dio las siguientes últimas posiciones observadas durante la reproducción, en segundos.

| Motor y ventana | Primer corte | Segundo corte |
|---|---:|---:|
| Chromium 156, 1280 × 900 | 29,941 | 29,953 |
| Chromium 156 táctil, 412 × 900 | 29,937 | 29,966 |
| WebKit 26.5, 1440 × 900 | 29,964 | 29,926 |
| WebKit 26.5 táctil, 390 × 900 | 29,959 | 29,929 |
| WebKit 26.5 táctil, 820 × 900 | 29,961 | 29,954 |

En otra prueba a velocidad 4×, Chromium y WebKit completaron con un solo elemento los tres córneres del FC Goa en la grabación de prueba del partido 194659. Los saltos correspondían a los segundos 6646, 7178 y 8796.

Las ventanas táctiles son emuladas. Queda pendiente la comprobación en Safari de macOS y en dispositivos físicos iPhone, iPad y Android. Las mediciones corresponden a una pestaña en primer plano. La suspensión de temporizadores puede retrasar la parada en segundo plano.

La secuencia de YouTube usa una API simulada en la suite. En directo cargó el visor, pero la red rechazó www.youtube.com/iframe_api con ERR_TUNNEL_CONNECTION_FAILED. Se mostró el aviso de reproducción manual. Queda pendiente verificar la secuencia real entre partidos.

## Opciones sin publicidad

- **Archivo local autorizado**. Primera opción para este reproductor. MP4 H.264/AAC seleccionado en el dispositivo, sin subida ni coste de alojamiento. Exige disponer de la grabación y volver a vincularla en una sesión nueva.
- **Servidor local del club**. Para varios dispositivos, servir MP4 desde infraestructura existente con acceso restringido y soporte de peticiones HTTP Range. Requiere derechos de distribución, adaptación del reproductor y mantenimiento. Sin cuota de plataforma si ya existe el servidor.
- **[Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/)**. Para acceso remoto con permiso de alojamiento y distribución, usar un contenedor privado y enlaces temporales. Incluye al mes 10 GB-mes, un millón de operaciones A y diez millones B. Superar las cuotas genera cargos. Priorizar cortes frente a partidos completos.
- **[YouTube con privacidad mejorada](https://support.google.com/youtube/answer/171780)** puede servir anuncios no personalizados. Mantener el reproductor oficial sin bloquear anuncios ni extraer vídeos. Ninguna modalidad otorga derechos sobre las retransmisiones.
