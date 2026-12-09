# Recorrido de contingencia CSU14

8 de diciembre de 2026 · Chromium 156 en Linux.

La contingencia usa vistas públicas de la rama de release y el caso Bengaluru. Las capturas y el PDF se generaron en una copia local de release con los ajustes de portada y Rival de esta PR. La rama de release cambió únicamente de checklist entre el corte de las capturas (`fd97979`) y la base de esta PR (`fbc5a4d`).

1. **Portada, 45 s.** Identifica la ISL 2026/27 como liga piloto y señala que el balance de la tarjeta es de FC Goa. [Captura de portada](01-portada.png)
2. **Piloto ISL, 90 s.** Cambia de Odisha a Bengaluru y muestra el escudo, el color y los resultados documentados. En «Partidos y goles» enseña el próximo partido si la fuente lo acredita. El 14 de diciembre, con el corte actual, muestra N/D. [Captura de Piloto ISL](02-piloto-isl.png)
3. **Rival, 90 s.** Abre el informe desde el enlace del club seleccionado. Usa el caso Bengaluru para mostrar estadísticas colectivas y el aviso N/D de los campogramas colectivos. Pulsa «Exportar informe PDF». [Captura de Rival](03-rival.png) · [PDF A4 de Bengaluru](informe-bengaluru.pdf)
4. **Scouting, 60 s.** Abre el estudio individual público y señala que sus eventos son de 2021/22. [Captura de Scouting](04-scouting.png)

Si falla la conexión, abre las cuatro capturas y el PDF en ese mismo orden. Las cinco rutas públicas del recorrido responden HTTP 200 en Pages. El sitio descarga los índices del almacén en tiempo de ejecución.

## Validación reproducible

```sh
node --test --test-concurrency=1 tests/*.test.mjs tests/*.test.cjs
FA360_DEMO_EVIDENCE=/tmp/fa360-csu14 node --test tests/csu14-demo-route-browser.test.cjs
```

La prueba de recorrido requiere Chromium y Poppler. Verifica los enlaces, la identidad de Bengaluru, el botón de exportación y el texto del PDF. El test de próximo rival comprueba la fecha del corte original y simula el 14 de diciembre. [Registro local](validacion.log)

La validación de los siete partidos, incluidos el rechazo de un ID cruzado y los cambios de club, encuentro y competición, queda en la [PR técnica #82](https://github.com/JoseFebrero2026/football-analysis-360/pull/82). La [auditoría #81](https://github.com/JoseFebrero2026/football-analysis-360/pull/81) condiciona la incorporación de esas muestras al contraste de origen y de derechos. Siguen pendientes el ensayo en Safari para macOS y la comprobación de la trayectoria privada de Scouting con sesión autorizada.
