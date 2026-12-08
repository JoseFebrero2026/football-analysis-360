# Ensayo técnico de la demostración CSU14

8 de diciembre de 2026 · Chromium 156 en Linux.

El ensayo de siete muestras se hizo en el commit `ea6c9ae` de la PR #77, que incorpora la PR #79. El recorrido de contingencia se capturó en una copia local de la rama de release (`fd97979`) con los ajustes de portada y Rival de esta PR. Las capturas y el PDF usan el archivo público y ningún mapa individual de las cinco muestras pendientes.

| Comprobación | Resultado |
| --- | --- |
| Cambio de club | Se limpian el jugador y el SVG anterior. Los colores y escudos corresponden al equipo elegido. |
| Cambio de partido y competición | Punjab pasa de 194648 a 194672 y limpia jugador y mapa. LaLiga no muestra el panel ni conserva los partidos de ISL. De vuelta a ISL se exige elegir jugador de nuevo. |
| Archivos ausentes o cruzados | El visor informa 6/7 en ambos casos, identifica el archivo rechazado y mantiene la muestra válida. |
| Próximo rival | Odisha–Goa aparece al consultar el corte antes del 9 de diciembre, solo para los clubes del encuentro. El 14 de diciembre, con el mismo archivo, Odisha muestra N/D. |
| Navegación pública | Portada → Piloto ISL → enlace por club a Rival → Scouting → estudio individual histórico. Las cinco rutas también responden HTTP 200 en Pages. |
| Exportación | El botón de Rival solicita impresión. Chromium produce un PDF A4 apaisado de cinco páginas con la identidad de Bengaluru, la fuente y el estado N/D de cobertura colectiva. |

[CI del commit original de la #77](https://github.com/JoseFebrero2026/football-analysis-360/actions/runs/48115381868) · [Registro de ejecución](validacion.log)

## Recorrido corto de contingencia

1. **Portada, 45 s.** Identifica la ISL 2026/27 como liga piloto y señala que el balance de la tarjeta es de FC Goa. [Captura de portada](01-portada.png)
2. **Piloto ISL, 90 s.** Cambia de Odisha a Bengaluru y muestra el escudo, el color y los resultados documentados. En «Partidos y goles» enseña el próximo partido si la fuente lo acredita. El día de la presentación, con el corte actual, muestra N/D. [Captura de Piloto ISL](02-piloto-isl.png)
3. **Rival, 90 s.** Abre el informe desde el enlace del club seleccionado. Usa el caso Bengaluru para mostrar estadísticas colectivas y el aviso N/D de los campogramas colectivos. Pulsa «Exportar informe PDF». [Captura de Rival](03-rival.png) · [PDF de Bengaluru](informe-bengaluru.pdf)
4. **Scouting, 60 s.** Abre el estudio individual público y señala que sus eventos son de 2021/22. [Captura de Scouting](04-scouting.png)

Si falla la conexión, abre las cuatro capturas y el PDF en ese mismo orden. Los archivos se pueden descargar juntos desde la rama de esta PR.

## Reproducción

```sh
node --test --test-concurrency=1 tests/*.test.mjs tests/*.test.cjs
```

Para guardar capturas y PDF, ejecuta la prueba de recorrido en una copia de release que incluya los ajustes de portada y Rival y los archivos de prueba. Requiere Chromium y Poppler.

```sh
FA360_DEMO_EVIDENCE=/tmp/fa360-csu14 node --test tests/csu14-demo-route-browser.test.cjs
```

Siguen pendientes el ensayo en Safari para macOS con red real y la validación independiente de procedencia y derechos de las cinco muestras de la #77. La contingencia usa solo vistas públicas. La trayectoria privada de Scouting requiere una sesión autorizada.
