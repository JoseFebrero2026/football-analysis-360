# FA360 v1.35.1 · Interfaz y reloj de partido

## Motivo

La plataforma principal y el espacio de vídeo/dossier tenían acabados visuales diferentes. Esta revisión lleva la identidad azul marino, amarillo y blanco a ambas superficies, incorporando los detalles solicitados en las zonas claras y conservando el reloj de partido desarrollado en v1.35.0.

## Cambios de esta revisión

- Interfaz principal: navegación, cabeceras, tarjetas y controles con el tema profesional preparado previamente.
- Espacio de vídeo y dossier: tema acotado a `#fu-shell`, con degradados, luz suave, retícula tenue, bordes y sombras discretas.
- Estados de controles, foco, ocultación e impresión preservados. La decoración no recibe clics.
- Identificación de la interfaz actualizada a v1.35.1. El formato de los paquetes de clips conserva su versión propia.

## Reloj incluido

Se conserva la implementación de v1.35.0: sincronización manual por periodos y tramos continuos, búsqueda por minuto de partido y conversión a marcas de vídeo. Las acciones conservan sus posiciones originales al recalibrar. No se incorpora detección automática de acciones ni lectura automática del marcador.

## Integridad

La base de integración es `codex/match-clock-v1-35` (`3ddd44928ec1f5496ca9fd7a91e36612c78dda91`). Se incorporan los cambios visuales de `codex/professional-interface` (`1d1149e7bd2e0ae21b63cd18b2e08d00eadff859`).

La lógica JavaScript de la página principal permanece idéntica. En el componente del dossier solo se actualizan los rótulos y metadatos de versión. Los modelos, el motor de exportación, los formatos de almacenamiento y los archivos Supabase de la base se conservan. La rama de diagnóstico de Soccer Data continúa separada y esta revisión no despliega funciones Supabase.

## Validación

Regresión local: 119 pruebas completadas en las ocho suites de dossier, vídeo, reloj, selección y exportación. La validación completa de la candidata se registra en GitHub Actions.

Revisión funcional en navegador con un vídeo sintético de 15 segundos: sincronización de 12:00–12:15, conversión del intervalo de partido 12:03–12:07 en marcas de vídeo 00:03–00:07, creación de una evidencia en fase ofensiva y conservación tras respaldo JSON y recarga. Comprobadas las tres pestañas del dossier.

Revisión visual a 1363 píxeles y en marcos de 390 y 768 píxeles, sin desbordamiento de las tarjetas. Los marcos no sustituyen una comprobación física en Safari/iPad. No se utilizan consultas al proveedor ni observaciones deportivas reales en esta revisión.

## Estado de publicación

Candidata preparada en rama de desarrollo. Publicación de GitHub Pages pendiente de autorización expresa. Las versiones ya publicadas permanecen disponibles.
