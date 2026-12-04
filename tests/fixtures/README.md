# Vídeos sintéticos para probar clips

Estos archivos se generaron para las pruebas de FOOTBALL ANALYSIS 360°. No contienen imágenes, sonido ni datos de ningún partido o jugador real.

| Archivo | Contenido | SHA-256 |
|---|---|---|
| `clip-source.mp4` | H.264 Main y AAC-LC estéreo | `8ddf4e3e3feee70130fb9fcc9f441440c6dbca563d84b71a88d47808cf7c96bf` |
| `clip-source-silent.mp4` | La misma imagen, sin pista de audio | `b1a77ef705809c4a26e897083067cb2daf68dd1fdd6fee8b0246cfd11321af20` |

Ambos duran 15 segundos, con imagen de 800 × 450 a 25 fotogramas por segundo y fotogramas clave en los segundos 0, 5 y 10. Se muestran el reloj y el número de fotograma. La variante con audio contiene pulsos de 0,2 segundos al comienzo de cada segundo, con tonos diferentes en ambos canales y un destello visual simultáneo. Los fotogramas B y los intervalos que empiezan entre fotogramas clave permiten detectar problemas de preroll, orden y sincronía.

El intervalo principal de prueba es 2,250–5,000 segundos. Al copiar paquetes sin recodificar, la salida de referencia presenta 68 fotogramas del origen, de 2,280 a 4,960 segundos. El vídeo dura 2,750 segundos y la pista AAC/contenedor 2,763333 segundos. Ese margen final de 13,333 ms se documenta como una limitación de la copia comprimida; no debe confundirse con un corte exacto de audio.

Las pruebas Node inspeccionan las pistas y los paquetes sin descargar códecs ni depender de una conexión de red. Los originales permanecen en esta carpeta de pruebas, fuera de `demo-ipad/`.
