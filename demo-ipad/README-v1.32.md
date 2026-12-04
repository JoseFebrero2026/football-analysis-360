# v1.32 — Visor de vídeo y acciones

## Alcance

Esta entrega amplía el espacio de trabajo existente de `demo-ipad/`. El visor se integra en **Evidencias** y utiliza el mismo dossier, las mismas fases y los vínculos del plan de partido. La aplicación raíz y Supabase quedan fuera de este cambio. El informe deportivo de Mumbai no se revisa.

## Uso del visor

Selecciona un archivo de vídeo desde el dispositivo o abre un enlace de YouTube. En un archivo local, el navegador reproduce el vídeo sin subirlo al servidor. La capacidad de reproducción depende del contenedor y del códec que admita el navegador; una extensión `.mp4` por sí sola no acredita compatibilidad.

Durante la revisión puedes desplazarte por el vídeo, modificar la velocidad y marcar **inicio** y **final**. Los tiempos admiten milisegundos. La reproducción del tramo se detiene al alcanzar su final; estos controles no equivalen a una herramienta de edición con precisión de fotograma certificada.

**Crear acción** traslada el intervalo al formulario de evidencias. Allí se completan fase, subapartado, equipo, jugador, observación y aplicación. La nueva evidencia empieza pendiente de revisión; la existencia de un intervalo no demuestra que se haya analizado su contenido. Una acción guardada conserva la referencia a su vídeo y puede volver a reproducirse desde el dossier.

## Conservación de archivos y marcas

Las marcas y los metadatos de la fuente se guardan en el modelo `fa360-rival-v2` y forman parte del respaldo JSON. Los bytes del vídeo y las direcciones temporales `blob:` no se guardan en el dossier ni se incluyen en su exportación.

Después de cerrar o recargar el navegador, puede ser necesario **volver a seleccionar el mismo archivo**. Las marcas permanecen disponibles. El vínculo local utiliza metadatos y una huella parcial calculada sobre muestras del archivo; no es una verificación criptográfica de todo su contenido. Elegir otro vídeo no reasigna las acciones anteriores a esa nueva fuente.

La importación conserva el comportamiento de combinación introducido en v1.31. Los intervalos incompletos o invertidos continúan como borradores y no pueden utilizarse como secuencias válidas. Las marcas se refieren al reloj del vídeo, no automáticamente al minuto del partido.

## Límites de esta entrega

Los clips son **tramos de reproducción referenciados**: no se genera un archivo MP4 recortado, un montaje descargable ni una detección automática de acciones. YouTube utiliza su reproductor oficial; las restricciones de inserción o reproducción del vídeo se comunican con una alternativa para abrirlo en YouTube.

Para volver al código anterior, v1.31 queda identificada por el commit `40dd635ca40d3950639fb23f9b0a4c175448ac39`. Conserva antes los respaldos JSON; una reversión del código no debe borrar el almacenamiento de los usuarios.

## Comprobaciones

Desde la raíz del repositorio:

```bash
node --check demo-ipad/assets/team-report-model.js
node --check demo-ipad/assets/video-workspace.js
node --check demo-ipad/assets/team-report-workspace.js
node --test tests/*.test.mjs tests/*.test.cjs
```

La comprobación funcional utiliza un MP4 sintético de 15 segundos con reloj visible. Permite verificar los tramos 2–5 y 7–10, recargar, volver a elegir el archivo y confirmar que las referencias se conservan. El fixture no contiene imágenes de un partido y no se incorpora al sitio publicado por defecto. Los resultados efectivos de estas comprobaciones se registran al cerrar la versión.

Referencias de las interfaces de reproducción: [elementos multimedia de HTML](https://html.spec.whatwg.org/multipage/media.html) y [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference).
