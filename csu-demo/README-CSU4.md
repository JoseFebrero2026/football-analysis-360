# CSU 4 · Explorador multicompetición (candidata de demostración)

**Proyecto:** FOOTBALL ANALYSIS 360° — «Del análisis a la toma de decisiones»  
**Fecha de trabajo:** 5 de diciembre de 2026  
**Exposición:** 14 de diciembre de 2026  
**Estado:** desarrollado y comprobado de forma programática en la rama `codex/csu-demo-14-diciembre-2026`; **no desplegado en GitHub Pages ni fusionado a `main`**.

## Acceso a los archivos
- [Portada de la demostración](./index.html)
- [Explorador por liga, equipo y rival](./explorador.html)
- [CSV de ejemplo vacío para importar scouting](./datos-publicos/plantilla-scouting.csv)

## Recorrido propuesto para la exposición
1. Abrir la portada CSU y pulsar «Explorar ligas y equipos».
2. Seleccionar «España · LaLiga EA SPORTS» → «R. Racing Club» → «RC Deportivo». El formulario propone ese emparejamiento a partir del calendario almacenado (fecha registrada: 2026-12-05).
3. Mostrar la comparativa: partidos de muestra, puntos, promedio goleador, forma reciente, contexto de localía y enfrentamientos directos existentes.
4. Redactar una observación en la fase «Momentos con balón» del cuaderno táctico, guardarla **solo en el navegador** y exportar el informe JSON. Mostrar el botón «Imprimir vista» para generar PDF desde el navegador.
5. Cambiar a «Data Analytics». Comparar equipos y verificar que las tablas se calculan sobre los CSV de la competición y no se presentan como clasificación oficial.
6. Cambiar a «Scouting». En Racing se carga un directorio descriptivo de **24 jugadores** obtenido de la web oficial del club. Los perfiles no contienen métricas individuales inventadas.
7. Cambiar la liga a India · ISL. Se propone FC GOA y su rival de calendario disponible. En Scouting se cargan **28 fichas descriptivas** publicadas en el portal de ISL; la temporada de esa plantilla se indica como pendiente de confirmar.
8. Opcional: «Actualizar liga» solicita CSV actuales de open-matchday. Si falla la red o CORS, la copia local permanece disponible. La fecha de consulta en línea sustituye la etiqueta de instantánea únicamente cuando la operación se completa.
9. Mostrar «Fuentes» y explicar que xG, pases, duelos y mapas de calor se añadirán cuando exista dataset de jugador/eventos verificable y permiso de uso.

## Contenido integrado
- 7 competiciones: LaLiga Primera/Segunda, Premier League, Bundesliga, Serie A, Ligue 1 e Indian Super League.
- Instantánea de 05/12/2026: **826 resultados** y **1.533 encuentros de calendario**. Esta cantidad refleja registros archivados, no cobertura total ni garantía de veracidad.
- Clubes únicos encontrados al cargar competición: LaLiga 20, Segunda 22, Premier 20, Bundesliga 18, Serie A 20, Ligue 1 18 (alias `Stade Rennais` estandarizado a `Stade Rennais FC`), ISL 13.
- Ficha dinámica y comparaciones de dos equipos con seguimiento de origen.
- Roster de referencia del Racing y FC Goa, ambos sin fotografías, estadísticas individuales ni edades no verificadas.
- Filtros de jugadores por texto, demarcación y edad **cuando existe la edad en la fuente**.
- Importación CSV en navegador (máximo 2 MB; máximo 2.000 filas) y comparación por 90 minutos solo cuando dos fichas disponen de minutos y métricas bajo fuente y temporada coincidentes.
- Cuaderno del analista para observaciones manuales por momentos con balón/sin balón, transiciones y ABP. Guardado local opcional y exportación JSON; sin sincronización con Supabase.

## Fuentes y permisos
- Resultados y calendario: [open-matchday](https://github.com/oladeeayo/open-matchday), compilación pública académica/no comercial. La colección **no es oficial de cada liga**. Atribución y términos: [DISCLAIMER](https://github.com/oladeeayo/open-matchday/blob/master/DISCLAIMER.md). No reutilizar como servicio comercial ni dar por vigente sin contrastar.
- Racing: [ficha de jugadores del Real Racing Club](https://www.realracingclub.es/jugadores).
- FC Goa: [plantilla publicada por Indian Super League](https://www.indiansuperleague.com/clubs/496-fc-goa-profile/squad). Temporada no validada de manera independiente.
- Consulta externa experimental de jugadores: [TheSportsDB](https://www.thesportsdb.com/documentation), con límites del plan gratuito. No promete plantillas completas.
- Los datos contractuales y claves de Sportian/Supabase nunca se incorporan a esta demostración.

## Validaciones en el 5 de diciembre
**Validaciones ejecutadas programáticamente con datos archivados reales:**
- Sintaxis JavaScript del explorador compilada sin error.
- Las siete competiciones cargan sus ficheros de resultados y calendario con conteos esperados.
- La ficha de Racing / Deportivo aparece al abrir LaLiga. Racing: 14 PJ, 20 puntos; RC Deportivo: 14 PJ, 15 puntos. Cotejado con la ficha oficial de la jornada 15 en LaLiga.
- FC GOA carga y selecciona Mumbai City FC desde el calendario ISL archivado.
- El catálogo Scouting contiene 24 Racing y 28 FC Goa; los perfiles sin edad no pasan el filtro de edad.
- Se ha resuelto la discrepancia `Stade Rennais` / `Stade Rennais FC` entre ficheros de Ligue 1.

**No equivale a validación integral:** falta revisión manual del HTML en Chrome, Safari y iPad (incluida la impresión), prueba real de CORS y de la API externa de jugadores. Antes de presentar, realizar el recorrido completo en el dispositivo y con internet deshabilitado. Los datos pueden quedar obsoletos entre el día de la copia y el día 14.

## Decisión de versión
Mantener `main` y la web pública inalterados. Continuar el trabajo de contenido y validación en la rama CSU. No publicar CSV de proveedores privados. Actualizar la copia externa manualmente y mostrar siempre la fecha.

