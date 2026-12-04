# Soccer Data: diagnóstico de la primera consulta

## Motivo

El 4 de diciembre de 2026 se confirma la creación de `SOCCER_DATA_KEY` y de la función `soccer-data` en Supabase. La primera petición desde FA360, con FC Goa seleccionado, muestra «No se pudo completar la consulta».

En el código de partida ese texto procede del `catch` general de la función. El cliente muestra el campo `error` de la respuesta; los errores HTTP tienen otra presentación. Esto permite situar el fallo dentro de la función, pero no identificar todavía su causa.

La comprobación pública `GET https://api.soccer-data.co/v1/health` respondió HTTP 200 y `status: healthy` a las 11:57:54 UTC. Esta comprobación se realizó desde el entorno de trabajo, sin clave ni datos privados, y no verifica el acceso desde Supabase, el secreto guardado ni una consulta de partidos.

## Cambio

- Conserva comprobación de sesión, UID permitido, origen, consultas permitidas y límites existentes.
- Identifica las etapas de configuración, verificación/lectura de sesión, preparación de clave y petición/lectura del proveedor.
- Devuelve diagnósticos acotados, legibles en el campo `error` que ya muestra FA360.
- Los registros de excepciones solo incluyen código, etapa y categoría cerrada. No se devuelven ni registran mensajes originales de excepción, cuerpos privados, cabeceras, claves ni tokens.
- Elimina únicamente espacios exteriores de la clave y detecta saltos de línea interiores o valores que no admite una cabecera HTTP.
- Mantiene `redirect: error` en las peticiones que llevan credenciales; no cambia el control JWT del proyecto.

## Comprobación local

Ejecutar desde el repositorio con Node 22.13 o posterior:

```sh
node --test tests/soccer-data-function.test.cjs
```

Las pruebas usan respuestas y credenciales sintéticas. Comprueban éxito, controles de acceso, origen, entradas inválidas, clave pública alternativa, diagnósticos diferenciados, ausencia de secretos en respuestas/registros, normalización, errores del proveedor y bloqueo de peticiones repetidas. No consultan datos reales.

Resultado local: **12/12 pruebas aprobadas**, cero fallos u omisiones, en Node 24.22.3. No sustituye a la prueba funcional desde la cuenta del usuario.

## Instalación y prueba restante

1. Abrir la función existente `soccer-data` en Supabase y su pestaña **Code**.
2. Sustituir completamente `index.ts` por esta revisión y pulsar **Deploy updates**.
3. En FA360 Data Analytics (`#5/3`), con la sesión iniciada, seleccionar **FC Goa** y pulsar una vez **Consultar partidos terminados**.
4. Verificar los partidos recibidos o conservar el nuevo mensaje y su código, que permitirán localizar el fallo real.

Esta entrega mejora el diagnóstico y corrige espacios exteriores en la clave; no afirma haber resuelto ni reproducido todavía el fallo de la consulta real. Tampoco crea tablas ni guarda automáticamente los datos de partidos en Supabase.
