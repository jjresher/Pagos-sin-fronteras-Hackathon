# Guion de la demo (2 minutos)

El recorrido de Playwright (`tests/e2e/demo.spec.ts`) sigue exactamente estos pasos. En `DEMO_MODE` las respuestas de la IA salen de la caché.

1. **Afianzadora:** recibe la solicitud de María, "freelancer venezolana, sin codeudor". Hoy la rechazaría.
2. **María (`/maria`):** ve su nivel alto, toca Compartir, acepta la autorización y genera el código.
3. **Afianzadora (`/afianzadora`):** abre con el código → "Verificado por Belo · firma válida · vence en 7 días".
4. **Chat con la IA:**
   - "¿Le alcanza para un canon de $2.000.000?" → sí, con el rango de ingreso.
   - "¿Cuánto le paga cada cliente?" → "María no autorizó compartir eso."
5. **María:** completa y bloquea su reserva (1 canon) tras confirmar.
6. **Afianzadora:** emite la fianza a 2 % mensual en lugar de exigir codeudor.
7. **María:** paga el arriendo por Bre-B y su certificado suma un mes.
8. **Cierre:** se intenta abrir el mismo código otra vez → rechazado ("código ya usado").

## Pantallas
**`/maria` (móvil):** Mi nivel · Compartir · Reserva · Pagar arriendo.
**`/afianzadora` (escritorio):** Abrir con código · Pregúntale a Belo · Emitir fianza · (si sobra tiempo) selector de país.
