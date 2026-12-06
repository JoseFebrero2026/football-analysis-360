# FOOTBALL ANALYSIS 360° — Estándar de competición piloto ISL
**Versión:** 1.0 · **Corte verificable:** 06/12/2026 · **Demo CSU:** 14/12/2026.

## Principio técnico
La ISL es el **piloto funcional**. La profundidad del análisis depende de eventos y permisos realmente disponibles; **no** se equiparan ligas por inventar campos. Cada módulo declara *competición, temporada, fecha del corte, fuente, ID de partido y cobertura*.

## Cobertura comprobada y publicable
| Capa | ISL 2026/27 | ISL histórico 2021/22 | Estado operativo |
| --- | --- | --- | --- |
| Resultados, fechas y marcadores | 41 marcadores del archivo de la ISL, corte 05/12; FC Goa **7 partidos oficiales** (6 archivo + 1 conciliado al 06/12) | 115 partidos con eventos históricos | ISL actual con corte y cobertura parcial visible |
| Identidad y equipos | 13 clubes detectados en el archivo; solo **FC Goa** con escudo y paleta local confirmados | 11 clubes con eventos | Los demás con paleta neutra si no hay recursos licenciados/verificados |
| Plantillas | FC Goa: 28 nombres en copia pública fechada; **0/28** con métricas individuales verificadas | 293 registros individuales con eventos | No construir radares actuales |
| Red de pases | **Sin datos espaciales 2026/27** | Red agregada en los 11 clubes; 8.572 pases completados en Goa | Solo histórico |
| Mapa de calor y progresiones | **Sin coordenadas actuales** | 96 celdas espaciales por club y 5 carriles agrupables a 3. Goa: 2.909 progresiones (suma reconciliada) | Solo histórico |
| Remates y xG | **Sin evento individual 2026/27** | Goa: 312 remates y xG 29,559 en 20 partidos con eventos | Solo histórico |
| Vídeo | 15 enlaces del canal oficial ISL con metadatos revalidados, diversos tipos | Enlaces originales de archivo cuando estén disponibles | No se afirma que sean partidos completos ni se guardan cortes sin permiso |
| Sincronización vídeo-eventos | No confirmada | No confirmada con esos enlaces | Pendiente; no simular |

### Fuentes
- **Clasificación y crónica oficiales:** https://www.indiansuperleague.com/standings; https://www.indiansuperleague.com/news/fc-goa-punish-wasteful-mumbai-city-fc-with-two-late-goals
- **Archivo ISL actual:** `data/weekly:warehouse/live/leagues/IND_1_super-league.json`, proveedor open-matchday con upstream ESPN y licencia `informational-non-commercial`.
- **Histórico espacial:** StatsBomb Open Data (`hudl/open-data`), temporada **2021/22**, almacén `data/weekly:warehouse/historic/isl-2021-22/teams.json`.
- **Plantilla FC Goa:** `data/weekly:warehouse/live/players/rosters/goa.json`, fotografía de archivo; revisar vigencia.
- **Vídeos:** `data/weekly:warehouse/videos/isl-catalog.json`, metadatos del canal oficial YouTube ISL.

## Contrato de extensión para otras ligas
Se reutilizará este mismo contrato de datos por cada campeonato:

1. **Identidad:** `competition_id`, `season`, `club_id`, `match_id`, `source_provider`, `source_url`, `snapshot_at`.
2. **Resultados:** marcadores con identidad de competición, ronda y fecha, con estado final y conciliación con la clasificación cuando exista.
3. **Jugadores:** roster, identificadores originales y fecha de captura; minutos y métricas **nulos** si no existen.
4. **Eventos:** localización de pases y receptores, remates y xG solo de eventos originales del periodo. Si no existen, mostrar estado **No disponible**.
5. **Vídeo:** enlaces, tipo de publicación, derechos y sincronización; no asumir permiso de descarga, copia o recorte.
6. **Cobertura:** estados `official-verified`, `partial-snapshot`, `historic-only`, `unavailable`. **No comparar como equivalentes dos equipos con distinto alcance temporal ni distintas métricas.**
7. **Escudo y paleta:** recursos verificados/licenciados por equipo; fallback neutro cuando falte identidad corporativa.

### Orden sugerido de extensión
- **Primera Federación (G1 y G2):** primero resultados fiables y exportaciones a las que se tenga acceso legítimo; ampliar eventos si existe licencia.
- **Segunda Federación (5 grupos, prioridad G1):** cobertura de resultados por grupo y temporada; eventos solo según disponibilidad.
- **Otras ligas:** aplicar exactamente el contrato, sin ocultar brechas de cobertura.

## Prueba de la demostración
Abrir `piloto-isl.html`, comprobar FC Goa actual con su **corte oficial al 06/12**, seleccionar otro club y observar **muestra parcial**; abrir Goa en el laboratorio de 2021/22 y cambiar a otro equipo, comprobar que el escudo utiliza fallback cuando no está verificado; abrir enlaces del canal ISL. En la charla, **nunca** se debe decir que esas redes y mapas históricos reflejan FC Goa 2026/27.

**Limitación operativa:** sin datos de evento actuales ni permiso de vídeo, el módulo de análisis espacial actual no puede afirmar patrones tácticos reales de la temporada 2026/27.

## Ampliación de actualidad · 06/12/2026

Se añade `data/verified/isl-goal-events-2026-12-06.json`: nueve fichas oficiales de Matchcentre (cinco de Odisha y cuatro del 5–6 de diciembre), 28 goles con lado beneficiario, minuto, descuento y propia puerta. Los minutos se toman de la cronología oficial, no de textos de prensa; la ficha Goa–Mumbai indica 77′ frente a 78′ en crónica. El 0–0 acredita ausencia de goles, no ausencia de otras acciones. El enlace a cada ficha se conserva y no se copian narraciones ni imágenes. Los nombres son etiquetas de la ficha, no vinculaciones de identidad entre proveedores.

Se contrastan los marcadores del archivo hasta 06/12 con las nueve fichas usando fecha, local/visitante y equivalencias explícitas FC GOA/FC Goa, Churchill Brothers/Churchill Brothers SC, Inter Kashi FC/Inter Kashi. En el archivo semanal observado (41 marcadores) cinco de las fichas ya estaban presentes y cuatro eran nuevas. La interfaz calcula la unión en lectura (45 marcadores al corte observado), conserva procedencia y bloquea la suma si detecta un conflicto. No se modifica la rama semanal ni se afirma cobertura oficial completa; no se congela la posición en la clasificación por diferencias temporales entre páginas. El snapshot previo de FC Goa conserva su alcance original.

Próximo rival: Odisha FC–FC Goa, 09/12/2026, calendario oficial. Odisha: 5 PJ, 0 V, 2 E, 3 D, 5 GF, 8 GC, 2 puntos, conciliados con clasificación consultada; 3 goles encajados en 1–15 y 3 en 76–90+. Una propia puerta a favor no se atribuye como gol a un futbolista de Odisha. Gráfica de seis franjas, goleadores y cronología por partido en `piloto-isl.html#actualidad`, con selector de clubes de la muestra. No hay afirmación de causas tácticas ni coordenadas actuales. Sin nueva consulta privada, nuevas descargas de PitchAPI o escrituras en Supabase. Se añaden nueve pruebas automáticas; pendiente verificar visualmente navegador real. Los avances de vídeo siguen separados.

## Estudio de alineaciones de Odisha · 06/12/2026

Se conserva `data/verified/odisha-lineups-2026-12-06.json`, vinculado a los cinco IDs oficiales ya registrados. Once publicado por encuentro (NorthEast: Squad oficial corroborada nominalmente por Scoretable, no afirmación independiente de titularidad), dos sistemas 4-2-3-1 y uno 3-4-3 coincidentes entre publicaciones secundarias; discrepancias 4-3-3/5-3-2 y 4-3-3/4-4-2/4-2-3-1 se muestran sin campo posicional. Los 20 cambios en cuatro cronologías oficiales incluyen 13 desde 76′; se conserva N/D en el quinto. Marcador previo derivado de goles oficiales, N/D si comparten minuto. Los dorsales identifican etiquetas en esta muestra, no jugadores globales ni minutos. Estadísticas de Scoretable para cuatro partidos, con cifras alternativas discrepantes de FootballHours/ESPN y Ligatable en los dos primeros: no se agregan ni se considera que sus definiciones sean equivalentes. No se añade el quinto sin fuente de la serie. Cada dato enlaza la página original; no se copian narraciones ni fotos. No se atribuyen posiciones exactas ni patrones tácticos sin vídeo. Ocho pruebas; pendiente comprobación visual en navegador y actualización posterior mediante nueva evidencia; no se escribe en Supabase ni en el almacén semanal.

## Informe prepartido visual de Odisha FC · 06/12/2026

Nuevo acceso `informe-rival-odisha.html` desde piloto ISL y centro de informes de la presentación. El informe se genera a partir de las evidencias versionadas de goles, alineaciones y del nuevo catálogo `data/verified/odisha-media-2026-12-06.json`. Usa identidad visual FC Goa del recurso existente de informes; no atribuye autoría ni aprobación a su cuerpo técnico. Siete secciones: panorama y goles por franjas, estructuras, cronologías, cambios y datos colectivos por fuente, ocho fases y preguntas de análisis, agenda de vídeo, trazabilidad. Vista responsive e impresión nativa A4 horizontal. No se ha generado ni verificado un PDF binario o su paginación real en navegador.

El catálogo conserva cinco enlaces de MG Indian Super League verificados por metadatos el 06/12: cuatro publicaciones tituladas Full Replay y un enlace de retransmisión Odisha–Bengaluru. No se ha reproducido ni descargado ningún partido. No se crean marcas temporales YouTube, capturas, cortes ni coordenadas inferidas. Las descripciones oficiales de Punjab–Odisha (gol de cabeza tras córner) y Odisha–NorthEast (penalti rival en el descuento sin gol) se atribuyen explícitamente a esas descripciones. Se conserva el minuto 74 de Matchcentre ante Mohun Bagan frente al 68 de la descripción oficial; también la discrepancia en tiros de ese encuentro y en tiros/posesión de NorthEast. No se sustituyen cifras del origen ni se promedian. El modelo valida corte, partido, balance, vídeo y referencias antes de construir gráficos. Los minutos son de juego, no de vídeo. Las preguntas por fase son hipótesis para verificar, no conclusiones tácticas. Las tres evidencias del corte permanecen versionadas y el informe recalcula las cifras; actualizar exige incorporar y validar un nuevo corte, no simular sincronización en directo. Sin escrituras en Supabase ni nuevas solicitudes PitchAPI. Ocho pruebas nuevas.

## Agenda audiovisual conectada al cuaderno · 06/12/2026

El adaptador reutiliza el informe validado y el modelo de dossier V2 de `demo-ipad`. El informe y su sección de vídeo enlazan a `demo-ipad/index.html?vista=rival`; el usuario pulsa Cargar agenda Odisha · 06/12. Se generan 34 referencias documentales: 13 goles (incluida una descripción de córner sin duplicarlo), 20 cambios y un penalti fallado descrito en la fuente audiovisual. Dos referencias tienen bloque ABP por descripción de fuente, 32 quedan sin clasificar. Las ocho fases conservan observaciones, preguntas de revisión y estado pendiente. No se convierte una sustitución o gol en una clasificación táctica automática.

Cada referencia conserva ID del partido, minuto/añadido, fuente, vídeo original, marcador cuando se acredita y borrador Reportado por fuente. Los minutos de juego no se copian a las marcas de reproducción. El corte tiene ID estable: reabrirlo selecciona el dossier existente, conservando ediciones, planes y marcas; no se reemplazan otros dossiers. Se reutiliza el almacenamiento local V2 y su respaldo JSON. Un fallo de guardado deja la sesión y el mensaje explícito; no se escribe en Supabase ni se publican notas privadas. No hay sincronización entre dispositivos.

Desde la referencia sin intervalo, Abrir vídeo y marcar referencia carga el original sin marcas inferidas (mediante el visor YouTube existente). Tras visionar, el analista marca IN/OUT con los controles actuales y pulsa Crear acción; se solicita confirmar la correspondencia y se adjunta el intervalo a la misma referencia sin duplicarla. Se valida la identidad exacta del vídeo y el intervalo; se conserva el estado de revisión y las marcas no prueban una fase táctica. Si ya hay intervalo se utiliza el editor existente. Se mantienen los límites de disponibilidad de YouTube, el reloj del partido y la lista de secuencias ya implementados. No se extrae vídeo protegido ni se afirma visionado, sincronización o cortes automáticos completados. Ocho pruebas nuevas; pendientes prueba real de navegador/reproductor y persistencia en iPad.
