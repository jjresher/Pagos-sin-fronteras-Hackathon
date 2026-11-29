# Pitch y video · Fianza Belo

Material para la entrega (issues #16 y #54). El pitch y su video duran **3 minutos**. La presentación y el guion definitivos del equipo están en `docs/references/pitch/`; este documento resume reglas de lenguaje, preguntas del jurado y cómo se produce el video. Todo lo que se muestra usa datos simulados.

## Reglas para todo lo que se diga

- **Sí decir:** «reserva», «contragarantía a favor de la afianzadora», «tu reserva sigue en tu saldo y conserva su rendimiento», «verificado por Belo», «dólares», «datos simulados», «concepto para Belo».
- **No decir:** «depósito», «garantía para el arrendador», «cripto», «USDT», «stablecoin», «token», «JWS», «puntaje», «score», «rendimiento garantizado», «rechazado» (para Simón).
- **No afirmar** alianzas con afianzadoras ni con Belo, que la propuesta cumple la ley (no somos abogados), cifras de mercado no verificadas ni que Belo tiene este producto. Lo que es hipótesis se dice como hipótesis: «lo probaríamos en un piloto con una afianzadora».
- **Cifras que sí se pueden usar** (charla de Belo del 24 de noviembre de 2026): cerca de 3,6 millones de usuarios registrados y 2,5 millones verificados. El resto de números son de la demo: María, 36 de 36 pagos, reserva de US$500, fianza al 2 % ($40.000); Simón, 30 de 36, reserva de US$1.500 con US$300.

## Pitch de 3 minutos

El orden, los tiempos por diapositiva, quién habla y el texto están en `docs/references/pitch/Guion_Pitch_Fianza_Belo.md`, junto con `Fianza_Belo_Pitch.pptx`. Esos dos archivos mandan; el video los lee directamente.

## Video del pitch (3 minutos)

El video de entrega es el **pitch animado completo de 3:00** (issue #54), no un video aparte de 2 minutos. Sigue la presentación y el guion del equipo en `docs/references/pitch/` (`Fianza_Belo_Pitch.pptx` y `Guion_Pitch_Fianza_Belo.md`), que son la fuente de verdad del pitch. En la diapositiva 6 muestra una grabación real de la app con María y Simón.

- Fuente, storyboard y comandos: [`video/README.md`](../video/README.md) y [`video/STORYBOARD.md`](../video/STORYBOARD.md).
- Render: desde la raíz, `npm run video:record`; luego, en `video/`, `npm ci && npm run render` → `video/out/fianza-belo-pitch.mp4`.
- Sin audio: la narración completa va en subtítulos.

Después de renderizar: subir el MP4 como no listado (YouTube o Drive con acceso por enlace), probar el enlace en una ventana de incógnito y anotarlo en [`entrega.md`](entrega.md).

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
