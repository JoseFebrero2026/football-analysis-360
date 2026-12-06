# CSU 8 · Explotación de datos individuales recientes · 06/12/2026

## Decisión
El registro de auditoría del 02/12 (docs/isl_cobertura_2026-12-02.md) indica 86/86 partidos y 774/774 bloques guardados en 2025/26, todos con validación pendiente. Es información histórica comunicada por el propietario; no una nueva comprobación de Supabase. No se reimporta el calendario ni se vuelven a descargar bloques estructuralmente válidos.

## Acceso
Data Analytics → Comparador ISL → Estudio individual reciente. Seleccionar 2025/26 o 2026/27, cargar calendario almacenado, seleccionar club y partido finalizado, leer sus bloques y elegir jugador por ID. La consulta de un partido es independiente de la agregación de toda la temporada. Lee pitch-read con la sesión existente. Presenta minutos e indicadores originales, mapa de calor de acciones 16×12 (solo frame acting_ltr) y remates (105×68 m) cuando el contrato es reconocible. No dibuja pases, recepciones ni defensa a partir de recuentos. No imputa minutos, xG ni coordenadas; controla IDs, duplicados, lados, celdas y conflictos de exposición entre bloques. Los autogoles se separan. La validación es estructural, no certificación estadística.

Opcionalmente, pulsar Recuperar bloques ausentes para consultar los tres tipos del conector pitch-data ya comprobados en el diagnóstico anterior: players, advancedPlayers y heatmaps. Un máximo de tres solicitudes secuenciales por intento y partido, nunca sobre bloques válidos; sin reintentos automáticos. Se detiene ante error o cuota restante declarada 0. Los remates se leen solo del almacén hasta contrastar el contrato del conector directo. Recuperación en memoria, no escritura. Exportación JSON local de bloques estructuralmente validados y procedencia para revisión futura. Sin nueva API key ni credenciales en el código.

## Fuentes de contrato
- https://pitchapi.dev/docs/matches (cuadrícula y frame).
- https://pitchapi.dev/docs/shots (coordenadas y periodos).
- https://pitchapi.dev/docs (sesión/planes, cuotas y errores).
- https://pitchapi.dev/terms (términos publicados el 29/11/2026).

## Pendiente
Validar la muestra privada de ambos periodos y el formato real de los bloques. El contrato servidor de pitch-storage no está en este repositorio; no se afirma persistencia de nuevas recuperaciones, actualización semanal privada ni importación real en esta fase. Los bloques ya guardados siguen intactos. Las pruebas utilizan registros sintéticos aislados. Verificar en navegador con sesión autorizada.
