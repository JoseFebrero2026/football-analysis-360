# CSU14 — Accesos directos al vídeo del caso Goa–Kerala

## Motivo y alcance

El usuario señaló que «Preguntas para el visionado» seguía abriendo el registro estadístico, sin llevar al vídeo. Esta corrección añade enlaces externos y visibles a YouTube junto a las acciones para las que se encontró una referencia temporal documental. Conserva los botones «Ver registro» para consultar los datos.

Se publican dos referencias de narración. **No se publican clips de hasta 30 segundos, no se acredita la reproducción de las imágenes y no se da por completado ese requisito.** El trabajo de clips verificados de la PR #109 mantiene sus controles y no forma parte de este cambio.

## Fuente observada

- Partido: FC Goa 2–3 Kerala Blasters, 29/11/2026; ISL `194669`, proveedor `m_2FQjQr`.
- Vídeo: [FULL REPLAY (English): FC Goa vs Kerala Blasters FC 2-3 | MG ISL 2026-27](https://www.youtube.com/watch?v=mqe2MK5Flw0).
- Canal verificado mostrado por YouTube: MG Indian Super League, [@IndianSuperLeague](https://www.youtube.com/@IndianSuperLeague), `UCJk-aQ7NZtqYtpcqKDt_vZg`.
- Publicación: 29/11/2026. Duración mostrada: 2:11:25 (7.885 segundos).
- Metadatos y transcripción consultados en la página de YouTube el 10/12/2026, 12:39:48 UTC.
- El reproductor permaneció sin imágenes visibles. No se convierte esta revisión de metadatos y texto en una comprobación audiovisual.

## Referencias incorporadas

| Acción del registro | Identidad | Punto de narración | Enlace |
| --- | --- | --- | --- |
| Nemil, gol 67′ | `s_1y72I1` / `p_0irspC` | 1:40:44 (6.044 s) | [Ver en YouTube](https://www.youtube.com/watch?v=mqe2MK5Flw0&t=6044s) |
| Chiki, gol 90+4′ | `s_0r5BuC` / `p_3DlFFr` | 2:07:18 (7.638 s) | [Ver en YouTube](https://www.youtube.com/watch?v=mqe2MK5Flw0&t=7638s) |

La transcripción inicia la secuencia de Isak y el rebote en 1:40:44 e identifica a Nemil en la entrada de 1:40:52. Para el segundo gol, describe el centro y el gol tardío desde 2:07:18; las entradas de 2:07:30 y 2:07:59 lo atribuyen a Chiki. Son paráfrasis de la narración, no observaciones visuales.

Los segundos proceden del reloj absoluto de la transcripción del vídeo. No se han calculado convirtiendo 67′ o 90+4′ en tiempo de grabación. No se ha asignado un punto final ni una duración ficticia. Los enlaces no detienen el vídeo a los 30 segundos.

Nemil 67′ aparece en dos tarjetas, pero representa una única acción; el resumen cuenta dos acciones únicas. Las otras tres acciones del visionado siguen sin enlace temporal acreditado. No se sustituye ese vacío por posiciones estimadas.

## Comportamiento y conservación del estudio

- Enlace principal «Ver en YouTube · [reloj]», antes del botón estadístico, con objetivo táctil mínimo de 44 px.
- Apertura en pestaña nueva mediante un enlace nativo; no depende del reproductor incrustado que no iniciaba.
- Nombre accesible con jugador, minuto y añadido, incluido 90+4′.
- Un solo enlace secundario a la fuente completa, diferenciado de los enlaces temporales.
- Nota visible: referencias de narración; imágenes y cortes de hasta 30 segundos pendientes de revisión.
- Carga del manifiesto independiente de los datos estadísticos. Un error de vídeo deja el estudio, los filtros y los registros disponibles.
- Identidad de partido, fuente oficial, jugador, evento y añadido validados contra el modelo existente; rechazo de tiempos fuera de la duración, identidades incompatibles y campos que pretendan introducir clips o verificación audiovisual.
- Cada montaje invalida las respuestas anteriores; no acumula enlaces al reintentar.

## Verificación y publicación

La revisión independiente con los archivos reales confirma los dos destinos temporales, la cuenta única y la conservación del añadido. Las pruebas automatizadas y el registro de publicación se completan en la PR de esta corrección. La validación funcional de enlaces no equivale a visionado de la acción ni a prueba de reproducción en el iPad del usuario.

## Pendiente para cumplir el requisito completo

Comprobar visualmente las jugadas, establecer inicio y final que conserven la acción completa en un máximo de 30 segundos y comprobar el reproductor en la ruta real de la plataforma. Hasta entonces, el estado público sigue siendo referencia de narración y no clip verificado.
