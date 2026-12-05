# Propuesta visual de FOOTBALL ANALYSIS 360°

Fecha: 5 de diciembre de 2026.

## Objetivo

Dar a la plataforma una presentación profesional para su uso con clubes, conservando el azul marino, el amarillo, el blanco y el logotipo existentes. La propuesta añade profundidad discreta, jerarquía tipográfica y coherencia entre controles, tablas y módulos.

## Cambios

- Hoja de estilos `fa360/professional-ui.css`, enlazada desde la página principal.
- Navegación con degradado, iluminación suave, iconos lineales y una señal amarilla de sección activa.
- Cabecera compacta, tarjetas con bordes y sombras suaves, y líneas decorativas en las cabeceras destacadas.
- Ajuste solicitado en la zona clara: retícula tenue en el fondo, línea amarilla de luz en el borde superior de los paneles, detalle geométrico en las esquinas y degradados suaves. Decoración sin interacción, manteniendo el espacio de lectura.
- Botones con relieve, estados de foco y controles de al menos 44 píxeles de alto.
- Tablas más espaciadas, cabeceras legibles y desplazamiento interno cuando resulta necesario.
- Adaptación de la navegación y los controles a pantallas estrechas; reducción de movimiento según la preferencia del dispositivo.

La hoja de estilos se limita a pantalla. Conserva los estilos de impresión existentes y respeta el atributo `hidden`.

## Alcance funcional

El script de la página principal se conserva íntegro respecto a `bb02cc5522224f11175b6654f7eba88e5e31d7e8`. No se modifican autenticación, llamadas a proveedores, cálculos, almacenamiento ni lógica de vídeo. Las dependencias JavaScript y la configuración Supabase no forman parte del cambio.

La candidata v1.35.1 incorpora también el acabado del visor y dossier de `demo-ipad/`, junto al reloj de partido de v1.35.0. Las dos superficies mantienen sus datos y modos de almacenamiento propios. Véase `demo-ipad/README-v1.35.1.md` para el alcance de integración.

## Comprobaciones realizadas

- Comparación exacta del bloque de script con la revisión de origen: idéntico.
- Vista de diseño revisada en navegador a 1363 píxeles de ancho y en marcos de 390 y 768 píxeles, sin desbordamiento horizontal del documento.
- Página real de acceso local: hoja de estilos cargada y panel de cuenta oculto antes de iniciar sesión.
- Revisión visual de títulos, estados deshabilitados, tablas y radar.

La vista de diseño usa únicamente valores de las capturas aportadas por el usuario y se identifica como una demostración visual. Esa demostración y sus datos no se incorporan al repositorio. No se hacen nuevas consultas a proveedores durante esta revisión. La comprobación de marcos no sustituye una prueba física en Safari/iPad.

## Estado

Candidata v1.35.1 en rama de desarrollo para revisión. No publicada en `main`. El número de versión identifica la candidata y no afirma que esté desplegada.
