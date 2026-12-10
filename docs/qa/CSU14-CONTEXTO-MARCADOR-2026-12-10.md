# CSU14 — Remates según el marcador previo

## Objetivo

Permitir al analista seleccionar las acciones según la situación del equipo antes de rematar. El caso Goa–Kerala ya mostraba el marcador en cada ficha, pero no permitía utilizarlo para filtrar el campograma y sus registros.

Se añade «Marcador antes del remate» al grupo existente: todos los contextos, empatando, por delante, por detrás y sin contexto acreditado. Funciona junto con equipo, jugador y mitad. El mapa, la lista, el resumen y el detalle se mantienen sincronizados; al abrir una pregunta mediante «Ver registro», se limpia el filtro contextual para que no oculte la acción solicitada.

## Procedencia y reglas

Se reutilizan los dos archivos verificados que ya consume el estudio: `data/verified/isl-current-spatial-evidence-2026-12-07.json` y `data/verified/isl-player-action-heatmaps-194669.json`. No se adquieren nuevas muestras, no se cambian datos y no se vinculan proveedores por nombre. El partido es FC Goa 2–3 Kerala Blasters FC, ISL `194669`, del 29/11/2026.

La categoría se calcula desde `scoreContext.before`, en la perspectiva del equipo del remate y con los identificadores local/visitante del modelo. Un remate que acaba en gol conserva el marcador anterior al gol. Si el orden respecto de un gol no se puede acreditar, se clasifica como desconocido.

| Equipo | Situación previa | Remates | xG acumulado del proveedor | Dentro / fuera del área |
| --- | --- | ---: | ---: | ---: |
| Goa | Empatando | 7 | 0,26 | 4 / 3 |
| Goa | Por detrás | 11 | 1,10 | 7 / 4 |
| Kerala | Empatando | 4 | 0,18 | 1 / 3 |
| Kerala | Por delante | 7 | 0,45 | 5 / 2 |
| Kerala | Sin contexto acreditado | 1 | 0,10 | 1 / 0 |

La acción incierta es el remate de Mohammed Sanan al 37′ (`s_3kqtRE`). Comparte minuto con el primer gol y no dispone de segundos que permitan ordenar ambos registros. No se asigna a empate ni a ventaja.

## Uso deportivo y límites

El filtro permite preguntar cómo se prepararon los remates cuando el equipo iba por detrás, y seleccionar acciones para contrastar apoyos, oposición y opciones de continuidad. No demuestra una relación causal entre marcador y calidad del remate. Los estados tuvieron duraciones diferentes y aquí no se calcula tiempo de exposición: los recuentos no son tasas de intensidad ni indicadores por 90 minutos.

Una selección sin remates presenta xG N/D y un mensaje de ausencia de observaciones; no se interpreta como menor rendimiento. Las rejillas individuales conservan el partido completo y no se filtran, porque no existe desglose temporal de esas celdas. La selección de equipo, jugador, mitad y marcador se conserva como texto visible en la impresión.

## Comprobaciones de la entrega

Las pruebas del motor cubren la perspectiva de ambos equipos, los cinco goles con marcador previo, la incertidumbre del minuto 37, la combinación de filtros y la inmutabilidad de los datos. La prueba de navegador cubre los recuentos, la correspondencia del campograma, una selección vacía, la apertura de Nemil desde otra selección, las rejillas sin modificar y el contexto visible al imprimir.

El resultado del CI y la revisión de la página publicada se registran en la PR. No se afirma que estas pruebas acrediten reproducción de YouTube ni un ensayo en Safari del Mac del usuario.
