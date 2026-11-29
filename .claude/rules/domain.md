---
paths:
  - "lib/**"
  - "app/api/**"
  - "scripts/**"
---

# Reglas del dominio (datos, métricas, certificado)

## Reglas deterministas (`lib/rules.ts`)
- `USD_COP = 4000` (tasa simulada).
- Nivel: `high` si ≥ 12 meses con ingreso, ≥ 95 % de pagos a tiempo y el cliente principal aporta < 70 %; `medium` si ≥ 6 meses y ≥ 85 %; si no, `low`.
- Reserva: `high` = 1 canon, `medium` = 2, `low` = 3, convertida a USD con `USD_COP`.
- Regla de ingreso por país: `CO` = 2× canon, `AR` = 3×, `BR` = 3×.
- Fianza mensual simulada: 3 % del canon (`high`), 4 % (`medium`), 5 % (`low`); 1 punto menos si la reserva está completa y bloqueada.

## Certificado (`lib/certificate.ts`)
- JWS ES256 con `jose`. Llaves en `CERT_PRIVATE_KEY_PEM` y `CERT_PUBLIC_KEY_PEM`; `npm run keys` las genera.
- Claims: `jti`, `sub`, `name`, `country`, `iat`, `exp` (7 días), `scope`, `metrics` (solo lo que está en `scope`, en rangos).
- Código de acceso: 6 caracteres, alfabeto sin `0`, `O`, `1` ni `I`, un solo uso. El QR abre `/afianzadora?code=XXXXXX`.
- Abrir devuelve `valid: false` con `reason` = `tampered`, `expired`, `revoked` o `used`.
- El servidor solo guarda `jti`, código, el token firmado (solo claims autorizados), vencimiento, estado de revocación y uso. Nunca guarda ni expone movimientos al verificador.

## Estado simulado (`lib/simulation-service.ts`)
- Reserva: `create` → `building` → `contribute` (sin pasar la meta ni el saldo USD) → `lock` con la meta completa → `release`. Siempre en el saldo de la persona.
- Fianza: certificado válido + `level` autorizado + reserva `locked` del mismo canon. Una por `jti`.
- Pago: la cuota siguiente, por Bre-B, fecha `DEMO_AS_OF`, una vez por mes. Las métricas leen `getHistory` (seed + pagos simulados).

## Datos
- `lib/data/source.ts` expone `getPerson`, `getTransactions`, `getBalances` y `getHistory` (seed + pagos simulados). Hoy lee el seed; mañana podría leer la API de Belo sin tocar nada más.
- El seed usa semilla fija: mismas personas y mismos números en cada corrida. Personas en `docs/idea.md`.

## Pruebas obligatorias
- Métricas y nivel de las personas del seed (María y Simón).
- Certificado válido, alterado, vencido, revocado y con código ya usado.
