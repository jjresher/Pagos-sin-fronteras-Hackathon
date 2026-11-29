# Pitch y video · Fianza Belo

Material para la entrega (issue #16). El pitch dura **3 minutos**; el video de respaldo, **2 minutos**, y sigue [`demo-script.md`](demo-script.md) sobre la demo real. Todo lo que se muestra usa datos simulados.

## Reglas para todo lo que se diga

- **Sí decir:** «reserva», «contragarantía a favor de la afianzadora», «tu reserva sigue en tu saldo y conserva su rendimiento», «verificado por Belo», «dólares», «datos simulados», «concepto para Belo».
- **No decir:** «depósito», «garantía para el arrendador», «cripto», «USDT», «stablecoin», «token», «JWS», «puntaje», «score», «rendimiento garantizado», «rechazado» (para Simón).
- **No afirmar** alianzas con afianzadoras ni con Belo, que la propuesta cumple la ley (no somos abogados), cifras de mercado no verificadas ni que Belo tiene este producto. Lo que es hipótesis se dice como hipótesis: «lo probaríamos en un piloto con una afianzadora».
- **Cifras que sí se pueden usar** (charla de Belo del 24 de noviembre de 2026): cerca de 3,6 millones de usuarios registrados y 2,5 millones verificados. El resto de números son de la demo: María, 36 de 36 pagos, reserva de US$500, fianza al 2 % ($40.000); Simón, 30 de 36, reserva de US$1.500 con US$300.

## Pitch de 3 minutos

| Tiempo | Bloque | Qué decir (idea, no lectura literal) | Qué se ve |
| --- | --- | --- | --- |
| 0:00–0:25 | Gancho | «María es diseñadora, venezolana, vive en Medellín y cobra en dólares de tres clientes en Estados Unidos. Gana entre 8 y 10,5 millones de pesos al mes. Y no puede arrendar: le piden nómina y un codeudor con finca raíz. No tiene ninguno de los dos.» | `/afianzadora` con la solicitud. |
| 0:25–0:45 | Problema | «Para arrendar piden ingresos demostrados con papeles, un fiador y la central de riesgo. Al que cobra del exterior o acaba de migrar, la central le sale vacía y los papeles no existen. Su plata cruza fronteras; su historial no.» | Mismo plano. |
| 0:45–1:00 | Idea | «Belo ya ve esa plata. Fianza Belo la convierte en su fiador: un certificado verificable, una reserva propia y una fianza en lugar del codeudor.» | `/` con las dos entradas. |
| 1:00–2:05 | Demo | Seguir los pasos 2 a 6 del guion: María comparte solo lo que elige y autoriza; la afianzadora abre el código («Verificado por Belo · firma válida»); pregunta «¿Le alcanza para un canon de $2.000.000?» y «¿Cuánto le paga cada cliente?» (→ «María no autorizó compartir eso.»); María bloquea su reserva de US$500 tras confirmar; la afianzadora emite la fianza al 2 % ($40.000). | `/maria` (390 px) y `/afianzadora` lado a lado. |
| 2:05–2:25 | Contraste | «Simón tiene 6 pagos tarde. Su nivel es bajo, así que su reserva es de 3 cánones y hoy no le alcanza. La fianza queda pendiente, no rechazada: cuando complete y bloquee su reserva, se emite. El historial cambia la reserva; no cierra la puerta.» | `/afianzadora` con «Pendiente: falta completar y bloquear la reserva». |
| 2:25–2:45 | IA con intención y confianza | «La IA no calcula nada ni ve movimientos: solo lee lo que la persona firmó y autorizó, y dice que no a todo lo demás. El código es de un solo uso, vence en 7 días y se puede revocar. Y la versión obvia de esta idea, un depósito en dólares al arrendador, es ilegal en Colombia. La nuestra es una contragarantía a favor de la afianzadora, y la plata sigue en la cuenta de la persona.» | Intento de abrir el código otra vez → «ya fue usado». |
| 2:45–3:00 | Viabilidad y cierre | «Para conectarlo a Belo de verdad solo hay que cambiar una pieza, el adaptador de datos; todo lo demás está probado de punta a punta. El siguiente paso es un piloto con una afianzadora. Belo deja de ser solo el paso de la plata y se vuelve la prueba de que la persona cumple.» | README o pantalla final. |

## Video de respaldo de 2 minutos

Se graba sobre la **demo real** (URL pública o `npm run dev`), con `DEMO_MODE=true` y después de «Reiniciar demo», para que no dependa de la red ni del modelo.

**Preparación**

1. Abrir dos ventanas: `/maria` a 390 × 844 px (DevTools, modo dispositivo) y `/afianzadora` a 1280 px.
2. En `/afianzadora`, «Reiniciar demo» y recargar las dos ventanas.
3. Ocultar marcadores, notificaciones y cualquier pestaña con datos personales. Grabar a 1080p con voz (OBS, la grabación de pantalla del sistema o Loom).

**Toma por toma**

| Tiempo | Pantalla | Acción | Voz |
| --- | --- | --- | --- |
| 0:00–0:10 | `/afianzadora` | Mostrar la solicitud sin codeudor. | «Una afianzadora recibe la solicitud de María: freelancer, sin codeudor.» |
| 0:10–0:30 | `/maria` | Nivel alto → Compartir → elegir métricas → autorizar → generar código. | «María elige qué compartir y lo autoriza. Recibe un código de un solo uso que vence en 7 días.» |
| 0:30–0:45 | `/afianzadora` | Escribir el código → «Verificado por Belo · firma válida». | «La afianzadora ve solo lo que María autorizó, verificado por Belo.» |
| 0:45–1:05 | `/afianzadora` | Las dos preguntas sugeridas. | «La IA responde con los datos firmados… y no comparte lo que María no autorizó.» |
| 1:05–1:20 | `/maria/reserva` | Crear, completar y bloquear la reserva, confirmando cada paso. | «María bloquea una reserva de US$500 a favor de la afianzadora. Sigue en su saldo y conserva su rendimiento.» |
| 1:20–1:30 | `/afianzadora` | Emitir fianza → 2 % · $40.000. | «Fianza emitida al 2 % mensual, sin codeudor.» |
| 1:30–1:50 | `/simon` y `/afianzadora` | Simón: 30 de 36; su código abre; emitir → «Pendiente». | «Simón tiene pagos tarde: su reserva es mayor y hoy no le alcanza. Su fianza queda pendiente, no rechazada.» |
| 1:50–2:00 | `/afianzadora` | Abrir otra vez el código de María → «ya fue usado». | «Cada código sirve una sola vez. Concepto para Belo, con datos simulados.» |

Después de grabar: subir el video como no listado (YouTube o Drive con acceso por enlace), probar el enlace en una ventana de incógnito y anotarlo en [`entrega.md`](entrega.md).

## Preguntas probables del jurado

- **¿Es legal?** Diseñamos para Colombia, el país más estricto. La reserva no es un depósito al arrendador (Ley 820 de 2003, art. 16): es una contragarantía a favor de la afianzadora y la custodiaría un aliado regulado. No prometemos rendimientos. No somos abogados: es una hipótesis de diseño que validaríamos con asesoría.
- **¿Por qué una afianzadora confiaría?** Porque recibe datos firmados que no se pueden alterar sin que la firma falle, un código de un solo uso y una reserva bloqueada a su favor. Tendríamos que probarlo con una afianzadora en un piloto.
- **¿Qué hace la IA, exactamente?** Explica en lenguaje natural lo que ya está firmado. No calcula niveles ni montos, no ve movimientos y se niega a responder sobre lo que no se autorizó. Si el modelo falla, la demo responde con caché o plantillas.
- **¿Qué pasa con quien tiene pagos tarde?** No se rechaza: su nivel es más bajo y su reserva es más grande (3 cánones en lugar de 1). La fianza queda pendiente de esa reserva.
- **¿Qué falta para producción?** Conectar el adaptador de datos a Belo, un aliado regulado que custodie la reserva, acuerdos con afianzadoras y reglas completas por país.
- **¿Belo ya tiene algo así?** En la charla de Belo no se mencionó verificación de ingresos ni garantías. Fianza Belo usa datos que Belo ya tiene para algo que hoy no ofrece.

## Ensayo

- Cronometrar el pitch completo dos veces; si pasa de 3:00, recortar el bloque de contraste a una frase.
- Ensayar con la URL pública y con el video abierto en otra pestaña, por si falla la red.
- Una persona habla; otra opera las dos pantallas.
