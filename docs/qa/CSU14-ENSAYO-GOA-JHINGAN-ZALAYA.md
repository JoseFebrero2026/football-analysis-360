# CSU14 · Caso de demostración: dos defensas de Goa en el mismo partido

**Partido:** [FC Goa–Kerala Blasters, ISL 2026/27, 29/11/2026, #194669](https://www.indiansuperleague.com/matchcentre/194669). **Versión de referencia:** [#100](https://github.com/JoseFebrero2026/football-analysis-360/pull/100), `c9c1c9f`; prueba de selección original en #98. **Alcance:** una muestra, no mapas de temporada, progresiones por carril ni seguimiento sin balón.

## Recorrido corto para el ensayo

**En calibración:** las filas de esta nota son posiciones en la rejilla, no bandas físicas hasta confirmar qué lado del ataque corresponde a `y=0`. La interfaz #100 usa el vocabulario táctico que pidió José; no extraer una conclusión izquierda/derecha de esos rótulos hasta cerrar la comprobación.

1. Abrir [Rival FC Goa](https://josefebrero2026.github.io/football-analysis-360/demo-csu5.html?team=FC%20GOA#rival). En el mapa individual seleccionar **Sandesh Jhingan #3** y elegir como segundo jugador **Álex Zalaya #15**.
2. Pregunta para el cuerpo técnico: **¿En qué franjas intervino con balón cada defensa en este partido?** Usar la tabla: Jhingan concentró 57 de sus 74 acciones documentadas en la franja superior; Zalaya acumuló 61 de 64 entre la central y la inferior. No deducir superioridad, posición media, formación ni recorridos.
3. En la red del mismo partido, el enlace entre Tomba y Ronney representa dos relaciones inferidas: **Tomba → Ronney 8; Ronney → Tomba 5**. El trazo recto se superpone. En iPad o PDF, añadir una lista textual de direcciones si se presenta este ejemplo; sin ella, no usar la línea para enseñar el sentido. La red de Goa termina **63:16** (primer cambio propio); los nodos son centros ponderados de acciones con balón del partido completo.
4. Si se ensaya exportación, conservar partido, nombres, totales y tabla. Las franjas describen el eje transversal de la cuadrícula, no ataques por carriles. Cambiar a Odisha limpia ambos mapas y a NorthEast deja el mapa N/D; no sustituir un club por otro.

| Franja en pantalla | Jhingan | Zalaya |
|---|---:|---:|
| Superior | 57/74 · 77 % | 3/64 · 4,7 % |
| Central | 17/74 · 23 % | 32/64 · 50 % |
| Inferior | 0/74 · 0 % | 29/64 · 45,3 % |

**Leyenda vigente desde #99:** escala común de recuentos en los dos mapas. La celda más intensa de Jhingan tiene seis acciones (opacidad 0,950) y la de Zalaya cinco (0,817); comparar proporciones en la tabla. Si se muestran los 40 enlaces del visor, identificar la selección como **40 de 76 conexiones inferidas de Goa**.

**Comprobación de auditoría:** ejecuté el JS exacto de #98 con ambos JSON originales de cuadrícula en un DOM de prueba. Dos SVG y la tabla anterior en Goa; 0 SVG con sección visible y comparación cerrada en Odisha; 0 SVG y sección oculta en NorthEast. No sustituye una comprobación nativa del PDF. El visto bueno de José en Safari correspondió a la red de Odisha; su captura de Goa mostraba un mapa, no el comparador de dos jugadores.

[Cuadrículas de la muestra](https://github.com/JoseFebrero2026/football-analysis-360/blob/7f0c8703f5985d78e4a884ee5374f0c22205c245/data/verified/isl-player-action-heatmaps-194669.json) · [Publicación del comparador](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48366574658) · [Alcance y derechos](https://github.com/JoseFebrero2026/football-analysis-360/pull/81).
