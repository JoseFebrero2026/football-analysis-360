# CSU14: informe comparativo público y recorrido recuperable

Fecha: **10 de diciembre de 2026**. Revisión funcional: `csu14-public-comparison-20261210`.

## Motivo y entrega

El comparador público permite consultar cifras y formular preguntas para el cuerpo técnico, pero no ofrecía una entrega imprimible de la selección. Al pasar al estudio Goa–Kerala y volver se perdían los jugadores elegidos. Esta revisión cierra ese recorrido de demostración sin depender de una sesión privada.

En Scouting y en el directorio, seleccionar entre dos y cinco jugadores activa **Preparar informe para el técnico**. La vista previa contiene la comparación, la lectura condicionada y las fuentes de la colección que estaba visible al pulsar el botón. Se pueden añadir notas del analista e imprimir o guardar PDF.

## Integridad del informe

- Contrato propio: `fa360.isl.current-player-comparison-report-v1`. No reutiliza el contrato privado que requiere minutos o identidades PitchAPI.
- Selección por ID oficial de ISL, validada contra la colección 2026/27. Se rechazan IDs desconocidos en la construcción del informe y selecciones repetidas, menores de dos o mayores de cinco.
- Captura independiente e inmutable: cambiar la selección o el documento de origen después de abrir la vista previa no cambia el informe preparado.
- Cada cifra conserva sus PJ, fuente y fecha. No se convierte una fila ausente en cero ni se atribuye el mismo número de partidos a todas las categorías.
- Minutos y tasas por 90 permanecen N/D. Los totales no acreditan roles tácticos ni permiten proclamar un ganador entre jugadores con exposición distinta.
- Las preguntas y aplicaciones conservan su condición de hipótesis para observar. Las notas del analista están diferenciadas de los registros publicados.
- Los datos del caso Goa–Kerala son de un partido. No se agregan a los totales de temporada del comparador.

## Enlaces y recuperación

El comparador actualiza `compare` y `metric` en su URL sin añadir entradas sucesivas al historial. Conserva los demás parámetros. El estudio recibe la selección, la métrica y un origen limitado a Scouting o al directorio; el enlace de retorno solo puede apuntar a estas páginas locales.

Al cargar el comparador, se valida la colección antes de restaurar los IDs. Si falta un jugador, se conserva el resto y se avisa. Una selección malformada, duplicada, ambigua o de más de cinco IDs se rechaza íntegra. Una métrica que no esté documentada vuelve a la primera categoría disponible con aviso. Un fallo de actualización o un bloqueo de la ventana emergente mantiene la última selección válida.

No se guardan búsquedas libres ni valoraciones del técnico en la URL o en almacenamiento local. Las notas de la vista previa son temporales y deben conservarse en el PDF antes de cerrar.

## Comprobaciones y respaldo

Pruebas dirigidas:

```sh
node --test tests/isl-player-comparison-context.test.mjs tests/isl-player-comparison-report.test.mjs
node --test tests/isl-player-current-browser.test.cjs tests/isl-player-comparison-report-browser.test.cjs tests/csu14-demo-route-browser.test.cjs
```

La ejecución completa requerida por CI es:

```sh
FA360_REQUIRE_BROWSER=1 node --test --test-concurrency=1 tests/*.test.mjs tests/*.test.cjs
```

Las pruebas de navegador verifican selección, contexto, ventanas bloqueadas y PDF real con extracción de texto. En la prueba automatizada del informe se sustituye la apertura por una vista en el mismo destino de CDP para inspeccionar e imprimir el contenido; esto no acredita por sí solo el comportamiento de ventanas de Safari. La apertura real debe revisarse además en la web publicada.

Verificación local del 10/12: **32 pruebas superadas, 0 fallos y 0 omitidas** entre el contexto, el nuevo informe y el motor de estadísticas individuales. Esta cifra corresponde a pruebas de lógica y renderizado con un documento simulado; la ejecución completa y los PDF de Chromium se registran por separado en CI.

Los PDF y capturas de la colección real se guardan en `warehouse-qa` y se adjuntan al artefacto `fa360-visual-qa`. Los metadatos identifican fecha, revisión y commit de CI. Los datos sintéticos se reservan para regresiones y no deben presentarse como respaldo deportivo.

Antes de entregar un respaldo: verificar la ejecución verde del commit exacto, revisar visualmente todas sus páginas y conservar una copia descargable. La PR de publicación registra la ejecución y el resultado; este documento no declara superada una ejecución futura.

## Límites vigentes

La colección es una unión de categorías publicadas, no el censo de futbolistas de la competición. La fecha de recopilación no acredita un corte de partidos común entre categorías. El informe no incorpora vídeo nuevo, no resuelve los anuncios de YouTube y no modifica las fuentes o estadísticas de India ni de Libia.

La revisión visual automatizada y el navegador cloud no equivalen a un ensayo físico en el Mac o iPad del usuario. La impresión desde Safari, el recorrido de la presentación en ese equipo y el diagnóstico audiovisual mantienen su comprobación propia.
