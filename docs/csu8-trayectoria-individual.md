# CSU 8 · Trayectoria individual ISL — 06/12/2026

El jugador es la unidad del scouting longitudinal. Prioridad: 2025/26 y temporada actual 2026/27. Los clubes históricos no se eliminan por dejar de participar. Cada combinación ID original del proveedor / temporada / club conserva sus filas y cobertura. Los homónimos y distintos proveedores no se vinculan sin identidad contrastada.

## Integración
Data Analytics → comparador ISL → Trayectoria individual. Usa la sesión existente de Supabase y el cliente de solo lectura pitch-read. No importa ni modifica datos, tablas, permisos ni credenciales. La consulta requiere activación expresa y se puede cancelar.

Se muestran clubes por temporada, registros individuales con minutos conocidos, minutos y métricas observadas. N/D para métricas ausentes o incompletas; la cobertura se refiere a partidos finalizados almacenados, no al calendario oficial. Sin registro no se infiere que el jugador no jugó. El comparador permite localizar a un jugador en todos los clubes observados de la temporada; su radar sigue siendo agregado de temporada.

## Límite conocido
El almacén público dispone de eventos StatsBomb ISL 2021/22 y una copia de plantilla FC Goa sin métricas individuales verificadas; no acredita cobertura individual 2025/26 o 2026/27. La consulta privada es la prueba necesaria para conocer la cobertura reciente real. No se incluyen eventos antiguos ni se usa el nombre para asociarlos. No se ha importado calendario ni estadística nueva.

## QA
node --test tests/player-season-engine.test.mjs tests/player-history-engine.test.mjs
Pruebas con datos sintéticos aislados. Verificar adicionalmente acceso, selector, cancelación y cobertura con sesión autorizada en navegador.
