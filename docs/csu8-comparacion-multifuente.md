# FA360 · Protocolo de comparación multifuente v1.0 (CSU 8)

## Principio
La cantidad de datos de un jugador no mide su rendimiento. Tres capas independientes: base común, ampliación avanzada y evidencia espacial/vídeo. Ninguna añade puntos por existir. No se publica una puntuación global ni se ordenan jugadores por cobertura.

### Base de comparación
Métricas candidatas: goles, asistencias, remates, pases intentados, entradas, interceptaciones, recuperaciones. Minutos y registros documentados se muestran como exposición y alcance. Tasa = 90 × recuento / minutos de las mismas filas. Nulo si falta dato, denominador o cobertura de las filas; cero solo cuando consta. No tratar posesión, GPS, carreras, distancias, mapas de calor o xG como equivalentes a recuentos básicos.
Un indicador puede ser comparable en una pareja y no en un grupo más amplio: se usa la intersección exacta de indicadores, nunca se completan huecos. Mostrar el número de métricas comparables respecto del conjunto solicitado como cobertura informativa independiente.

### Reglas
1. Conservar fuente, ID de jugador, competición, temporada, corte/instantánea, alcance y exposición. No enlazar IDs por nombre.
2. Una definición de métrica debe ser homogénea en todos los partidos de un jugador. Definiciones de distintos proveedores requieren equivalencia documental explícita y versionada (registro APPROVED_EQUIVALENCES). No basta un nombre igual. De momento el registro interproveedor está vacío: no se ha verificado un par de definiciones ni minutos de StatsBomb y PitchAPI en la misma temporada.
3. Separar tasas de minutos de porcentajes: una precisión de pase requerirá numerador y denominador equivalentes de las mismas filas; no se promedian porcentajes. No comparar xG/xA entre modelos distintos sin validación.
4. Contexto de comparación: misma competición, temporada, corte y alcance, y misma convención de minutos. El comparador PitchAPI actual usa la misma sesión de lectura del almacén, no acredita corte oficial ni cobertura del calendario individual. Comparación exploratoria, no ranking.
5. Para una futura evaluación por rol, exigir posición/rol contrastado y homogéneo, cobertura certificada y un mínimo inicial configurable de 450 minutos por jugador (criterio prudencial provisional, no umbral científico). Además, mismos indicadores requeridos. No se habilita puntuación global incluso cuando se cumplen estas condiciones.
6. Los resultados sin equivalencia quedan en columnas separadas para inspección, sin barras comparativas. Los mapas de eventos no se dibujan sin coordenadas. El análisis cualitativo de vídeo permanece independiente y con evidencia trazable.

## Estado real
PitchAPI: comparador existente 2025/26–2026/27 con origen de cada métrica por bloque, detección de mezclas, base común y avanzada y barras de valores /90 solo en indicadores compatibles. Las ocasiones creadas no se copian al campo de pases clave. No se certifican roles o minutos completos de temporada.
StatsBomb: archivo espacial 2021/22 con eventos originales, sin minutos individuales acreditados en el agregado actual. No es comparable numéricamente con una temporada reciente de PitchAPI. Para habilitar una comparación real multifuente hay que importar recuentos/minutos contrastados del mismo periodo y documentar correspondencias; no inventar una calibración ni simular datos.
La cobertura de partidos y la cobertura de indicadores son distintas. Registrar el catálogo oficial y minutos de cada jugador sigue pendiente. Los mapas y el vídeo enriquecen la ficha, no modifican el resultado estadístico común.

## Pruebas
node --test tests/player-comparison-policy.test.mjs tests/player-season-engine.test.mjs
Las equivalencias del test son ficticias, aisladas y no habilitan equivalencias en producción.
