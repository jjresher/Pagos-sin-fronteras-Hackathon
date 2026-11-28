# Fianza Belo

Prototipo del reto «Plata sin fronteras» de Belo. Usa exclusivamente datos simulados. El recorrido previsto está en [`docs/demo-script.md`](docs/demo-script.md); esta rama entrega la base ejecutable y una página inicial.

## Requisitos

Node.js 22 y npm. Instala dependencias con `npm ci` y arranca la app con `npm run dev` en http://localhost:3000.

## Variables

Copia `.env.example` a `.env.local` y configura los valores necesarios para las funcionalidades que se implementen después. `npm run keys` imprime un par ES256 en formato de variables de entorno; guarda esa salida en `.env.local` sin versionarla. Las claves son para el certificado simulado.

## Verificación

- `npm run lint`: ESLint y TypeScript estricto.
- `npm test`: pruebas unitarias con Vitest.
- `npm run build`: compilación de producción.
- `npm run e2e`: smoke de Playwright; requiere Chromium, instalable con `npx playwright install chromium`.

El recorrido completo de la demo y las reglas de negocio se implementan en los issues posteriores del [plan de implementación](docs/plan-implementacion.md).
