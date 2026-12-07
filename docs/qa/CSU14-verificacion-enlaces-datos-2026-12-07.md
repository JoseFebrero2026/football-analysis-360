# CSU14 · Enlaces, cobertura y contexto
Verificación del 7 de diciembre de 2026.

- Barrido estático: 14 pantallas, 53 rutas y recursos propios con respuesta HTTP 200 y 126 dependencias relativas existentes. Este barrido no verifica navegación JavaScript, sesión ni dispositivos reales.
- Almacén `data/weekly`, revisión `d2c4f8f0`: 45 finales ISL, 13 clubes; 150 finales de LaLiga, 20 clubes. Ambos cortes llegan al 6 de diciembre. Nueve dependencias de datos respondieron 200.
- Plantillas del índice público: nueve clubes en total; en ISL solo figura FC Goa (28 jugadores). Cobertura avanzada ISL del corte público: dos equipos, 12 muestras. No presentar esto como cobertura completa de los 13 clubes.

## Contexto que se conserva indebidamente
En `demo-csu5.html`, abrir Scouting en Goa y cambiar el rival a Odisha o Churchill. La función `syncScoutClub()` conserva el valor anterior si no encuentra plantilla para el nuevo club. Esto puede mostrar Goa con el contexto del rival cambiado.

**Aceptación para integración:** el identificador de club compartido debe cambiar en todas las pestañas. Si la nueva selección carece de datos, mostrar el club solicitado y «Sin plantilla para [club]», nunca la plantilla anterior. Comprobar Goa → Odisha → Churchill → Goa, cambiar temporada, recargar y probar Atrás. Distinguir vacío de error de carga.

## Recuperación nocturna
Codex Cloud no localizó el ZIP original en la Biblioteca o la rama principal. Sí hay equivalentes parciales ya versionados: agenda documental del rival (`ea6f75db`), informe previo de Odisha (`53b0c0f0`) y alineaciones/cambios (`aec278e5`). No hay evidencia de que correspondan byte a byte al lote nocturno. No ejecutar el integrador completo ni sobrescribir esos componentes sin comparar primero el ZIP original.
