# FOOTBALL ANALYSIS 360° — CSU14: control de versión y ensayo público

Revisión: **11 de diciembre de 2026**. Presentación: **14 de diciembre de 2026**. Congelación de contenido prevista: **12 de diciembre**.

## Referencia de partida y alcance de esta revisión

La referencia de India previa a Libia es **PR #117**, commit `7ee1c835c7b285d2826987acf2915bae7cd62a30`, con 619 pruebas de CI superadas y Pages publicado. La **PR #118** añade el módulo único de Libia en `49a1d48b018c4c09373a07c2189c4e40c3261b6c`. Las revisiones posteriores registran en su PR el commit, CI y publicación. Publicar una página no acredita que el vídeo se haya reproducido ni que el recorrido se haya ensayado en el Mac del usuario.

La referencia publicada de estudios reutilizables es **PR #121**, integración `2c0697ea7bd4d96ec7a018f547b0a5a892a25a7d`: candidato `f67a6d80666cdf411bbecc37cac38df3f9485519`, CI #536 con **708 pruebas superadas, ninguna omitida**, Pages #49 y comprobación de la selección pública Goa–Kerala / Mohun Bagan–Odisha. Los PDF de ese candidato fueron revisados visualmente: Goa, cinco páginas A4; Mohun–Odisha, cuatro. La revisión de acceso desde clubes debe añadir su propia CI y comprobación publicada, sin sustituir el ensayo físico en Mac.

La referencia publicada al iniciar esta revisión es **PR #129**, integración `fb4f06b25bbc8b0531084d0e305042e8ea204cc2`, candidato `974e7b0d14723722928330be37fa9327858a5cdb`. CI #557, segundo intento, y CI #558 en main: **820 pruebas aprobadas, sin fallos ni omisiones**; Pages #56 publicado. Incorpora la base por PJ en cifras, barras, dos ejes e informes, sobre el comparador de jugadores de campo y porteros ya publicado. El primer intento de CI #557 tuvo un fallo de arranque del navegador en otra prueba; se repitió el trabajo con el mismo código y pasó. Los informes de dos y cinco jugadores fueron revisados y la comparación de porteros se comprobó en la web publicada.

La rama de demostración es `release/csu14-demo-2026-12-14`. El respaldo inicial `backup/csu11-stable-main-2026-12-08` corresponde a `f83fbbfe22274fa95ebc8654262a16a69c6964dc`; debe conservarse como referencia histórica, no confundirse con la versión publicada el 11/12.

La **PR #130** hizo visible el guion en portada, conservó jugadores, métrica, base y origen al abrir «Elegir otro partido» desde Scouting o Directorio y amplió el preflight de publicación al comparador y su colección validada. Candidato `685e4b2b54f48ecdcaa935de3a22deff4e6f0633`, integración `94d443ea318fc2fc3d211d5e0b86b027e00fc6de`: CI #559 y #560 con **822 pruebas aprobadas, sin fallos ni omisiones**; Pages #57 correcto. Se comprobaron los archivos públicos y el recorrido de ida y vuelta. El respaldo actualizado `FA360_Demo_14D_Respaldo_Actualizado_2026-12-11.pdf` tiene 13 páginas y fue guardado y revisado. El ensayo físico en Mac, la reproducción y la impresión desde ese equipo siguen pendientes de comprobación.

La **PR #131**, integración `c137f9d1e55f8677a4bcb6a44df47260832949d6`, corrigió el reintento tras el error 5 y la conservación del diagnóstico al ocultar la página. CI #561 y #562: **823 pruebas aprobadas, sin fallos ni omisiones**; Pages #58 correcto y seis recursos públicos idénticos al commit. Su alcance está en `docs/qa/CSU14-REINTENTO-VIDEO-2026-12-11.md`. No identifica la causa del síntoma del Mac ni convierte las ventanas documentales en acciones verificadas.

**Corrección solicitada el 11/12:** Estudio de partido debe permitir elegir todos los encuentros del equipo. La revisión conecta los resultados diarios y el calendario semanal al selector, conservando el catálogo avanzado como disponibilidad independiente. Goa tiene 24 registros en la consulta observada (ocho con resultado y 16 sin resultado). La identidad, las fechas, la degradación de cobertura y la validación se documentan en `docs/qa/CSU14-SELECTOR-PARTIDOS-POR-EQUIPO-2026-12-11.md`; el resultado del candidato y la publicación se registran en su PR.

**Prioridad del 10/12:** la incorporación de Libia no reduce la preparación del día 14. Su página, sus fuentes y su motor mantienen un ámbito propio; los cálculos y procesos diarios de India se conservan. Por indicación del usuario, el trabajo de vídeo y publicidad se retoma el 11/12. El piloto estadístico no depende de esa revisión audiovisual.

**Prioridad del 11/12:** cerrar el recorrido público y un respaldo legible sin conexión. La investigación de minutos continúa como candidata; no se mezclan minutos de otro proveedor con las cifras oficiales del comparador.

## Itinerario público prioritario — 10 a 12 minutos

| Paso | Ruta y acción | Evidencia y límite que se explica |
|---|---|---|
| 1. Resultados actuales | Desde `presentacion-csu14.html`, abrir `piloto-isl.html#actual`, elegir un club y mostrar su balance diario. | Último resultado incluido, consulta del archivo y fuentes de los marcadores. Las estadísticas avanzadas y los goles por franjas tienen cortes propios. |
| 2. Rival y comparación colectiva | Abrir el Rival del club seleccionado y comparar dos equipos en `demo-csu5.html#compare`. | El balance y la interpretación siguen al mismo club. Los mapas identifican su partido y cobertura; N/D cuando faltan eventos. |
| 3. Jugadores actuales | Abrir `scouting.html#islCurrentPlayers` y consultar cifras, club, posición documentada y fuente. Mostrar los grupos de campo y porteros. | Totales publicados de cada categoría y sus PJ. La colección no es el censo completo de la liga; los minutos ausentes permanecen N/D. |
| 4. Nemil y Chiki | Usar «Comparar Nemil y Chiki», elegir remates y base por PJ; revisar cifras, barras, dos ejes y preguntas para el cuerpo técnico. | Cada tasa divide el valor por los PJ publicados para esa métrica. No equivale a por 90 minutos ni acredita una exposición común por minutos. Las preguntas orientan el visionado. |
| 5. Caso profesional | Abrir `caso-goa-kerala.html`: comparar las partes, filtrar remates por equipo, jugador, mitad y marcador previo, y consultar el contexto individual y la propuesta de trabajo. | Es un estudio de un partido identificado. Se distingue dato, estimación de xG e hipótesis; los totales no se ajustan por tiempo en cada marcador y la propuesta queda condicionada al visionado. |
| 6. Entrega al técnico | Usar «Volver a la comparación de temporada» y «Preparar informe para el técnico». Revisar las cifras, la pregunta de observación y la aplicación condicionada; añadir valoración propia si procede e imprimir o guardar PDF. | Se recuperan los mismos jugadores, métrica, base y módulo de origen. La vista previa captura esa comparación, con numeradores y PJ por categoría, fechas, fuentes y N/D; cambiar después la página de origen no altera el informe abierto. |

**Entrada pública que se debe compartir:** <https://josefebrero2026.github.io/football-analysis-360/presentacion-csu14.html>. La raíz del sitio abre el espacio privado. El guion está visible en `#guion-demo`, fuera de las herramientas plegadas, y sus ejemplos abren explícitamente la base por PJ.

**Ampliación de porteros:** Gurmeet Singh, Nora Fernandes y Albino Gomes; paradas totales y por PJ. Las porterías a cero ausentes siguen N/D y el informe distingue las métricas de portero de las de campo. No se calcula porcentaje de paradas sin tiros recibidos a puerta ni paradas por 90 sin minutos.

**Recorrido contextual adicional:** elegir Kerala u Odisha en ISL Piloto o Rival, abrir su tarjeta «Estudios de partido» y regresar a la misma ficha. El estudio inicia el mapa de remates y la pareja de jugadores en el club elegido, también si es visitante. El marcador y los recuentos de cobertura siguen siendo del encuentro completo. Cambiar a un partido ajeno al club muestra el encuentro completo y conserva un retorno explícito a la ficha de origen. Un club sin estudios no hereda el caso Goa.

**Entrega de mapas individuales:** en Rival, abrir «Ver mapas individuales del equipo», elegir un partido y dos jugadores y pulsar «Preparar informe de esta comparación». La vista previa conserva la pareja y el encuentro con dos mapas a escala común, distribución por franjas, fuente y límites. No equivale al informe de estadísticas de temporada. La aceptación y la revisión del PDF se documentan en `docs/qa/CSU14-INFORME-MAPAS-2026-12-10.md` y en la PR correspondiente.

**Ampliación opcional:** comparador histórico, seguimiento y planificación privados. Solo entran en un ensayo ampliado cuando se hayan comprobado previamente la sesión autorizada, la cobertura y el guardado. No forman parte del recorrido público anterior.

**Libia como ampliación opcional:** el selector «Ligas del proyecto» abre `liga-libia.html`. Su clasificación por grupos, muestra estadística de jugadores y registros de plantilla tienen coberturas distintas y visibles. No sustituye el recorrido de India anterior. La revisión de comparaciones y minutos figura en `docs/qa/CSU14-LIBIA-COMPARACIONES-2026-12-10.md`.

**Entrega de comparación de equipos de Libia:** desde la portada, «Del análisis al informe» permite elegir dos clubes de Libia y preparar su informe de una página. Conserva grupos, PJ, balance, tasas por partido, ajustes y fuentes. La pareja puede recuperarse desde el enlace del PDF. El nuevo recorrido y la corrección del contexto colectivo de India se documentan en `docs/qa/CSU14-ENTREGA-COMPARACIONES-2026-12-10.md`; su aceptación del candidato se registra en la PR, sin sustituir el ensayo físico en Mac.

## Contingencia de acceso y datos

- El Piloto recupera los nombres de los clubes desde el diario validado si la copia semanal falla o no ofrece un catálogo utilizable. Ese respaldo habilita la elección y el acceso a Rival; no sustituye los balances archivados ni cambia el corte de goles del 06/12.
- Si tampoco hay diario válido, los selectores permanecen deshabilitados y se indica la ausencia. No se fabrican clubes, balances ni ceros.
- Si falla el catálogo de la portada, se conserva un enlace accesible al selector de Rival. No se exige elegir un club en un selector que ha quedado deshabilitado.
- Las capturas y el PDF de `docs/qa/csu14-fiabilidad/` documentan el recorrido del **8 de diciembre**. Para usarlos como respaldo de la presentación actual hay que generar y revisar una nueva copia; no acreditan el caso profesional ni el comparador actual incorporados después.
- La nueva aceptación de navegador genera respaldos actuales en el artefacto `fa360-visual-qa` de CI: estudio Goa–Kerala, comparación Nemil–Chiki y metadatos de fecha y versión. Antes de utilizarlos, exigir la ejecución verde del commit exacto y revisar visualmente los PDF. El procedimiento figura en `docs/qa/CSU14-INFORME-COMPARATIVO-PUBLICO-2026-12-10.md`.
- La valoración escrita en la vista previa es temporal: debe guardarse con el PDF antes de cerrar esa ventana. La selección de jugadores, métrica y base sí puede recuperarse desde el enlace del comparador.
- Congelar el código no congela los resultados: el motor diario lee `data/weekly` con una consulta nueva. El proceso diario está programado a las 08:17 y 20:17 de Madrid en diciembre; el semanal, el lunes a las 08:17. El 14/12 es lunes. Conservar código, SHA de esa rama y fechas/cortes de cada colección en el respaldo; comprobar de nuevo la cobertura al ensayar. Los procesos siguen activos.
- Referencia de la rama de datos observada el 11/12: `58d9315151cc1d892725e6d142637a207f76762a`. No constituye un corte estadístico común ni garantiza que la rama permanezca igual. La colección individual de `main` tiene instantánea 11/12 y última consulta declarada `2026-12-10T23:08:55Z`; las seis fuentes conservan sus propias horas de consulta y no declaran un corte común.
- El PDF de respaldo conserva datos y gráficos en el propio archivo. Sus enlaces externos y el vídeo requieren conexión; la web interactiva no se presenta como una aplicación sin conexión.

## Gates antes de dar por cerrado el ensayo

- [x] PR #117 publicada como referencia de India del 10/12; su publicación no certifica reproducción.
- [x] Revisión estática del recorrido público Inicio → ISL → Rival → Scouting → caso Goa–Kerala: páginas y destinos locales presentes, sin acceso privado obligatorio.
- [x] CI verde y URLs públicas de los estudios reutilizables en PR #121, con el candidato y la integración indicados arriba.
- [x] Acceso por club publicado en PR #122, integración `797939511bc1574527063a77bc0f4637cb0cc3b8`: CI #538 con 723 pruebas sin fallos ni omisiones, Pages #50 y recorrido público Kerala → estudio con 12 remates → retorno a Kerala. La CI incluye también la ruta de Odisha desde Rival.
- [x] Ampliación de mapas publicada en PR #123, integración `830eb3921ad7f2e2c190e91dc52356b7f7fe30ea`: candidato `18e6459256686eb98b416a5ae82f5ad7394c4985`, CI #542 con 743 pruebas aprobadas sin omisiones, validación posterior #543 y Pages #51 con éxito. Comprobados en la web Bengaluru y sus dos mapas, elección explícita de los dos partidos de Punjab y limpieza al cambiar de muestra. Se mantienen separados los dos estudios con remates.
- [x] Informe de mapas publicado en PR #124, integración `4aa864893f904276d4c124dffbe6e4f6e75ea2d6`: candidato `ea34d2c38af1f0e8c624a502fba7c4a1ba879e02`, CI #544 con 756 pruebas aprobadas sin omisiones y Pages #52 correcto. Tres PDF reales revisados; en la web publicada se comprobó Bengaluru, apertura de la comparación, dos mapas, cierre conservando la selección y reapertura.
- [x] Comparación por PJ publicada en PR #129 con la referencia, CI y Pages indicados arriba. Colección: 254 jugadores y 593 registros de métricas; los minutos individuales siguen N/D.
- [x] Guion visible, retorno de la comparación y respaldo de 13 páginas publicados y comprobados en PR #130. La copia guardada se verificó; falta abrirla sin conexión en el Mac del usuario.
- [ ] Ensayo del recorrido anterior en el Mac del usuario, cambiando club y comprobando que no se heredan datos de otro equipo.
- [ ] Prueba acotada de reproducción en ese Mac; registrar lo observado y mantener el estado pendiente si no llega a reproducirse. El diagnóstico del navegador cloud no equivale al resultado de Safari en el equipo del usuario.
- [ ] Exportar el informe o estudio elegido a PDF desde el Mac y comprobar legibilidad, páginas y conservación de las etiquetas N/D.
- [ ] Descargar en el Mac el respaldo actualizado con fecha y versión, y abrirlo con la conexión desactivada antes de la presentación. La generación y revisión de la copia se registran en la PR y en los metadatos del paquete entregado.
- [ ] Actualizar la rama de demostración y registrar el commit usado para la congelación del 12/12.

## Reglas de publicación que se mantienen

- Demostrar rutas verificadas en la versión publicada y registrar la versión utilizada.
- Fusionar correcciones con CI del HEAD y revisión de la procedencia de los datos afectados; comprobar la navegación publicada.
- No convertir mapas de acciones con balón en tracking, tiempo en zona, posiciones medias ni mapas de toda la temporada.
- Mantener explícitos encuentro, temporada, proveedor, muestra y cortes temporales. N/D significa ausencia de información acreditada, no cero.
- Revisar origen y alcance de uso antes de incorporar nuevas muestras. Los permisos de datos no se extienden automáticamente a vídeo, fotogramas o escudos.
- Después del 12/12, priorizar únicamente correcciones bloqueantes verificadas para la demostración.

## Evidencia y decisiones

**08/12 — registro histórico.** PR #78 integrada en `main`. PR #79 se fusionó únicamente en la rama de #77; la auditoría #81 dejó esa promoción condicionada al contraste de origen y derechos. Esa decisión no acredita una ampliación de permisos para muestras adicionales.

**10/12 — recorrido público.** Los documentos `docs/qa/CSU14-COHERENCIA-RESULTADOS-2026-12-10.md`, `CSU14-JUGADORES-ACTUALES-2026-12-10.md`, `CSU14-LECTURA-COMPARADA-2026-12-10.md` y `CSU14-CONTEXTO-PROFESIONAL-2026-12-10.md` describen los resultados diarios, la comparación individual y el estudio de partido. Sus límites de cobertura siguen vigentes.

**10/12 — entrega al cuerpo técnico.** El informe comparativo público captura entre dos y cinco IDs oficiales de la colección de temporada. Los enlaces de ida y vuelta transportan únicamente selección, métrica y origen local permitido; el estudio conserva sus propios IDs de partido sin fusionarlos por nombre. Los datos estadísticos de India y Libia no se modifican. La revisión audiovisual permanece separada y pendiente para el 11/12.

**10/12 — contingencias del catálogo.** La revisión reprodujo dos fallos: diario válido con selectores bloqueados al fallar el semanal, y enlace de respaldo de portada anulado por su actualización posterior. Las pruebas VM de `tests/csu14-public-fallbacks.test.mjs` comprueban recuperación, rechazo de un diario inválido, conservación del balance archivado como N/D y acceso por teclado al enlace de respaldo. Estas pruebas no sustituyen el ensayo en Mac.

**10/12 — ampliación de mapas individuales.** La auditoría de la adquisición del 08/12 permite recuperar cinco muestras adicionales sin nuevas solicitudes a PitchAPI. El catálogo de mapas reúne siete partidos, muestras de los 13 clubes y 206 IDs de jugadores. En Rival, el acceso «Ver mapas individuales del equipo» lleva al selector de partido y jugador; Punjab exige elegir entre sus dos muestras. La procedencia, los límites y los hashes constan en `docs/qa/CSU14-COBERTURA-MAPAS-2026-12-10.md`. Esta cobertura no equivale al censo completo de la liga ni amplía por sí sola el catálogo de estudios con remates.

**11/12 — continuidad de la comparación.** «Elegir otro partido» tenía un enlace fijo que perdía la selección y la base al regresar; desde Directorio retornaba además a Scouting. El destino reutilizable entra en la lista explícita de rutas locales permitidas y recibe el mismo contexto que Goa–Kerala. Las regresiones de navegador cubren ambos orígenes y el cambio Goa–Kerala → Mohun Bagan–Odisha → Goa–Kerala. El recorrido principal conserva por PJ hasta el informe y sus metadatos.

**11/12 — comprobación de publicación.** El workflow de Pages verifica los archivos del comparador, valida manifiesto e instantánea con el mismo contrato que usa la aplicación y comprueba sus URLs tras publicar. La instantánea procede del manifiesto validado, sin fijarla a una fecha ni depender de la posición de un elemento en una lista. Se conservan permisos, disparadores y concurrencia del workflow.

Comprobación dirigida del parche:

```sh
node --test tests/csu14-public-fallbacks.test.mjs tests/csu14-isl-pilot.test.cjs tests/csu14-private-route.test.cjs tests/csu14-presentation.test.cjs
```

Resultado local del 10/12: **28 pruebas superadas, 0 fallos y 0 omitidas**. Las comprobaciones sintácticas de ambos scripts y `git diff --check` también pasan.

La ejecución completa con Chromium corresponde al gate de CI; no se registra una ejecución local del navegador en esta revisión.
