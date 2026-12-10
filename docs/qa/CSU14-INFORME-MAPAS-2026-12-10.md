# CSU14 · Informe de comparación espacial · 10/12/2026

## Motivo

El informe general de Rival ya incluía el bloque de mapas individuales. Su salida contenía también el análisis colectivo y los controles de selección. La aceptación del recorrido público imprimía Bengaluru antes de elegir jugadores y no comprobaba la entrega de una pareja de mapas.

Esta revisión incorpora una vista previa específica, accesible desde «Preparar informe de esta comparación», junto a los dos jugadores. El objetivo es entregar la comparación espacial de un partido en una hoja A4 apaisada, con dos mapas a escala común, distribución por franjas y procedencia visible.

## Recorrido y captura

1. Abrir ISL Piloto, elegir un equipo y entrar en su análisis de Rival.
2. Abrir «Ver mapas individuales del equipo». Si hay varios partidos, elegir uno explícitamente.
3. Seleccionar dos jugadores del mismo equipo y partido.
4. Preparar el informe, revisar la vista previa y usar «Imprimir / guardar PDF».
5. Volver a los mapas y continuar con la selección de trabajo.

El botón se habilita únicamente con dos identidades distintas de la evidencia validada actual. Al pulsarlo se copia la selección antes de cargar los módulos de informe. La vista previa se abre en un diálogo de la misma página, sin ventanas emergentes. Su contenido queda independiente de cambios posteriores de club, encuentro o jugadores.

La impresión específica muestra únicamente la comparación. El modo de impresión se retira al terminar o cerrar la vista previa; no se sustituye el documento de trabajo ni se modifica el informe general de Rival.

## Modelo y procedencia

`fa360/isl-player-map-report.js` produce un modelo independiente, congelado, con exactamente dos IDs de PitchAPI. Reutiliza el contrato del catálogo para validar competición, temporada, partido, club, geometría, fechas y fuente. Cada jugador conserva nombre, dorsal, acciones y celdas de la muestra.

La comprobación SHA-256 de los bytes sigue perteneciendo al cargador de mapas. El informe conserva esa huella y la procedencia del catálogo; no afirma volver a comprobar un archivo a partir de un objeto JSON. No se realizan nuevas solicitudes a PitchAPI ni se modifican archivos de evidencia.

Ambos mapas usan el máximo común de acciones por celda. La tabla expresa porcentajes dentro de las acciones de cada jugador, en banda izquierda, carril central y banda derecha. Con cero acciones, los porcentajes son N/D. Los minutos permanecen N/D, sin tasas por 90, rankings, posiciones medias, seguimiento sin balón ni agregación de toda la temporada.

Los datos originales pueden consultarse en `data/verified/isl-player-map-catalog.json` y en la auditoría `CSU14-COBERTURA-MAPAS-2026-12-10.md`.

## Aceptación y entrega

Las pruebas del modelo utilizan las muestras de Bengaluru, los dos encuentros de Punjab y la equivalencia documentada de Sporting Club Delhi. Comprueban identidades, conservación de celdas, escala, fechas, ausencia de minutos y aislamiento frente a mutaciones posteriores.

La aceptación de navegador recorre la selección pública hasta la vista previa y genera PDF real. Se exige comprobar nombres, acciones, partido, fuentes, N/D, ausencia de controles de edición, escala común, dimensiones A4 y paginación. Los artefactos conservan el commit y los hashes de las fuentes. Cuando la navegación usa resultados de prueba, los metadatos lo declaran; los mapas y el informe proceden de los archivos originales del repositorio.

El resultado de CI del candidato exacto, la revisión visual del PDF y la comprobación de la publicación se registran en la solicitud de cambio. El navegador de CI y la comprobación pública no se presentan como una prueba física del diálogo de impresión de Safari en el Mac o iPad del usuario.

Base publicada: PR #123, integración `830eb3921ad7f2e2c190e91dc52356b7f7fe30ea`, siete muestras de mapas y dos estudios con remates.
