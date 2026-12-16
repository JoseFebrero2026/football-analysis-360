# Estado de recuperación — 16 de diciembre de 2026

La primera entrega se integró mediante PR141: tablas oficiales de 13 clubes con corte 14/12, presentación de cobertura y adquisición verificable de 53 partidos. CI:898 pruebas aprobadas, cero fallos y cero omitidas.

## Ampliación de esta revisión

Se sincroniza el trabajo recuperado del entorno: catálogo de 38 partidos con mapas (31 nuevos), portada de trabajo, catálogo de 26 fuentes y parser reproducible de HTML oficial. Cobertura:1168 registros jugador-partido,276IDs del proveedor,51530 acciones y 13 clubes. Siete capturas quedan excluidas por discrepancias. Ocho adicionales permanecen como candidatos que requieren un alias por ID.

Las estadísticas individuales (2106 registros;1631 con minutos explícitos y 475 sin ellos) siguen siendo candidatas. La captura de 53 partidos no implica validación ni publicación de todas las familias.

Se conservan las correcciones de fecha UTC/Madrid y de audit_source del snapshot. La cronología de goles mantiene su corte propio del 06/12. Las pruebas históricas utilizan fixtures de siete mapas y la publicación actual se comprueba por separado sobre los 38 archivos reales.

La guía del iPad, el catálogo CSV y el ZIP de evidencias están guardados en la Biblioteca del proyecto. El plan completo se encuentra en PLAN-RECUPERACION-ENERO-2027.md.

Esta ampliación debe superar sus propias pruebas y comprobar su despliegue antes de presentarla como publicada.
