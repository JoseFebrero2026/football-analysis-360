# v1.34 — Selección ordenada y paquetes de clips

La revisión vigente de esta entrega es **v1.34.1**.

## Alcance y uso

Esta entrega amplía el visor de `demo-ipad/` con una **selección ordenada de acciones**, reproducción consecutiva y descarga de un **ZIP de clips MP4 independientes**. Reutiliza el dossier, las evidencias y el exportador individual de v1.33. El esquema sigue siendo `fa360-rival-v2`.

1. Abre **Equipo y plan de partido → Evidencias** y elige un vídeo local del dispositivo.
2. Marca los intervalos y guarda sus acciones con la fase, jugador y observaciones que correspondan.
3. En **Selección y paquete de clips**, añade las acciones deseadas. El filtro por fase afecta solo a las candidatas; conserva la selección completa.
4. Ajusta el orden con **Subir** y **Bajar**. **Quitar** retira una referencia de la selección y conserva la evidencia original.
5. **Reproducir selección** recorre los intervalos elegidos en ese orden dentro del visor. **Detener selección** interrumpe el recorrido.
6. Pulsa **Preparar paquete ZIP** y, cuando termine, **Guardar paquete ZIP**. La descarga requiere pulsar el enlace; la aplicación no presume que el navegador haya guardado el archivo en una ubicación concreta.

El ZIP contiene `01_accion.mp4`, `02_accion.mp4` y sucesivos, además de `indice.html` y `seleccion.json`. Al extraer la carpeta, el índice ofrece enlaces relativos a los clips y muestra orden, fase, jugador, revisión, prioridad, tiempos y observaciones. La apertura de HTML local depende del visor de archivos del dispositivo; los MP4 numerados pueden abrirse individualmente. El JSON del paquete documenta esa selección: **no sustituye al respaldo JSON completo del dossier**.

## Datos y estados

El dossier conserva `videoPlaylist.actionIds` en el orden elegido. Las evidencias mantienen sus propios datos y su estado de revisión. Seleccionar una acción no la convierte en observada o revisada. Los respaldos anteriores reciben una selección vacía sin perder datos; las referencias a acciones que ya no existen se muestran para corregirlas explícitamente.

La reproducción y la exportación consultan la lista completa de acciones del dossier, aunque la tabla de evidencias tenga un filtro activo. Cambiar el filtro o editar una acción no seleccionada conserva el ZIP ya preparado. Modificar la selección o el contenido de una acción seleccionada invalida el resultado para que se prepare con los datos actuales.

La selección se guarda en el navegador y en **Respaldo JSON**. El original y los vídeos preparados no se incluyen en ese respaldo. Después de recargar se debe volver a elegir el original para reproducir o exportar. Cambiar de dossier, vista o fuente libera las salidas temporales. Antes de abandonar la vista, guarda el ZIP que quieras conservar.

## Compatibilidad y límites

- Una única fuente local por paquete, con identidad, tamaño y duración compatibles con las acciones guardadas.
- De **1 a 20 acciones**, hasta **300 segundos de intervalos seleccionados en total**, y **128 MiB para el ZIP completo**, incluidos índice y cabeceras.
- MP4 o MOV con una pista H.264/AVC y, como máximo, una pista AAC; también se admiten originales sin audio.
- No se descartan silenciosamente acciones, pistas de audio ni metadatos cuando falla una comprobación. La preparación se cancela completa y explica la causa.

Se copian los paquetes originales sin recodificación. Se conservan las limitaciones de precisión de v1.33: posible preroll comprimido excluido de la presentación y pequeños márgenes finales asociados a fotogramas o paquetes AAC. El índice y el JSON muestran las duraciones reales. Los límites de tamaño no son una garantía de consumo máximo de memoria del navegador.

Los enlaces de YouTube mantienen su uso anterior para reproducir y marcar, pero el paquete requiere el original local. Esta versión no añade detección automática de fases ni une los clips en un solo MP4. El ensayo de concatenación arbitraria con la dependencia actual produjo una discontinuidad de imagen al eliminar preroll; ese prototipo se descartó y no forma parte de la aplicación.

## Implementación

El componente de selección no accede al archivo ni al almacenamiento. El visor coordina estado, reproducción y descarga; el modelo resuelve IDs y valida el plan. El trabajador prepara los clips de forma secuencial con el exportador individual y genera un ZIP sin compresión adicional, con CRC32. El vídeo se procesa localmente. No se incorpora un servicio remoto de conversión ni una dependencia nueva.

Toda la selección se comprueba antes del primer clip, incluida su relación con la duración real del archivo. Cada trabajo captura orden, textos y fuente; los cambios o respuestas tardías no pueden entregar un paquete con datos mezclados. Cancelar termina el trabajador y descarta el resultado parcial. El cliente valida también MIME, número de archivos, orden, nombres, tiempos y duraciones antes de ofrecer la descarga.

Se mantiene Mediabunny **1.66.5**, distribuida bajo MPL-2.0 con licencia, aviso y fuentes en `assets/vendor/`. La inspección de cabeceras rechaza listas de edición complejas que esa versión interpretaría solo parcialmente. La exportación individual incorpora el mismo control.

## Verificación y continuidad

La comprobación de la descarga pública permitió corregir dos incidencias en v1.34.1. El título del paquete se toma del dossier actualizado al preparar la selección; cambiar el equipo propio o el rival invalida un paquete anterior. Además, el exportador contrasta las duraciones de las pistas, los paquetes y la cabecera del MP4. Si el grupo final de imágenes queda incompleto, permite un único reintento para completar la pequeña cola de decodificación ya incluida. Las marcas solicitadas se conservan y sigue vigente el margen final máximo de 300 ms. Si la coherencia no se puede verificar, se rechaza el corte. La regresión reproduce el recorte de un MP4 previamente exportado y lo inspecciona con FFprobe y FFmpeg.

Las pruebas de integración requieren Node.js, Python 3 y FFmpeg/FFprobe. Desde la raíz del repositorio:

```bash
node --test tests/*.test.mjs tests/*.test.cjs
```

Las pruebas nuevas cubren selección persistida, orden, referencias huérfanas, migración, conflictos de importación, límites y separación entre acciones seleccionadas y no seleccionadas. La exportación se prueba con vídeo sintético, comparando los paquetes H.264/AAC de los miembros del ZIP con los clips individuales. Python `zipfile` comprueba el archivo y sus CRC. También se verifican textos HTML escapados, cancelación, límites, metadatos incoherentes y respuestas tardías del trabajador.

El registro maestro documenta los resultados efectivamente obtenidos en pruebas, publicación y navegador. La validación en Safari del iPad físico y con una muestra representativa de un partido real debe registrarse por separado; no se deduce de las pruebas de escritorio.

La versión anterior v1.33 queda en el commit `a2fc0333b17125b1946c2f5d3811261479039f3f`. La recuperación consiste en restaurar los archivos de código anteriores conservando los respaldos JSON y el almacenamiento local de los usuarios.
