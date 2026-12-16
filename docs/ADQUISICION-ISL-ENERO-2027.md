# Adquisición ISL para la reunión del 11 de enero de 2027

## Motivo y alcance

El cliente ha señalado falta de profesionalidad y numerosos campos vacíos.
Esta entrega inicia la ampliación verificable de los datos. El corte base son
53 resultados publicados hasta el 14 de diciembre de 2026, consultados por el
flujo diario el 15 de diciembre. Ese número no acredita cobertura de métricas.

## Ejecución

`fa360-isl-evidence-review.yml` usa la credencial protegida `PITCHAPI_API_KEY` ya
empleada por el proyecto. No se publica ni se copia al navegador. El flujo tiene
permisos de lectura y genera un artefacto de revisión, sin modificar main, Pages
ni el almacén publicado. Puede ejecutarse manualmente y, en esta adquisición
inicial, al cambiar el importador en `feature/data-enrichment-20261216`.

Se consultan siete capas por encuentro: remates, mapas de acciones, estadísticas
de jugadores, alineaciones, eventos, conexiones de pases y analítica individual.
Se concilian fecha, local, visitante y marcador con el corte base. Los partidos
ambiguos o con discrepancias quedan separados; los futuros y los que aún no han
finalizado no se importan. La primera pasada está limitada a 500 peticiones.

Cada respuesta conserva endpoint, fecha, IDs del proveedor y SHA-256. Un 404 se
registra como ausencia; un fallo de red o de esquema no cuenta como ausencia ni
como cobertura. Ante 401, 403 o 429 se detiene la adquisición. No hay reintentos
para eludir límites. La clave sólo se envía al dominio documentado del proveedor.

## Revisión antes de mostrar nuevos datos

El artefacto diferencia captura de validación. Las estadísticas individuales
mantienen su formato original: el contrato admite grupos variables y no permite
suponer minutos a partir de apariciones. La nueva cobertura no se suma hasta
conciliar jugadores, equipos, periodo, unidades y fuente.

Los mapas son acciones con balón según la definición del proveedor, no tracking.
Las redes de pases del proveedor infieren receptores y usan una ventana que
puede terminar en el primer cambio. Sus coordenadas se conservan sin dibujarlas
hasta confirmar el marco de orientación. No se fabrican posiciones ni enlaces.

Las condiciones del proveedor consultadas el 16/12/2026, versión 11/12/2026,
permiten publicación y redistribución sin restricciones propias; declaran que
no otorgan derechos sobre material de terceros. No trasladar esa condición a
vídeos, escudos, fotografías ni otros proveedores.

Fuentes: https://pitchapi.dev/terms · https://pitchapi.dev/docs/advanced ·
https://pitchapi.dev/openapi.json · https://pitchapi.dev/pricing

## Validación de uso desde iPad

La revisión del usuario se centra en tareas: elegir equipo y partido, comprender
un gráfico, comparar dos jugadores y abrir/guardar un informe. Debe anotarse
equipo, pantalla, acción y resultado, con captura si falla. La revisión técnica
y la incorporación de datos siguen a cargo del desarrollo; no requieren Mac
ni terminal del usuario.
