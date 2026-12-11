# Caso piloto · Del comparador a una decisión de campo

**Pregunta:** ¿cómo acabó Goa dos envíos de Isak de forma distinta y qué merece ensayarse para el derbi?

**Muestra:** ISL 2026/27 · [Goa 2–3 Kerala](https://www.indiansuperleague.com/matchcentre/194669) · 29/11/2026 · un partido (194669).

## Evidencia para la tarjeta

| Ancla (reloj de partido) | Hecho documentado | Qué debe revisar el analista |
|---|---|---|
| 64′, 0–2 | Entra Isak. | Quién ofrece amplitud y quién asegura la espalda. |
| 67′, 1–2 | Isak sirve a Nemil, que define de cerca. | Dónde recibe Nemil respecto al central y a qué altura llega la segunda amenaza. |
| 80′, 1–3 | Kerala amplía la ventaja. | Revisar la cobertura de Goa en una secuencia aparte; no atribuir el gol automáticamente a los centros o los cambios. |
| 90+4′, 2–3 | Chiki cabecea el segundo tanto, tras asistencia atribuida a Isak. | Inicio y tiempo de la carrera de Chiki, zona de envío y referencia que pierde su marca. |

[Crónica ISL](https://www.indiansuperleague.com/news/kerala-blasters-hold-off-goa-to-secure-3-2-win) · [Acta ISL](https://www.indiansuperleague.com/matchcentre/194669) · [Repetición oficial](https://www.youtube.com/watch?v=pr6t6RYv8Ik). Minutos de juego, no posiciones del reproductor. No hay cortes ni fotogramas validados.

## Hipótesis para Churchill

Dar a Isak dos líneas de pase: **una llegada corta y otra a diferente altura**. En el ensayo registrar cuántos envíos encuentran uno de los dos desmarques, quién remata y si el equipo conserva cobertura tras perder el balón. Es una propuesta a comprobar, no una pauta acreditada del rival ni matemática de predicción.

## Criterios para incorporar al Piloto

- Conservar la comparativa general como buscador; el caso se abre por **temporada + partido + IDs** (Chiki 186472, Nemil 157105, Isak 63486). No disparar la tarjeta por apodos ni hacerla aparecer para otro club.
- Identificar «hecho», «revisar en vídeo» e «hipótesis de entrenamiento». Abrir la repetición oficial sin presentar los minutos de juego como cortes. Sin fotogramas, escudos o datos del proveedor no autorizados.
- Aislar el contexto **un partido** de cualquier total o clasificación 2026/27. El cruce interno de minutos sirve para validar este encuentro; no son minutos de temporada ni se usarán para calcular por 90. No adjuntar ni publicar el fichero de origen de terceros.
- Si no existe material verificado para el jugador o partido seleccionado, mostrar «No hay evidencia de partido para esta lectura». Los mapas de acciones con balón no prueban movimientos sin balón.
- Para búsquedas, probar `Chiki`, `Chiki Borrego`, `Christian Borrego Isabel` y `186472` como alias del mismo ID, sin añadir otra fila; `157105` para Nemil. Este documento no modifica la interfaz.

## Continuación del caso publicado en #108 · una sola pasada de vídeo

En la [repetición horizontal oficial](https://www.youtube.com/watch?v=mqe2MK5Flw0), localizar el doble cambio del 64′ y seguir hasta el 75′. El acta sitúa los remates a puerta de Nemil en el 65′ y 75′ y su gol en el 67′. Antes de los dos primeros disparos Goa va 0–2 y ya están Isak y Sitroy: comparar qué alternativas de pase se ven en el primero y cómo llega al área en el segundo. Incluir el remate sin gol del 75′ para no estudiar solo aciertos. Si una opción está fuera de plano, no puntuarla como inexistente. No afirmar que los cambios causaron la mejora. Nemil sale al 86′: en el gol de Chiki al 90+4′ **no está en campo**. El ejercicio de las dos llegadas es una hipótesis, no un movimiento coordinado verificado en esos dos goles.

La ficha de YouTube identifica al canal oficial y la repetición horizontal (2:11:25). En la comprobación del 10/12 el reproductor no entregó imagen; Sony LIV redirigió a su portada sin abrir el partido. Segundos de inicio/fin, fotogramas y mecanismo previo al tiro quedan pendientes; no enlazar al 65′ de vídeo por el minuto 65′ de juego.

### Fuentes YouTube alternativas y control del visor

- El [resumen oficial inglés](https://www.youtube.com/watch?v=u_JEmTLUBng) abre en el canal verificado de la ISL, dura 10:36, identifica el partido 36 y muestra capítulos «Second half momentum» (04:40) y «FC Goa fights back» (05:54). Son localizadores de secciones, no de acciones. La reproducción no entregó cuadros en la comprobación.
- La [recopilación de paradas, candidata para 65′/75′](https://www.youtube.com/watch?v=4IVSh0XznwC&t=221s) no inició en el navegador; 03:41 procede del índice de capítulos y no valida ni identifica una parada concreta. No esperar el fallo de Vallejo en una compilación de paradas.
- [#109](https://github.com/JoseFebrero2026/football-analysis-360/pull/109), prueba propuesta: el caso `onReady` → `BUFFERING` continuo sin error no debe anunciar «Reproduciendo» de forma indefinida. El timeout de 20 s solo vigila el script. Mostrar espera hasta `PLAYING`; si no se inicia en un plazo acotado, mantener enlace original no acotado, ofrecer reintento y limpiar vigilancia al salir de la acción. Si se usan fuentes distintas, cada acción se vincula a su vídeo, duración e intervalo verificado; nunca trasladar marcas entre ediciones.
