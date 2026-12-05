# FOOTBALL ANALYSIS 360° — v1.36.0 candidata experimental

## Objetivo
Integrar un flujo de sugerencias de eventos narrados en el dossier de análisis, sin fingir lectura directa de imágenes o audio de YouTube.

## Recorrido implementado
1. Abrir **Equipo y plan de partido → Evidencias → Eventing automático · laboratorio**.
2. En la ficha del dossier, guardar un enlace YouTube del partido. El botón **Abrir detector** abre la pantalla de laboratorio con el ID del vídeo precargado.
3. En el laboratorio, activar reconocimiento del comentario **solo desde micrófono autorizado** o importar subtítulos VTT/SRT autorizados. YouTube embebido **no entrega su audio** a esta aplicación. El detector guarda localmente indicios y permite exportar JSON/CSV.
4. Regresar a Evidencias. **Recuperar detector abierto** carga los candidatos del mismo vídeo y navegador, o **Importar candidatos JSON** lee un archivo exportado.
5. Cada indicio se presenta con el fragmento narrado, fuente y posición de la retransmisión, si se conoce. **Abrir en YouTube** abre la reproducción en ese punto. **Crear borrador** crea una evidencia con estado Pendiente y una ventana tentativa -5/+12 s; el analista debe revisarla y ajustar las marcas.
6. No se asigna automáticamente jugador, equipo, minuto oficial del partido, fase o estatus de verificación. La importación no convierte un comentario en un dato confirmado.

## Restricciones
- Este flujo **no corta el directo de YouTube en MP4**. Exportar clips físicos requiere un archivo de vídeo local autorizado con códecs compatibles, usando el motor ya existente.
- La escucha no funciona de forma garantizada en todos los navegadores ni permite capturar audio interno del reproductor.
- El laboratorio necesita estar abierto para escuchar. No procesa eventos de forma autónoma en servidores.
- Los candidatos importados viven en la sesión hasta convertirlos en evidencias; no alteran el esquema de respaldo ni la base de datos. El laboratorio conserva su lista en localStorage de su origen.
- No se despliega la función Supabase/Soccer Data de otra rama: no se ha verificado disponibilidad de cobertura/licencia en producción.
- Los clips por periodo de retransmisión y el reloj de partido son magnitudes distintas y requieren sincronización contrastada.

## Validación
Las suites `tests/automatic-eventing.test.mjs` y `tests/live-eventing-bridge.test.mjs` cubren detecciones verbales, parsers y límite de importación, procedencia, no verificación, deduplicación y propuestas de tiempo. Los resultados de integración y regresión deben consultarse en la ejecución de GitHub Actions de esta rama. Pendientes: prueba física Safari/iPad y prueba real con audio o subtítulos licenciados.

## Estado de publicación
Solo rama `codex/live-eventing-integration-v1-36-0`; **no publicada en main/GitHub Pages**. Requiere autorización explícita y revisión previa a la publicación.
