# FOOTBALL ANALYSIS 360° — candidata 1.36.1

## Nuevo: candidatos y revisión en lotes

En Equipo y plan de partido → Evidencias → Eventing automático · laboratorio se pueden recuperar desde el navegador o importar por JSON las detecciones del narrador. Esta revisión añade:

- Crear hasta 30 borradores simultáneamente, manteniendo las restantes detecciones disponibles para nuevas tandas, con validación del dossier antes de escribir y sin cambiar el esquema de datos fa360-rival-v2.
- Evitar duplicados usando la referencia persistente eventingRef = ID YouTube + ID candidato, compatible con respaldos anteriores de la versión 1.36.0 que carecían de esta referencia.
- Comprobar el origen: si el vídeo principal del dossier no coincide con los candidatos, se impide crear los borradores y se muestra una advertencia. Al cambiar de dossier, se descartan los candidatos temporales del anterior.
- Ver tiempo de retransmisión y minuto oficial de partido por separado, utilizando el reloj manual únicamente si los segmentos calibrados corresponden a ese vídeo y posición.
- Previsualizar la ventana propuesta alrededor del comentario sin añadir evidencia. La detección solo aporta un momento aproximado; el analista revisa y ajusta el intervalo.
- Conservar la procedencia (ID de candidato, tipo, fuente y fecha de captura) en cada borrador, sin inventar equipo, jugador ni fase.
- Mejoras responsive en lista de candidatos y botones del visor.

## Límites deliberados

La herramienta NO escucha el audio interno de YouTube ni descarga archivos de una retransmisión. El laboratorio requiere audio ambiente expresamente autorizado o subtítulos VTT/SRT utilizables. Los eventos detectados son sugerencias léxicas pendientes de verificación visual y deportiva; no son un eventing oficial.

Los vídeos YouTube se enlazan para reproducción por tramo. Los recortes MP4 físicos siguen requiriendo disponer de un archivo de vídeo local autorizado y compatible. El reloj de partido y el tiempo de vídeo pueden no coincidir y no se extrapola entre descansos, paradas o discontinuidades sin calibración.

## Validación

Pruebas automatizadas de deduplicación, fuente de vídeo, límite de 30, capacidad del dossier, ausencia de tiempos y conservación de estado Pendiente; regresión completa en GitHub Actions. La revisión de navegador real/Safari iPad y la prueba con un partido con subtítulos o audio autorizado siguen pendientes.

## Estado de despliegue

Rama: codex/live-eventing-batch-v1-36-1.
Sin cambios en main ni en la web pública. Publicación pendiente de autorización expresa y pruebas de navegador en contexto real.
