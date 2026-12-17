# Selección de muestra ISL · 17/12/2026

- Informe de rival: todos los partidos disputados (por defecto), últimos cinco, últimos tres y un único encuentro.
- Visor interactivo: añade todos los disputados, últimos cinco y últimos tres; conserva calendario y selección manual.
- Selección cronológica del mismo club/competición/temporada; se excluyen pendientes en las tres ventanas automáticas.
- Se suman redes dirigidas por ID de jugador y pareja; localización ponderada por número de pases, limitada a ventanas hasta primera sustitución.
- Los remates preservan autor, minuto y acta; las rejillas solo se suman tras validar identidad y SHA-256; los carriles cuentan acciones del último tercio, no ataques ni progresiones.
- Las cifras oficiales de temporada permanecen separadas de las métricas de muestra. ABP y referencias audiovisuales respetan la selección visible.
- Pruebas locales de rival y ABP: 10 correctas, incluyendo 13 clubes y tres muestras; nuevas pruebas de regresión de selección y navegador incorporadas para CI. El binario Chromium del entorno local no estaba disponible; no se declara validación visual local.
- Corte de eventos de red/remate: 14/12/2026. No implica actualización de fuentes desde ese corte.

- Integración de los resultados diarios: 55 encuentros disputados al 16/12. En los dos encuentros posteriores al corte espacial, el resultado ocupa su lugar en la selección, pero los remates, redes y mapas son N/D. Prueba reproducible con copia de la fuente diaria de 17/12 en tests/fixtures. Si la fuente diaria no está accesible, el informe indica el corte local de 14/12.
- Validación adicional local del visor: 39 selecciones (13 clubes x 3 intervalos) con resultados diarios y calendario. En Goa: 9/5/3 partidos, 135/71/46 remates localizados.
