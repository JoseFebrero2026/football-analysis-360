# v1.33 — Clips MP4 desde el visor

## Alcance y uso

Esta entrega añade **un archivo MP4 descargable por intervalo** al visor existente de `demo-ipad/`. Comparte dossier, marcas y evidencias con v1.32. No cambia el esquema `fa360-rival-v2` ni el contenido deportivo del informe de Mumbai.

1. En **Equipo y plan de partido → Evidencias**, abre un vídeo del dispositivo.
2. Marca **inicio** y **final**, o selecciona una acción guardada de ese vídeo.
3. Pulsa **Preparar clip MP4**. El vídeo se pausa y aparece el progreso.
4. Cuando termine, pulsa **Guardar clip MP4** para descargarlo mediante el navegador. El nombre incluye el archivo de origen y los tiempos solicitados.

La preparación se puede cancelar. Cambiar de vista, dossier o fuente libera el procesador y cualquier salida temporal. La descarga se solicita mediante un enlace nativo activado por el usuario; la ubicación final depende del navegador y de su configuración. La plataforma no afirma que el usuario haya guardado el archivo solo por pulsar el enlace.

## Compatibilidad y límites

Se admiten contenedores **MP4 o MOV** con una pista de vídeo **H.264/AVC** y, como máximo, una pista de audio **AAC**. También se admiten originales sin audio. Esta entrega rechaza archivos con pistas adicionales o códecs distintos: no elimina audio para fabricar una salida aparentemente válida.

Cada intervalo puede durar hasta **cinco minutos** y el MP4 preparado hasta **128 MiB**. El tamaño se limita antes de reservar las páginas de salida. Ese límite corresponde al archivo resultante, no al consumo total de memoria del navegador: existen además cachés, índices y estructuras de procesamiento. Los vídeos originales se leen por porciones, sin cargarlos completos para iniciar el corte.

El procesador copia los paquetes originales sin recodificarlos. Esto evita depender de codificadores WebCodecs y conserva la calidad de las pistas copiadas. El contenedor puede conservar preroll comprimido necesario para decodificar desde un fotograma clave anterior; los tiempos de presentación excluyen ese preroll de la reproducción normal. La salida no debe describirse como una eliminación byte a byte de todo material fuera del intervalo.

Los límites se ajustan a paquetes y fotogramas. Puede existir una pequeña diferencia de duración, que se indica junto al resultado a partir de un milisegundo. Se rechazan resultados con más de 300 ms de ampliación final o con más de 50 ms de reducción. **No se ofrece precisión de edición certificada al fotograma.** En la muestra técnica 2,250–5,000 s, el vídeo presentado dura 2,750 s y el audio/contenedor 2,763333 s: los últimos 13,333 ms son un margen final de audio real, no una desincronización entre las pistas.

Los enlaces de YouTube siguen sirviendo para reproducir y marcar acciones mediante su reproductor oficial. Para preparar un MP4 se requiere el archivo local. Esta versión no incorpora detección automática de fases ni montaje de varias acciones en un solo vídeo.

## Archivos, estado y cancelación

El procesamiento se realiza en un trabajador del navegador. La aplicación no envía el archivo original ni el MP4 a un servicio de conversión. El procesador comprueba tamaño, duración y la misma huella parcial de la fuente utilizada por el visor; esa huella no equivale a verificar criptográficamente el archivo completo.

El respaldo JSON conserva marcas, referencias y evidencias. **No contiene el vídeo original ni el MP4 preparado.** Después de recargar se vuelve a seleccionar el original para reproducir o exportar sus intervalos. Un resultado preparado se debe guardar antes de cambiar de vista o fuente.

Cada trabajo captura una fuente y un intervalo. Los mensajes de trabajos cancelados o anteriores se ignoran, los controles se bloquean durante la preparación y cancelar termina el trabajador. El navegador recibe una advertencia de salida mientras hay una preparación activa; su presentación depende de sus propias reglas. La exportación aplica también límites de inactividad y tiempo total.

## Dependencia y licencia

Se distribuye localmente **Mediabunny 1.66.5**, sin cambios, bajo **MPL-2.0**. El módulo, la licencia, el aviso y una copia de sus fuentes originales se encuentran en `demo-ipad/assets/vendor/`. El aviso enlaza también el tag completo del proyecto original.

SHA-256 del módulo distribuido: `42d6f069c9a96836f97be3a93a5c4fdceb3695217e04a07bf345ae597c0dc9c4`.

Referencias primarias: [versión original](https://github.com/Vanilagy/mediabunny/tree/v1.66.5), [opciones de conversión](https://mediabunny.dev/api/ConversionOptions), [copia de paquetes](https://mediabunny.dev/api/ConversionCopyOptions) y [escritura de archivos](https://mediabunny.dev/guide/writing-media-files). La conducta de esta entrega se valida contra el código fijado en 1.66.5 y las pruebas; la documentación en línea puede evolucionar.

## Comprobaciones y recuperación

Desde la raíz del repositorio:

```bash
node --check demo-ipad/assets/clip-export.js
node --check demo-ipad/assets/clip-export-core.mjs
node --check demo-ipad/assets/clip-export-worker.mjs
node --check demo-ipad/assets/video-workspace.js
node --check demo-ipad/assets/team-report-workspace.js
node --test tests/*.test.mjs tests/*.test.cjs
```

Las pruebas usan vídeos sintéticos de 15 segundos con reloj, fotogramas numerados y, en la variante con audio, pulsos estéreo sincronizados. No contienen imágenes de partidos. Cubren copia fuera de un fotograma clave, identidad de paquetes, originales sin audio, límites, cancelación, rechazo de múltiples pistas y ciclo de vida del cliente. El registro maestro identifica las comprobaciones efectivamente completadas, la publicación y las verificaciones pendientes en iPad/Safari.

La versión anterior v1.32 queda en el commit `5454b6ddeee6ac39eed619092d0ef69cf52b543d`. La recuperación consiste en restaurar los archivos de código anteriores conservando los respaldos JSON y el almacenamiento local de los usuarios.
