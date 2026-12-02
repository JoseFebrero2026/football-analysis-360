# FOOTBALL ANALYSIS 360° — Registro de versión 1.28.4

**Fecha:** 2026-12-02  
**Estado:** prueba de funcionamiento del comparador y exportación PDF completada; **validación estadística pendiente**.  
**Archivo respaldado:** `index-v1.28.4.html`  
**SHA Git del archivo:** `07d149537c259f8d0951b394c6ea4b548a7b20c6`

## Alcance comprobado

- El usuario abrió la versión en Safari mediante servidor local.
- Comparación: Sandesh Jhingan, FC Goa, temporadas 2025/26 y 2026/27.
- PDF de ocho páginas con portada, estadísticas individuales, dos mapas de calor, radar de 12 indicadores y anexo de cobertura y procedencia.
- Sin páginas vacías ni recortes materiales en la muestra revisada.
- Avisos de cobertura parcial y datos no disponibles representados en el PDF.
- Estados de origen conservados como `pending`; no se ha realizado validación independiente de estadísticas.

## Limitaciones

- El archivo HTML no es una copia completa de todos los recursos locales. Para restaurar la aplicación se requieren sus dependencias relativas: `supabase/config.js`, `fa360/intelligence.js`, `fa360/phase-engine.js` y los recursos visuales utilizados. Revisar disponibilidad y compatibilidad de cada uno antes de desplegar.
- Este respaldo NO modifica `main`, NO actualiza GitHub Pages y NO escribe en Supabase.
- Safari añadió automáticamente su cabecera con fecha y el pie con dirección `127.0.0.1` al PDF de prueba. La copia PDF limpia eliminó estos elementos en postproceso; para futuras impresiones se debe desactivar «Imprimir encabezados y pies» en el diálogo del navegador.
- La presencia de datos no implica validación estadística. Comparativas por 90 minutos sin ajustes por rival, posesión ni función táctica.
- Datos y mapa de calor sujetos a los derechos de uso del proveedor.

## Próxima fase

1. Completar un respaldo de dependencias locales con el proyecto entero.
2. Diseñar y aplicar la validación semántica y trazabilidad de las fuentes.
3. Continuar con informes profesionales de scouting y captación.
