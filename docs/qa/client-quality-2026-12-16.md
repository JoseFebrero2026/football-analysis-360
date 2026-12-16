# Revisión de presentación de campogramas · 16 diciembre 2026

## Problema observado

En la página pública `analisis-partidos.html`, la selección de los encuentros 194648 y 194672 de Punjab FC muestra mapas reales, pero también grandes tarjetas vacías para remates a favor, remates recibidos y red de pases. El mapa individual muestra otra caja N/D antes de elegir jugador. La observación de la página publicada coincide con las rutas de renderizado de `fa360/multi-match-spatial-view.js`.

La cobertura existente no es completa. El cambio de presentación conserva ese hecho y no incorpora nuevos registros deportivos.

## Cambio

- Sólo aparecen tarjetas de gráficos que tienen evidencia validada en la selección.
- Las carencias quedan explícitas en un resumen compacto y en los contadores de cobertura. No se dibuja un campo de pases sin conexiones.
- El selector de encuentro agrupa primero los partidos con mapas o remates; conserva los resultados sin campogramas y el calendario.
- Una selección sin campogramas ofrece los partidos con evidencia del mismo equipo, competición y temporada. Cambiar de muestra es una acción explícita; las fuentes y los denominadores se recalculan.
- El mapa individual aparece después de elegir jugador. Su selector y el número de jugadores disponibles permanecen visibles.
- Los cuatro contadores de cobertura caben en una fila en pantalla amplia y en dos columnas en móvil. La metodología se consulta en un desplegable.
- El estado general también reconoce la ausencia de redes de pase como cobertura parcial.

## Comprobaciones

Pruebas locales de cálculo, selección de partidos, competición y retorno de contexto: **53 aprobadas, 0 fallidas, 0 omitidas**.

```sh
node --test tests/multi-match-spatial-engine.test.mjs tests/match-study-fixtures.test.mjs tests/team-study-context.test.mjs tests/analysis-competition-catalog.test.mjs
node --check fa360/multi-match-spatial-view.js
node --check tests/multi-match-spatial-browser.test.cjs
git diff --check
```

Las pruebas existentes de navegador se ajustan al comportamiento nuevo y añaden la recuperación de una selección sin mapas en una anchura de 390 px, manteniendo el contexto de la comparación. Reutilizan los archivos espaciales verificados; las dos filas adicionales de calendario son fixtures sintéticos de aceptación, identificados como tales.

**Pendiente:** ejecutar esas pruebas de navegador y revisar sus capturas en CI antes de publicar. El entorno local sólo dispone de un lanzador `/usr/bin/chromium` sin su binario. La descarga estándar de Playwright devolvió HTTP 403; el navegador remoto no alcanza el servidor local. La observación de producción no se presenta como validación visual de esta candidata.

## Siguientes problemas de producto identificados

La portada aún se titula «Presentación CSU 14 diciembre». La selección «Todos» incluye encuentros futuros y declara esa circunstancia: conviene decidir si el acceso inicial del cliente debe ofrecer primero los partidos disputados. Ninguno de estos dos comportamientos se modifica en este cambio acotado.
