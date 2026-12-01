# Histórico de partidos — FA360 v1.17

## Acceso

La vista está en **Data Analytics → Histórico de partidos**, ruta `#5/4`.
Utiliza la sesión que ya gestiona `index.html`. No incorpora otro formulario de acceso,
no persiste credenciales y no modifica las reglas de acceso de Supabase.

El usuario inicia la carga. Después puede seleccionar una competición y temporada
guardadas, filtrar por equipo y consultar los bloques de un partido finalizado.
La descarga JSON conserva el partido y los bloques recibidos para su revisión.

## Contrato de consulta

La integración recupera el contrato del control de desarrollo `control-read-v1.0.html`.
Su transporte utiliza únicamente `POST /functions/v1/pitch-read`:

| Acción | Parámetros |
| --- | --- |
| `competitions` | `offset` |
| `matches` | `leagueId`, `season`, `offset` |
| `matchData` | `matchId`, `offset` |

Las respuestas deben contener `version: "1.0"`, la acción solicitada, `data` como
array, `records` igual a su longitud y `nextOffset` creciente o `null` al finalizar.
El cliente rechaza páginas incompletas, duplicados y registros de otra selección.
Se cancela la consulta al abandonar la vista o cerrar sesión.

Los nueve tipos admitidos son `stats`, `lineups`, `players`, `shots`, `heatmaps`,
`network`, `advanced`, `advancedPlayers` y `momentum`.

## Interpretación de los datos

- El número de partidos procede de la respuesta, nunca de una cifra fija.
- Las selecciones antiguas solo se conservan si aparecen en los datos recibidos.
- Un marcador ausente no se convierte en cero.
- La presencia de un bloque no acredita calidad estadística. Se muestran por
  separado el contenido, `validation_status` y `fetched_at` del registro.
- Esta versión permite inspeccionar y exportar los originales. No calcula radares
  ni mapas a partir de estructuras cuyo significado no se haya contrastado.

El código servidor de `pitch-read` no está en este repositorio. La vista no añade
importadores, consultas a proveedores ni modificaciones de tablas. La revisión
del contenido privado requiere una sesión autorizada en el proyecto existente.

## Verificación

Ejecutar `node --test tests/historical-engine.test.mjs` para revisar paginación,
identificadores, datos ausentes, duplicados y cancelación de consultas.

Para verificar la integración con datos reales:

1. Iniciar sesión en FA360 y abrir `#5/4`.
2. Cargar el histórico y comprobar el nombre y temporada devueltos.
3. Seleccionar el encuentro por su nombre y fecha, y consultar los nueve bloques.
4. Revisar los estados y exportar el JSON para contrastar su contenido.

Las pruebas locales de interfaz emplean datos sintéticos identificados como tales;
no forman parte de la web publicada ni acreditan la disponibilidad de datos reales.
