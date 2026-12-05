# FOOTBALL ANALYSIS 360° — candidata 1.35.2

## Auditoría de evidencias del dossier

Se añade un panel desplegable «Revisión de calidad de las evidencias» a la pantalla de trabajo con el rival, sin modificar el esquema persistido `fa360-rival-v2` ni los registros guardados.

El panel calcula, a partir de las acciones existentes, cinco indicadores: borradores, acciones sin clasificar en fases, acciones sin intervalo de vídeo, acciones pendientes de revisión y vínculos de decisiones a evidencias que ya no existen.

Los accesos «Ver sin clasificar» y «Ver pendientes de revisión» llevan a la pestaña de evidencias con el filtro correspondiente. Un recuento no equivale a una evaluación táctica ni certifica que las evidencias sean ciertas. No se asigna automáticamente a ninguna acción el estado «Observado» o «Contrastado».

## Alcance y protección de datos

El panel es solo de lectura; no altera los tiempos, los clips, los partidos, las fuentes ni el contenido de los informes. La versión se refleja en la cabecera y el diagnóstico. Compatible con escritorio y tableta; el diseño utiliza una rejilla adaptable.

## Publicación

Esta mejora se conserva en la rama `codex/evidence-quality-v1-35-2`. No publicar ni incorporar a main sin autorización específica del usuario.
