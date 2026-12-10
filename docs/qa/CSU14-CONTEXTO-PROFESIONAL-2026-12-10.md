# CSU14 · Contexto profesional: auditoría de evidencia

Fecha: 10/12/2026. Revisión independiente de procedencia, cálculos y código del caso público Goa–Kerala. La comprobación de navegador del nuevo caso queda pendiente de CI; no se ha probado todavía en Safari de iPad.

## Alcance comprobado

La evidencia actual permite un estudio descriptivo de un partido con identidad, cobertura, métodos y preguntas de visionado explícitos. No acredita un perfil táctico de temporada completa.

El usuario aceptó el funcionamiento de la versión anterior del comparador, pero cuestionó expresamente su valor profesional. La prueba funcional previa no demuestra la aceptación de este nuevo caso ni resuelve la crítica. Esta entrega aporta una demostración acotada de contexto de partido; no declara completado el alcance profesional de toda la plataforma.

| Capa | Evidencia actual | Límite |
|---|---|---|
| Jugadores ISL 2026/27 | 239 IDs oficiales representados en cuatro rankings; 13 clubes; 238 posiciones generales documentadas | Los 239 campos `minutes` son `null`; no hay censo completo ni cierre global sincronizado de las categorías |
| Espacial actual | 2 partidos; 4 clubes; 60 IDs PitchAPI con rejilla; 75 remates localizados; 2.590 acciones con balón | Un partido por club; no representa la temporada ni permite tasas por 90 minutos |
| Vídeo Goa–Kerala | 0 enlaces/visionados/clips acreditados en `data/verified` para 194669 | Las preguntas de vídeo son tareas pendientes, no observaciones visuales |
| Vídeo Odisha | 5 enlaces catalogados por metadatos, 0 reproducciones verificadas y 0 clips sincronizados | No equivalen a vídeo analizado |

Archivos comprobados: `data/verified/isl-player-metrics-2026-12-10.json`, `data/verified/isl-current-spatial-evidence-2026-12-07.json`, los dos archivos `isl-player-action-heatmaps-194658.json`/`194669.json`, `data/coverage/isl-player-coverage-2026-27.json` y `data/verified/odisha-media-2026-12-06.json`.

## Identidad y procedencia del caso

- Partido: FC Goa 2–3 Kerala Blasters FC; 29/11/2026.
- ISL: `194669`; PitchAPI: `m_2FQjQr`.
- Equipos PitchAPI: Goa `t_2KWKFi`, Kerala `t_2DvCDD`.
- Evidencia espacial: `matches[isl_match_id=194669]` del archivo espacial verificado; `raw_source_type=original_pitchapi_responses_saved_by_user`, exportación `2026-11-30T22:41:52.672Z`.
- El documento registra `source.permission=verified`, condiciones de 29/11/2026 y referencias de procedencia. No se ha ampliado ese permiso ni integrado una nueva adquisición en esta revisión.
- El [Matchcentre oficial](https://www.indiansuperleague.com/matchcentre/194669), consultado el 10/12/2026, confirma fecha y resultado final. En esta consulta su bloque Play by Play devuelve ausencia de datos; no se atribuye a esa lectura una nueva verificación de todas las acciones.
- Los 30 remates tienen IDs distintos dentro del partido, equipo e ID de jugador; todos sus jugadores aparecen en las rejillas individuales del mismo encuentro. Los IDs de sus relaciones de pase también aparecen en las rejillas.
- El caso no une IDs oficiales ISL con IDs PitchAPI por nombre. Los ID `p_...` se mantienen dentro del mismo partido y proveedor.

## Coordenadas: comprobación primaria y transformación

La [documentación oficial de Shots de PitchAPI](https://pitchapi.dev/docs/shots), consultada el 10/12/2026, declara que el origen del remate usa metros sobre un campo de 105 × 68, normalizado para atacar siempre la portería en `x=105`. El eje `y` es lateral, de 0 a 68, con centro en 34. No se voltea al visitante. La documentación no identifica en texto cuál de las bandas tácticas corresponde a `y=0`; no se etiquetan izquierda/derecha ni se deducen movimientos.

`pipeline/pitchapi-isl.mjs`, función `shots`, valida los rangos métricos y demuestra la transformación `x*100/105`, `y*100/68`. El archivo público conserva coordenadas en 0–100. Para cálculos geométricos se revierten como `x_m=x*105/100`, `y_m=y*68/100`. No se afirma que la exportación original se generara ejecutando la versión actual del importador. `data/audits/isl-2026-27-issue-50-audit-2026-12-07.json` registra para 194669 la recomputación independiente de las tres respuestas originales y documenta las unidades/orientación en `field_dictionary`. `tests/pitchapi-isl.test.mjs` comprueba la conversión de la esquina 105,68 a 100,100; sus fixtures son sintéticos y validan el código, no la autenticidad de un partido. `tests/csu9-real-isl-spatial.test.cjs` comprueba los datos reales del caso. La documentación primaria da el fundamento de unidades y sentido, no los tests por sí solos.

La rejilla de acciones tiene contrato separado y explícito: `grid.frame=acting_ltr`, 16 columnas y 12 filas. La [documentación oficial de Matches](https://pitchapi.dev/docs/matches) confirma que las celdas representan acciones con balón del partido, sin normalización por minutos. El mapa no representa tiempo en zona, posiciones sin balón ni trayectorias.

### Clasificación geométrica del área

La [Regla 1 de IFAB](https://www.theifab.com/laws/latest/the-field-of-play/), apartados 1.2, 1.6 y 1.10, consultada el 10/12/2026, establece una profundidad de 16,5 m, anchura de portería de 7,32 m y extensión lateral de 16,5 m desde cada poste; las líneas pertenecen al área.

Sobre el campo de referencia 105 × 68, la condición derivada es:

```text
x_m >= 88.5 && y_m >= 13.84 && y_m <= 54.16
```

Los límites se incluyen. Esta clasificación debe llamarse cálculo geométrico FA360 a partir de las coordenadas del proveedor; el archivo público no conserva el campo original `is_inside_box`. La incertidumbre de la banda `y=0` no modifica este cálculo porque el área es simétrica respecto de `y=34`.

## Cifras recalculadas independientemente

El recuento y las sumas se han calculado leyendo directamente el JSON, sin usar el nuevo motor del caso. En los 30 remates, `xg` es numérico y está entre 0 y 1; no hay valores imputados. La suma mantiene la precisión suministrada y se presenta con dos decimales. No se ha validado la calibración del modelo.

| Medida del partido | FC Goa | Kerala |
|---|---:|---:|
| Remates | 18 | 12 |
| xG del proveedor | 1,36 | 0,73 |
| Primera parte: remates / xG | 9 / 0,33 | 8 / 0,44 |
| Segunda parte: remates / xG | 9 / 1,03 | 4 / 0,29 |
| Dentro del área: remates / xG derivado | 11 / 1,18 | 7 / 0,54 |
| Fuera del área: remates / xG derivado | 7 / 0,18 | 5 / 0,19 |
| Acciones con balón documentadas | 661 | 547 |

Las partes se asignan con el campo `period`, presente en los 30 remates, no suponiendo que todo evento con minuto 45 o 90 termina exactamente en ese instante. El gol de Chiki conserva `minute=90` y `added_minutes=4`.

### Todas las etiquetas de situación

Valores `remates / xG`, conservando las categorías de origen. Un cero significa ausencia de esa etiqueta entre los 30 remates del caso; no ausencia de toda acción de ese tipo durante el partido. Estas etiquetas no sustituyen al desglose colectivo open-play/set-play de otro endpoint.

| `situation` | FC Goa | Kerala |
|---|---:|---:|
| `RegularPlay` | 14 / 1,26 | 5 / 0,40 |
| `FastBreak` | 1 / 0,02 | 3 / 0,16 |
| `FreeKick` | 2 / 0,07 | 1 / 0,04 |
| `FromCorner` | 1 / 0,01 | 2 / 0,06 |
| `SetPiece` | 0 / 0,00 | 1 / 0,07 |
| `Penalty` | 0 / 0,00 | 0 / 0,00 |
| `ThrowInSetPiece` | 0 / 0,00 | 0 / 0,00 |
| `IndividualPlay` | 0 / 0,00 | 0 / 0,00 |

### Dos jugadores del caso, por ID

| Jugador | ID PitchAPI | Remates | xG | Acciones con balón | Dentro / fuera |
|---|---|---:|---:|---:|---:|
| Muhammed Nemil Valiyattil | `p_0irspC` | 7 | 0,56 | 50 | 4 / 3 |
| Chiki | `p_3DlFFr` | 3 | 0,31 | 37 | 2 / 1 |

Nemil representa 7/18 = 38,9 % de los remates registrados de Goa; Chiki 3/18 = 16,7 %. Sus rejillas y sus tiros se unen por ID del proveedor, nunca por parecido del nombre. No se dividen por minutos ni se concluye que el mayor número de acciones demuestre mayor intensidad.

## Ventanas y etiquetas que deben mantenerse

- Las relaciones de pase de Goa son 206 en 76 pares dirigidos hasta `3796` segundos (63:16); Kerala registra 138 en 66 pares hasta `3686` (61:26). Ambas ventanas son `first_substitution`.
- Se trata de ventanas diferentes entre equipos y distintas del partido completo de mapas/remates. No se presentan sus volúmenes como comparación homogénea de 90 minutos.
- `passes_summary.frame=orientation_not_certified`. No se convierten sus `mean_x_original`/`mean_y_original` en posiciones de juego acreditadas ni se dibujan trayectorias a partir de recuentos.
- `AttemptSaved` no se traduce automáticamente como parada del portero: Chiki en 45 tiene `is_blocked_raw=true`. El indicador bruto `is_on_target_raw` puede incluir bloqueos; no se construye un nuevo total de tiros a puerta sin definición adicional.
- xG es una estimación del proveedor anterior al remate, no goles que deberían haberse marcado, resultado esperado exacto, mérito del jugador ni conclusión causal de un encuentro.

## Observaciones publicables y preguntas pendientes

**Observable:** Goa tuvo nueve remates en cada parte, pero el xG asignado por el proveedor a esos remates pasó de 0,33 a 1,03. La cantidad permaneció igual y cambió la calidad estimada de las ocasiones registradas. Este es el ejemplo principal de contexto añadido frente a un contador de tiros.

**Pregunta de visionado:** ¿qué diferencias se observan en recepción, presión rival, orientación corporal y opciones de pase en las acciones de ambas partes? No afirmar una mejora de movimientos, un ajuste de sistema o una causa del cambio antes de revisar vídeo.

**Observable:** Nemil acumuló siete remates y 0,56 xG, frente a tres y 0,31 de Chiki. Sus mapas permiten localizar sus acciones con balón en ese partido. La observación no acredita quién rindió mejor ni su rol habitual.

**Pregunta de visionado:** revisar los siete remates de Nemil y los tres de Chiki, distinguiendo cómo recibieron, oposición, alternativas y finalización. Los minutos orientan la búsqueda; no son segundos de un vídeo sincronizado.

**Observable:** Goa perdió 2–3 y el proveedor atribuye a sus remates más xG agregado (1,36 frente a 0,73). Describir la discrepancia entre resultado y estimación no prueba mala suerte, fallo del portero, mala definición ni superioridad táctica.

**Pregunta de visionado:** revisar los goles de Kerala y las ocasiones de mayor xG de Goa para explicar secuencias concretas, manteniendo separada la hipótesis del dato.

## Incidencia de identidad fuera del caso y límites de publicación

En Mohun Bagan–Odisha 194658, Samir Zeljković figura con `p_0oKmxz` en tres remates (11, 23 y 65; 0,17 xG total) y con `p_3iQ2ep` en su rejilla y red. La equivalencia no está acreditada: no fusionar por nombre ni mostrar cero remates al ID de la rejilla. Esta incidencia no aparece en los IDs de Goa–Kerala.

El archivo `data/verified/isl-spatial-2026-27.json` es un marcador vacío antiguo y no sustituye al bundle espacial verificado. La cola de adquisición de los otros nueve clubes sigue sin acreditar disponibilidad, identidades y permiso de publicación de mapas; no cuenta como cobertura.

## Revisión del motor y la vista

Lectura de `fa360/match-study-engine.js`, `fa360/match-study-view.js`, `caso-goa-kerala.html` y `tests/match-study-engine.test.mjs`, con relectura de los ajustes editoriales finales. Los totales y el cálculo de área del motor coinciden con el recálculo independiente anterior. La unión por ID, comprobación de equipo, propagación de xG ausente, periodos explícitos y reproducción de la rejilla colectiva desde las individuales sostienen el alcance acotado del caso.

Hallazgos comunicados al integrador y resueltos, comprobados mediante relectura:

1. Se retiraron los nombres izquierda/derecha de las bandas y del `aria-label`. Se conserva el sentido de ataque acreditado sin atribuir una banda táctica a `y=0`.
2. La tarjeta de Vallejo se titula «remate dentro del área». Su pregunta examina apoyos y opciones presentes sin afirmar una llegada observada.
3. `RegularPlay` se traduce como «Juego regular» y no se confunde con un desglose colectivo open-play/set-play.
4. La lista de fuentes enlaza `provenance.coordinateDocumentation` como «Método de coordenadas y xG». La regla geométrica de área se documenta aquí con la fuente IFAB.
5. Se conserva la etiqueta del proveedor para intentos detenidos sin atribuir automáticamente una parada al portero; no se construye un recuento nuevo a puerta a partir de los flags brutos.

Comprobación independiente ejecutada localmente:

```sh
node --test tests/match-study-engine.test.mjs tests/pitchapi-isl.test.mjs tests/csu9-real-isl-spatial.test.cjs
```

Resultado: 18 pruebas superadas, 0 fallos, 0 omitidas. Incluye las 7 pruebas nuevas del motor, propagación de xG ausente, identidad ajena/duplicada, límites geométricos y corrupción de rejillas. Las cifras reales también se recalcularon directamente desde el JSON fuera del motor.

**Dictamen de esta revisión:** evidencia y cálculos aptos para el caso descriptivo acotado, con las limitaciones publicadas. Pruebas de navegador del nuevo caso pendientes de CI. La comprobación funcional anterior del usuario en iPad correspondía al comparador previo; este caso no está validado aún en Safari ni aceptado por el usuario como cierre del objetivo profesional.
