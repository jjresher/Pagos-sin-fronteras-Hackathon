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

export interface Bond { id: string; certJti: string; rentCOP: number; monthlyFeeCOP: number; status: 'issued'; }

export interface ApiError { error: { code: string; message: string } }
export interface CertificateCreateRequest { personId: string; scope: Array<keyof Metrics> }
export interface CertificateCreateResponse { token: string; jti: string; accessCode: string; expiresAt: string }
export interface CertificateOpenRequest { accessCode: string }
export interface CertificateOpenResponse {
  claims: CertificateClaims | null; valid: boolean;
  reason?: 'tampered' | 'expired' | 'revoked' | 'used';
}
export interface RevokeResponse { ok: true }
export interface ReserveRequest { action: 'create' | 'contribute' | 'lock' | 'release'; rentCOP?: number; amountUSD?: number }
export interface BondRequest { jti: string; rentCOP: number }
export interface RentPayRequest { personId: string }
export interface RentPayResponse { transaction: Transaction; metrics: Metrics }
export interface ChatRequest { jti: string; question: string }
export interface ChatResponse { answer: string }
```

## Rutas de API

| Método y ruta | Entrada | Salida |
| --- | --- | --- |
| `GET /api/persons/:id/metrics` | — | `Metrics` |
| `POST /api/certificates` | `{ personId, scope }` | `{ token, jti, accessCode, expiresAt }` |
| `POST /api/certificates/open` | `{ accessCode }` | `{ claims, valid, reason? }` · `claims` es `null` si no es válido; `reason`: `tampered`, `expired`, `revoked`, `used` |
| `POST /api/certificates/:jti/revoke` | — | `{ ok: true }` |
| `GET /api/reserves/:personId` | — | `Reserve` |
| `POST /api/reserves/:personId` | `{ action: 'create' \| 'contribute' \| 'lock' \| 'release', rentCOP?, amountUSD? }` | `Reserve` |
| `POST /api/bonds` | `{ jti, rentCOP }` | `Bond` |
| `POST /api/rent/pay` | `{ personId }` | `{ transaction, metrics }` |
| `POST /api/chat` | `{ jti, question }` | `{ answer }` |

Mientras una ruta no exista, quien la consume usa un mock con exactamente esta forma.

## Mock inicial y errores

`lib/mocks/api.ts` expone `mockApi` con una función por cada ruta de la tabla. Devuelve objetos con las formas exportadas por `lib/types.ts`; es un adaptador local de contrato, no implementa rutas HTTP, firma, código de un uso, reglas ni movimientos de dinero. Los datos son ejemplos fijos y serán reemplazados por los issues de dominio y API. `lib/data/source.ts` es la única puerta al seed.

Las rutas reales usarán un error HTTP uniforme `{ "error": { "code": string, "message": string } }`, con el estado HTTP correspondiente. El mock local lanza `Error` para personas inexistentes. `CertificateOpenResponse.claims` es `null` cuando `valid` es `false`; `reason` identifica `tampered`, `expired`, `revoked` o `used`.

TODO(decisión): definir la relación persistida entre token JWS, código y `jti`, el comportamiento tras reinicio local, y la representación del pago añadido al historial antes de implementar esas rutas. Las operaciones del mock no cambian estado.

## Variables de entorno (`.env.example`)
`GEMINI_API_KEY`, `CERT_PRIVATE_KEY_PEM`, `CERT_PUBLIC_KEY_PEM`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `DEMO_MODE`.
