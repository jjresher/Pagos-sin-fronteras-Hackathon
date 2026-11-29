# Fianza Belo

> La plata de María ya cruza fronteras; su historial no. Fianza Belo convierte lo que ya mueves en Belo en tu fiador.

Prototipo para el reto **«Plata sin fronteras» de Belo** (Hackathon 30X, noviembre de 2026). Todo usa **datos simulados**: no hay datos reales de personas ni conexión real con Belo.

- **Demo pública:** https://pagos-sin-fronteras-hackathon.vercel.app (refleja la rama `main`; se actualiza con cada release desde `develop`).
- **Guion de la demo (2 min):** [`docs/demo-script.md`](docs/demo-script.md).
- **Pitch y video de 3 min:** presentación y guion en `docs/references/pitch/`; video animado en [`video/`](video/README.md); resumen en [`docs/pitch.md`](docs/pitch.md).

## El problema

Para arrendar en Colombia piden ingresos de 2 veces el canon demostrados con nómina, un codeudor con propiedad en la misma ciudad y una consulta a la central de riesgo. En Argentina, Brasil, México, Chile y Perú el patrón es parecido. Quien cobra del exterior, trabaja por su cuenta o acaba de migrar no tiene esos papeles, aunque reciba sus dólares cada mes.

## La solución

Fianza Belo usa la plata que la persona ya mueve en Belo para crear algo que Belo hoy no ofrece:

1. **Certificado verificable.** Belo calcula métricas de ingresos y pagos (rangos, nunca movimientos) y emite un certificado firmado.
2. **Compartir con control.** La persona elige qué métricas mostrar, autoriza de forma expresa y genera un código de un solo uso que vence en 7 días y puede revocar.
3. **Verificación con IA restringida.** La afianzadora abre el código, ve «Verificado por Belo · firma válida» y pregunta en lenguaje natural, por ejemplo «¿Le alcanza para un canon de $2.000.000?». La IA solo usa herramientas de lectura sobre los datos firmados y autorizados; si le piden algo más, responde que la persona no lo autorizó.
4. **Reserva propia.** La persona arma una reserva en dólares en su propia cuenta y la bloquea como **contragarantía a favor de la afianzadora**. Su reserva sigue en su saldo y conserva su rendimiento. No es un depósito al arrendador, que en Colombia prohíbe la Ley 820 de 2003.
5. **Fianza en lugar de codeudor.** Con el certificado válido y la reserva bloqueada, la afianzadora emite la fianza (simulada). La persona paga el arriendo por Bre-B y cada pago puntual suma a su historial.

Ninguna operación con plata ocurre sin un botón de confirmación de la persona.

## Las dos personas de la demo

| Persona | Perfil simulado | Resultado |
| --- | --- | --- |
| **María** (`/maria`) | Venezolana con PPT, diseñadora freelance en Medellín. 18 meses de historial, 36 de 36 pagos a tiempo, nivel alto. | Reserva de 1 canon (US$500), bloqueada. Fianza emitida al 2 % mensual ($40.000). |
| **Simón** (`/simon`) | Freelance en Bogotá. 18 meses de historial, 30 de 36 pagos a tiempo (83 %, por debajo del 85 % del nivel medio), nivel bajo. | Su reserva es de 3 cánones (US$1.500) y tiene US$300: la crea y aparta sus US$300 (faltan US$1.200), pero no puede completarla ni bloquearla. La fianza queda **pendiente** de la reserva bloqueada; no es un rechazo. |

La afianzadora entra en `/afianzadora`. Desde `/` se elige el recorrido.

## Arquitectura breve

- **Next.js (App Router), TypeScript estricto y Tailwind.** `app/[persona]/` es la app móvil de la persona (María y Simón comparten las vistas; los perfiles están en `app/[persona]/profiles.ts`), `app/afianzadora/` es el portal de escritorio y `app/api/` tiene las rutas.
- **Datos:** `lib/data/source.ts` es la única puerta a los datos de una persona. Hoy lee un seed simulado con semilla fija (`lib/data/seed.ts`). Para conectarlo a Belo de verdad solo hay que cambiar ese adaptador.
- **Dominio puro y probado:** métricas en `lib/metrics.ts`; reglas y constantes en `lib/rules.ts` (nivel, reserva, prima, ingreso exigido por país); saldo disponible en `lib/balance.ts`.
- **Certificado:** firma JWS ES256 con `jose` (`lib/certificate.ts`); código de 6 caracteres de un solo uso, vencimiento a 7 días y revocación (`lib/certificate-service.ts`). El verificador nunca recibe movimientos, solo los datos firmados.
- **IA:** Gemini (`@google/genai`) detrás de `lib/ai/`. Una barrera previa y determinista rechaza preguntas fuera de alcance sin llamar al modelo; el modelo solo tiene seis herramientas de lectura; una barrera posterior descarta respuestas con números que no salieron de una herramienta. La IA nunca calcula montos ni niveles. Con `DEMO_MODE=true`, las preguntas del guion responden desde una caché, sin red.
- **Estado:** Upstash Redis si existen sus variables; si no, memoria del proceso (`lib/store.ts`).
- **Contratos:** tipos compartidos en `lib/types.ts`; rutas, formas y errores en [`docs/contracts.md`](docs/contracts.md).

## Instalación

Requisitos: Node.js 22 y npm.

```bash
npm ci
cp .env.example .env.local
npm run keys        # imprime CERT_PRIVATE_KEY_PEM y CERT_PUBLIC_KEY_PEM; cópialas a .env.local
npm run dev         # http://localhost:3000
```

## Variables (`.env.local`)

| Variable | ¿Obligatoria? | Para qué |
| --- | --- | --- |
| `CERT_PRIVATE_KEY_PEM`, `CERT_PUBLIC_KEY_PEM` | Sí | Firmar y verificar certificados. Sin ellas, las rutas de certificado responden `missing_signing_keys`. |
| `DEMO_MODE` | Recomendada (`true`) | Respuestas de la IA desde la caché, sin red, y botón «Reiniciar demo» en `/afianzadora`. |
| `GEMINI_API_KEY` | No | Respuestas del modelo a preguntas libres. Sin ella, la IA responde con la caché o con plantillas. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | En Vercel, sí | Estado compartido entre instancias. Sin ellas, el estado vive en memoria y se pierde al reiniciar. |

Nunca subas `.env.local`: el repositorio es público.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor local. |
| `npm run lint` | ESLint y `tsc --noEmit`. |
| `npm test` | Pruebas unitarias (Vitest): métricas, reglas, certificado (válido, alterado, vencido, revocado y usado), IA, reserva, fianza, pago y reinicio. |
| `npm run e2e` | Playwright: el recorrido de María y la comparación de Simón, dos veces con reinicio entre ellas. Requiere `npx playwright install chromium`; arranca su propio servidor con `DEMO_MODE=true`. |
| `npm run build` | Compilación de producción. |
| `npm run keys` | Genera un par de llaves ES256. |

## Repetir la demo

En `/afianzadora`, con `DEMO_MODE=true`, el botón «Reiniciar demo» del pie (o `POST /api/demo/reset`) borra reservas, fianzas, pagos y códigos de las dos personas y deja todo como en el seed. Después, recarga las dos interfaces.

## Qué es simulado y límites

- Personas, movimientos, saldos, tasa de cambio (`USD_COP = 4000`), reserva, bloqueo, fianza y pagos son **simulados**. Nada mueve plata real y el saldo del seed no cambia.
- No hay alianzas con afianzadoras ni con Belo. En producción, la reserva la custodiaría un aliado regulado. Que una afianzadora acepte dólares como contragarantía es una hipótesis para un piloto.
- No es crédito ni puntaje: el nivel (alto, medio o bajo) solo resume ingresos recibidos en Belo y pagos hechos desde Belo. No consulta centrales de riesgo.
- Las reglas están diseñadas para Colombia, el mercado más restrictivo. Argentina y Brasil solo cambian el múltiplo de ingreso (`INCOME_MULTIPLE` en `lib/rules.ts`); los demás países no están configurados.
- Un certificado es una foto: un pago nuevo aparece en el siguiente certificado, no en uno ya emitido.
- No somos abogados. Las normas citadas (Ley 820 de 2003, Ley 1266 de 2008 y Ley 1581 de 2012) guiaron el diseño; no son una opinión legal.

## Documentación

- [`docs/idea.md`](docs/idea.md): idea, flujo y personas.
- [`docs/demo-script.md`](docs/demo-script.md): guion de la demo.
- [`docs/pitch.md`](docs/pitch.md): reglas de lenguaje, preguntas del jurado y cómo se produce el video de 3 minutos.
- [`video/`](video/README.md): pitch animado con Remotion (issue #54).
- [`docs/contracts.md`](docs/contracts.md): tipos, rutas y errores.
- [`docs/screen-map.md`](docs/screen-map.md): pantallas, estados y `data-testid`.
- [`docs/context.md`](docs/context.md): investigación, marco legal y decisiones.
- [`docs/METODOLOGIA_GITHUB.md`](docs/METODOLOGIA_GITHUB.md): cómo trabaja el equipo.

Concepto para Belo · Hackathon 30X · datos simulados.
