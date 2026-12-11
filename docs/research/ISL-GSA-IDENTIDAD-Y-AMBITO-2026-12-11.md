# GSA: identidad y ámbito de los candidatos de minutos

Ampliación posterior del 11/12: [auditoría de los ocho partidos de Goa y definiciones públicas del proveedor](ISL-GSA-GOA-AMBITO-2026-12-11.md). Este documento conserva el estado de la investigación inicial; la ampliación distingue las tasas descriptivas propias de GSA de su integración en la aplicación.

Consulta pública: 11/12/2026, 07:55:31–07:57:05 UTC. Expediente previo leído: `data/candidates/isl-minutes-research-2026-12-11.json`. Este expediente se conserva como investigación versionada. No modifica el expediente previo, los manifiestos ni los datos publicados de FA360.

## Resultado

Se han recuperado tres perfiles GSA con PJ, minutos, goles y asistencias juntos en el bloque de rendimiento de Indian Super League 2026/2027. Hay una base candidata coherente dentro de GSA para goles y asistencias, independiente de FBref. Sigue sin estar declarado el corte estadístico exacto y no se ha auditado la totalidad de partidos incluidos.

| Registro GSA | ID GSA | PJ | Minutos | Goles | Asistencias |
| --- | --- | ---: | ---: | ---: | ---: |
| [Chiki](https://globalsportsarchive.com/en/soccer/athlete/chiki/440286/) | 440286 | 8 | 686 | 7 | 0 |
| [Muhammed Nemil](https://globalsportsarchive.com/en/soccer/athlete/muhammed-nemil/526537/) | 526537 | 8 | 589 | 4 | 2 |
| [Gurmeet Singh](https://globalsportsarchive.com/en/soccer/athlete/gurmeet-singh/289876/) | 289876 | 9 | 810 | 0 | 0 |

Son cifras publicadas, sin reconstrucción a partir de PJ × 90 ni suma de otras competiciones. En Gurmeet no se recuperaron paradas o porterías a cero junto a los minutos en ese mismo bloque; sus ceros de goles y asistencias no proporcionan una comparación útil de rendimiento como portero.

## Correspondencia de identidades con evidencia adicional al nombre

La propuesta de mapeo utiliza el mismo encuentro en ambas fuentes, el mismo equipo, dorsal y los enlaces de cada alineación al ID del jugador. La relación entre los dos IDs es una inferencia reproducible de esa evidencia; no se encontró una tabla oficial de correspondencias entre proveedores.

| Nombre | ID ISL | ID GSA | Partido contrastado | Dorsal en ambos |
| --- | --- | --- | --- | ---: |
| Christian Borrego Isabel / Chiki | 186472 | 440286 | Goa–Kerala, 29/11/2026, 2–3 | 9 |
| Muhammed Nemil Valiyattil | 157105 | 526537 | Goa–Kerala, 29/11/2026, 2–3 | 44 |
| Gurmeet Singh | 55664 | 289876 | NorthEast–Chennaiyin, 06/12/2026, 1–3 | 1 |

Para Goa, [ISL, partido 194669](https://www.indiansuperleague.com/matchcentre/194669) enlaza los dorsales 9 y 44 a los perfiles oficiales 186472 y 157105. [GSA, partido 4537380](https://globalsportsarchive.com/en/soccer/match/2026-11-29/fc-goa-vs-kerala-blasters-fc/4537380) enlaza esos mismos dorsales de Goa a 440286 y 526537. Coinciden fecha, rival, resultado y estadio. Además, la [crónica oficial del 9 de diciembre](https://www.indiansuperleague.com/news/chiki-treble-powers-fc-goa-past-odisha-fc-in-eight-goal-thriller) identifica expresamente a Christian Borrego con el alias Chiki.

Para Gurmeet, [ISL, partido 194678](https://www.indiansuperleague.com/matchcentre/194678) enlaza el dorsal 1 de NorthEast a 55664. [GSA, partido 4537389](https://globalsportsarchive.com/en/soccer/match/2026-12-06/north-east-united-fc-vs-chennaiyin-fc/4537389/overview) enlaza el dorsal 1 del mismo equipo y encuentro a 289876.

Esta evidencia permite revisar un mapeo manual por partido, equipo y dorsal. No se convierte en una regla automática para unir plantillas por nombre.

## Qué está acreditado y qué sigue pendiente

Está acreditada la coexistencia de numeradores, PJ y minutos en el mismo bloque de jugador, proveedor, competición y temporada. La aparición conjunta permite tratarlos como un registro candidato del propio proveedor. No acredita por sí sola el último partido incluido ni sincronía entre todas las páginas.

Los perfiles de Chiki y Nemil listan como encuentro reciente el del 9 de diciembre contra Odisha. Se conserva esa fecha como contenido observado, sin convertirla en `results_cutoff`. También siguen pendientes las convenciones detalladas del cómputo de minutos y de asistencias.

No se verificó una fecha de nacimiento común desde las páginas GSA recuperadas. Chiki tiene además altura distinta en las fichas: 171 cm en GSA y 170 cm en ISL. GSA clasifica a Chiki y Nemil como centrocampistas, mientras ISL los clasifica como delanteros. Altura y posición no se usan como prueba de coincidencia ni se sustituyen en FA360.

La respuesta actual de Nemil ya muestra ocho partidos; las lecturas antiguas de uno y cuatro partidos se conservan como evidencia de variación de la recuperación, sin sobrescribirlas. Las diferencias respecto a FBref no impiden mantener un conjunto GSA independiente. En este expediente no se ha utilizado ninguna cifra FBref para completar o corregir GSA.

## Decisión para la demostración

Mantener el modo por PJ ya acreditado en FA360 y no habilitar por 90′ dentro de este trabajo. Los tres registros y las dos parejas de páginas de partido quedan listos para revisión independiente. Una futura colección GSA deberá conservar sus IDs, definiciones, captura y corte no declarado; los numeradores oficiales ISL no se dividirán por estos minutos GSA.

Archivo estructurado: `data/candidates/isl-gsa-identity-and-scope-2026-12-11.json`. La propuesta de identidad está marcada como pendiente de revisión independiente y todos los registros tienen `integrated: false` y `eligible_for_per90_integration: false`.

Las URLs y las fechas de consulta constituyen las referencias duraderas. Los campos `source_ref`, `isl_ref`, `gsa_ref`, `isl_refs` y `gsa_refs` conservan identificadores de evidencia de esta sesión; no son URLs. La elegibilidad para integración por 90′ describe el estado de los datos, no la autorización del usuario.
