# Estado de recuperación — 16 de diciembre de 2026

## Guardado en GitHub

- Adquisición de 53 partidos × 7 familias: [run 49674346482](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/49674346482), artefacto 16943321421, SHA-256 e2eb4b8da5b6fbbcfba7b6f0b7bad8ce9de75ccad4e262477fe02af63708ada8.
- Snapshot de clasificación, remates y ocasiones de los 13 clubes, corte deportivo 14/12/2026. Captura UTC 15/12, consulta local en Madrid 16/12.
- Mejora de la presentación de cobertura: los gráficos requieren evidencia y las ausencias se resumen con su motivo.
- Ajustes de pruebas al manifiesto vigente; las cronologías de goles conservan su propio corte histórico.
- Enlace de auditoría del snapshot corregido y explicación de fechas armonizada.
- Este commit conserva el catálogo publicado de siete mapas. No contiene aún la ampliación local a 38.

## Preparado en el entorno de desarrollo; pendiente de sincronización

- Catálogo de 38 partidos con mapas revisados: 31 incorporaciones; 1.168 registros jugador-partido, 276 IDs del proveedor y 51.530 acciones.
- Siete capturas descartadas por discrepancias en la suma de jugadores frente al equipo: 194641, 194645, 194651, 194664, 194677, 194682, 194685.
- Ocho partidos adicionales candidatos, que requieren incorporar el alias Mohun Bagan SG sólo para su ID acreditado.
- Estadísticas individuales candidatas: 2.106 registros, 331 IDs; 1.631 filas con minutos explícitos y 475 sin ellos. No incorporadas ni usadas para nuevas tasas por 90.
- Catálogo de 26 fuentes, parser de HTML oficial, nueva portada y pruebas completas para los 38 mapas.
- Commits locales de referencia: 80a544aa8c1a603f168478d5ef82c20fb3addca6 (mapas), e47a6f2 (pruebas), 0b62611 (portada).

La conexión del entorno se interrumpió durante la sincronización. No se debe presentar la ampliación a 38 como publicada hasta recuperar los archivos, validar el commit final y verificar el despliegue. Al sincronizar, conservar también la corrección del enlace audit_source y de cutoff_note de este commit, y trasladarla al parser local.

## Revisión desde iPad

La guía FA360_Revision_iPad_11_Enero_2027.pdf está guardada en la Biblioteca del proyecto.
Recorrido de 25–35 minutos: portada y selección de club; estudio Goa–Kerala; comparación de Nemil y Chiki; PDF y vídeo.

Para exportar la comparación: «Preparar informe para el técnico» → «Descargar / Compartir PDF» → «Guardar en Archivos». Si no aparece Compartir, usar «Abrir PDF generado».

Registrar incidencias como: pantalla y URL · equipo/partido · acción · resultado · resultado esperado · captura.

## Siguiente control

Antes de publicar una revisión: pruebas del commit exacto y resultado de Pages verificados. El workflow de adquisición genera evidencias para revisar; no publica automáticamente mapas o métricas nuevas.
