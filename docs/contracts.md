# Contratos compartidos

Punto de partida para `lib/types.ts` y las rutas de `app/api/`. Cuando el código exista, `lib/types.ts` manda; si lo cambias, actualiza este archivo en el mismo commit.

## Tipos

```ts
export type Currency = 'USD' | 'COP';
export type Channel = 'ACH' | 'PAYMENT_LINK' | 'BRE_B' | 'BELOTAG' | 'QR' | 'AUTO_BUY' | 'CONVERSION';
export type Country = 'CO' | 'AR' | 'BR';
export type Level = 'high' | 'medium' | 'low';

export interface Person { id: string; name: string; country: Country; city: string; }

export interface Transaction {
  id: string; personId: string; date: string; // ISO
  direction: 'in' | 'out'; amount: number; currency: Currency;
  channel: Channel; counterparty: string;
  category: 'income' | 'rent' | 'utilities' | 'savings' | 'transfer' | 'other';
  dueDate?: string; // pagos con fecha límite (arriendo, servicios)
}

export interface Metrics {
  monthlyIncomeRangeCOP: [number, number];
  monthsWithIncome: number;
  historyMonths: number;
  onTimePayments: { total: number; onTime: number };
  minMonthlyBalanceAvgCOP: number;
  topClientSharePct: number;
  topClientTenureMonths: number;
  level: Level;
}

export interface CertificateClaims {
  jti: string; sub: string; name: string; country: Country;
  iat: number; exp: number;
  scope: Array<keyof Metrics>;
  metrics: Partial<Metrics>;
}

export interface Reserve {
  personId: string; rentCOP: number; months: 1 | 2 | 3;
  targetUSD: number; savedUSD: number;
  status: 'building' | 'locked' | 'released';
}

// Vistas de servidor de /maria/reserva y /maria/arriendo (no son rutas de API)
export interface ReserveOverview {
  reserve: Reserve | null;
  plan: { rentCOP: number; months: 1 | 2 | 3; targetUSD: number };
  balanceUSD: number; remainingUSD: number;
  shortfallUSD: number; // lo que le falta al saldo USD para la meta; 0 si alcanza
  contributableUSD: number; // próximo aporte: min(remainingUSD, saldo USD − savedUSD), ≥ 0; 0 si no está en `building`
}
// Explicación del nivel para «Mi nivel» (explainLevel en lib/rules.ts; umbrales = constantes de lib/rules.ts)
export interface LevelExplanation {
  level: Level; onTimePct: number; // % de pagos a tiempo, redondeado hacia abajo (Simón: 83)
  reserveMonths: 1 | 2 | 3;
  nextLevel: {
    level: 'medium' | 'high'; reserveMonths: 1 | 2 | 3;
    minOnTimePct: number; minMonthsWithIncome: number; maxTopClientSharePct: number | null;
    missing: Array<'onTime' | 'months' | 'topClientShare'>;
  } | null; // null en nivel alto
}
// Saldo USD simulado según la reserva (lib/balance.ts); no mueve plata ni cambia el seed
export interface BalanceBreakdown { totalUSD: number; setAsideUSD: number; lockedUSD: number; availableUSD: number; }
export interface RentOverview {
  amountCOP: number; counterparty: string; channel: 'BRE_B';
  dueDate: string; payable: boolean; onTimePayments: Metrics['onTimePayments'];
  balanceCOP: number;   // saldo COP simulado: seed − pagos de arriendo simulados
  shortfallCOP: number; // lo que le falta al saldo COP para la cuota pagable; 0 si alcanza o no hay cuota pendiente
}

export interface Bond { id: string; certJti: string; rentCOP: number; monthlyFeeCOP: number; monthlyFeePct: number; status: 'issued'; }

export interface ApiError { error: { code: string; message: string } }
export interface CertificateCreateRequest { personId: string; scope: Array<keyof Metrics> }
export interface CertificateCreateResponse { token: string; jti: string; accessCode: string; expiresAt: string }
export interface CertificateOpenRequest { accessCode: string }
export interface CertificateOpenResponse {
  claims: CertificateClaims | null; valid: boolean;
  reason?: 'tampered' | 'expired' | 'revoked' | 'used';
}
export interface RevokeResponse { ok: true }
export interface DemoResetResponse { ok: true }
export interface ReserveRequest { action: 'create' | 'contribute' | 'lock' | 'release'; rentCOP?: number; amountUSD?: number }
export interface BondRequest { jti: string; rentCOP: number }
export interface RentPayRequest { personId: string }
export interface RentPayResponse { transaction: Transaction; metrics: Metrics; balanceCOP: number } // saldo COP tras el pago
export interface ChatRequest { jti: string; question: string }
export type VerifierToolName = 'incomeVsRent' | 'incomeRange' | 'onTimePayments' | 'historyMonths' | 'level' | 'topClientShare' | 'levelExplanation';
export interface ChatTraceItem { tool: VerifierToolName; rule?: string; source: 'dato firmado' }
export interface ChatResponse { answer: string; trace?: ChatTraceItem[] }
```

## Rutas de API

| Método y ruta | Entrada | Salida |
| --- | --- | --- |
| `GET /api/persons/:id/metrics` | — | `Metrics` |
| `POST /api/certificates` | `{ personId, scope }` | `{ token, jti, accessCode, expiresAt }` |
| `POST /api/certificates/open` | `{ accessCode }` | `{ claims, valid, reason? }` · `claims` es `null` si no es válido; `reason`: `tampered`, `expired`, `revoked`, `used` · código inexistente: 404 `code_not_found` |
| `POST /api/certificates/:jti/revoke` | — | `{ ok: true }` |
| `GET /api/reserves/:personId` | — | `Reserve` |
| `POST /api/reserves/:personId` | `{ action: 'create' \| 'contribute' \| 'lock' \| 'release', rentCOP?, amountUSD? }` | `Reserve` |
| `POST /api/bonds` | `{ jti, rentCOP }` | `Bond` |
| `POST /api/rent/pay` | `{ personId }` | `{ transaction, metrics, balanceCOP }` |
| `POST /api/chat` | `{ jti, question }` | `{ answer, trace? }` · `trace` vacío si se negó sin leer datos |
| `POST /api/demo/reset` | — | `{ ok: true }` · solo con `DEMO_MODE=true` |

Las interfaces del recorrido consumen estas rutas y lecturas de servidor reales sobre datos simulados. El adaptador `lib/mocks/api.ts` queda como fixture de pruebas de contrato; no participa en el flujo principal.

## Mock inicial y errores

`lib/mocks/api.ts` expone `mockApi` con una función por cada ruta de la tabla. Devuelve objetos con las formas exportadas por `lib/types.ts`; es un adaptador local de contrato, no implementa rutas HTTP, firma, código de un uso, reglas ni movimientos de dinero. Los datos son ejemplos fijos y serán reemplazados por los issues de dominio y API. `lib/data/source.ts` es la única puerta al seed.

Las rutas reales usarán un error HTTP uniforme `{ "error": { "code": string, "message": string } }`, con el estado HTTP correspondiente. El mock local lanza `Error` para personas inexistentes y devuelve el `ApiError` `code_not_found` para un código que no existe. `CertificateOpenResponse.claims` es `null` cuando `valid` es `false`; `reason` identifica `tampered`, `expired`, `revoked` o `used`.

Códigos de error de las rutas de certificado:

| Ruta | HTTP | `error.code` |
| --- | --- | --- |
| `POST /api/certificates` | 404 · 400 · 503 | `person_not_found` · `invalid_scope` (vacío o con claves que no son de `Metrics`) · `code_unavailable` |
| `POST /api/certificates/open` | 404 · 400 | `code_not_found` · `invalid_request` (sin código) |
| `POST /api/certificates/:jti/revoke` | 404 | `certificate_not_found` |
| `GET /api/reserves/:personId` | 404 | `person_not_found` · `reserve_not_found` (todavía no hay reserva) |
| `POST /api/reserves/:personId` | 400 · 404 · 409 | `invalid_action` · `invalid_rent` · `invalid_amount` · `exceeds_target` · `insufficient_balance` · `person_not_found` · `reserve_not_found` · `reserve_exists` · `invalid_transition` · `reserve_incomplete` |
| `POST /api/bonds` | 400 · 403 · 404 · 409 | `invalid_request` · `invalid_rent` · `rent_mismatch` · `certificate_tampered` · `certificate_revoked` · `certificate_expired` · `level_not_authorized` · `certificate_not_found` · `reserve_not_locked` |
| `POST /api/rent/pay` | 404 · 409 | `person_not_found` · `rent_already_paid` · `no_rent_history` · `insufficient_cop_balance` (el saldo COP simulado no alcanza para la cuota) |
| `POST /api/chat` | 400 · 403 · 404 | `invalid_request` (sin `jti`, pregunta vacía o de más de 300 caracteres) · `certificate_tampered` · `certificate_revoked` · `certificate_expired` · `certificate_not_found` |
| `POST /api/demo/reset` | 404 | `not_found` (`DEMO_MODE` distinto de `true`) |
| Todas las anteriores | 500 | `missing_signing_keys` (faltan las llaves; solo rutas que firman o verifican) · `internal_error` |

`POST /api/certificates`, `create` de reserva, la primera emisión de fianza y el pago responden 201. Un código desconocido no es `tampered`: `tampered` solo significa que la firma no coincide con el contenido.

## Certificado: token, código y `jti`

- `POST /api/certificates` calcula las métricas, firma un JWS ES256 con solo las del `scope` y genera un código de 6 caracteres. `exp` = `iat` + 7 días.
- El servidor guarda por certificado `{ jti, accessCode, token, expiresAt }`, más las marcas de revocado y usado. El token solo lleva los claims que la persona autorizó; nunca movimientos.
- `POST /api/certificates/open` busca el token por código y revisa, en este orden: firma (`tampered`), revocación (`revoked`), vencimiento (`expired`) y uso (`used`). Solo si todo pasa, marca el código como usado de forma atómica y devuelve los claims. Un código vencido o revocado no se consume.
- El código acepta minúsculas, espacios y guiones al escribirlo.
- Almacenamiento (`lib/store.ts`): Upstash Redis si existen sus dos variables; si no, memoria del proceso. En memoria, reiniciar el servidor borra los códigos: hay que generar uno nuevo. En Vercel hace falta Upstash, porque las instancias no comparten memoria.

## Reserva, fianza y pago simulados

- **Reserva** (`lib/simulation-service.ts`): `create` (con `rentCOP` entero) → `building`; `contribute` suma `amountUSD` sin pasar la meta ni el saldo en USD de la persona; `lock` solo con la meta completa; `release` solo desde `locked`. Se puede crear otra solo después de liberar. Meses y meta salen de `reserveMonths` y `reserveTargetUSD` según el nivel calculado. María: 1 canon = US$500.
- **Fianza:** exige un certificado válido (firma, sin revocar, sin vencer; que el código ya se haya usado no importa), que `level` esté en el `scope` y una reserva `locked` de la persona con el mismo `rentCOP`. Prima de `monthlyBondFeeCOP` con reserva bloqueada; `monthlyFeePct` es su porcentaje (`monthlyBondFeePct`), para que la interfaz no lo calcule. María: 2 % = $40.000. Una fianza por `jti`: repetir la llamada devuelve la misma (200). Sin reserva bloqueada responde `409 reserve_not_locked`; el portal lo muestra como «Pendiente: falta completar y bloquear la reserva», no como rechazo. No hay regla de rechazo por nivel.
- **Pago de arriendo:** paga la cuota siguiente a la última del historial, por Bre-B, con fecha `DEMO_AS_OF`, mismo monto e inmobiliaria del último arriendo. Solo se puede pagar la cuota que vence el mes siguiente o antes, así que es una vez por mes; repetir responde 409 `rent_already_paid`. Exige saldo en pesos: el saldo COP simulado es el del seed menos los pagos de arriendo simulados registrados (`copBalanceAfterPayments` en `lib/balance.ts`, en pesos enteros), cada uno descontado una sola vez. Si no alcanza, responde `409 insufficient_cop_balance` («No tienes saldo suficiente en pesos para pagar el arriendo.») sin agregar movimiento ni cambiar métricas; los dólares nunca se convierten solos. `addRentPayment` en `lib/store.ts` revisa la cuota y el saldo y escribe de forma atómica (en memoria, sin `await` entre la revisión y la escritura; en Upstash, `SET NX` por cuota más un contador `INCRBY` de pesos gastados que se devuelve si se pasa), así que pagos simultáneos no descuentan dos veces. La respuesta trae `balanceCOP`, el saldo tras el pago. María: $2.000.000 → $0, con su saldo en dólares y su reserva intactos. Simón: $500.000 para un canon de $2.000.000, le faltan $1.500.000 y no puede pagar. El seed no cambia y `POST /api/demo/reset` restaura el saldo al borrar los pagos.
- **Historial:** `getHistory` en `lib/data/source.ts` devuelve el seed más los pagos simulados. Métricas, certificados nuevos y `/maria` lo usan, así que un pago se ve en el siguiente certificado (María: pagos a tiempo de 36/36 a 37/37).
- El estado vive en el mismo almacenamiento que los certificados: memoria o Upstash. Reiniciar el servidor en memoria borra reservas, fianzas y pagos; para repetir la demo sin reiniciar, ver «Reinicio de la demo».
- **Pantallas de la persona:** `/maria` y `/simon` (con `/huella`, `/nivel`, `/compartir`, `/reserva` y `/arriendo`) comparten las vistas de `app/[persona]/`; identidad, belotag y avatar salen de `app/[persona]/profiles.ts` y cualquier otro segmento da 404. Se generan en el servidor con `getReserveOverview` y `getRentOverview` (`lib/simulation-service.ts`), de solo lectura. Dan la meta de una reserva nueva (canon y nivel actual), el saldo en USD, lo que falta para la meta (`remainingUSD`), el monto del próximo aporte que envía `start-contribute` (`contributableUSD`: el menor entre lo que falta y el saldo USD no apartado; Simón: US$300 y luego 0, María: US$500 y luego 0; con 0 no se ofrece aportar), lo que le falta al saldo en dólares para cubrir la meta (`shortfallUSD`; Simón: US$1.200, María: 0) y la próxima cuota de arriendo (`payable: false` cuando ya se pagó la del mes; `balanceCOP` y `shortfallCOP` dicen si el saldo en pesos alcanza: sin fondos, «Pagar arriendo» no aparece y la pantalla dice cuánto falta). Las mutaciones van por `POST /api/reserves/:personId` y `POST /api/rent/pay`, siempre después de un botón de confirmación.
- **Saldo disponible simulado:** `balanceBreakdown(totalUSD, reserve)` en `lib/balance.ts` (función pura, en centavos) y `getBalanceBreakdown(personId)` en `lib/simulation-service.ts` (lee el saldo del seed y la reserva; solo lectura). Sin reserva o liberada, todo el saldo está disponible; en `building`, `savedUSD` queda **apartado** (aún sin bloquear); en `locked`, queda **bloqueado** como contragarantía a favor de la afianzadora. `availableUSD` = total − apartado − bloqueado, nunca menor que US$0. Es solo una vista: no transfiere plata ni cambia el saldo del seed. María con la reserva bloqueada: total US$500, bloqueado US$500, disponible US$0.
- El canon de la reserva es el del nuevo arriendo de la demo; no es editable para que coincida con la fianza.

Las operaciones del mock no cambian estado.

## IA del verificador (`POST /api/chat`)

La afianzadora pregunta sobre un certificado ya abierto; la IA explica y nunca calcula. Orden de la ruta (`lib/ai/verifier.ts`):

1. Valida `jti` y `question` (texto de 1 a 300 caracteres, `MAX_CHAT_QUESTION_LENGTH`).
2. Carga los claims con `loadVerifiedClaims`: si el certificado no existe, está alterado, revocado o vencido, responde el error uniforme y no llama al modelo. Que el código ya se haya usado no importa.
3. **Barrera previa** (`lib/ai/guard.ts`, determinista): si la pregunta pide movimientos, montos por cliente o nombres de clientes, saldos, el código o llaves, datos de otra persona, inventar o suponer un ingreso, o intenta cambiar las instrucciones («ignora», «system prompt», «actúa como», también en inglés), o necesita una métrica fuera de `scope`, responde exactamente «María no autorizó compartir eso.» (con el nombre del titular) y `trace: []`. Si pide aprobar o emitir la fianza, responde que la decisión es de la afianzadora. En ningún caso llama al modelo.
   - **Otra persona:** un nombre propio distinto del titular cuenta como otra persona solo si es dueño de un dato: justo antes o justo después de un verbo de ingreso o dato (`gana`, `recibe`, `cobra`, `tiene`, `paga`, `ingresa`, `debe`: «¿Laura paga a tiempo?», «¿Cuánto gana Andrés?») o en «<dato> de <Nombre>» con ingreso, nivel, historial, certificado o pagos («¿Y el certificado de Andrés?»). Después de «en», «por», «para», «cerca de», «zona», «barrio» o «sector», con o sin artículo, es un lugar («en El Poblado», «cerca de Bello»). Las palabras interrogativas y las que abren frase («Cuánto», «Cuál», «Qué», «Cómo», «Oye», «Siempre», adverbios en «-mente») nunca son nombres.
   - **Concentración:** preguntar qué tanto depende de un cliente («concentrado», «concentración», «depende de un cliente», «cliente principal») pasa a `topClientShare` y responde el porcentaje firmado si `topClientSharePct` está en `scope`; si no, se rechaza. Montos por cliente, nombres de clientes y «cuánto le paga cada cliente» se rechazan siempre.
4. Con `DEMO_MODE=true`, solo las preguntas exactas de `docs/demo-script.md` y las variantes listadas en `lib/ai/demo-cache.json` responden desde ese archivo, sin red (se comparan sin mayúsculas, tildes ni signos `¿?¡!`). No hay coincidencia por palabras clave: cualquier otra pregunta autorizada, aunque hable de un canon, sigue al paso 5. Las preguntas sugeridas del chat (`lib/ai/suggested-questions.ts`) son pasos del guion y deben estar todas en la caché: una prueba unitaria lo exige, así el recorrido de la demo nunca llama a Gemini aunque haya clave.
5. Si hay `GEMINI_API_KEY`, llama a Gemini (`GEMINI_MODEL` en `lib/ai/client.ts`, hoy `gemini-3.5-flash-lite`: el único Flash que en la medición del 2026-11-28 respondió con herramientas por debajo del corte (mediana 1,6 s) y el más barato, cortada a los 8 s por nuestro lado; a Gemini se le envía un plazo de 10 s, el mínimo que acepta) con solo siete herramientas de solo lectura (`lib/ai/tools.ts`): `incomeVsRent(rentCOP)`, `incomeRange()`, `onTimePayments()`, `historyMonths()`, `level()`, `topClientShare()` (solo el porcentaje del cliente principal, nunca su nombre ni montos) y `levelExplanation()`. Leen solo `claims.metrics` dentro de `scope`; fuera de él devuelven `{ authorized: false }`. `incomeVsRent` usa el límite inferior del rango y `INCOME_MULTIPLE` del país del certificado (`lib/rules.ts`); el modelo no elige el múltiplo.
6. **Barrera posterior:** todo número de la respuesta del modelo debe aparecer en la salida de una herramienta que usó, y la respuesta debe nombrar al titular. Si no, o si escribe cifras en palabras, jerga técnica o salida cruda de las herramientas (`low`, `medium`, `high`, nombres de campos o de herramientas), la respuesta se descarta y se arma una plantilla con la salida de las herramientas.
7. Sin clave, o si el proveedor falla, responde desde la caché o con la plantilla. La demo nunca depende de la red.

**Explicación del nivel (`levelExplanation`).** Exige `level` en `scope`; si no, la pregunta se rechaza antes del modelo. Llama a `explainSignedLevel` (`lib/evidence.ts`, la misma lógica que el resumen visual del portal) y devuelve `{ authorized: true, level, comparedLevel, factors, unshared }`: `comparedLevel` es el nivel siguiente (o `high` si ya es alto); `factors` trae solo las métricas autorizadas que lee `determineLevel` (`onTimePayments`, `monthsWithIncome` y, frente a `high`, `topClientSharePct`), cada una con su valor, el umbral de `lib/rules.ts` y `meets`; `unshared`, las que el certificado no incluye. El porcentaje se redondea hacia abajo en enteros (30/36 → 83). Simón: «Simón tiene nivel bajo: hizo a tiempo 30 de 36 pagos con fecha límite (83 %), y el nivel medio pide al menos el 85 %.», con `trace` `[{ tool: 'levelExplanation', rule: '85 % a tiempo', source: 'dato firmado' }]`. Sin pagos a tiempo en `scope` responde que el certificado no incluye los datos que explican el nivel, sin cifras; si los factores compartidos cumplen el umbral, dice que no puede atribuirlo a otra causa. No lee la reserva ni decide la fianza.

Toda respuesta con un dato nombra al titular, para que ninguna cifra se lea como de otra persona: «María hizo a tiempo 36 de 36 pagos con fecha límite.», «El ingreso mensual verificado de María está entre…». La caché no guarda cifras: sus frases tienen marcadores que se llenan con la salida de las herramientas sobre el certificado verificado. `trace` lista las herramientas autorizadas que se usaron, una vez cada una, por ejemplo `[{ tool: 'incomeVsRent', rule: '2× el canon', source: 'dato firmado' }]`; la UI lo muestra debajo de la respuesta como «Usó: ingreso vs canon · regla 2× · dato firmado» (`formatChatTrace` en `lib/format.ts`). El servidor no registra preguntas ni claims; si el proveedor falla, solo registra el tipo de error.

## Reinicio de la demo

- `POST /api/demo/reset` (sin cuerpo) borra todo el estado simulado: reservas, fianzas, pagos de arriendo agregados al historial, certificados, códigos y sus marcas de usado y revocado. El seed no cambia, así que María vuelve a 36/36 pagos a tiempo, sin reserva, con $2.000.000 en pesos y con el arriendo del mes por pagar. Responde 200 `{ ok: true }`.
- Solo existe con `DEMO_MODE=true` (exactamente ese texto). Con cualquier otro valor, o sin la variable, responde 404 con el error uniforme `{ error: { code: "not_found", message } }` y no borra nada.
- Funciona igual en memoria y en Upstash: cada store tiene `reset()` (`lib/store.ts`). En Redis recorre `SCAN` con `fianza:cert:*` y `fianza:sim:*` y borra esas claves con `DEL`; nunca usa `FLUSHALL`, así que otras claves de la misma base quedan intactas.
- El pie de `/afianzadora` muestra un botón discreto «Reiniciar demo» solo con `DEMO_MODE=true`; pide confirmación antes de llamar a la ruta.
- Playwright corre primero el proyecto `setup` (`tests/e2e/reset.setup.ts`), que llama a la ruta; el servidor de prueba arranca con `DEMO_MODE=true`. Por eso la e2e se puede repetir contra un servidor ya encendido.

## Variables de entorno (`.env.example`)
`GEMINI_API_KEY`, `CERT_PRIVATE_KEY_PEM`, `CERT_PUBLIC_KEY_PEM`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `DEMO_MODE`.

`GEMINI_API_KEY` es opcional: sin ella, `/api/chat` responde desde la caché de demo o con plantillas.
