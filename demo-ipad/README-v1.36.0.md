# FOOTBALL ANALYSIS 360° — v1.36.0 (candidata experimental)

## Objetivo del módulo
Convertir propuestas automáticas de eventos en **borradores revisables** dentro del dossier del equipo rival, con enlace a secuencia de vídeo solo cuando puede justificarse su origen y su tiempo.

## Flujo implantado
1. Abrir **Equipo y plan de partido → Evidencias → Eventing automático experimental**.
2. En **Laboratorio de detección de comentarios**, abrir un vídeo de YouTube y elegir uno de estos orígenes permitidos:
   - Subtítulos VTT/SRT autorizados, con marcas de tiempo.
   - Narración ambiental desde el micrófono, si Safari/Chrome y los permisos lo permiten. No se captura el audio del reproductor de YouTube.
3. Descargar los candidatos en formato JSON. El detector busca menciones a goles, remates, córners, tarjetas, penaltis, cambios y otras incidencias; **no detecta patrones tácticos ni observa las imágenes**.
4. En el dossier, indicar el vídeo al que corresponden los subtítulos y, si procede, el desfase entre subtítulos y cronología de vídeo. Importar el JSON y pulsar **Incorporar como borradores**.
5. Cada nuevo borrador conserva la procedencia, el estado pendiente y el texto de comentario; el visor le asigna provisionalmente un intervalo de hasta 8 segundos antes y después del momento, sin dar por verificado el evento. Reproducir y clasificar manualmente.
6. Si se dispone del vídeo original en formato compatible y con permiso de uso, preparar el MP4 o la selección de clips mediante el sistema local de exportación existente. Los enlaces YouTube solo permiten reproducir y navegar, no descargar MP4.

## Cronología de proveedor (JSON FA360)
El puente también reconoce exportaciones JSON de la cronología de Soccer Data generadas por el prototipo experimental; **no activa la API ni los permisos por su cuenta**. Para convertir un minuto del proveedor a tiempo de vídeo hacen falta un ID de partido de proveedor vinculado explícitamente al dossier y un segmento previamente calibrado en el reloj. De lo contrario importa eventos sin intervalo de vídeo.

**Advertencia de rigor:** disponer de un ID y de un minuto no certifica que los datos del proveedor correspondan al vídeo: el analista debe comprobar la relación documental. No se asigna automáticamente una fase, un jugador o un equipo a una detección procedente del comentario.

## Controles de seguridad
- Lectura JSON local en el navegador; máximo 1,2 MB por archivo; candidatos de comentario limitados a 500 y cronologías de proveedor a 1.500; el dossier sigue limitado a 500 acciones.
- Detecciones repetidas se filtran mediante una clave de fuente, tipo, posición y texto. No se produce una importación parcial cuando se supera el límite del dossier.
- Los candidatos con otra fuente o sin correspondencia temporal se conservan **sin intervalo reproducible**.
- Todas las detecciones nacen con `review: Pendiente`, `draft: true`, `sectionId: ''`. No se falsifica la validación audiovisual.
- Persistencia con las protecciones existentes del formato `fa360-rival-v2`; los respaldos JSON no incluyen bytes de vídeo.

## Pruebas y estado
Hay pruebas automáticas para detección de palabras en subtítulos, separación de fuentes, importación de proveedor, marcas temporalmente estimadas, ausencia de localización, deduplicación y validación de borradores. La regresión completa corre en GitHub Actions.

**No desplegado:** esta candidata vive en `codex/auto-eventing-dossier-v1-36`, separada de `main`. Su funcionamiento con un partido en directo real, audio en Safari/iPad y recortes MP4 físicos no está verificado en esta candidata.
