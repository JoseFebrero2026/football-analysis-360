# CSU 8 · Buscador exploratorio de candidatos (v1.0)

## Flujo
Data Analytics → Comparador ISL → cargar temporada → seleccionar función de búsqueda → Buscador de candidatos. Reutiliza en memoria la misma lectura de Supabase que el comparador. No solicita otra API, no almacena datos privados en GitHub ni modifica Supabase. Selección de club observado, nombre/ID, mínimo de minutos opcional (0 por defecto) y hasta tres umbrales por 90 minutos del catálogo de perfiles. Cada umbral selecciona explícitamente una definición de métrica y una convención de exposición.

Se muestran tres categorías: incluidos por los filtros, datos insuficientes y no cumplen algún requisito demostrado. Cuando falta un valor, una definición no es equivalente o la cobertura de las filas es incompleta, se mantiene como pendiente, nunca se inventa un cero. Un incumplimiento probado de otro requisito puede justificar exclusión. Las categorías no son puntuaciones deportivas. Si no se establecen umbrales, el listado es simplemente el universo observado que satisface filtros de identidad/minutos. Orden alfabético; no hay ranking automático. Resultados paginados. Preselección manual de dos a cinco jugadores y envío al comparador existente.

## Alcance
El perfil de búsqueda selecciona indicadores; no confirma que el candidato ocupe esa posición o desempeñe ese rol. El adaptador actual no acredita posición/edad/pie/contrato; no se ofrecen filtros ficticios. Club observado significa que el jugador tuvo registros en él; sus cifras agregadas corresponden a toda la muestra de temporada, incluso después de un traspaso. Los registros sin minutos conocidos pueden no estar presentes en la lectura normalizada; no se afirma cobertura exhaustiva de jugadores. La búsqueda usa exclusivamente una sesión, temporada y competición, no cruza con 2021/22 ni adjudica equivalencias entre fuentes sin auditoría. Los datos avanzados no disponibles no penalizan los requisitos básicos. La selección manual puede incluir candidatos pendientes para revisión; no certifica el rol ni la calidad.

## Validación
node --test tests/candidate-search-engine.test.mjs tests/player-comparison-policy.test.mjs tests/player-role-profiles.test.mjs
Pruebas sintéticas aisladas: ausencias, cero, mínimos/máximos, equivalencias, cobertura, clubes previos, filtros, orden, roles y separación temporal. Pendiente comprobar interfaz y alcance de datos recientes con sesión autorizada de Supabase. No se incorpora ningún dato ficticio de jugadores a producción.
