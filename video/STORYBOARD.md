# Storyboard · pitch animado de 3 minutos (issue #54)

Fuentes: `docs/references/pitch/Fianza_Belo_Pitch.pptx` (9 diapositivas) y `docs/references/pitch/Guion_Pitch_Fianza_Belo.md`. Los tiempos son los del guion; `npm run extract` los lee del `.md`, así que si el guion cambia, el video cambia con él.

Formato: 1920×1080, 30 fps, 3:00 exactos (5.400 cuadros). Entre escenas, fundido de 0,4 s (12 cuadros) que no suma tiempo. Cada diapositiva se dibuja al 90 % con una franja inferior para subtítulos y el aviso fijo «Concepto para Belo · Hackathon 30X · datos simulados». Sin audio: la narración completa va en subtítulos.

| # | Diapositiva (PPTX) | Tiempo | Duración | Voz (guion) | Qué se anima, sincronizado con la narración |
| --- | --- | --- | --- | --- | --- |
| 1 | Portada: «Fianza belo», «Lo que ya mueves en Belo se convierte en tu fiador. Arrienda sin codeudor.», equipo y tarjeta de María (nivel Alto, $8M–$10,5M, 36 de 36, 18 meses) | 0:00–0:08 | 8 s | Juan José Gil | Entrada en orden de lectura: etiqueta del reto, título, frase, equipo y la tarjeta de María. |
| 2 | «María cobra en dólares, pero no puede arrendar» | 0:08–0:30 | 22 s | Juan José Gil | Tarjeta de María al inicio; «Sin nómina» con «nómina», «Sin codeudor» con «codeudor», «Central vacía» con «historial», «Rechazada» con «rechazada», «2–4×» con «Resultado» y «3,6 M» con «3,6». |
| 3 | «Belo ya tiene la evidencia que pide un arriendo» | 0:30–0:46 | 16 s | Juan José Gil | Lista de lo que pide una afianzadora en orden; «La plata de María ya cruza fronteras…» con «cruza»; «La versión obvia… es ilegal» con «depósito»; «La nuestra no.» con «nuestro». |
| 4 | «Mover, guardar y usar, con el fiador incluido» | 0:46–1:08 | 22 s | Juan José Restrepo | Tarjeta 1 (MOVER) con «Uno», 2 (GUARDAR) con «Dos», 3 (USAR) con «Tres»; nota «María decide qué compartir…» con «arriendo». |
| 5 | «Asistente de IA: responde solo lo autorizado» | 1:08–1:24 | 16 s | Juan José Restrepo | Pregunta y respuesta del canon con «preguntas»/«responde»; «¿Cuánto le paga cada cliente?» y su negativa con «autorizó»; «No calcula ni inventa» con «calcula»; «Solo ve el certificado» con «movimientos»; intento de manipulación, su respuesta y «Resiste la manipulación» con «manipularla». |
| 6 | **Demo en vivo** (ver detalle abajo) | 1:24–2:24 | 60 s | Jacobo Zuluaga | 5 s de la diapositiva (título y los 5 pasos) y fundido a la grabación real de la app. |
| 7 | «Resultado: María arrienda sin codeudor» | 2:24–2:34 | 10 s | Juan José Gil | «0 codeudores» con «codeudor», «2 % fianza mensual» con «2», «US$500 de reserva» con «reserva», «36/36» con «suya», «¿Y Simón?…» con «Simón». |
| 8 | «Belo lo puede probar pronto» | 2:34–2:52 | 18 s | Juan José Gil | «Para Belo» con «Para»; «Viabilidad técnica» y «Con la ley en mente» con «integrarse»; «Siguiente paso» con «Siguiente». |
| 9 | Cierre: «Tu plata ya cruza fronteras. Ahora también te abre la puerta de tu casa.», equipo, repo y demo | 2:52–3:00 | 8 s | Juan José Gil | Frase principal; la segunda línea con «puerta»; equipo y enlaces. |

## Diapositiva 6 · demo real (1:29–2:24, 55 s para la grabación)

Grabación de la app real con `DEMO_MODE=true`, operada por Playwright (`video/recording/demo.record.ts`) sobre la API real, después de «Reiniciar demo». Una sola captura de 1920×1080: a la izquierda el celular (390×844) con `/maria` y luego `/simon`; a la derecha `/afianzadora`. Rótulo fijo «DEMO EN VIVO · APP REAL · DATOS SIMULADOS». Los subtítulos salen de los marcadores que la grabación escribe en `demo-slide6.json`, en el momento en que cada estado aparece en pantalla.

Orden, igual a la diapositiva 6 y al guion:

| Paso de la diapositiva | Acciones reales en la app | Estado y cifras que se ven |
| --- | --- | --- |
| María comparte | `/maria`: nivel Alto → Compartir → métricas por defecto → acepta la autorización → Generar código | Código de 6 caracteres; vence en 7 días |
| Verificado por Belo | `/afianzadora`: escribe el código → Abrir certificado | «Solicitud de María», «Verificado por Belo · firma válida», nivel Alto, 36 de 36 · 100 %, vencimiento |
| Pregúntale a Belo | «¿Le alcanza para un canon de $2.000.000?» y «¿Cuánto le paga cada cliente?» | «Sí. El ingreso mensual verificado de María está entre $8.000.000 y $10.500.000…»; «María no autorizó compartir eso.» |
| Fianza emitida | `/maria/reserva`: Crear reserva → confirmar; Completar reserva → confirmar; Bloquear → confirmar (cada panel de confirmación visible). `/afianzadora`: Emitir fianza → confirmar | «Bloqueada a favor de la afianzadora», US$500; «2 % · $40.000» |
| Simón: pendiente | `/simon/nivel`: 30 de 36 (83 %), nivel Bajo; compartir y abrir su código; `/simon/reserva`: Crear reserva → confirmar; «Apartar US$300» → confirmar; afianzadora: Emitir fianza → confirmar | «US$300 de US$1.500», «faltan US$1.200»; «Pendiente: falta completar y bloquear la reserva» (nunca «rechazada») |

Toda operación con plata muestra su panel de confirmación antes de enviarse. Si la grabación dura más de 55 s, se reproduce hasta 1,15× más rápido; no se cortan pasos.

## Puntos para revisar antes del render final

- Resuelto el 2026-11-28: la diapositiva 8 del PPTX dice «212 pruebas unitarias» (lo que da hoy `npm test`) y la 9 enlaza la URL de producción `pagos-sin-fronteras-hackathon.vercel.app`, que el jurado puede abrir sin sesión de Vercel (antes enlazaba un despliegue de vista previa protegido). Si el conteo de pruebas cambia, se corrige en el PPTX y se vuelve a correr `npm run render`.
- Sin audio: si el equipo graba la narración, se agrega como pista con los mismos tiempos.
