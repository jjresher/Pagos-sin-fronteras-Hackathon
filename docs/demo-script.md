# Guion de la demo (2 minutos)

El recorrido de Playwright (`tests/e2e/demo.spec.ts`) sigue exactamente estos pasos, primero con María y luego con la comparación de Simón. En `DEMO_MODE` las respuestas de la IA salen de la caché y «Reiniciar demo» deja a las dos personas como en el seed.

1. **Afianzadora:** recibe la solicitud de María, "freelancer venezolana, sin codeudor". Sin otra evidencia, hoy le pediría un codeudor que no tiene.
2. **María (`/maria`):** ve su nivel alto, toca Compartir, acepta la autorización y genera el código.
3. **Afianzadora (`/afianzadora`):** abre con el código → "Verificado por Belo · firma válida · vence en 7 días".
4. **Chat con la IA:**
   - "¿Le alcanza para un canon de $2.000.000?" → sí, con el rango de ingreso.
   - "¿Cuánto le paga cada cliente?" → "María no autorizó compartir eso."
5. **María:** completa y bloquea su reserva (1 canon) tras confirmar.
6. **Afianzadora:** emite la fianza a 2 % mensual en lugar de exigir codeudor.
7. **María:** paga el arriendo por Bre-B y su certificado suma un mes.
8. **Cierre:** se intenta abrir el mismo código otra vez → rechazado ("código ya usado").

## Comparación: Simón (30 segundos)

Simón muestra que la misma regla da otro resultado con otros datos. El historial se observa y se comparte; lo que decide si hoy se emite la fianza es la reserva bloqueada.

9. **Simón (`/simon`, desde «Entrar como Simón» en `/`):** su Huella muestra nivel bajo y 30 de 36 pagos a tiempo: 6 pagos con fecha límite llegaron tarde. En «Mi nivel», una barra muestra 30 de 36 pagos a tiempo (83 %) y explica que el nivel medio pide al menos el 85 % (`lib/rules.ts`); por eso su reserva es de 3 cánones en lugar de 2. Es historial observado, no una sanción ni un rechazo.
10. **Simón:** autoriza y genera su código. **Afianzadora:** lo abre → «Solicitud de Simón», verificado por Belo, nivel bajo y 30 de 36, solo con lo que él autorizó. En «Pregúntale a Belo», «¿Qué explica su nivel?» → «Simón tiene nivel bajo: hizo a tiempo 30 de 36 pagos con fecha límite (83 %), y el nivel medio pide al menos el 85 %.» (desde la caché, con las métricas firmadas y los umbrales de `lib/rules.ts`).
11. **Simón (`/simon/reserva`):** por su nivel, la reserva es de 3 cánones (US$1.500) y tiene US$300. La pantalla avisa que le faltan US$1.200. Crea la reserva y, tras confirmar, aparta sus US$300 («Apartar US$300»): la pantalla muestra «US$300 de US$1.500» con una barra de progreso y «faltan US$1.200». La reserva queda apartada en su saldo, en construcción y sin bloquear; como ya no tiene dólares disponibles, la pantalla explica que podrá seguir cuando reciba más pagos y no ofrece otro aporte ni el bloqueo.
12. **Afianzadora:** intenta emitir → «Pendiente: falta completar y bloquear la reserva». No se emite la fianza y no se rechaza la solicitud: cuando Simón complete y bloquee su reserva como contragarantía a favor de la afianzadora, se puede volver a intentar con el mismo certificado.

Qué decir: los atrasos explican por qué su reserva es más grande (3 cánones en lugar de 1), pero no son un rechazo automático. La fianza queda pendiente de un requisito que Simón puede cumplir.

## Pantallas
**`/maria` y `/simon` (móvil):** Huella · Mi nivel · Compartir · Reserva · Pagar arriendo.
**`/afianzadora` (escritorio):** Abrir con código · Pregúntale a Belo · Emitir fianza · (si sobra tiempo) selector de país.
