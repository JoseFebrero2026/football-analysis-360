# FOOTBALL ANALYSIS 360° — Módulo prioritario Video Analysis ISL

**Decisión registrada:** 2026-12-02  
**Estado:** hoja de ruta; sin implementación ni descarga de contenidos protegidos.  
**Responsabilidad deportiva:** análisis de FC Goa y rivales para Ángel; ISL/IFL son líneas prioritarias y no deben quedar subordinadas a RFEF.  
**Objetivo:** que toda ficha de partido, jugador y rival pueda enlazar evidencia visual a sus indicadores, observaciones y decisiones tácticas.

## 1. Biblioteca de vídeos vinculada al partido
- Registrar fuentes autorizadas de vídeo (YouTube oficial cuando exista, archivos del club con derechos, enlaces autorizados), `provider_video_id`, URL, título, duración, disponibilidad, autor/canal, ID de partido en FA360 y condiciones de uso.
- Aprovechar los partidos completos de la ISL que el usuario ya tiene localizados en YouTube. No afirmar que todos los partidos de la ISL están disponibles ni que el usuario dispone de derechos de descarga.
- Vincular vídeo con equipo, torneo, temporada, fecha, rivales, identificador de proveedor y fuente estadística.
- Mantener evidencias y procedencia por separado de interpretaciones tácticas.

## 2. Marcado de secuencias por fase
Taxonomía principal:
1. Organización ofensiva: inicio, progresión, finalización.
2. Organización defensiva: presión alta, bloque medio/bajo, defensa del área.
3. Transición ataque-defensa: pérdida, presión tras pérdida, repliegue.
4. Transición defensa-ataque: recuperación, salida al espacio, contraataque.
5. Acciones a balón parado: córner, falta, saque de banda y otras.

Cada etiqueta de acción contendrá: match_id, video_id, tiempo inicio/fin en SEGUNDOS DE VÍDEO, periodo, minuto oficial (si consta), fase/subfase, jugador/es con IDs del proveedor y FA360 (si verificados), equipo, nota del analista, fuente estadística vinculada, nivel de confianza, autor y estado de validación.
Una acción puede clasificarse en más de una subfase; no utilizar nombres o dorsales como vínculo de identidad suficiente.

## 3. YouTube: fragmentos virtuales
- Primera fase: reproductor oficial de YouTube insertado, con inicio y fin por segmentos; la API IFrame admite `loadVideoById({videoId,startSeconds,endSeconds})` con sus límites documentados.
- Esto NO genera ni almacena un archivo de vídeo nuevo; al pulsar una acción, el usuario reproduce el intervalo dentro de YouTube.
- Registrar anclas de sincronización (por ejemplo minuto real 00:00 de cada parte, tiempo de descuento, pausas, intermedios) porque el reloj de emisión y el del partido no son equivalentes.
- Guardar un enlace temporal y, cuando proceda, mostrarlo desde la ficha de jugador y el informe PDF; no incrustar un supuesto vídeo descargado en el PDF.
- Respetar políticas oficiales: [API IFrame](https://developers.google.com/youtube/iframe_api_reference) y [Developer Policies](https://developers.google.com/youtube/terms/developer-policies).
- No descargar, recortar, almacenar, extraer fotogramas ni redistribuir vídeos de YouTube sin los derechos necesarios.

## 4. Cortes exportables solo con vídeo autorizado
- Si el club/proveedor entrega un fichero de vídeo con permiso de edición y conservación, añadir un segundo modo de clips físicos (MP4) que utilice una herramienta local, con control de permisos y trazabilidad.
- Para clips físicos, conservar licencias, fecha, autorizaciones, duraciones y destino; detener exportación si el contenido solo está autorizado para reproducción embebida.

## 5. Vinculación estadística y semiautomatización
- Primer caso piloto: FC Goa / rival, ISL; marcar manualmente 5–10 acciones con eventos y vídeo para validar la escala temporal.
- A continuación: relacionar eventos reales de PitchAPI/StatsBomb con marca de tiempo de vídeo, con offset validado por período. No crear etiquetas de acción solo porque un estadístico indique un evento sin evidencia visual.
- A medio plazo: detección semiautomática de comienzos y finales de jugadas, sugerencias de fases y curación por analista; no prometer segmentación automática perfecta ni rastreo de jugadores desde vídeo de emisión.
- Construir listas reutilizables para informe individual y colectivo, informe de rival, ABP y dossier de captación.

## 6. Criterios de aceptación del primer prototipo
1. Elegir un partido ISL con vídeo de YouTube que se pueda incrustar legalmente.
2. Crear 5 etiquetas de distintas fases con tiempos de vídeo y jugador/equipo.
3. Pulsar una tarjeta de acción y reproducir su intervalo mediante reproductor oficial.
4. Vincular al menos una etiqueta con ficha de jugador en FA360 sin confundir identidades.
5. Exportar un informe PDF con descripciones y enlaces clicables a los tiempos de vídeo (sin copiar vídeo ni imágenes sin autorización).
6. Conservar todo el catálogo de enlaces y etiquetas con estados fuente/pending/verified; no modificar la base actual en el piloto.

## Prioridad de producto
Primero **Vídeo + ISL + perfil de jugador/rival**, luego sincronización con datos y clasificación semiautomática; en paralelo, control de fuentes para RFEF. No producir múltiples aplicaciones aisladas ni exigir pasos técnicos al usuario.
