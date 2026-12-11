# CSU14 — Competición y temporada del análisis

## Decisión funcional

José Ángel aclaró el 11/12/2026 que necesita separar **liga, copa y competición continental del mismo equipo**. El selector de competición conserva el club al cambiar entre los torneos del proyecto de India; elimina los partidos y el jugador elegidos, e invalida las respuestas pendientes. «Todos» comprende únicamente la competición y temporada seleccionadas.

El número elevado del calendario ISL no era una mezcla con copas: el corte revisado contenía 156 encuentros de 2026/27 (48 con resultado y 108 pendientes). El octavo resultado de Goa es Odisha–Goa del 09/12/2026, identificado por la fuente oficial como partido 46 de la ISL. Los partidos sin resultado permanecen separados de la evidencia espacial y no aportan ceros a las medias.

## Competiciones del selector

| Ámbito | Estado en este visor | Conducta |
| --- | --- | --- |
| Indian Super League | Calendario y evidencia espacial parcial incorporados | Recalcula uno, varios o todos los partidos del ámbito |
| AIFF Super Cup | Sin registros incorporados | Conserva el equipo de estudio y muestra N/D |
| AFC Champions League Two | Sin registros incorporados | Conserva el equipo de estudio y muestra N/D |
| AFC Challenge League | Sin registros incorporados | Conserva el equipo de estudio y muestra N/D |
| Premier League de Libia | Campogramas sin evidencia incorporada | Mantiene el enlace al módulo libio; limpia el club de India |

Los identificadores del catálogo son claves internas de navegación, no IDs de proveedores. Los 13 clubes disponibles en copa/AFC son sujetos de estudio del proyecto de India; su presencia en el selector no acredita participación en cada torneo. El visor no descarga ni utiliza archivos ISL cuando se accede directamente a un torneo sin datos. Un ID de partido ISL forzado en un ámbito de copa/AFC se rechaza.

## Temporadas

- 2026/27: ámbito actual de cada torneo. Toda fila normalizada mantiene competición y temporada, y se valida su fecha.
- 2021/22: archivo histórico ISL independiente, accesible mediante el selector de temporada. Se abre su visor y se pide escoger un club histórico. La vuelta al análisis actual limpia las identidades y partidos anteriores.
- No se presentan 2024/25 ni 2025/26 como archivos espaciales públicos disponibles.
- Una temporada desconocida o duplicada en la URL produce un estado sin datos, sin sustituirla silenciosamente por la actual.

Las fechas de enero a junio de 2027 pertenecen a la misma temporada 2026/27. El filtro utiliza la temporada deportiva y el intervalo validado, no únicamente el año natural de la fecha.

## Fuentes contrastadas

- [Odisha–Goa, ISL, 09/12/2026](https://www.indiansuperleague.com/matchcentre/194679).
- [Calendario oficial AIFF, Indian Super League 2026/27](https://www.the-aiff.com/calendar?competition_id=2305).
- [AIFF Super Cup](https://www.the-aiff.com/competitions/super-cup). La página consultada describe la edición 2025/26; no se ha trasladado ese calendario a 2026/27.
- [AIFF, sorteo AFC Challenge League, 20/08/2026](https://www.the-aiff.com/article/fc-goa-drawn-with-qadsia-fortis-regar-tadaz-in-afc-challenge-league-group-stage). Confirma la fase preliminar ACL Two y el posterior acceso de Goa a Challenge League 2026/27. No se han importado encuentros ni mapas desde esta noticia.
- Archivo StatsBomb incorporado en `data/weekly/warehouse/historic/isl-2021-22/`: se comprueba la temporada de la cabecera y de todos los equipos antes de dibujar.

## Regresiones

Las pruebas del motor comprueban fuentes de otra temporada, fechas de los dos años de una campaña, ámbitos de copa/AFC vacíos, conservación del club y rechazo de selecciones ISL reetiquetadas.

Las pruebas de navegador comprueban URL y recarga, respuesta tardía tras cambiar de ámbito, selección de los tres torneos, vuelta a ISL, ausencia de consultas ISL al abrir directamente un torneo sin datos, controles a 390 px y navegación al archivo histórico. El calendario de aceptación sigue siendo sintético y está identificado como tal; las rejillas actuales y el resumen histórico se leen sin alterar sus estadísticas.

Los resultados de CI, las capturas y la comprobación de los archivos publicados se registran en la PR de esta versión. No se modifica la cobertura deportiva por añadir el selector.
