# v1.31 — Equipo y plan de partido

## Alcance

Esta entrega amplía exclusivamente `demo-ipad/`. Conserva la aplicación raíz y su integración con Supabase. El repositorio contiene código, recursos, pruebas sintéticas y referencias públicas heredadas del demo; no incluye dossiers ni respaldos de usuarios. Esta documentación describe la versión preparada y sus comprobaciones, sin acreditar un despliegue.

## Flujo integrado

El mismo dossier conecta tres vistas: **Evidencias**, **Informe por fases** y **Plan de partido**. Las evidencias conservan equipo, jugador, partido, fuentes, tiempos, contenido, interpretación y aplicación práctica. El informe añade síntesis, consigna, estado de revisión y una imagen opcional con pie y procedencia por bloque. La estructura permite anotar sistema y notas, sin generar alineaciones.

Los siete bloques mantienen el orden y los indicadores del estándar del proyecto:

1. Estructura.
2. Fase ofensiva: inicio, desarrollo y finalización.
3. Transición ataque-defensa.
4. Fase defensiva: bloque alto, medio y bajo.
5. Transición defensa-ataque.
6. ABP ofensivas: córneres y faltas.
7. ABP defensivas: córneres y faltas.

El plan registra decisiones del equipo propio, responsable, condición de activación, estado y referencias a evidencias. La perspectiva se invierte únicamente cuando el equipo rival está identificado claramente. Las referencias a evidencias eliminadas se conservan para mostrar su ausencia. Fuentes documentales, observaciones, interpretaciones, indicaciones del analista y propuestas se registran manualmente; disponer de vídeo no certifica una observación.

## Compatibilidad y guardado

El modelo `fa360-rival-v2` recupera los respaldos V1 de `FA360_RIVAL_VIDEO_ANALYSIS_V1` y `FA360_WEB_PREVIEW_RIVAL_VIDEO_V1`, conservando ambas claves originales. Reconoce las denominaciones anteriores de las fases; las acciones desconocidas y las ABP sin dirección permanecen sin clasificar.

La importación combina dossiers sin sustituir el trabajo abierto: omite duplicados idénticos y conserva copias independientes cuando un mismo identificador contiene cambios, manteniendo los vínculos del plan. El guardado utiliza exclusivamente el navegador, bajo `FA360_RIVAL_VIDEO_ANALYSIS_V2`, y respaldos JSON descargables. No sincroniza entre dispositivos ni envía estos dossiers a Supabase; comunica los fallos de almacenamiento.

## Exportación y límites

Informe y plan se descargan como HTML imprimible, con identidad seleccionable y referencias. El navegador permite guardarlos como PDF. Las secuencias de YouTube utilizan intervalos de inicio y final y enlaces externos: no producen MP4, cortes descargados ni detección autónoma de acciones.

Se admiten **50 dossiers**, **500 acciones y 1.000 decisiones por dossier** e imágenes **PNG/JPEG/WebP de hasta 600 KiB**. Las importaciones mayores de **10 MiB** solicitan confirmación por el consumo de memoria, sin impedir recuperar un respaldo propio grande. Los límites estructurales se validan antes de combinar; no se truncan datos. SVG y esquemas ejecutables no se admiten. Los campos de enlaces preservan los borradores incompletos y rechazan protocolos no HTTP(S) antes de guardar.

## Comprobaciones

Desde la raíz del repositorio:

```bash
node --check demo-ipad/assets/team-report-model.js
node --check demo-ipad/assets/team-report-workspace.js
node --test tests/*.test.mjs tests/*.test.cjs
```

La regresión independiente del modelo supera **18 de 18 pruebas**: migración, conservación, conflictos, perspectiva, referencias, límites y validación de datos. Para revisar la interfaz localmente, servir el repositorio con `python3 -m http.server 8000` y abrir `/demo-ipad/`; comprobar creación, recuperación JSON, navegación y exportación antes de publicar.
