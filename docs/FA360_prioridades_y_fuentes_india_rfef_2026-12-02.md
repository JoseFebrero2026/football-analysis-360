# FOOTBALL ANALYSIS 360° — Prioridades y fuentes verificadas

**Fecha de revisión:** 2026-12-02 (Europe/Madrid)  
**Objetivo:** construir una sola plataforma profesional para el análisis del equipo propio, rivales, jugadores y scouting, priorizando datos fiables y actualización autorizada.

## Prioridades deportivas permanentes

1. **INDIA — Indian Super League (ISL): PRIORIDAD MÁXIMA.** Análisis práctico de FC Goa y sus rivales, incluido Northeast United FC, para el trabajo con Ángel. Mantener el histórico y consultar temporadas actuales.
2. **INDIA — Indian Football League (IFL, antigua I-League): PRIORIDAD ALTA.** Cobertura oficial de resultados, calendarios y alineaciones, y búsqueda de datos avanzados legítimamente accesibles.
3. **ESPAÑA — Primera Federación RFEF, grupos 1 y 2: PRIORIDAD ALTA.** Muestras autorizadas de Sportian: grupo 1, estadísticas de equipos; grupo 2, estadísticas de jugadores. No confundir muestra con cobertura de toda la competición.
4. **ESPAÑA — Segunda Federación, grupos 1–5: PREPARADA / SIN DATOS SPORTIAN.** El usuario no tiene acceso a esta categoría a través de su cuenta actual; no volver a solicitarle exportaciones de Sportian de Segunda Federación.
5. Otras competiciones y scouting: ampliaciones posteriores condicionadas a fuentes y licencias.

## Fuentes contrastadas para la India

| Fuente | Competición / temporada | Qué aporta | Estado / restricciones |
| --- | --- | --- | --- |
| [AIFF — ISL](https://www.the-aiff.com/competitions/isl) | ISL 2026/27 | Calendario, clasificaciones, resultados; enlaces a fichas de partido | **Referencia oficial**. No asumir API pública ni permiso de extracción masiva sin verificar. |
| [Portal oficial Indian Super League](https://www.indiansuperleague.com/) | ISL 2026/27 | Fichas y cronología de partido, goleadores, tarjetas, cambios, alineaciones | **Fuente de contraste oficial** para coincidencia de partidos, jugadores y eventos; reutilización automatizada pendiente de condiciones. Ejemplo: [Northeast United–FC Goa, 21/11/2026](https://www.indiansuperleague.com/matchcentre/194665). |
| [AIFF — IFL](https://www.the-aiff.com/calendar?event=1&month=0&year=2026) | IFL 2026/27 | Calendario y acceso a match center | **Referencia oficial**. La AIFF confirmó el 08/09/2026 el inicio de IFL 2026/27 para 30/10/2026. La IFL es la antigua I-League. |
| [PitchAPI — ISL](https://pitchapi.dev/leagues/indian-super-league-india) | ISL 2021/22–2026/27 según catálogo | API de partidos, remates, plantillas, estadísticas de equipos/jugadores, mapas y analítica avanzada | **Conector FA360 ya existente**. Completitud estructural 2025/26 almacenada (86 partidos, 774 bloques), PERO todo el conjunto está en `validation_status: pending`. No afirmar calidad semántica validada ni acceso confirmado a cada temporada histórica. |
| [StatsBomb Open Data](https://github.com/hudl/open-data) | **ISL 2021/22** | Datos de eventos y alineaciones JSON, útiles para mapas, secuencias, pases y pruebas metodológicas | **Datos abiertos históricos**, no actualizaciones de 2026/27. Consultado directamente `data/competitions.json`: `competition_id=1238`, `season_id=108`; `data/matches/1238/108.json` contiene **115 partidos**, de ellos **20 de Goa**. Verificados `events/3817890.json` y `lineups/3817890.json` para Goa–NorthEast United (14/01/2022). Cumplir requisitos de atribución de StatsBomb. |
| [APIfootball — catálogo](https://apifootball.com/coverage/) | ISL, I-League, I-League 2 | Una opción técnica para calendarios y resultados si se confirma precio/cobertura | La presencia en catálogo **no prueba** acceso gratuito completo, cobertura de 2026/27 ni calidad avanzada. No se ha implementado. |

## Separación de uso y calidad

- **Hecho oficial**: fixture, identidad de club, resultado, composición y eventos explícitos verificados en AIFF/ISL.
- **Datos de proveedor avanzado**: conservar proveedor, partido, temporada, ID, unidad, definición y fecha de extracción. Los registros `pending` no se convierten en validados porque superen pruebas aritméticas.
- **Histórico abierto**: StatsBomb 2021/22 sirve como banco de pruebas de eventos, **no** como si fuera el rendimiento actual de FC Goa.
- **Interpretación táctica**: hipótesis y conclusiones de analista con evidencia de vídeo, separadas de estadísticas observadas.
- **Unificación**: vincular entidades por IDs contrastados; no unir por nombre, fecha o dorsal únicamente. No comparar indicadores incompatibles entre proveedores.

## Plan técnico de integración, sin carga de nuevos datos privados

1. **India / FC Goa**: contrastar el inventario de partidos 2026/27 de PitchAPI con la fuente oficial AIFF/ISL: ID, fecha, rivales, marcador y alineaciones. Registrar desajustes y no modificar datos originales.
2. **India / StatsBomb 2021/22**: probar un partido histórico de FC Goa (ID de StatsBomb `3817890`) y validar estructura de eventos y lineup antes de construir representaciones tácticas.
3. **India / IFL**: catalogar los partidos 2026/27 desde AIFF; buscar estadística avanzada con origen y licencia documentados, sin prometer que exista.
4. **España / RFEF**: continuar el dashboard unificado con las muestras de Primera Federación existentes. Segunda Federación permanece en inventario sin estadísticas Sportian.
5. **Actualización automática**: conectar solo mecanismos de API/feeds/entrega cuya licencia permita descarga, conservación y reutilización. No publicar datos privados ni API keys en GitHub.

**Nota de persistencia:** esta decisión sustituye la interpretación de que FA360 deba concentrarse únicamente en la Primera y Segunda Federación españolas. La India, especialmente FC Goa, es un eje prioritario permanente del proyecto.
