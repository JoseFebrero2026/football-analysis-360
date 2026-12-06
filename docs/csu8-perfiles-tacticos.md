# FA360 · Perfiles tácticos de scouting v1.0 (CSU 8)

Se incorpora un catálogo de 17 perfiles por función y un perfil general. Selección de 2 a 5 futbolistas en el comparador ISL (2025/26 o 2026/27). El perfil elegido es el objetivo de búsqueda, no una posición ni un rol verificado del futbolista. Las estadísticas siguen siendo de la muestra de partidos almacenados, no necesariamente de todo el calendario oficial.

## Metodología
Cada ficha de perfil declara:
- Demarcación y función buscada.
- Indicadores de base y avanzados, seleccionados del contrato de datos vigente. No se asignan pesos ni puntuaciones globales.
- Evidencias complementarias que el adaptador todavía no integra (N/D), con atención especial a métricas de portería, duelos, centros, regates, precisión, tracking y movimientos sin balón.
- Visualizaciones prioritarias y una pauta de lectura contextual.

Se conserva el protocolo multifuente: mismos periodos, definiciones, convención de minutos y cobertura de cada indicador; cero solo cuando consta. Las barras por 90 minutos se muestran únicamente cuando todas las fuentes/definiciones son comparables. Los valores avanzados no disponibles no penalizan el rendimiento. El criterio provisional de 450 minutos continúa siendo una advertencia, no una calificación. La selección de un perfil no acredita el rol, no filtra por una demarcación sin datos contrastados y no permite clasificar jugadores.

## Estado
17 perfiles específicos + general, comparador de 2–5 jugadores, tablas y barras de métricas seleccionadas, advertencias y necesidades de datos por rol. La taxonomía es una propuesta inicial de diseño FA360, no un modelo científicamente validado. Se necesita comprobar el rol real por alineaciones, eventos y vídeo; después definir población de referencia, intervalos de incertidumbre y criterios de rendimiento por posición antes de cualquier valoración o ranking. Sin equivalencias entre fuentes documentadas ni nuevos registros individuales importados.

## Verificación
node --test tests/player-role-profiles.test.mjs tests/player-comparison-policy.test.mjs
Las filas de las pruebas son sintéticas y no son datos de jugadores publicados.
