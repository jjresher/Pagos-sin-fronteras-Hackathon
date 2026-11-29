export type Currency = "USD" | "COP";
export type Channel = "ACH" | "PAYMENT_LINK" | "BRE_B" | "BELOTAG" | "QR" | "AUTO_BUY" | "CONVERSION";
export type Country = "CO" | "AR" | "BR";
export type Level = "high" | "medium" | "low";

export interface Person { id: string; name: string; country: Country; city: string }

export interface Transaction {
  id: string;
  personId: string;
  date: string;
  direction: "in" | "out";
  amount: number;
  currency: Currency;
  channel: Channel;
  counterparty: string;
  category: "income" | "rent" | "utilities" | "savings" | "transfer" | "other";
  dueDate?: string;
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

/** Why the person has their level (`explainLevel` in lib/rules.ts); thresholds are the rule constants. */
export interface LevelExplanation {
  level: Level;
  /** On-time payments as a whole percentage, rounded down (Simón: 30 of 36 → 83). */
  onTimePct: number;
  /** Rents the reserve takes at this level (Simón: 3). */
  reserveMonths: 1 | 2 | 3;
  /** What the next level asks for; `null` at `high`. */
  nextLevel: {
    level: "medium" | "high";
    reserveMonths: 1 | 2 | 3;
    minOnTimePct: number;
    minMonthsWithIncome: number;
    /** Only `high` caps the top client's share (strictly below it); `null` for `medium`. */
    maxTopClientSharePct: number | null;
    /** Requirements still unmet. */
    missing: Array<"onTime" | "months" | "topClientShare">;
  } | null;
}

export interface CertificateClaims {
  jti: string;
  sub: string;
  name: string;
  country: Country;
  iat: number;
  exp: number;
  scope: Array<keyof Metrics>;
  metrics: Partial<Metrics>;
}

export interface Reserve {
  personId: string;
  rentCOP: number;
  months: 1 | 2 | 3;
  targetUSD: number;
  savedUSD: number;
  status: "building" | "locked" | "released";
}

/**
 * Simulated USD balance split by the reserve's state (lib/balance.ts). Only a view of the demo:
 * the seed balance does not change. `availableUSD` = total − set aside − locked, never below 0.
 */
export interface BalanceBreakdown {
  totalUSD: number;
  /** Saved into a `building` reserve: set aside, not locked yet. */
  setAsideUSD: number;
  /** Saved into a `locked` reserve: locked as a counter-guarantee in favour of the insurer. */
  lockedUSD: number;
  availableUSD: number;
}

/** Server-side view for María's reserve screen: every amount comes from lib/rules.ts. */
export interface ReserveOverview {
  /** Current reserve; `null` until the first one is created. */
  reserve: Reserve | null;
  /** Reserve a new `create` would open, sized with the current rent and level. */
  plan: { rentCOP: number; months: 1 | 2 | 3; targetUSD: number };
  balanceUSD: number;
  /** What the USD balance lacks to reach the target (0 when it is enough). Simón: US$1.500 − US$300 = US$1.200. */
  shortfallUSD: number;
  /** What is still missing to reach the current reserve's target (0 without one). */
  remainingUSD: number;
  /**
   * What the next confirmed contribution sets aside: min(`remainingUSD`, USD balance − saved), never below 0,
   * and 0 unless the reserve is `building`. Simón: US$300, then 0 with US$300 saved; María: US$500, then 0.
   */
  contributableUSD: number;
}

/** Server-side view for María's rent screen. */
export interface RentOverview {
  amountCOP: number;
  counterparty: string;
  channel: "BRE_B";
  /** Due date of the next installment. */
  dueDate: string;
  /** False once this month's installment is paid. It does not depend on the COP balance. */
  payable: boolean;
  onTimePayments: Metrics["onTimePayments"];
  /** Simulated COP balance: seed balance minus the simulated rent payments. María: $2.000.000. */
  balanceCOP: number;
  /** What the COP balance lacks to pay the payable installment; 0 when it is enough or nothing is payable. Simón: $1.500.000. */
  shortfallCOP: number;
}

export interface Bond {
  id: string;
  certJti: string;
  rentCOP: number;
  monthlyFeeCOP: number;
  /** Percentage of the rent behind `monthlyFeeCOP`, from lib/rules.ts (María: 2). */
  monthlyFeePct: number;
  status: "issued";
}

export interface ApiError {
  error: { code: string; message: string };
}

export interface CertificateCreateRequest { personId: string; scope: Array<keyof Metrics> }
export interface CertificateCreateResponse { token: string; jti: string; accessCode: string; expiresAt: string }
export interface CertificateOpenRequest { accessCode: string }
export interface CertificateOpenResponse {
  claims: CertificateClaims | null;
  valid: boolean;
  reason?: "tampered" | "expired" | "revoked" | "used";
}
export interface RevokeResponse { ok: true }
export interface DemoResetResponse { ok: true }
export interface ReserveRequest { action: "create" | "contribute" | "lock" | "release"; rentCOP?: number; amountUSD?: number }
export interface BondRequest { jti: string; rentCOP: number }
export interface RentPayRequest { personId: string }
/** `balanceCOP` is the simulated COP balance after this payment (María: $0). */
export interface RentPayResponse { transaction: Transaction; metrics: Metrics; balanceCOP: number }
export interface ChatRequest { jti: string; question: string }

/** Read-only tools the verifier AI can use; all of them read only the signed, in-scope metrics. */
export type VerifierToolName =
  | "incomeVsRent" | "incomeRange" | "onTimePayments" | "historyMonths" | "level" | "topClientShare" | "levelExplanation";

/** One tool behind an answer, for example `{ tool: "incomeVsRent", rule: "2× el canon", source: "dato firmado" }`. */
export interface ChatTraceItem {
  tool: VerifierToolName;
  /** Rule from lib/rules.ts that the tool applied, when there is one. */
  rule?: string;
  source: "dato firmado";
}

export interface ChatResponse {
  answer: string;
  /** Tools used for the answer; empty when it was refused before reading any data. */
  trace?: ChatTraceItem[];
}
