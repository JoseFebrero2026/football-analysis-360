# FA360 · Revisión de comparaciones de Libia · 10/12/2026

## Objetivo y versión de partida

Incorporar Libia como segunda liga del proyecto sin reducir la preparación del **14 de diciembre**. La PR [#118](https://github.com/JoseFebrero2026/football-analysis-360/pull/118), procedente del trabajo de fuentes, incorporó la página única `liga-libia.html`, 28 clubes, 25 fichas con estadísticas, 356 registros de plantillas y 13 resultados. Base de esta revisión: `49a1d48b018c4c09373a07c2189c4e40c3261b6c`.

Se utiliza esa página y su catálogo. No se publica un segundo piloto reducido ni se sustituyen los balances GSA por los de GioScore. La clasificación elegida, sus ajustes y los conflictos de pertenencia se mantienen documentados. Los motores, datos y tareas diarias de India permanecen intactos.

El archivo **Directorio_Scouting_Libia_Irak_Iran.xlsx** se recuperó directamente, incluidos sus hipervínculos. Se usa como directorio de investigación; no es una fuente de estadísticas verificadas por sí mismo. No se requiere que el usuario vuelva a enviarlo.

## Comprobación de cinco perfiles

Se revisaron las filas domésticas Premier League 26/27 de cinco perfiles, separadas de CAF, selección e histórico. Los totales y clubes coinciden con los registros integrados:

| Perfil | PJ | Minutos publicados | Goles | Asistencias canónicas |
|---|---:|---:|---:|---:|
| [Hamdou El Houni](https://gioscore.com/football/player/hamdou-el-houni/160314) | 4 | 299 | 5 | 2 |
| [Loren Zúñiga](https://gioscore.com/football/player/loren-zuniga/37544531) | 5 | 444 | 3 | 1 |
| [Fiston Mayele](https://gioscore.com/football/player/fiston-mayele/37368045) | 4 | 175 | 3 | N/D |
| [Ezoo El Maremi](https://gioscore.com/football/player/ezoo-el-maremi/37350103) | 4 | 222 | 3 | N/D |
| [Muaid Ellafi](https://gioscore.com/football/player/muaid-ellafi/27441533) | 4 | 250 | 2 | 4 |

Las posiciones y titularidades publicadas de estos cinco perfiles se conservan con su procedencia. Una posición en el perfil no acredita su función táctica en cada partido. No se unen fichas de GSA y GioScore por coincidencia de nombre.

### Incidencias de minutos y asistencias

El perfil de Hamdou presenta 90 minutos en Assabah–Al Ahli Tripoli, del 09/12/2026; la [página del partido de GioScore](https://gioscore.com/football/match/al-ahli-tripoli-assabah-sc/19677180) muestra 96. Puede corresponder a criterios de descuento diferentes, pero esa interpretación no está conciliada. No se atribuye al registro la condición de acta oficial.

Las asistencias de Fiston y Ezoo figuran en blanco en el [ranking de liga](https://gioscore.com/football/tournament/libya/premier-league/851), mientras sus filas domésticas de perfil muestran 0. Se conservan ambas observaciones y se mantiene `assists: null` hasta aclarar la diferencia.

En el primer motor, cualquier número positivo de minutos habilitaba el cálculo por 90. Ese criterio no distinguía minutos publicados de exposición conciliada. La revisión introduce `minutes_status`, `rates_allowed`, `minutes_note` y `minutes_source_urls` en las 25 fichas estadísticas. Los 23 registros con minutos se clasifican como `published-unreconciled`; los otros dos, `unavailable`. Ninguna ficha de esta captura permite tasas por 90.

Los diez valores publicados de G/90 se conservan en `provider_reported_goals_per90` como observaciones del proveedor; el campo canónico `goals_per90` queda nulo. La misma guardia protege el modelo enriquecido, la tabla, la ficha, la ordenación, el comparador y el CSV. Las fichas de plantilla sin minutos siguen siendo válidas y no ganan estadísticas por inferencia.

## Comportamiento de las comparaciones

El comparador admite de dos a cinco jugadores y comprueba identidad, competición, temporada y procedencia estadística. Si uno carece de minutos conciliados, se bloquean las tasas por 90 del conjunto. Los totales publicados, PJ, minutos y fuentes permanecen disponibles. Cambiar entre plantillas y estadísticas limpia la selección para no arrastrar identidades de otro conjunto.

Las barras de jugadores muestran valores publicados y diferencian N/D de cero. La comparación de equipos explica puntos y PJ, avisa de diferentes tamaños de muestra o grupos y conserva los ajustes de puntos. Se evita presentar un ganador, un percentil de liga o una conclusión táctica a partir de esos totales.

## Actualización y presentación del 14

Los sellos originales de consulta de fuentes no cambian por corregir el código o añadir una revisión. Esta entrega sigue siendo una instantánea del **10/12/2026**, sin actualización automática de Libia. El último partido incluido en una muestra no se presenta como fecha global de actualización de la liga.

La presentación mantiene sus cinco pasos principales de India y el caso Goa–Kerala. Libia es una ampliación disponible desde el selector de competiciones. El vídeo y la publicidad se aplazan por indicación del usuario al 11/12; no condicionan estas correcciones estadísticas. La rama de demostración solo se avanza a una versión contrastada.

## Verificación

La suite comprueba tasas con minutos ausentes, publicados y conciliados; bloqueo común de una comparación; nulos y ceros; límites de selección; CSV; compatibilidad de competición y fuentes; y navegación entre ligas. Los datos reales se contrastan con sus incidencias y el resto de la regresión se ejecuta en CI.

La PR registra el HEAD exacto, las pruebas completas, la publicación de Pages y la comprobación de la URL pública. La verificación en navegador cloud no se presenta como ensayo de Safari en el Mac del usuario.
