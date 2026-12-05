# FOOTBALL ANALYSIS 360° — Centro de Mando CSU 4

**Fecha de versión:** 05/12/2026  
**Exposición:** 14/12/2026  
**Rama:** `codex/csu-demo-14-diciembre-2026`  
**Estado:** prototipo operativo de demostración académica, *sin desplegar en la web principal*.  
**Entrada:** `csu-demo/centro-mando.html` o fichero único `csu-demo/FA360-CENTRO-DE-MANDO.html`.

## Decisión funcional

La pantalla principal deja de ser un conjunto de tablas y se convierte en una secuencia de trabajo:

1. Contexto de competición, calendario y dos equipos.
2. Comparación de indicadores por partido y cobertura del dato.
3. Preguntas de análisis, separadas de hechos tácticos.
4. Cuaderno por cinco momentos de juego: observación, referencia de evidencia, recomendación, prioridad y estado de revisión.
5. Banco de eventos: importar un JSON de forma **local**, filtrar por evento/proveedor y trasladar una referencia al cuaderno. Los minutos de partido no se convierten artificialmente en offsets de vídeo.
6. Scouting: fichero de plantillas y comparativas condicionadas por la cobertura.
7. Dosier de partido en HTML, impresión a PDF desde navegador y exportación JSON.
8. Fuentes, permisos y fiabilidad.

## Base de datos

- 7 competiciones y 826 resultados, más 1.533 partidos de calendario: instantánea pública **05/12/2026** procedente de open-matchday. No es una clasificación oficial; uso académico con atribución y verificación de licencias originales.
- 9 plantillas de clubes descriptivas (8 LaLiga + FC Goa); métricas individuales solo donde existan.
- El módulo de eventos **no incluye por defecto ningún registro de usuario ni datos privados**. Un JSON de eventing puede cargarse en memoria local del navegador desde el archivo del usuario, y sus registros no se suben a GitHub ni Supabase.
- La vista de ChatGPT se ha preparado **de forma privada** con el caso FC Goa–Mumbai del 05/12/2026: 43 eventos de proveedores, marcador final 2–0, **cero eventos contrastados mediante vídeo** y **sin sincronización con minutos del reproductor**. Esta versión privada no está incluida en el archivo HTML del repositorio.
- No se almacenan credenciales ni datos con acceso contractual de Sportian.

## Verificaciones

- `tests/csu-command.test.cjs`: las siete ligas, módulos, anotaciones, decisiones y exportación.
- `tests/csu-eventing.test.cjs`: banco de eventos con datos **sintéticos exclusivamente para pruebas**, transferencia al cuaderno y anexo de dosier, sin convertir un evento reportado en una observación validada.
- `tests/csu-browser.test.cjs`: ejecución real de Chromium headless, render del partido Racing–Deportivo y captura de control visual.
- GitHub Actions completó satisfactoriamente la ejecución `47552764987` y la prueba de eventos `47552738776`.
- Prueba manual automatizada local con Playwright: apertura de la versión HTML autónoma, cambio de liga, escritura de observación/recomendación, cambio de estado, exportación JSON, importación local del eventing FC Goa–Mumbai, filtro de goles, transferencia de evento al análisis y generación de dosier. **Resultado: PASS, sin errores JavaScript**.

## Limitaciones profesionales explícitas

- La aplicación es una demo offline con datos fechados, no un producto con backend, usuarios, permisos y actualizaciones confiables.
- El análisis táctico requiere visionado de vídeo; un evento de proveedor se conserva como evidencia indirecta.
- El dosier PDF usa la función de impresión del navegador; la presentación final requiere revisión de paginación en Safari del Mac.
- Falta integración autenticada con Supabase, catálogo de clubes y jugadores renovable, infraestructura de evidencias audiovisuales con derechos de uso y control de accesos.

## Protección de la versión pública

No se ha sustituido `main` ni la página GitHub Pages original. El código de la nueva versión está en la rama CSU; las copias de eventos privados se mantienen fuera del repositorio público.
