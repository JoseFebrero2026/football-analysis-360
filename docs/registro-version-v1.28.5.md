# FOOTBALL ANALYSIS 360° — Registro de desarrollo y verificación v1.28.5

**Fecha:** 2026-12-02 (Europe/Madrid)  
**Estado técnico:** comparador y exportación PDF comprobados en Safari; coherencia interna sin incidencias en la muestra revisada.  
**Estado de fuente:** PitchAPI `validation_status: pending`. **No equivale a validación estadística externa.**

## Prueba real recibida

- Comparativa: Sandesh Jhingan, FC Goa, Indian Super League, temporadas 2026/27 y 2025/26.
- 6 participaciones y 540 minutos en 2026/27, frente a 12 participaciones y 1080 minutos en 2025/26, de acuerdo con los registros consultados.
- Módulo de auditoría: **18 participaciones**, **505 comprobaciones aritméticas y de integridad**, **0 incidencias detectadas**.
- Celdas de indicadores seleccionados: **22/28 con valor**, **4 con cobertura parcial** y **6 sin valor**.
- Radar: **9 indicadores con datos de 12**, dos polígonos, sin imputar ausencias como cero.
- Mapas de calor individuales: 530 acciones registradas (2026/27) y 792 (2025/26); ambos visibles.
- El PDF tiene **8 páginas A4**, todas con contenido. Se distinguen portada, dos fichas, radar, tabla de cobertura y anexos.
- El documento original de Safari incluye pie automático con `127.0.0.1`; se generó una copia de revisión sin ese elemento y sin metadatos personales.

**Importante:** este resultado demuestra el comportamiento de estas comprobaciones sobre una muestra de datos archivados, no la ausencia de errores en el proveedor ni una auditoría exhaustiva de la liga.

## Pruebas automáticas reproducibles

Se ejecutaron **8/8 pruebas con datos sintéticos** mediante Node:

1. Consistencia de estadísticas y mapas de calor.
2. Diferencia entre campo ausente y valor cero.
3. Detección de aciertos superiores a intentos.
4. Detección de cálculo /90 incorrecto.
5. Detección de apariciones duplicadas en una temporada.
6. Separación de temporadas en la clave de identidad.
7. Detección de suma de celdas del mapa inconsistente.
8. Conservación de `pending` durante las comprobaciones.

Ejecutar: `node --test tests/fa360-integrity-v1.28.5.test.cjs`.

## Copias y despliegue

- Archivo completo: `index-v1.28.5.html`.
- SHA Git del HTML: `ec65e6ce1b9810d4c4185a8f2d2613ec2f152040`. Se verificó después de subir el archivo.
- Rama: `backup/v1.28.5-2026-12-02`, derivada de la rama de respaldo anterior.
- La rama pública principal `main` y la base de datos de Supabase **no se modifican** al crear este respaldo.
- **Respaldo incompleto para restauración total:** se detectó dependencia relativa `fa360/intelligence.js` que no estaba en `main`. Antes de desplegar o borrar la carpeta local, copiar y contrastar las dependencias completas desde el Mac. No subir claves privadas ni tokens.

## Próxima fase del proyecto CSU

1. Preparar un paquete reproducible de la plataforma, con archivos auxiliares y sin secretos.
2. Definir formato de informe profesional de scouting y captación que distinga observación de vídeo, estadística y conclusiones técnicas.
3. Contrastar las métricas clave con vídeo o fuentes independientes para evolucionar desde integridad aritmética hacia validación estadística real.
