# Libia: auditoría de cobertura y ampliación de jugadores

**Fecha:** 10/12/2026. **Temporada:** 2026/27. **Competición:** `LBY_1_premier-league`.

## Resultado de la auditoría

Los 25 registros con métricas de la plataforma son el recuento correcto del archivo incorporado, pero no representan el universo de jugadores de la liga ni un límite técnico del comparador. La incorporación inicial se limitó a la unión de tres rankings de diez entradas de GioScore: goles, asistencias y goles por 90. Las coincidencias entre listas reducen las 30 entradas a 25 identidades locales. La página del proveedor describe expresamente esos rankings como los diez primeros de cada categoría.

La tabla de jugadores tiene paginación de 20 filas; esta paginación no explica el total de 25. No se encontró una descarga completa de jugadores omitida por la interfaz.

El archivo de referencia de esta auditoría es [`data/verified/libya-2026-27.json` en `6b7b760`](https://github.com/JoseFebrero2026/football-analysis-360/blob/6b7b760386725fba579eb880ce77bf2a970d4c18/data/verified/libya-2026-27.json). La revisión no añade ni modifica sus estadísticas.

| Medida | Recuento observado | Interpretación |
|---|---:|---|
| Clubes del catálogo | 28 | Dos grupos de 14 |
| Registros estadísticos | 25 | Muestra de líderes, no censo |
| Clubes con algún registro estadístico | 12 | 16 clubes sin estadísticas incorporadas |
| Registros estadísticos con club asignado | 24 | Uno tiene el club pendiente de verificar |
| Registros con minutos publicados | 23 | Ninguno tiene minutos conciliados para habilitar tasas /90 |
| Registros de plantilla | 356 | No equivalen a 356 fichas estadísticas |
| Clubes con algún registro de plantilla | 20 | Las 20 plantillas son parciales |
| Clubes sin registros de plantilla | 8 | Ausencia de incorporación, no ausencia de jugadores |

Los 356 registros de plantilla y los 25 estadísticos no se suman como personas únicas. Existen coincidencias de nombre y discrepancias de pertenencia entre proveedores que requieren identificar al jugador y la temporada. Las cuatro discrepancias de club y las tres posibles variantes de nombre ya están documentadas en el archivo de liga.

La expectativa de unas 20 personas por cada uno de los 28 equipos daría 560 como estimación de planificación. Ni 560 ni el objetivo de 400 son un censo de inscritos comprobado. No se usan como denominador de un porcentaje de cobertura. El anuncio de 28 clubes se contrastó con [LANA, 21/09/2026](https://lana.gov.ly/post.php?id=365983&lang=ar).

## Cobertura por club del archivo de referencia

«Minutos» cuenta fichas que contienen un valor numérico publicado, incluso cero; no suma minutos jugados. Cero significa que no hay registros incorporados en esa categoría. Ninguna fila acredita una plantilla completa.

| ID del club | Equipo | Plantilla | Estadísticas | Con minutos |
|---|---|---:|---:|---:|
| ly-al-ahli-tripoli | Al Ahli Tripoli | 35 | 5 | 5 |
| ly-al-bashaer | Al Bashaer | 0 | 1 | 1 |
| ly-al-ittihad-misrata | Al Ittihad Misrata | 14 | 0 | 0 |
| ly-al-ittihad-tripoli | Al Ittihad Tripoli | 35 | 0 | 0 |
| ly-al-khums | Al Khums | 0 | 0 | 0 |
| ly-al-madina | Al Madina | 41 | 1 | 1 |
| ly-al-majd | Al Majd | 0 | 0 | 0 |
| ly-al-malaab-al-libi | Al Malaab Al Libi | 1 | 0 | 0 |
| ly-al-shomooa | Al Shomooa | 0 | 0 | 0 |
| ly-al-watan | Al Watan | 1 | 1 | 1 |
| ly-assabah | Assabah SC | 5 | 0 | 0 |
| ly-asswehly | Asswehly SC | 29 | 1 | 1 |
| ly-olympic-azzawiya | Olympic Azzawiya | 8 | 0 | 0 |
| ly-shabab-al-ghar | Shabab Al Ghar | 2 | 0 | 0 |
| ly-al-afreky | Al Afreky | 0 | 0 | 0 |
| ly-al-ahli-benghazi | Al Ahli Benghazi | 43 | 1 | 1 |
| ly-al-akhdar | Al Akhdar | 24 | 1 | 1 |
| ly-al-batnan | Al Batnan | 0 | 0 | 0 |
| ly-al-hilal-benghazi | Al Hilal Benghazi | 53 | 5 | 5 |
| ly-al-nasr-benghazi | Al Nasr Benghazi | 22 | 2 | 2 |
| ly-al-sadaqa | Al Sadaqa | 1 | 0 | 0 |
| ly-al-sharara | Al Sharara | 1 | 0 | 0 |
| ly-al-taawon | Al Ta'awon | 6 | 2 | 2 |
| ly-al-tahaddy | Al Tahaddy | 26 | 0 | 0 |
| ly-darnes | Darnes | 7 | 1 | 1 |
| ly-khaleej-sirte | Khaleej Sirte | 0 | 0 | 0 |
| ly-military-union | Military Union SC | 2 | 3 | 1 |
| ly-new-benghazi | New Benghazi | 0 | 0 | 0 |
| **Total asignado a clubes** | | **356** | **24** | **22** |
| Club pendiente de verificar | Mohammed Al Tuhami | — | 1 | 1 |

## Qué permite ampliar la cobertura

Hay estadísticas fuera de los rankings incorporados. La [ficha de Al Ahli Tripoli en GioScore](https://gioscore.com/football/team/al-ahli-tripoli/8710) contiene una tabla de 25 jugadores. Las fichas de [Mamadou Lamine Camara](https://gioscore.com/football/player/mamadou-lamine-camara/37603706), [Moatasem Al-Musrati](https://gioscore.com/football/player/moatasem-al-musrati/164280) y [Fagrie Lakay](https://gioscore.com/football/player/fagrie-lakay/289516) muestran filas domésticas 2026/27 ausentes del archivo actual. La revisión de esas páginas demuestra que 25 no es el máximo disponible; no constituye una importación adicional ni garantiza cobertura completa.

Hay que seleccionar la fila de la liga y temporada, no el encabezado agregado de todas las competiciones. En las fichas revisadas aparecen también datos de torneos continentales o de otros países. Las [condiciones de GioScore](https://gioscore.com/terms) requieren permiso escrito para la extracción sistemática. No se añade un recolector masivo de sus páginas. Sus [widgets oficiales](https://gioscore.com/widgets) no proporcionan un conjunto de jugadores de la liga utilizable directamente por el comparador.

La página de [datasets de FootyStats](https://footystats.org/libya/libyan-premier-league/datasets) anuncia 319 filas de jugadores para 2026/27 al consultarse esta auditoría. El CSV no se ha descargado ni validado: ese número no acredita 319 jugadores completos. La oferta pública de [API](https://footystats.org/api) limita la muestra gratuita a una edición antigua de la Premier League inglesa. No se ha contratado un servicio ni confirmado una licencia de redistribución para Libia.

Las plantillas de GSA tampoco autorizan a completar estadísticas por inferencia. Por ejemplo, la [plantilla de Al Malaab](https://globalsportsarchive.com/en/soccer/team/al-malaab-al-libi-sc/77310/squad) publica vacíos estadísticos. En el [perfil de Mohamed Amine Ben Ammar](https://globalsportsarchive.com/en/soccer/athlete/mohamed-amine-ben-ammar/7811299/) hay cifras de la liga tunecina: no deben incorporarse como rendimiento en Libia por una coincidencia de nombre.

## Mejora acotada para la presentación del 14

1. La página muestra la cobertura de los 28 clubes, con filtros para los que no tienen estadísticas. Los recuentos se calculan a partir de las filas reales y distinguen plantilla, estadísticas y minutos. La ficha sin club queda fuera de las sumas por equipo y dentro del total general.
2. Se incorpora un importador local de lotes JSON, con una plantilla vacía, para recibir datos de la liga, clubes o proveedores con referencia de autorización. Produce un candidato y un informe revisables; no publica ni sobrescribe la captura vigente.
3. La importación conserva identidades de proveedor, competición, temporada, fuente y fecha; diferencia desconocido de cero y bloquea tasas /90 pendientes de conciliación. Una coincidencia de nombre no fusiona identidades. Una contradicción rechaza el lote completo.

El primer formato admite entre 1 y 1.000 filas por lote. La prueba de 560 filas usa datos sintéticos exclusivamente en memoria para comprobar capacidad; no añade personas ficticias al catálogo ni acredita que se hayan adquirido 560 registros reales.

La adquisición que falta es un fichero de plantillas y participación de los 28 clubes, junto a actas o estadísticas de la misma competición y temporada. La vía preferida, si avanza el contacto con la liga, es recibir ese fichero con permiso de uso. La alternativa es una exportación de proveedor autorizada y comprobada antes de importarla. La plantilla JSON es un contrato técnico de integración, no una petición de transcripción manual al usuario.

## Validación y límites

Las pruebas focalizadas comprueban los recuentos, los clubes sin datos, la ficha sin club, cero frente a desconocido, ausencia de mutaciones, ámbito y procedencia de los lotes, duplicados, contradicciones y carga de 560 filas. Las pruebas de navegador comprueban la tabla y los filtros, el comparador existente y la presentación móvil. La validación completa de CI sigue siendo la puerta de publicación.

La ampliación está aislada en Libia. No altera los datos, los motores ni la actualización diaria de India, el visor Goa–Kerala o la rama de presentación. **El cambio de infraestructura no aumenta por sí mismo el total de 25 estadísticas ni convierte las 356 fichas de plantilla en estadísticas.**
