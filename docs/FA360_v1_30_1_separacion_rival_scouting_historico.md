# FOOTBALL ANALYSIS 360° — v1.30.1: Rival actual ≠ scouting histórico

**Fecha de revisión:** 03/12/2026. **Estado:** prototipo HTML local entregable, sin modificar la web pública ni Supabase.

## Decisión funcional
La ISL tiene dos usos transversales **diferentes**:
- **06 Rival actual · India:** información reciente, identificada por partido y contrastada para la preparación táctica del próximo rival de Ángel / FC Goa. Las acciones sin partido de origen son rechazadas y también se bloquean referencias explícitas de 2021/22 en la creación de acciones actuales.
- **07 Scouting histórico:** eventos abiertos de StatsBomb ISL **2021/22** para estudiar jugadores y probar visualizaciones. **Jamás** alimentar informes actuales de rivales desde este histórico.

## Funciones implementadas
1. Inventario de **20 partidos de FC Goa de 2021/22**, en el conjunto abierto StatsBomb ISL de 115 partidos: competencia `1238`, temporada `108`.
2. Explorador con carga por internet del JSON original de eventos del partido o muestra **integrada de 24 eventos reales** sin conexión, tomada del Goa–NorthEast United del 14/01/2022 (2.798 eventos completos disponibles en origen).
3. Filtros de equipo, jugador, evento y fase **sugerida**, con un campo interactivo y lectura de detalle. La fase no equivale a análisis táctico validado.
4. Cuaderno de scouting individual y notas históricas con fuente, ID de evento, partido, jugador, reloj estadístico y estado pendiente de revisión; respaldo local JSON y recuperación; guardado navegador donde el origen lo permite.
5. Resguardo contra trasvase de registros históricos al informe de rival actual.
6. Importadores RFEF previos intactos.

## Controles realizados
- 20 opciones históricas; 24 eventos en muestra; filtro de remates; selección de evento y generación de nota; exportación y restauración JSON.
- Prohibición de crear acciones de rival actual sin fuente o basadas explícitamente en datos 2021/22; registro de una acción de prueba con fuente reciente como **pendiente**.
- Regresión CSV: Primera Federación G2 6.204 observaciones + G1 1.885 = **8.089**, 2 partidos.
- ZIP sin ficheros CSV privados. No se modifican la web publicada, Supabase ni el proyecto existente.

## Siguiente trabajo
Para Ángel, priorizar **temporada vigente + vídeos recientes de ISL + contraste por partido + cortes virtuales de YouTube**. El histórico abierto se destina a scouting e investigación, nunca a inferir el funcionamiento actual de un rival. Comprobar la apertura del HTML en Safari del iPad: la vista previa de Archivos puede no ejecutar la aplicación y la persistencia puede estar limitada. La migración a una URL segura sigue pendiente.

Fuente: https://github.com/hudl/open-data (atribución y condiciones de publicación requeridas por el proveedor).
