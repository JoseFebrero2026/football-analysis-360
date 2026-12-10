# CSU14 · Un estudio reutilizable con selección de partido

Fecha: **10 de diciembre de 2026**. Revisión: `csu14-selectable-match-studies-20261210`.

## Problema y resultado

El estudio profesional estaba ligado al encuentro Goa–Kerala: rutas de datos, protagonistas, preguntas y textos aparecían fijados a ese caso. Repetir esa página por cada partido no cumple el objetivo de una plataforma escalable.

La nueva entrada `estudio-partido.html` utiliza un catálogo de encuentros y el mismo motor y vista para todos ellos. `caso-goa-kerala.html` conserva el acceso de la demostración y los enlaces del comparador, pero también utiliza ese motor y selector. El cambio de partido sustituye el modelo, las fuentes, los filtros, las selecciones individuales y las preguntas; el caso editorial y las referencias de vídeo de Goa se adjuntan únicamente a su identidad validada.

## Cobertura de partida

| Encuentro | Remates | Mapas individuales | Acciones con balón | Remates vinculados por ID a mapa individual | Mitades y cronología |
| --- | ---: | ---: | ---: | ---: | --- |
| FC Goa–Kerala Blasters FC · 29/11/2026 | 30 | 30 | 1.208 | 30/30 | Periodos documentados; se conserva N/D cuando dos acciones del mismo minuto no se pueden ordenar |
| Mohun Bagan Super Giant–Odisha FC · 05/11/2026 | 45 | 30 | 1.382 | 42/45 | N/D: los 45 remates carecen de periodo en esta evidencia |

Fuentes del repositorio:

- `data/verified/isl-current-spatial-evidence-2026-12-07.json`.
- `data/verified/isl-player-action-heatmaps-194669.json`.
- `data/verified/isl-player-action-heatmaps-194658.json`.

Los tres remates de Mohun sin vínculo conservan su ID original y sus coordenadas. El nombre publicado no permite unir dos IDs distintos. Las cifras de los jugadores se declaran bajo el ID documentado y con vínculo pendiente donde corresponde; un cero vinculado no acredita la ausencia de otras acciones bajo otra identidad. Los minutos individuales y las tasas por 90 siguen N/D.

## Incorporación de otros encuentros

El generador `pipeline/build-isl-study-catalog.mjs` descubre los archivos individuales `isl-player-action-heatmaps-*.json` y los relaciona por ID con la colección espacial validada. El motor comprueba competición, temporada, proveedor, permiso documentado, fecha, equipos, resultado, coordenadas y reconciliación de las rejillas individuales y colectivas. No acepta una coincidencia de nombre como identidad.

```sh
node pipeline/build-isl-study-catalog.mjs
node pipeline/build-isl-study-catalog.mjs --check
```

La primera orden construye `data/verified/isl-match-study-catalog.json`. La segunda comprueba que la copia del repositorio corresponde a las fuentes. Pages regenera el catálogo antes de publicar y CI verifica la copia de revisión.

Para un nuevo partido compatible se incorporan sus registros verificados y su archivo de mapas, se regenera el catálogo y se pasan las validaciones. No se crea otra página ni se programa otra comparación. Las pruebas incluyen un tercer encuentro sintético únicamente para acreditar esta propiedad; no se publica como dato deportivo.

Esta automatización corresponde a la incorporación y presentación de evidencia compatible ya validada. La obtención de datos de cada proveedor, su cobertura, sus permisos y su actualización mantienen sus procesos propios. No se afirma que toda la liga disponga ya de datos avanzados ni que los datos espaciales se adquieran automáticamente todos los días.

## Estados y aislamiento

- Un enlace con ID desconocido, ambiguo o malformado presenta un estado no disponible y mantiene el selector para recuperarse. No cambia silenciosamente a Goa.
- Al seleccionar un encuentro se vacía el contenido anterior y se desactiva la impresión hasta validar el nuevo modelo. Una respuesta tardía no puede sustituir la última elección.
- Un fallo de fuente deja N/D, sin mapas ni cifras del partido anterior, y permite reintentar el encuentro elegido.
- Se destruye el visor anterior y se invalidan las referencias de vídeo pendientes al cambiar de encuentro. Esta revisión no cambia la reproducción de YouTube ni su publicidad.
- La selección del comparador de temporada se conserva en `compare`, `metric` y `from`. No se cruzan los IDs oficiales del comparador con los IDs espaciales por nombre.
- La impresión utiliza el encuentro visible, sus filtros, sus fuentes y sus limitaciones.

## Criterios de aceptación

1. Goa mantiene sus 30 registros, filtros, preguntas profesionales y acceso al comparador.
2. El selector abre Mohun–Odisha con sus 45 registros, sus 30 mapas y las ausencias documentadas, sin contenido editorial de Goa.
3. Se pueden elegir dos jugadores del encuentro para sus mapas y cifras de partido.
4. Volver a Goa restaura su propio modelo, sin filtros incompatibles del otro encuentro.
5. Una carga tardía, un fallo de fuente o un ID desconocido no muestra datos de otro partido.
6. Un nuevo encuentro compatible entra en el catálogo sin una nueva ruta o lógica particular.
7. Los PDF y la navegación del comparador público siguen superando las regresiones existentes.

Las pruebas de lógica, catálogo, navegador y PDF se ejecutan en el commit candidato antes de publicar. Las cifras y enlaces de la ejecución final se registran en la solicitud de cambio. El navegador automatizado y el navegador cloud no equivalen a un ensayo físico en Safari del Mac o iPad del usuario.
