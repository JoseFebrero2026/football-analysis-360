# FOOTBALL ANALYSIS 360° — CSU 4 (demostración 14/12/2026)

**Actualizado:** 5 de diciembre de 2026  
**Versión de trabajo:** explorador multicompetición y scouting ampliado  
**Rama:** `codex/csu-demo-14-diciembre-2026`  
**Estado de publicación:** **NO desplegado**, **NO fusionado con main**; se conservan intactos el acceso privado y GitHub Pages público.

## 1. Qué se ha implementado

### Explorador multicompetición
- Selección de liga, temporada (2026/27), club y rival dentro de un mismo contexto.
- Siete competiciones: LaLiga Primera/Segunda, Premier League, Bundesliga, Serie A, Ligue 1 e Indian Super League.
- Instantánea académica incorporada el 05/12/2026: **826 resultados** y **1533 citas del calendario** de open-matchday. No representan datos oficiales completos ni directos.
- Comparativas de clubes, forma de cinco partidos, puntos por partido, goles, tiros y córners con indicación de cobertura de estadísticas.
- Ficha prepartido editable, guardado de notas en navegador, exportación JSON y opción de impresión.
- Botón de consulta a la fuente pública; fallo de conexión no elimina la copia local.

### Scouting (novedad de CSU 4)
- Selección de equipo desde tarjetas clicables, disponible para los 20 clubes de LaLiga en el catálogo de resultados.
- **8 clubes de LaLiga con plantillas de referencia**: Racing 24, Barcelona 27, Real Madrid 26, Atlético 24, Athletic 30, Betis 27, Deportivo 26 y Málaga 28; **212 jugadores**.
- **FC Goa: 28 jugadores adicionales**, de fuente publicada por Indian Super League, con temporada por confirmar. **240 perfiles en total**.
- Búsqueda por nombre, posición y edad, siempre que esta última conste en el dato de origen.
- Selector de dos clubes diferentes y dos futbolistas, con comparación descriptiva y por 90 minutos solo si hay minutos y métricas con fuente/temporada/alcance comparables.
- Importación manual de CSV (máx. 2 MB, 2000 filas, sin subirlo a Supabase). Plantilla vacía con dorsal, partidos, fecha de extracción y alcance.
- Catálogo externo TheSportsDB experimental: el plan gratuito limita la lista de equipos y futbolistas a 10 por petición, puede no encontrar un club y requiere conexión/CORS. No se utilizará para justificar una plantilla completa.
- Todas las fichas de jugadores presentan nombre, club, demarcación, dorsal y fuente cuando se conocen. Los datos no confirmados quedan en blanco. No se han incorporado retratos sin derecho de uso.

### Caso de estadísticas verificadas: Málaga CF
- La web oficial del Málaga CF publica minutos, partidos y goles de sus futbolistas.
- Ejemplo de demostración: **Niño, 7 goles / 640 minutos (0,98 goles por 90)** y **Dotor, 2 goles / 898 minutos (0,20 goles por 90)**.
- Estos indicadores se normalizan mediante `goles * 90 / minutos`. Se presentan como descripción de dos jugadores de **posiciones distintas**, NO como ranking de calidad, pronóstico, radar avanzado ni comparación táctica de igual rol.
- La fuente oficial no acredita aquí que las métricas sean equivalentes a una base de eventos de LaLiga. **No se mezclan** con métricas de open-matchday ni se infieren xG, duelos, PPDA o pases progresivos.

## 2. Fuentes verificadas y atribución

| Plantilla | Fuente pública | Copia |
|---|---|---|
| R. Racing Club | https://www.realracingclub.es/jugadores | 05/12/2026 |
| FC Barcelona | https://www.fcbarcelona.es/es/futbol/primer-equipo/jugadores | 05/12/2026 |
| Real Madrid | https://www.realmadrid.com/es-ES/noticias/futbol/primer-equipo/actualidad/dorsales-del-real-madrid-para-la-temporada-2026-27-10-08-2026 | 05/12/2026 |
| Atlético de Madrid | https://www.atleticodemadrid.com/jugadores-primer-equipo/ | 05/12/2026 |
| Athletic Club | https://www.athletic-club.eus/equipos/athletic-club/2026-27/plantilla/ | 05/12/2026 |
| Real Betis | https://www.realbetisbalompie.es/first_team/squad | 05/12/2026 |
| RC Deportivo | https://www.rcdeportivo.es/es/depor | 05/12/2026 |
| Málaga CF | https://www.malagacf.com/malaga-club-de-futbol | 05/12/2026 |
| FC Goa | https://www.indiansuperleague.com/clubs/496-fc-goa-profile/squad | Copia previa; temporada por comprobar |
| Partidos y calendario | https://github.com/oladeeayo/open-matchday | 05/12/2026 |
| Directorio externo opcional | https://www.thesportsdb.com/documentation | Consulta manual |

Los conjuntos de open-matchday se destinan a **uso académico no comercial**, de acuerdo con su repositorio. Sus condiciones no prevalecen sobre las de los proveedores originales. No incluir contenido profesional privado, claves API ni capturas de vídeos ajenos en una página pública.

## 3. Guion de presentación (unos minutos de recorrido, sin entrar en cuenta privada)

1. **Portada CSU:** abrir `csu-demo/index.html`, leer objetivo y acceder al explorador.
2. **Análisis del rival:** LaLiga → R. Racing Club vs RC Deportivo, ficha de encuentro, forma, promedios, pregunta táctica y cuaderno editable.
3. **Data Analytics:** cambiar a «Data Analytics», consultar tabla derivada de la muestra y comparar los dos equipos.
4. **Scouting:** mostrar el mapa de clubes, ocho con fichas oficiales y doce pendientes, elegir Barcelona o Real Madrid y buscar un futbolista por nombre.
5. **Ejemplo de rendimiento:** pulsar «Abrir comparativa Málaga», comprobar Niño vs Dotor con minutos, goles y goles por 90. Abrir la fuente original desde una ficha.
6. **Comparativa entre clubes:** cambiar equipos A/B (p. ej. Racing / Deportivo) y seleccionar jugadores. Explicar por qué no aparece un radar si no hay métricas normalizables y homogéneas.
7. **India:** volver a la selección de liga, elegir Indian Super League y acceder a las 28 fichas documentadas de FC GOA; explicar que la temporada de esa plantilla se mantiene por confirmar.
8. **Conclusión:** fuente → dato → observación → decisión, trabajo futuro en eventos y evidencias de vídeo.

## 4. Comprobaciones automáticas realizadas en la rama

- Sintaxis JavaScript de `csu-demo/explorador.html`: válida.
- Los **ocho clubes de LaLiga cargan sus CSV** y los conteos de fichas coinciden: 24 + 27 + 26 + 24 + 30 + 27 + 26 + 28 = **212**.
- Los formularios de Scouting permiten seleccionar un club, sus jugadores y otro club para la comparación.
- FC GOA conserva **28 fichas** tras cambiar de LaLiga a India.
- Las métricas del ejemplo Málaga se calculan correctamente: **0,98** y **0,20** goles/90, sin división por cero ni valores NaN.
- Los jugadores de Racing y Deportivo pueden compararse descriptivamente, pero sin generar ratios por 90 cuando faltan minutos.
- Filtros de edad sin valores disponibles devuelven un resultado vacío explícito, no una edad inventada.

**Limitaciones pendientes:** no se ha probado aún la interfaz en navegadores físicos Safari/Chrome/iPad ni el PDF impreso, la consulta CORS a TheSportsDB ni la compatibilidad con proveedores privados. La instantánea del 05/12 será histórica para la presentación del día 14 si no se actualiza.

## 4 bis. Regresión reproducible

- Suite añadida: `tests/csu-scouting.test.cjs` (Node.js 22, pruebas sin peticiones de red externas).
- Verifica la apertura de LaLiga, los ocho recuentos de plantillas, el cálculo de goles/90 de Málaga, la comparación de distintos clubes sin métricas inventadas, FC GOA y el tratamiento de nulos.
- GitHub Actions se ha configurado para ejecutar la regresión cuando cambie `csu-demo/**`, `tests/**` o los motores existentes. La comprobación programática en este chat ha sido satisfactoria; una ejecución completa de CI solo se considera aprobada si GitHub muestra conclusión `success`.

## 4 ter. Demo integral en ChatGPT y archivo independiente (05/12/2026)

- **Vista de ChatGPT**: https://chatgpt.com/space/page_34669e32b3548191a5fa8d567cac30c1 . Se reemplazó la visualización inicial de dos ligas por otra que integra los siete CSV de resultados, sus siete calendarios y las nueve plantillas ya disponibles. La copia funciona con datos locales embebidos; la consulta remota de actualización se desactiva en ese contexto.
- **Archivo autónomo**: `csu-demo/FA360-DEMO-CSU4-AUTONOMA.html` . Es un único HTML con CSS, JS y los CSV integrados para guardar en Mac y abrir en Safari/Chrome sin servidor. Al descargarlo, utilizar el control de GitHub «Download raw file» (no confundir la vista de código con la web en ejecución).
- **Data Analytics visual**: gráfico SVG de goles a favor/en contra en los últimos ocho partidos disponibles por club y barras de cobertura para tiros, tiros a puerta y córners. Los datos se derivan de la instantánea; si no existen valores, se indica ausencia y no cero.
- **Pruebas reproducibles**: `tests/csu-offline.test.cjs` comprueba apertura offline de LaLiga, siete ligas, gráficos de cobertura y tendencia, Racing, Málaga y FC Goa, además de bloqueo de actualización externa. Ejecución GitHub Actions n.º 47551192359 concluida con `success`.
- **Limitación**: la correcta ejecución en simulación Node.js y la publicación de la visualización de ChatGPT no sustituyen una inspección visual real en Safari de Mac/iPad. La versión autónoma no sincroniza contenidos con Supabase y los CSV permanecen fechados en 05/12/2026.

**Importante:** versión pública `main` y GitHub Pages original sin modificar.

## 5. Próximo bloque técnico

1. Normalizar perfiles de jugadores e incorporar métricas individuales verificadas para más clubes de LaLiga, sin mezclar competiciones o temporadas.
2. Dotar a las fichas de enlaces a evidencias de vídeo autorizadas y a informes.
3. Revisar visualmente todas las rutas y exportación en Safari, Chrome y iPad.
4. Preparar una versión congelada para presentar el 14/12, publicándola **solo tras autorización**.

## 6. Archivos
- Portada `csu-demo/index.html`
- Aplicación `csu-demo/explorador.html`
- Fuentes `csu-demo/datos-publicos/*.csv`
- Plantilla de carga `csu-demo/datos-publicos/plantilla-scouting.csv`

**No actualizar `main` ni GitHub Pages público sin autorización expresa.**
