# FOOTBALL ANALYSIS 360° — CSU14: control de versión y ensayo público

Revisión: **10 de diciembre de 2026**. Presentación: **14 de diciembre de 2026**. Congelación de contenido prevista: **12 de diciembre**.

## Referencia de partida y alcance de esta revisión

La referencia de India previa a Libia es **PR #117**, commit `7ee1c835c7b285d2826987acf2915bae7cd62a30`, con 619 pruebas de CI superadas y Pages publicado. La **PR #118** añade el módulo único de Libia en `49a1d48b018c4c09373a07c2189c4e40c3261b6c`. Las revisiones posteriores registran en su PR el commit, CI y publicación. Publicar una página no acredita que el vídeo se haya reproducido ni que el recorrido se haya ensayado en el Mac del usuario.

La referencia publicada de estudios reutilizables es **PR #121**, integración `2c0697ea7bd4d96ec7a018f547b0a5a892a25a7d`: candidato `f67a6d80666cdf411bbecc37cac38df3f9485519`, CI #536 con **708 pruebas superadas, ninguna omitida**, Pages #49 y comprobación de la selección pública Goa–Kerala / Mohun Bagan–Odisha. Los PDF de ese candidato fueron revisados visualmente: Goa, cinco páginas A4; Mohun–Odisha, cuatro. La revisión de acceso desde clubes debe añadir su propia CI y comprobación publicada, sin sustituir el ensayo físico en Mac.

La rama de demostración es `release/csu14-demo-2026-12-14`. El respaldo inicial `backup/csu11-stable-main-2026-12-08` corresponde a `f83fbbfe22274fa95ebc8654262a16a69c6964dc`; debe conservarse como referencia histórica, no confundirse con la versión publicada el 10/12.

La revisión actual cubre navegación pública, recuperación del catálogo de clubes, claridad del guion, filtrado de remates por el marcador previo y preparación de un informe comparativo público con retorno a la selección. El ensayo físico en Mac, la reproducción y la impresión desde ese equipo siguen pendientes de comprobación.

**Prioridad del 10/12:** la incorporación de Libia no reduce la preparación del día 14. Su página, sus fuentes y su motor mantienen un ámbito propio; los cálculos y procesos diarios de India se conservan. Por indicación del usuario, el trabajo de vídeo y publicidad se retoma el 11/12. El piloto estadístico no depende de esa revisión audiovisual.

## Itinerario público prioritario — 10 a 12 minutos

| Paso | Ruta y acción | Evidencia y límite que se explica |
|---|---|---|
| 1. Resultados actuales | Desde `presentacion-csu14.html`, abrir `piloto-isl.html#actual`, elegir un club y mostrar su balance diario. | Último resultado incluido, consulta del archivo y fuentes de los marcadores. Las estadísticas avanzadas y los goles por franjas tienen cortes propios. |
| 2. Rival y comparación colectiva | Abrir el Rival del club seleccionado y comparar dos equipos en `demo-csu5.html#compare`. | El balance y la interpretación siguen al mismo club. Los mapas identifican su partido y cobertura; N/D cuando faltan eventos. |
| 3. Jugadores actuales | Abrir `scouting.html#islCurrentPlayers` y consultar cifras, club, posición documentada y fuente. | Totales publicados de cada categoría y sus PJ. La colección no es el censo completo de la liga; los minutos ausentes permanecen N/D. |
| 4. Nemil y Chiki | Usar «Comparar Nemil y Chiki» y leer los datos y preguntas para el cuerpo técnico. | La comparación de temporada conserva exposición y fuentes. Las preguntas orientan el visionado; no son observaciones tácticas acreditadas. |
| 5. Caso profesional | Abrir `caso-goa-kerala.html`: comparar las partes, filtrar remates por equipo, jugador, mitad y marcador previo, y consultar el contexto individual y la propuesta de trabajo. | Es un estudio de un partido identificado. Se distingue dato, estimación de xG e hipótesis; los totales no se ajustan por tiempo en cada marcador y la propuesta queda condicionada al visionado. |
| 6. Entrega al técnico | Usar «Volver a la comparación de temporada» y «Preparar informe para el técnico». Revisar las cifras, la pregunta de observación y la aplicación condicionada; añadir valoración propia si procede e imprimir o guardar PDF. | Se recuperan los mismos jugadores y la métrica. La vista previa captura la colección validada, con PJ por categoría, fechas, fuentes y N/D. No calcula tasas por 90 sin minutos acreditados. |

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
- La valoración escrita en la vista previa es temporal: debe guardarse con el PDF antes de cerrar esa ventana. La selección de jugadores y métrica sí puede recuperarse desde el enlace del comparador.

## Gates antes de dar por cerrado el ensayo

- [x] PR #117 publicada como referencia de India del 10/12; su publicación no certifica reproducción.
- [x] Revisión estática del recorrido público Inicio → ISL → Rival → Scouting → caso Goa–Kerala: páginas y destinos locales presentes, sin acceso privado obligatorio.
- [x] CI verde y URLs públicas de los estudios reutilizables en PR #121, con el candidato y la integración indicados arriba.
- [x] Acceso por club publicado en PR #122, integración `797939511bc1574527063a77bc0f4637cb0cc3b8`: CI #538 con 723 pruebas sin fallos ni omisiones, Pages #50 y recorrido público Kerala → estudio con 12 remates → retorno a Kerala. La CI incluye también la ruta de Odisha desde Rival.
- [x] Ampliación de mapas publicada en PR #123, integración `830eb3921ad7f2e2c190e91dc52356b7f7fe30ea`: candidato `18e6459256686eb98b416a5ae82f5ad7394c4985`, CI #542 con 743 pruebas aprobadas sin omisiones, validación posterior #543 y Pages #51 con éxito. Comprobados en la web Bengaluru y sus dos mapas, elección explícita de los dos partidos de Punjab y limpieza al cambiar de muestra. Se mantienen separados los dos estudios con remates.
- [x] Informe de mapas publicado en PR #124, integración `4aa864893f904276d4c124dffbe6e4f6e75ea2d6`: candidato `ea34d2c38af1f0e8c624a502fba7c4a1ba879e02`, CI #544 con 756 pruebas aprobadas sin omisiones y Pages #52 correcto. Tres PDF reales revisados; en la web publicada se comprobó Bengaluru, apertura de la comparación, dos mapas, cierre conservando la selección y reapertura.
- [ ] Ensayo del recorrido anterior en el Mac del usuario, cambiando club y comprobando que no se heredan datos de otro equipo.
- [ ] Prueba acotada de reproducción en ese Mac; registrar lo observado y mantener el estado pendiente si no llega a reproducirse. El diagnóstico del navegador cloud no equivale al resultado de Safari en el equipo del usuario.
- [ ] Exportar el informe o estudio elegido a PDF desde el Mac y comprobar legibilidad, páginas y conservación de las etiquetas N/D.
- [ ] Preparar copia de respaldo del guion actual, capturas y PDF, con fecha y versión visibles.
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

Comprobación dirigida del parche:

```sh
node --test tests/csu14-public-fallbacks.test.mjs tests/csu14-isl-pilot.test.cjs tests/csu14-private-route.test.cjs tests/csu14-presentation.test.cjs
```

Resultado local del 10/12: **28 pruebas superadas, 0 fallos y 0 omitidas**. Las comprobaciones sintácticas de ambos scripts y `git diff --check` también pasan.

La ejecución completa con Chromium corresponde al gate de CI; no se registra una ejecución local del navegador en esta revisión.
