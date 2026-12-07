# CSU9 · Aceptación de la comparativa multiclub

Rama analizada: `feature/csu9-isl-neutral-compare-20261207`. El 7 de diciembre se comprobó que `fa360/isl-team-compare.js` tenía el mismo blob que en [0bdc3402](https://github.com/JoseFebrero2026/football-analysis-360/commit/0bdc3402b790b14f094a2523dc6bc98474b58ba9). Validación del modelo y controles por DOM simulado; Safari real pendiente.

| Caso | Esperado con datos del 06/12 |
|---|---|
| Inicio de la comparativa | 13 opciones por desplegable, ninguno preseleccionado. Rechazar repetir el mismo club. |
| Bengaluru–NorthEast | 17,33 frente a 15,44 remates/PJ, con 6 y 9 PJ. Los totales son 104 y 139, no usar los totales para deducir la misma ventaja. |
| Kerala–Punjab | Ambos con 11 puntos, puestos 5.º y 7.º. Remates/PJ 15,67 y 15,43. Intercambiar la pareja conserva cifras y cambia los destinos con su lado. |
| Churchill–Goa | 14,00 frente a 15,71 remates/PJ; resolver variantes de nombre mediante el ID. |

## Regresiones a resolver antes del ensayo

1. **PDF:** con pareja válida sigue deshabilitado y sin escucha el botón Exportar comparativa PDF. Abrir la impresión de la comparativa con la misma pareja, fecha de corte y datos, no la hoja de Rival. Mantener el botón desactivado sin pareja válida. Probar página completa y leyendas en Safari de Mac e iPad.
2. **Ir a Rival:** con LaLiga en la otra pestaña, ambos botones aparecen habilitados pero ninguno navega ni explica por qué. Seleccionar explícitamente la ISL antes de transferir el club o dar un estado accionable. Verificar los dos lados.
3. **Próximo corte:** el auditor acepta el archivo actual pero rechaza la misma estructura con un corte coherente del 09/12 por un literal del 06/12. Validar formato, temporada, ventana y cohorte; pintar el corte cargado. No representar el ejemplo sintético como un resultado del día 9.
4. **Rangos duplicados:** dos clubes con el mismo `official_rank` pasan hoy la validación. Comprobar la permutación 1–13 y preservar la clasificación oficial; no reconstruirla mediante el orden filtrado.

No se modificaron los archivos de la comparativa ni `main`. El [borrador #53](https://github.com/JoseFebrero2026/football-analysis-360/pull/53) es un cambio independiente de datos espaciales.
