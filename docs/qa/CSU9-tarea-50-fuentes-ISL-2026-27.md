# CSU9 · Tarea #50: fuentes de la ISL 2026/27

**Corte de resultados:** 6 de diciembre de 2026. **Consulta y revisión:** 7 de diciembre. El JSON con los 13 clubes, las dimensiones de los escudos, muestras por partido y el diccionario de campos se ha entregado en privado. Esta nota no incorpora los archivos originales, credenciales ni imágenes.

## Clubes, escudos y clasificación
- [Directorio oficial](https://www.indiansuperleague.com/clubs): 13 identificadores ISL; nueve enlaces con identificadores de PitchAPI demostrados en exportaciones del proyecto. Cuatro siguen sin comprobarse. Los 13 PNG respondieron: once de 600 × 600 y dos de 300 × 300 (Sporting Club Delhi e Inter Kashi). «All Rights Reserved» no concede licencia. Mantener el enlace como referencia documental y usar una insignia tipográfica neutra si no hay permiso de reproducción; no reutilizar los PNG como fondos ni embeberlos.
- El [archivo de PR #48](https://github.com/JoseFebrero2026/football-analysis-360/blob/bee1b158aad6eb33ae3e813ca6f791ea71882e76/data/verified/isl-club-totals-2026-12-07.json) coincide en los 13 equipos con la [clasificación](https://www.indiansuperleague.com/standings), los [remates](https://www.indiansuperleague.com/stats/944-129-shots-club-statistics) y las [ocasiones creadas](https://www.indiansuperleague.com/stats/944-198-chances-created-club-statistics). El [corte del almacén](https://github.com/JoseFebrero2026/football-analysis-360/blob/d2c4f8f053ee2eb9f38cc3edac6dbe4123f01d37/warehouse/live/leagues/IND_1_super-league.json) reconstruye las 45 actas y los 127 GF/GC. Goa es 6.º; Odisha 11.º. El JSON del PR no guarda rango explícito: no derivarlo del orden tras un filtro.

## Geometrías comprobadas
[Catálogo ISL 2026/2027](https://pitchapi.dev/leagues/indian-super-league-india) en plan gratuito. Rutas documentadas: [remates](https://pitchapi.dev/docs/shots), [calor](https://pitchapi.dev/docs/matches) y [red](https://pitchapi.dev/docs/advanced).

| Partido | Remates localizados (local–visitante) | Acciones de calor (local–visitante) | Pases enlazados antes del primer cambio |
|---|---:|---:|---|
| [Mohun Bagan–Odisha 194658](https://www.indiansuperleague.com/matchcentre/194658) · `m_2yiD4P` | 29–16 | 762–620 | Odisha 176 hasta 60:05 |
| [Goa–Kerala 194669](https://www.indiansuperleague.com/matchcentre/194669) · `m_2FQjQr` | 18–12 | 661–547 | Goa 206 hasta 63:16; Kerala 138 hasta 61:26 |

Los seis bloques originales ya recuperados con acceso del proyecto se revalidaron. No se repitió hoy una consulta autenticada. La prueba cubre dos encuentros, no todos los partidos de la liga; una fila «saved» en un recibo no sustituye un bloque. Las redes infieren receptores y no describen partidos completos.

## Reutilización y carriles
- [PitchAPI, Permitted use y Ownership](https://pitchapi.dev/terms): «publishing, and redistributing the data we return, with or without attribution». El proveedor permite reutilizar sus devoluciones y derivados; no concede permiso sobre marcas, imágenes, vídeos u otros derechos de terceros. Atribuir voluntariamente proveedor, fechas e IDs.
- [GioScore, Terms](https://gioscore.com/terms): prohíbe «reproduce, redistribute or commercially exploit our content or data»; la excepción para widgets oficiales no abre el dato bruto. Sus posiciones del balón no son trayectorias individuales.
- [FotMob](https://www.fotmob.com/tos.txt) requiere consentimiento escrito; [Sofascore](https://sofascore.helpscoutdocs.com/article/129-sports-data-api-availability?lng=es-ES) no ofrece los feeds de sus proveedores por API; [BeSoccer](https://es.besoccer.com/legal) exige autorización expresa para reproducción. [SportsAPI](https://sportsapi.app/terms) documenta acciones adecuadas pero restringe el plan gratuito y no quedó acreditada la cobertura ISL actual; [Hudl Wyscout](https://support.wyscout.com/matches-wyid-events) documenta inicio y fin sin acceso gratuito y licenciado verificado para este corte.
- **Progresión por los tres carriles: N/D.** No se verificó un feed gratuito y autorizado con inicio y fin de cada pase/conducción en la ISL 2026/27. No convertir franjas de calor, remates ni redes agregadas en porcentajes. No usar StatsBomb 2021/22 para campogramas colectivos actuales.

La tarea queda abierta para acceso en vivo, permisos de escudos y fuente de progresiones. No se modificó ni desplegó la aplicación.
