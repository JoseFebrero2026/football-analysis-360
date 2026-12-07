# CSU14 · Auditoría y criterios de aceptación
Corte: 7 de diciembre de 2026. La arquitectura, la navegación y la integración se resuelven en su línea de trabajo. Este registro no modifica la interfaz ni certifica una versión que todavía no está desplegada.

## Bloqueos reproducidos
| Prioridad | Ruta comprobada | Observación | Criterio de aceptación |
|---|---|---|---|
| P0 | [Raíz publicada](https://josefebrero2026.github.io/football-analysis-360/) | El servidor devuelve la página privada de acceso, no el inicio público de la plataforma. | La raíz abre la portada general sin pedir sesión. Las áreas privadas siguen protegidas. |
| P0 | [Entrada CSU14](https://josefebrero2026.github.io/football-analysis-360/presentacion-csu14.html) | El escudo de FC Goa aparece en la marca y en el panel principal, fuera del contexto de la ISL. | Portada y Dashboard son neutrales; la entrada a la ISL es visible. Escudo y colores de club solo se aplican en sus pantallas contextualizadas. |
| P1 | Rival, análisis de equipo, ABP e informes | La presencia de una ruta o cuaderno manual no demuestra que exista un motor de análisis o generación automática. | Diferenciar vistas con datos comprobados, cuadernos manuales y funciones aún no disponibles. |

## Ensayo en Safari del Mac y el iPad
1. Abrir la misma versión publicada en frío y comprobar Inicio → Dashboard → ISL. Volver a Inicio y verificar que no queda el escudo de un club seleccionado.
2. En la ISL, seleccionar Odisha, pasar por Rival, Data Analytics y Scouting, abrir un enlace directo en una nueva pestaña y volver atrás. Comprobar que sobreviven competición, club y temporada sin contaminar otra ficha.
3. En escritorio y en el iPad vertical y horizontal, abrir selectores sin hover, recorrer tablas y mapas, y comprobar que el botón para volver sigue accesible. Verificar que permisos o errores no dejen una pantalla en blanco.
4. En Scouting, distinguir dato no disponible de cero. Para una red de pases, comprobar periodo, muestra y fuente. Para un vídeo, probar que el enlace apunta a la edición correcta y que el reloj de partido no se usa como segundo del reproductor.
5. Con la red desactivada, abrir la reserva documental en ambos dispositivos. Identificar con claridad el corte de datos y las funciones no disponibles.

Registrar URL, revisión desplegada, navegador y SO, prueba, resultado y evidencia. Estado: no verificado en Safari real; Chromium no sustituye esta comprobación.

## Entregables nocturnos
El lote anunciado contiene comparador colectivo, seguimiento individual, índice de vídeo, validaciones y reserva documental. La identificación del lote no confirma recuperación del binario, compatibilidad con el repositorio ni publicación. Integrar en orden: datos y validación, reserva, componentes revisados, y al final referencias audiovisuales con tiempos verificados. No subir ficheros privados ni aplicar el integrador completo sobre cambios de navegación en curso.
