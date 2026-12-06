# CSU 8 · Ficha integral individual (v1.0)

Tres accesos complementarios, sin falsas uniones:
- Directorio público → ficha-jugador.html con fuente roster, club e ID exacto de instantánea. Muestra identidad biográfica, estadísticas publicadas de esa instantánea, anuncios contractuales y fuentes. N/D cuando faltan. La identidad ISL no se equipara a PitchAPI o StatsBomb.
- Laboratorio StatsBomb 2021/22 → ficha por ID de proveedor y club; conserva los registros del mismo ID en otros clubes históricos y abre el visor de campogramas con la identidad exacta preseleccionada. El usuario activa la lectura de la muestra histórica. No se calculan tasas por 90 sin minutos.
- Buscador y comparador privados → ficha del jugador seleccionado de la muestra PitchAPI, con observaciones totales y /90, cobertura por indicador y consulta cancelable de 2025/26 y 2026/27 por el mismo ID original. Usa la sesión existente; no exporta datos privados.

No se atribuyen contratos vigentes, vídeos ni geometría a jugadores sin correspondencias revisadas. Las estadísticas de instantánea conservan su propio alcance. El mapa de calor detectado en bloques PitchAPI no equivale a coordenadas validadas. No se publica una clasificación deportiva. La presentación es un primer expediente común, no una identidad universal entre proveedores.

Pruebas: node --test tests/player-dossier-engine.test.mjs. Verificación visual de navegador y sesión privada pendiente. No se importan nuevos datos de rendimiento.
