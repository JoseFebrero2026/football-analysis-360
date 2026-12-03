# FOOTBALL ANALYSIS 360° — Registro de desarrollo v1.30.0

**Fecha:** 2026-12-03 · **Tipo:** prototipo local de Safari, **no publicado**.  
**Relación con versiones:** evolución del HTML unificado v1.29.1; sin alteraciones de los importadores CSV, datos privados, Supabase ni la web pública.

## Cambio de producto

Nuevo módulo **06 Rival · India y vídeo** dentro del **mismo HTML** FA360. Responde a una necesidad profesional transversal: proporcionar al cuerpo técnico de Ángel / FC Goa evidencias verificables y propuestas tácticas para preparar los próximos rivales. Se puede reutilizar en ISL, IFL y categorías RFEF.

## Funciones implementadas en el paquete local v1.30.0

- Crear, alternar y eliminar fichas de rivales.
- Ficha de partido (equipo propio, rival, competición, fecha, fuente oficial y notas).
- Registro de acciones por 5 fases: organización ofensiva, organización defensiva, transición ataque-defensa, transición defensa-ataque y ABP. Subfases y futbolistas.
- Separación estricta entre hecho observado, interpretación táctica y aplicación para preparar el partido.
- Vincular intervalos de vídeo mediante URL de YouTube y segundos absolutos de reproducción; abrir en el reproductor oficial y en YouTube.
- Filtrado de acciones por fase o jugador/texto.
- Estados de revisión **marcados por el analista**, no validaciones automáticas.
- Descargar informe profesional HTML para abrir en Safari e imprimir como PDF; incluye enlaces de evidencia.
- Guardar y recuperar respaldo JSON, con almacenamiento local del navegador cuando esté permitido.
- Sin descargas/copias de vídeos, sin uso nuevo de API, sin datos privados embebidos.

## Caso inicial de trabajo

**FC Goa – Mumbai City FC, sábado 05/12/2026, 17:00 hora India**, Pandit Jawaharlal Nehru Stadium, según [AIFF ISL](https://www.the-aiff.com/competitions/isl) y [sitio ISL](https://www.indiansuperleague.com/schedule-fixtures).  
**Antecedentes recientes del rival** en fuente oficial ISL: Bengaluru FC 2–0 Mumbai City FC (20/11) y Chennaiyin FC 2–0 Mumbai City FC (28/11). Estos hechos no bastan para afirmar fortalezas, debilidades o patrones tácticos. **CERO acciones tácticas inventadas**. Ficha inicial estática y pendiente de revisar cambios.

## Fuentes de vídeo y datos

- [Canal oficial de YouTube de la ISL](https://www.youtube.com/channel/UCJk-aQ7NZtqYtpcqKDt_vZg): contiene retransmisiones completas 2026/27 (ej.: NorthEast United–FC Goa del 21/11/2026). Los clips son virtuales y el propietario de cada vídeo puede impedir la inserción.
- [YouTube Player Parameters](https://developers.google.com/youtube/player_parameters): inicio/final del vídeo; tiempo de YouTube distinto del reloj de partido.
- [StatsBomb Open Data](https://github.com/hudl/open-data): histórico ISL 2021/22 con 115 partidos y 20 de Goa, no válido para afirmar estadísticas actuales.

## QA del archivo local

Pruebas automatizadas con Chromium / Playwright:
- Navegación al módulo.
- Creación/edición, filtro, recuento y estados de una acción simulada **solo en prueba**.
- Validación de enlace y segmento YouTube (24:15 a 24:40 -> start=1455, end=1480).
- Exportación informe HTML y respaldo JSON, recuperación de respaldo, segundo rival.
- Regresión del importador: G2 6204 filas + G1 1885 = **8089**, 2 partidos.
- ZIP testzip limpio; contiene HTML y LEEME, **sin CSV privados**.

**Limitaciones QA:** la simulación con `page.set_content()` genera un error ya existente del módulo legacy `./supabase/config.js` por no tener ruta base; las funciones del centro unificado se probaron correctamente. La persistencia real `localStorage` y la reproducción de YouTube aún deben comprobarse en Safari bajo las condiciones de origen/red/permisos del usuario. La automatización de etiquetas desde PitchAPI no está desarrollada.

## Decisión

No publicar todavía sobre `main` ni modificar Supabase. Prioridad siguiente: prueba funcional en Safari por el usuario; luego sincronización de eventos PitchAPI/StatsBomb con tiempos del vídeo, catálogo de vídeos verificables y análisis semiautomático sujeto a derechos y QA.
