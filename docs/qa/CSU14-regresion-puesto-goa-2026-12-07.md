# CSU14 · Regresión de clasificación ISL

Corte: 45 finales hasta el 6 de diciembre de 2026. La [clasificación oficial ISL](https://www.indiansuperleague.com/standings) y el recálculo del almacén sitúan a FC Goa en el sexto puesto: 7 PJ, 11 puntos, 10 GF y 8 GC. El archivo `data/verified/fc-goa-isl-2026-12-06.json` devuelve `official_position: 4`. El auditor obtiene `ok: true` porque comprueba seis totales y no coteja el puesto.

**Aceptación:** corregir el corte que alimenta el puesto y cotejarlo con una clasificación oficial o una cohorte completa con desempates válidos para esa fecha. Con una cohorte incompleta, etiquetar el puesto como no comprobado sin invalidar los totales que sí coinciden. Añadir una regresión con totales idénticos y puesto incorrecto.
