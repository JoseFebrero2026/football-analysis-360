# FA360 · Motor de análisis táctico automático DAFO (CSU 4)

**Versión:** auto-dafo v1.0.0  
**Fecha de trabajo:** 5 de diciembre de 2026  
**Exposición:** 14 de diciembre de 2026  
**Rama:** `codex/csu-demo-14-diciembre-2026`  
**Estado:** demostración funcional de generación automática **táctico-estadística**, no análisis audiovisual automatizado.

## Resultado de producto

Ahora el usuario solo elige **competición → equipo → rival** y FA360 genera sin teclear:
- Cuatro cuadrantes **Fortalezas, Debilidades, Oportunidades y Amenazas**.
- Cada hallazgo muestra **dato verificable, lectura táctica condicionada, qué preparar, prioridad y fuente enlazada**.
- Lectura por **momentos con balón/sin balón, transiciones y ABP**, siempre limitada por los datos.
- Lista de **recomendaciones para el plan de partido**.
- Integración de los resultados del DAFO en **Centro de mando, Análisis del rival, Dosier PDF por impresión y JSON**.
- Capa de **evidencia documental**, diferenciada de una observación que requiera vídeo.
- Si faltan métricas, aparece “sin conclusión sostenible” y **no se inventan patrones**, xG, PPDA ni mapas.

## Fuentes incorporadas de modo académico y fechadas

| Cobertura | Equipos | Indicadores | Fuente y corte |
|---|---:|---|---|
| LaLiga 2026/27 | 20 | Partidos, goles, xG, remates, remates a puerta, grandes ocasiones y posesión | [OrcaScore LaLiga](https://orcascore.com/en/league/laliga?tab=stats), instantánea del 05/12, 142 partidos |
| Indian Super League 2026/27 | FC Goa y Mumbai | Goles, xG, remates, remates a puerta, grandes ocasiones y posesión; seis partidos **anteriores a Goa–Mumbai del 5/12** | [OrcaScore ISL](https://orcascore.com/en/league/indian-super-league?tab=stats) |
| Indian Super League (postpartido) | FC Goa y Mumbai | PJ, puntos, G, E, P, GF, GC tras la victoria Goa 2–0 del 05/12 | [Clasificación oficial ISL](https://www.indiansuperleague.com/standings) |
| India (contexto) | FC Goa y Mumbai | Cambio de entrenador, contexto, pérdidas de los dos últimos partidos | [Previa oficial ISL, 04/12/2026](https://www.indiansuperleague.com/news/fc-goa-eye-first-home-win-as-struggling-mumbai-city-fc-seek-respite-of-their-own) |
| 7 competiciones | Equipos con resultados | Marcadores, puntos, goles, remates generados/concedidos, córners (si existe cobertura de al menos el 60 % de encuentros) | [open-matchday](https://github.com/oladeeayo/open-matchday), copia del 05/12/2026 |
| Vídeos | Localización sin análisis | Colección oficial ISL, partidos completos y fichas de vídeo oficiales | [Canal ISL](https://www.youtube.com/@IndianSuperLeague) y [videoteca Mumbai](https://www.indiansuperleague.com/clubs/506-mumbai-city-fc-profile/videos) |

**Importante:** las dos muestras OrcaScore de ISL contienen 6 PJ previos al encuentro 05/12; el balance oficial contiene 7 PJ posteriores. **No se combinan sus totales sin indicar el periodo.** La web oficial ISL y los datos de terceros pueden diferir en sus modelos estadísticos.

## Criterios de confianza

1. **Datos de proveedor identificados**: cifra y fecha; no convertidos en un comportamiento táctico probado.
2. **Indicio estadístico**: diferencia de goles vs xG, volumen de tiros, tiros permitidos, posesión, etc. Esta capa solo propone una lectura condicional.
3. **Hipótesis táctica**: formulación prudente y recomendación operativa. Se indica “vídeo pendiente”.
4. **Hallazgo táctico contrastado**: exige secuencias audiovisuales revisadas y un registro de minuto, acción y comprobación humana o automatización audiovisual legítima. **Esta etapa NO está implementada**.

En la **ISL** se puede generar directamente un DAFO de Mumbai: 7,94 xG vs 4 goles antes del partido, 28 tiros a puerta en seis PJ, 12 goles recibidos en siete PJ y relevo reciente en el banquillo. En **LaLiga**, se genera para cualquiera de los 20 clubes con xG y tiros, incluso sin plantilla incorporada.

## Arquitectura

- `csu-demo/assets/auto-dafo.js`: motor determinista y exportable, sin claves ni acceso a red, funcionalmente verificable con pruebas Node.js.
- `csu-demo/assets/centro-mando.js`: conecta selección de liga/club con generador, interfaz y dosier.
- `csu-demo/datos-publicos/advanced-laliga-2026-27.json`: muestra de 20 clubes; `advanced-isl-2026-27.json`: muestra de dos.
- `csu-demo/assets/advanced-{laliga,isl}-2026-27.js`: paquetes de consulta offline.
- `csu-demo/centro-mando.html`: interfaz completa en la rama CSU.
- `csu-demo/FA360-CENTRO-DE-MANDO.html`: archivo único que puede abrirse en Safari desde el Mac sin servidor.
- **Vista privada de ChatGPT**: https://chatgpt.com/space/page_34669e32b3548191a5fa8d567cac30c1 . Mantiene aparte los 43 eventos de FC Goa–Mumbai, sin publicación en GitHub.

## Límites / siguientes hitos

- **No existe un extractor audiovisual automático de formación, presión, desmarques o ABP.** Tener vídeos oficiales enlazados no equivale a visionarlos. El próximo desarrollo necesita un pipeline legal de vídeo (fuente autorizada o vídeos aportados), extracción temporal, etiquetado espacial y validación de calidad.
- Datos actuales disponibles solo como copia fechada: no hay refresco garantizado ni integración con API Sportian o Supabase.
- Para un uso profesional externo no se garantiza licencia de republicación masiva del proveedor tercero: revisar condiciones y permisos.
- Antes de la exposición, revisar visualmente en Safari los PDFs obtenidos por impresión y preparar una cuenta/servidor si se pretende actualizar automáticamente.
- Las pruebas GitHub Actions cubren los módulos y el DAFO; verificar siempre el último commit de la rama y su conclusión.
- La rama pública `main` y la web GitHub Pages original permanecen **sin modificar**.

**Criterio de aceptación de v1:** elegir rival sin escribir, obtener cuatro cuadrantes con recomendaciones y fuentes; si falta evidencia de vídeo, mostrar claramente la limitación sin crear táctica falsa.
