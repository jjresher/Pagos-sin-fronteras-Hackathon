# Fianza Belo

Prototipo del reto «Plata sin fronteras» de Belo. Usa exclusivamente datos simulados con dos personas: María (`/maria`, nivel alto, obtiene su fianza) y Simón (`/simon`, nivel bajo por 6 pagos tarde; su fianza queda pendiente porque su saldo no alcanza para completar y bloquear la reserva). La afianzadora entra en `/afianzadora`; ambas interfaces consumen los servicios y rutas del proyecto. El recorrido está en [`docs/demo-script.md`](docs/demo-script.md).

## Requisitos

Node.js 22 y npm. Instala dependencias con `npm ci` y arranca la app con `npm run dev` en http://localhost:3000.

## Variables

Copia `.env.example` a `.env.local`. `npm run keys` imprime un par ES256; copia las dos variables a `.env.local` sin versionarlas. Activa `DEMO_MODE=true` para respuestas de IA sin red y para el botón «Reiniciar demo» de la afianzadora. Sin Upstash, el estado vive en memoria y se pierde al reiniciar el servidor. Para repetir el recorrido, usa el reinicio de la demo y vuelve a cargar ambas interfaces.

## Verificación

- `npm run lint`: ESLint y TypeScript estricto.
- `npm test`: pruebas unitarias con Vitest.
- `npm run build`: compilación de producción.
- `npm run e2e`: pruebas de Playwright, incluido el recorrido integrado; requiere Chromium, instalable con `npx playwright install chromium`.

Los certificados emitidos son instantáneas: un pago actualiza el historial y los certificados nuevos, no los claims de uno ya emitido. Consulta el [contrato](docs/contracts.md) y el [plan de implementación](docs/plan-implementacion.md).
