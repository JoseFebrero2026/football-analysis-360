# FOOTBALL ANALYSIS 360 — CSU14: control de versión de demostración
Fecha de corte inicial: 2026-12-08. Presentación: 2026-12-14.
Rama de release: `release/csu14-demo-2026-12-14`.
Copia estable inicial: `backup/csu11-stable-main-2026-12-08` (commit `f83fbbfe22274fa95ebc8654262a16a69c6964dc`).

## Política
- Demostrar solo rutas verificadas en la rama de release y publicadas en Pages.
- No fusionar PR sin CI verde del HEAD, revisión de procedencia/derechos de datos y comprobación de navegación real en navegador.
- No traducir mapas de acciones con balón a tracking, tiempo en zona, posiciones medias ni mapa de calor de toda la temporada.
- En ausencia de muestras: estado visible N/D, no un valor 0 ni mapas simulados.
- Congelación de contenido el 12 de diciembre; aceptar después solo correcciones bloqueantes verificadas.
- Respaldar la demostración con páginas estáticas y capturas reales verificadas, no prometer conectividad en directo.

## Itinerario prioritario (máximo 10–12 minutos)
1. Portada/dashboard de FA360: objetivo, módulos y acceso al piloto.
2. Selector de liga, club e identidad visual. Contrastar dos clubes.
3. ISL: partido y ficha verificable. Mostrar cuadrícula individual de acciones con balón solo cuando exista autorización suficiente para su uso y se haya cotejado la muestra de origen; si no, recurrir a resultados oficiales y datos autorizados sin mapa.
4. Rival: información temporal, remates/red de pases/carriles *solo si* hay datos espaciales suficientes y correctos; si no, explicar cobertura.
5. Scouting: trayectoria de dos temporadas, fuentes verificadas y exportación de informe (si pasa QA).

## Gates de calidad
- [x] `main` CI + despliegue Pages aprobados en commit `f83fbbf` (2026-12-08).
- [x] Rama de respaldo del mismo commit.
- [x] #77: revisión correctiva #79 fusionada en la rama de datos y CI verde en HEAD `ea6c9ae` (2026-12-08). **Aún sin integrar en release/main**.
- [ ] #77 BLOQUEADA para publicación por auditoría de Josefina PR #81 (2026-12-08): A = Mohun–Odisha 194658 y Goa–Kerala 194669 conciliados técnicamente con cuadrículas originales; B = cinco partidos con integridad interna, pero sin conciliación independiente del origen. Según auditoría, términos del proveedor permiten reutilizar salidas de su API, pero no acreditan derechos subyacentes de terceros. Exigir evidencia para el uso concreto de la presentación y revisión de derechos antes de incorporar JSON de #77 en release/main/Pages. No se presupone permiso para escudos, fotogramas o vídeo.
- [ ] Prueba navegador: cambiar liga/club y no heredar datos del equipo anterior.
- [ ] Prueba navegador: colores, escudo y partido siguiente por equipo.
- [ ] Prueba navegador: archivo faltante o cruce ID informa carga parcial y conserva muestras válidas.
- [ ] Prueba PDF: informe equipo exporta legible sin campos vacíos interpretados como 0.
- [ ] QA de datos: redes de pases solo si se rotulan como grafo esquemático con receptor inferido cuando corresponda; no hacer pasar nodos por posiciones medias ni inventar coordenadas de pase. Carriles/progresiones sin datos = N/D. Remates georreferenciados solo si origen y derechos están verificados.
- [ ] Ensayo Safari Mac con red real + recarga, incluyendo enlaces y pantalla compartida.
- [ ] Copia de respaldo de la presentación y ruta corta de contingencia.
- [ ] Cierre y congelación el 12/12.

## Evidencia / decisiones
2026-12-08: corrección PR #78 integrada en main y CI verde. PR #79 fusionada **solo en rama de #77**; CI del HEAD `ea6c9ae` verde. Consulta de términos PitchAPI sin verificación concluyente; no presumir derechos de redistribución. Publicación de #77 sigue condicionada a auditoría de origen, derechos y QA visual. Se conserva `main` sin cambios de datos.

2026-12-08: revisión de PR #81 de Josefina. Se adopta su recomendación conservadora: no promover #77 por ahora; preparar contingencia con actas oficiales, cifras verificables y N/D en espacial sin autorización. PR #81 sigue como entrega documental separada de producción.
