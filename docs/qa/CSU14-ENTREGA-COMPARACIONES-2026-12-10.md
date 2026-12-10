# CSU14 · Entrega y recuperación de comparaciones · 10/12/2026

## Alcance

Esta entrega completa la comparación de **dos equipos de Libia** con una vista previa y un PDF de una página A4 horizontal. Corrige además la recuperación del club y de la pareja en la comparativa colectiva de India. Los archivos estadísticos permanecen intactos; no se incorporan proveedores, jugadores, resultados ni vídeo.

Base publicada: PR #124, integración `4aa864893f904276d4c124dffbe6e4f6e75ea2d6`, informe de dos mapas individuales de India.

## Libia: del comparador al informe

1. Abrir la portada y «Del análisis al informe» → «Comparación de equipos» de Libia.
2. Elegir dos IDs distintos del catálogo de clubes y consultar el balance.
3. Pulsar «Preparar informe de esta comparación».
4. Revisar la captura, imprimir o guardar PDF y volver a la comparación.

El modelo `libya-team-report.js` valida la captura con el motor de liga existente. Conserva la clasificación original, fuente y fecha de cada club, grupos, PJ, puntos y ajustes. Calcula únicamente las cuatro tasas que ya ofrece el comparador: puntos, goles a favor y goles en contra por partido, y porcentaje de victorias. Con cero PJ las cuatro tasas son N/D; los puntos negativos publicados se conservan. La lista de partidos documentados y las métricas de jugadores no sustituyen el balance de clasificación.

Se captura y congela la selección antes de cargar la vista. El diálogo no depende de ventanas emergentes y no cambia al modificar los selectores subyacentes. La impresión específica excluye las tablas y controles de la página de trabajo. El cierre y `afterprint` retiran el modo de impresión y restituyen un control utilizable.

El PDF incluye enlaces HTTPS a la clasificación, al archivo incorporado y a la misma pareja en la página pública. La fecha de consulta no se presenta como fecha de cierre de partidos. Las diferencias de grupo, de exposición y los ajustes de puntos permanecen explícitos. El informe no incorpora xG, eventos espaciales ni conclusiones tácticas inferidas de los marcadores.

### Recuperación del contexto

Los parámetros `compareA` y `compareB` aceptan exclusivamente IDs exactos del catálogo. Una pareja parcial, repetida, desconocida o ambigua se muestra neutral, con aviso. Cambiar los selectores actualiza el enlace; un `player` anterior se retira para que una recarga no salte a su ficha. En una URL mixta, `#comparar` conserva la prioridad del recorrido de comparación.

El CSV existente conserva su comportamiento: exporta las filas filtradas. Su rótulo pasa a «Exportar resultados filtrados CSV» para distinguirlo de los jugadores marcados. Esta entrega no añade un PDF de comparación de jugadores de Libia.

## India: corrección de un enlace que recuperaba el club anterior

El recorrido Kerala → comparar Bengaluru/Mumbai → «Analizar equipo A» cambiaba el selector pero conservaba `team=Kerala` en la URL. Al recargar se recuperaba Kerala. El nuevo comportamiento escribe el nombre canónico del club antes de cambiar de pestaña o cargar la competición.

La pareja se registra mediante `compareTeams`, `compareCompetition` y `compareSeason`. Se exigen dos IDs oficiales distintos de la misma colección de ISL 2026/27. Se conserva al recargar o renovar los datos de la misma competición; se retira al abandonar ISL. Los contextos de otra temporada, IDs desconocidos y parámetros ambiguos no generan una selección alternativa.

## Portada

«Del análisis al informe» queda visible fuera de las herramientas complementarias. Ofrece tres recorridos públicos: Rival y mapas de India, comparación estadística de jugadores de India y comparación de equipos de Libia. El archivo histórico y los espacios privados conservan sus propios accesos. El guion del 14 termina con la entrega del PDF.

## Aceptación

Las pruebas unitarias contrastan el modelo con la captura real y validan identidades, fechas, ajustes, cero PJ, N/D, enlaces y aislamiento de la selección. Las pruebas de navegador deben generar dos PDF reales de Libia, con una página A4, texto dentro de límites y enlaces públicos, y comprobar la restauración de la pareja y el foco. La navegación de India debe reproducir el recorrido que anteriormente perdía el club y verificarlo después de recargar.

Los artefactos de CI identifican el candidato exacto, la fuente y el PDF. La prueba de Libia usa el archivo real sin cambiar sus bytes; la fixture del recorrido de India solo alimenta la navegación y lo declara. El resultado de CI, la inspección visual de los PDF, la integración, Pages y la comprobación de la web publicada se registran en la PR correspondiente.

Chromium y la comprobación pública no certifican el diálogo físico de impresión de Safari en el Mac o iPad del usuario. Ese ensayo mantiene su estado pendiente en el checklist.
