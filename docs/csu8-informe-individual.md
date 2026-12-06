# CSU 8 · Informe individual imprimible v1.0

## Acceso
- Ficha pública y ficha privada → Preparar informe PDF.
- Estudio visual individual → Preparar informe PDF (incluye los seis campogramas de la selección cargada; portería cuando procede).

Vista previa independiente en una pestaña/ventana nueva. Imprimir / Guardar PDF usa el diálogo nativo del navegador (no descarga binaria automática ni servicio externo). Formato A4 horizontal, portada de perfil y KPI, campogramas paginados, trayectoria y alcance, valoración del analista y fuentes. Incluye la identidad original, temporada, fecha de consulta disponible y filtro exacto. Los textos de valoración se introducen opcionalmente en la vista previa y no se guardan. No se exportan notas privadas automáticamente ni tokens, ni se utilizan nombres para vincular fuentes.

En la ficha privada se incluyen totales observados y tasas /90 con cobertura acreditada, trayectoria consultada si existe y fuentes. Si no hay coordenadas recientes verificadas se declara N/D y no se dibujan mapas. El informe de StatsBomb se identifica como histórico 2021/22; los acumulados de trayectoria no sustituyen los KPI filtrados. La tasa de pase depende del filtro aplicado. No se calculan minutos ni tasas /90 con eventos sin exposición acreditada. El logo de StatsBomb se carga de su repositorio; si falla, la impresión histórica se bloquea para no omitir atribución.

## Validación
node --test tests/player-report-model.test.mjs. Cinco pruebas del modelo: filtro exacto, rechazo de muestras ajenas, N/D y cero, contrato no acreditado y privacidad. Pendiente comprobar impresión real, paginación y comportamiento Safari/iPad con el diálogo nativo. No se ha generado ni verificado un PDF binario en esta actualización. No incorpora datos recientes nuevos ni vídeo.
