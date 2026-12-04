# v1.35.0 — Reloj del partido y acciones

Esta entrega añade al visor una correspondencia manual entre el **tiempo del vídeo** y el **reloj del partido**. Se integra en los dossiers y en las siete fases existentes. Los tiempos originales de las evidencias siguen siendo posiciones del archivo.

## Uso

1. Abre **Equipo y plan de partido → Evidencias** y elige el vídeo local o abre su enlace de YouTube.
2. En **Reloj del partido → Sincronizar un tramo**, selecciona el periodo: primera parte, segunda parte o una de las partes de la prórroga.
3. Indica el inicio y el final de un fragmento continuo del vídeo. Puedes escribir las posiciones o capturarlas con **Tomar posición actual**. Introduce el reloj del partido que corresponde al comienzo de ese fragmento.
4. Pulsa **Guardar tramo continuo**. Define otro tramo para la siguiente parte o después de un salto de la grabación. Deja los descansos y las imágenes sin correspondencia fuera de los tramos.
5. En **Buscar por minuto**, selecciona el periodo y escribe `minutos:segundos`. **Ir al inicio** mueve el visor a ese momento. Si completas también el final, **Usar como marcas** prepara el intervalo de vídeo para reproducirlo, crear una evidencia o exportar el clip.

En el añadido se admite `45+02:15` para la primera parte y `90+03:10` para la segunda. También se aceptan minutos acumulados, como `47:15`, pero el periodo siempre se elige explícitamente. Un número sin segundos, como `47`, no se interpreta de forma ambigua.

El reloj vivo aparece únicamente dentro de un tramo sincronizado. Las evidencias y la lista de secuencias muestran el periodo y el intervalo del partido cuando la acción completa pertenece a un mismo tramo. El vídeo mantiene su reloj propio identificado como **Vídeo**.

## Qué significa la sincronización

Cada tramo guarda una fuente, un periodo, dos posiciones del vídeo y el reloj del partido al inicio. La correspondencia avanza un segundo de partido por cada segundo de contenido grabado. La velocidad de reproducción del visor no cambia esta relación.

No se identifica automáticamente el marcador de la retransmisión, el saque inicial, el final de una parte o un corte. El analista establece la correspondencia a partir de lo que observa. Una grabación acelerada, ralentizada o editada dentro del tramo requiere otra preparación; no debe declararse continua si no lo es.

Ejemplo **sintético**, sin datos de un partido:

| Tramo | Vídeo | Periodo y reloj del partido |
|---|---|---|
| A | 00:00–00:07 | Primera parte, 44:55–45+00:02 |
| Sin correspondencia | 00:07–00:09 | Descanso o imágenes no calibradas |
| B | 00:09–00:15 | Segunda parte, 45:00–45:06 |

En este ejemplo, buscar primera parte `45+00:01` conduce al segundo 6 del archivo; buscar segunda parte `45:01` conduce al segundo 10. Se mantiene la diferencia aunque el número del reloj coincida.

Un intervalo que cruza dos tramos se rechaza. Si termina exactamente en el final de un tramo, sí puede utilizarse dentro de ese tramo. La búsqueda de un instante compartido entre tramos elige el que comienza en ese punto.

## Guardado, edición y compatibilidad

- La calibración se conserva en `videoWorkspace.matchClock` dentro del respaldo `fa360-rival-v2`. Los dossiers anteriores no reciben un reloj inventado y conservan sus evidencias.
- Las calibraciones pertenecen al vídeo concreto, no a su nombre ni al último dossier abierto. Los archivos locales se relacionan por su identificador, tamaño y duración compatible; YouTube por el ID del vídeo.
- Editar o retirar una sincronización cambia la correspondencia mostrada. **No desplaza las marcas, modifica evidencias, altera su revisión ni reordena la selección.**
- El cambio permanece en la sesión si el navegador no puede escribir en almacenamiento. Se conserva el aviso global y la posibilidad de descargar el respaldo JSON.
- Al recargar hay que volver a elegir el original local. El respaldo conserva los datos y las referencias, no el archivo de vídeo.
- Los tramos incompletos del formulario son un borrador de edición: no se consideran sincronizados hasta guardarlos. Los textos y el foco se conservan durante la reproducción y tras un error de validación.

Se rechazan los solapamientos en el vídeo, minutos duplicados dentro del mismo periodo, fuentes incompatibles, rangos invertidos y posiciones fuera del original. Como límites técnicos se admiten hasta 50 fuentes y 100 tramos por fuente; estos límites no afirman que exista una cobertura deportiva de esa magnitud.

## Relación con los clips

El recorte individual, la selección y el ZIP utilizan las **posiciones del vídeo** resultantes. Su motor permanece en v1.34.1 y conserva sus pruebas y límites: una fuente local compatible, hasta veinte acciones, cinco minutos solicitados y 128 MiB por paquete.

Los índices y manifiestos de los paquetes siguen identificando los tiempos del archivo; en esta entrega no incorporan las etiquetas nuevas del reloj del partido. Una recalibración conserva un paquete ya preparado porque no cambia sus clips ni sus metadatos de tiempo de vídeo. El respaldo completo del dossier sí incluye la calibración.

No se incorporan detección automática de acciones ni unión en un MP4 único. La sincronización manual funciona con fuentes locales y con YouTube reproducible en el visor; la descarga de clips continúa requiriendo el original local.

## Validación

Las pruebas del modelo cubren periodos, añadido, prórroga, grabaciones que empiezan tarde, discontinuidades, extremos compartidos, identidad de fuente, migración, respaldo y conflictos de importación. Las del componente comprueban búsquedas, rangos, edición, cambio de fuente, fallo de guardado y conservación de foco/borradores, con un doble de DOM inerte.

Desde la raíz del repositorio:

```bash
node --test tests/*.test.mjs tests/*.test.cjs
```

Node.js, Python 3 y FFmpeg/FFprobe siguen siendo necesarios para la suite completa del exportador. El registro maestro recoge los resultados efectivos, la revisión independiente y la comprobación en navegador con material sintético. Las pruebas de escritorio no acreditan por sí solas Safari del iPad físico ni un partido real representativo.

## Recuperación

La base publicada anterior es el commit `2c57d344bc11ab2b210354fa8988c8e1a7f89b11` de v1.34.1. Antes de volver a esa interfaz, conserva el respaldo JSON de v1.35: el visor anterior no administra la nueva calibración y puede omitirla al guardar cambios. Los tiempos de vídeo de las acciones siguen siendo compatibles.
