# QA del informe de rival ISL 2026/27

El 7 de diciembre de 2026 se abrió `demo-csu5.html#rival` por HTTP en Chromium 156 de Codex Cloud. Las capturas anteriores corresponden a `bee1b15` de la PR #48. La revisión final incorpora también `3e6896c` de esa PR.

| Vista | FC Goa | Odisha FC |
|---|---|---|
| Escritorio, 1440 × 900 | [Antes](antes-desktop-goa.png) · [Después](despues-desktop-goa.png) | [Antes](antes-desktop-odisha.png) · [Después](despues-desktop-odisha.png) |
| Tableta, 1024 × 768, entrada táctil emulada | [Antes](antes-tablet-goa.png) · [Después](despues-tablet-goa.png) | [Antes](antes-tablet-odisha.png) · [Después](despues-tablet-odisha.png) |

Las imágenes recogen la sección de campogramas completa. Una sesión nueva comenzó con el selector vacío. Al alternar FC Goa y Odisha FC se conservaron el documento y la posición de navegación entre módulos. Cambiaron la identidad, los indicadores colectivos y las etiquetas de los cinco campos. El escudo local de Goa apareció en su análisis y desapareció al elegir Odisha o al abrir Plantillas archivadas. El color corporativo de la portada se conservó.

Odisha mostró cinco partidos en el corte, dos puntos, cinco goles a favor, ocho en contra y cinco campogramas N/D. La captura documental del club enlaza a clasificación, tiros y ocasiones creadas. Las visualizaciones con coordenadas se probaron con fixtures sintéticos. La cobertura real de coordenadas actuales sigue pendiente. Safari de iPad queda pendiente de prueba en dispositivo. El entorno Linux denegó con HTTP 403 la descarga adicional de WebKit.

El PDF de Odisha tiene cuatro páginas A4 horizontales. Se revisaron las cuatro páginas renderizadas, los cinco gráficos, los enlaces y la interpretación final. El texto extraído conserva los avisos N/D y el informe de 2026/27. [Informe en PDF](informe-odisha.pdf)

## Contrato del importador

| Capa | Validación |
|---|---|
| Calendario | Se comprueban `data.league.id`, `data.league.season`, identidades de equipos y estado `finished`. La foto procede de `home_team.image_url` o `away_team.image_url`. |
| Calor | Se exige `data.match_id` y la cuadrícula global `grid.length=16`, `grid.width=12`, `frame=acting_ltr`. Las celdas y el total de acciones se comprueban por equipo y lado. |
| Remates | Se conservan el periodo, la identidad y las coordenadas del tirador. Un periodo malformado invalida la capa. Para el club defensor se giran ambos ejes 180°. |
| Red | Se conservan las medias originales, los jugadores, las aristas dirigidas y la ventana devuelta. El contrato de red consultado identifica el origen de los pases, pero deja sin especificar la unidad y orientación de esas medias. La capa importada mantiene su geometría de visualización como N/D. |
| Permisos | El flujo manual procesa la captura en el runner con el secreto de Actions y permisos de solo lectura. El importador registra el permiso de redistribución como pendiente. Esta validación utilizó el contrato público y fixtures, sin solicitudes autenticadas. |

El esquema de referencia es el OpenAPI incluido en el SDK oficial. Los ejemplos del servidor MCP del proveedor documentan el calendario, los remates por periodos y las redes. Las identidades y cantidades de los fixtures de prueba son sintéticas. [OpenAPI de PitchAPI](https://github.com/pitchapi/sdk-typescript/blob/8bf660a84eaf4c4f130c817275f13f20dbc7b8a1/openapi/openapi.yaml) · [Ejemplos oficiales](https://github.com/pitchapi/mcp/blob/69b58bfaa16e6b1ad8a00c7f9d4d5849cb45f932/test/fixtures.ts)

## Reproducción

Con Node 22, Chromium, FFmpeg y Poppler, ejecutar desde la raíz:

```sh
node --test tests/*.test.mjs tests/*.test.cjs
```

En Cloud pasaron 411 de 411 pruebas, sin omisiones. Los tests de navegador sirven el checkout por HTTP y utilizan el proxy HTTPS del entorno. El test de PDF simula la ausencia del fichero espacial para que el caso negativo sea repetible. Las capturas de esta carpeta y el PDF se generaron contra el almacén público. Para repetir la comprobación manual, servir la raíz con `python3 -m http.server 3000`, abrir `/demo-csu5.html#rival`, seleccionar FC Goa y luego Odisha FC y pulsar **Exportar informe PDF**.
