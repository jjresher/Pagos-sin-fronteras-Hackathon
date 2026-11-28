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
```

## Rutas de API

| Método y ruta | Entrada | Salida |
| --- | --- | --- |
| `GET /api/persons/:id/metrics` | — | `Metrics` |
| `POST /api/certificates` | `{ personId, scope }` | `{ token, jti, accessCode, expiresAt }` |
| `POST /api/certificates/open` | `{ accessCode }` | `{ claims, valid, reason? }` · `reason`: `tampered`, `expired`, `revoked`, `used` |
| `POST /api/certificates/:jti/revoke` | — | `{ ok: true }` |
| `GET /api/reserves/:personId` | — | `Reserve` |
| `POST /api/reserves/:personId` | `{ action: 'create' \| 'contribute' \| 'lock' \| 'release', rentCOP?, amountUSD? }` | `Reserve` |
| `POST /api/bonds` | `{ jti, rentCOP }` | `Bond` |
| `POST /api/rent/pay` | `{ personId }` | `{ transaction, metrics }` |
| `POST /api/chat` | `{ jti, question }` | `{ answer }` |

Mientras una ruta no exista, quien la consume usa un mock con exactamente esta forma.

## Variables de entorno (`.env.example`)
`GEMINI_API_KEY`, `CERT_PRIVATE_KEY_PEM`, `CERT_PUBLIC_KEY_PEM`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `DEMO_MODE`.
