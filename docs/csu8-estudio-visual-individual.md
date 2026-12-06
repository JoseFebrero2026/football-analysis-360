# CSU 8 · Estudio visual individual — 06/12/2026

Página pública de laboratorio: estudio-individual.html. Entrada desde piloto ISL y comparador privado. Diseño responsivo e impresión. El primer ejemplo selecciona Goa y Eduardo Bedia, ID StatsBomb 26754, encuentro 3817870 (Goa–Kerala, 06/03/2022). El usuario puede elegir otro jugador, club, partido o el conjunto de partidos archivados del club.

- Seis campogramas: densidad de acciones con balón, remates y xG, pases dirigidos, intervenciones defensivas, conducciones/regates y recepciones. Portería si hay eventos o posición identificada.
- Filtros de mitad/franja de 15 minutos, contexto original del proveedor y resultado observado. Añadido incluido en la última franja de cada parte. Tanda excluida.
- Recuento y estado de cada geometría, origen/destino real, ID de evento, fuente y alcance. No es tracking. No estima minutos. El resultado de acciones depende de su tipo.
- Cada partido se coteja contra el índice archivado (temporada, ID, recuento de eventos e identidad de ambos clubes). Si falla una lectura, la consulta agregada no publica un subconjunto encubierto.
- Los datos de 2021/22 están expresamente separados de 2025/26 y 2026/27; estas últimas no tienen coordenadas individuales públicas acreditadas. No se afirma que la consulta privada las tenga.
- StatsBomb Open Data: atribución y logo de su repositorio; uso académico. No se almacenan vídeos.

## Pruebas
node --test tests/player-spatial-engine.test.mjs
Las pruebas sintéticas no se publican en el informe. Validación adicional recomendada: abrir la página, comprobar el encuentro Goa–Kerala y filtrar al jugador, verificar carga de los eventos originales y prueba visual móvil/impresión. No confundir los campogramas con la trayectoria reciente de PitchAPI.
