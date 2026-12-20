# Revisión del reproductor · PR 183

Revisión de 3c7d838 en Linux. Recomiendo corregir la continuidad con audio antes de aprobar.

## Hallazgos

1. **Alta · fa360/abp-view.js, líneas 104–135.** Cada transición crea otro elemento de vídeo. En WebKit móvil el segundo corte de 30 s requiere otra intervención. El mensaje «Toca ▶ para reproducir tu corte» permite identificar el fallo. Con archivos cortos de 3,33 s sí arrancó el segundo. La prueba existente de archivo local reproduce una única acción de menos de un segundo. Reutilizar el elemento activado por el usuario, cambiar su fuente y limpiar eventos y temporizadores entre acciones. Mantener el control manual para los casos en que el navegador deniegue el inicio. [Orientación de WebKit](https://webkit.org/blog/7734/auto-play-policy-changes-for-macos/).
2. **Media · fa360/abp-view.js, líneas 122–125 y 193–207.** El límite de los intervalos es correcto. La parada depende de eventos y temporizadores. Con YouTube, tras seekTo se pierde endSeconds y el control depende del sondeo cada 100 ms. Una pestaña suspendida o un hilo ocupado pueden retrasar la pausa. Para un máximo estricto, usar archivos ya recortados con autorización. [API del reproductor](https://developers.google.com/youtube/iframe_api_reference#seekTo).

## Cómo reproducir

Ejecutar con Chromium instalado y Node 24 desde la raíz.

    node tests/abp-library.test.mjs
    node tests/abp-library-browser.test.cjs
    ffmpeg -f lavfi -i testsrc2=size=160x90:rate=15 -f lavfi -i sine -t 36 -c:v libx264 -g 15 -c:a aac /tmp/test.mp4
    python -m http.server 8124 --bind 127.0.0.1

Abrir /videoteca-abp.html?view=goals&team=FC+Goa en un perfil nuevo. Vincular el MP4 a dos acciones distintas. Seleccionar «Sin anuncios · mis vídeos». Verificar 1:00 en la cola. Pulsar reproducir una vez y observar durante 64 s sin intervenir. Registrar cada evento playing y conservar las referencias a los elementos para consultar currentTime después de su retirada.

## Resultados

21/21 pruebas de lógica y 7/7 de navegador superadas. La secuencia de seis partidos de YouTube usa una API simulada. En la prueba independiente con el servicio real cargó el visor de Goa frente a Bengaluru, pero la red rechazó www.youtube.com/iframe_api con ERR_TUNNEL_CONNECTION_FAILED. Se mostró el aviso de reproducción manual. Queda pendiente la secuencia real entre partidos.

| Motor y ventana | Primer corte | Segundo corte |
|---|---:|---:|
| Chromium 156, 1280 × 900 | 29,956 s | 29,966 s |
| WebKit 26.5 táctil, 390 × 900 | 29,983 s | 0 s |
| WebKit 26.5 táctil, 820 × 900 | 29,964 s | 0 s |

Sin desbordamiento horizontal inicial ni iframes al finalizar la prueba local. Se repitió dos veces con el mismo resultado de continuidad. Los tiempos corresponden a la segunda ejecución. Falta validar Safari de macOS, iPhone, iPad y Android físicos, incluyendo giro, pausa y vuelta desde segundo plano. Los vídeos sintéticos permiten medir los tiempos, pero no acreditan la sincronización de las narraciones con las acciones reales.

## Opciones sin publicidad

- **Archivo local autorizado**. Primera opción para este reproductor. MP4 H.264/AAC seleccionado en el dispositivo, sin subida ni coste de alojamiento. Exige disponer de la grabación y volver a vincularla en una sesión nueva.
- **Servidor local del club**. Para varios dispositivos, servir MP4 desde infraestructura existente con acceso restringido y soporte de peticiones HTTP Range. Requiere derechos de distribución, adaptación del reproductor y mantenimiento. Sin cuota de plataforma si ya existe el servidor.
- **[Cloudflare R2 Standard](https://developers.cloudflare.com/r2/pricing/)**. Para acceso remoto con permiso de alojamiento y distribución, usar un contenedor privado y enlaces temporales. Incluye al mes 10 GB-mes, un millón de operaciones A y diez millones B. Superar las cuotas genera cargos. Priorizar cortes frente a partidos completos.
- **[YouTube con privacidad mejorada](https://support.google.com/youtube/answer/171780)** puede servir anuncios no personalizados. Mantener el reproductor oficial sin bloquear anuncios ni extraer vídeos. Ninguna modalidad otorga derechos sobre las retransmisiones.
