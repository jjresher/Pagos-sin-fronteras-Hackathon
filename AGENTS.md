# Fianza Belo

Prototipo para el reto "Plata sin fronteras" de Belo (Hackathon 30X). Una persona que cobra en dólares en Belo obtiene un certificado verificable de ingresos y pagos, lo comparte con una afianzadora y arma una reserva en su propia cuenta, para arrendar sin codeudor. Todo con datos simulados.

## Documentación (`docs/`)
- `idea.md`: problema, flujo del producto, personas simuladas y alcance.
- `demo-script.md`: recorrido de la demo y pantallas que debe mostrar.
- `pitch.md`: reglas de lenguaje del pitch, preguntas del jurado y cómo se produce el video de 3 minutos (`video/`).
- `entrega.md`: lista de comprobación y plan de respaldo para la entrega final.
- `contracts.md`: tipos compartidos, rutas de API y variables de entorno.
- `context.md`: investigación del reto, países, restricciones legales, competencia y decisiones de producto.
- `plan-equipo.md`: reparto, cronograma y lista de entrega del equipo.
- `METODOLOGIA_GITHUB.md`: trabajo con ramas, issues, PR, revisiones y criterios de cierre.

Lee `idea.md`, `demo-script.md` y `contracts.md` antes de crear una pantalla, una ruta o un tipo nuevo. Consulta `context.md` cuando una regla no sea obvia o al escribir textos del README o del pitch. Sigue `METODOLOGIA_GITHUB.md` al trabajar con GitHub.

## Comandos
- `npm run dev`: servidor local en http://localhost:3000
- `npm run lint`: ESLint + `tsc --noEmit`
- `npm test`: Vitest (unitarias)
- `npm run e2e`: Playwright (recorrido de `docs/demo-script.md`)
- `npm run keys`: genera el par de llaves ES256 para `.env.local`
- Antes de cada commit: `npm run lint && npm test`. Antes de un PR a `develop`, además `npm run e2e`.

## Stack
Next.js (App Router) + TypeScript estricto + Tailwind · Gemini con `@google/genai` · firma JWS ES256 con `jose` · Upstash Redis (store en memoria si faltan sus variables) · Vercel · Vitest + Playwright · npm.

## Estructura
- `app/[persona]/`: app móvil de la persona (`/maria` y `/simon`; perfiles en `app/[persona]/profiles.ts`)
- `app/afianzadora/`: portal web de la afianzadora
- `app/api/`: rutas; las formas de request y response están en `docs/contracts.md`
- `lib/types.ts`: tipos compartidos. Es la fuente de verdad; no dupliques tipos en otros archivos
- `lib/data/source.ts`: única puerta a los datos de una persona
- `lib/data/seed.ts`: datos simulados con semilla fija
- `lib/metrics.ts`, `lib/rules.ts`, `lib/certificate.ts`, `lib/store.ts`: lógica del dominio; `lib/certificate-service.ts` y `lib/simulation-service.ts` son la lógica de las rutas; `lib/service.ts`, sus dependencias y errores comunes
- `lib/ai/`: cliente de Gemini, herramientas, prompts y caché de demo
- `tests/`: unitarias en `tests/unit`, recorrido en `tests/e2e`

## Reglas que no se rompen
- Solo datos simulados. Nunca datos reales de personas.
- Ningún archivo importa `lib/data/seed.ts` salvo `lib/data/source.ts`.
- La IA nunca calcula números: métricas, nivel, montos y precios salen de `lib/metrics.ts` y `lib/rules.ts`.
- Ninguna operación con plata (reservar, bloquear, liberar, pagar) ocurre sin un botón de confirmación de la persona.
- El verificador nunca recibe movimientos: solo los claims firmados del certificado.
- La reserva es contragarantía a favor de la afianzadora. Nunca escribir "depósito" ni "garantía para el arrendador" (en Colombia lo prohíbe la Ley 820 de 2003).
- No prometer rendimientos nuevos. Texto permitido: "tu reserva sigue en tu saldo y conserva su rendimiento".
- Nada de secretos en el repo: es público. Las variables van en `.env.local`; sus nombres, en `.env.example`.

## Convenciones
- Código, nombres y comentarios en inglés. Textos de la interfaz en español de Colombia, tuteando.
- Montos en pesos con formato `$2.000.000`; en dólares, `US$500`.
- Constantes del dominio solo en `lib/rules.ts` (por ejemplo, `USD_COP = 4000`). No repetir números mágicos.
- Funciones del dominio puras y con pruebas. Componentes de React sin lógica de negocio.
- Si cambias un tipo de `lib/types.ts` o una ruta de `docs/contracts.md`, actualiza ese documento en el mismo commit.

## Flujo de trabajo
1. Antes de programar, lee los archivos que vas a tocar y propone un plan corto.
2. Implementa en cambios pequeños, en una rama (`a/...`, `b/...`, `c/...`).
3. Escribe o actualiza las pruebas y corre `npm run lint && npm test`.
4. Commits en español, en imperativo y cortos (`Agrega verificación de firma`). Sin líneas `Co-Authored-By` ni enlaces de sesión.
5. PR de trabajo a `develop` solo con las pruebas en verde. `main` es producción y se despliega solo en Vercel; promover `develop` a `main` mediante un PR de release revisado y aprobado por el equipo.

## Si algo no está claro
Pregunta antes de inventar una regla de negocio. Si una decisión no está en `docs/`, déjala anotada como `TODO(decisión):` y sigue con lo demás.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
