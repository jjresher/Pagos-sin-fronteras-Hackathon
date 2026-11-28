import { getPerson, getTransactions } from "../data/source";
import type {
  ApiError, Bond, BondRequest, CertificateClaims, CertificateCreateRequest,
  CertificateCreateResponse, CertificateOpenRequest, CertificateOpenResponse,
  ChatRequest, ChatResponse, Metrics, RentPayRequest, RentPayResponse,
  Reserve, ReserveRequest, RevokeResponse,
} from "../types";

// Contract fixtures only. They do not sign certificates or change balances.
const mockMetrics: Record<string, Metrics> = {
  maria: { monthlyIncomeRangeCOP: [8000000, 10500000], monthsWithIncome: 18, historyMonths: 18, onTimePayments: { total: 36, onTime: 36 }, minMonthlyBalanceAvgCOP: 2000000, topClientSharePct: 50, topClientTenureMonths: 18, level: "high" },
  andres: { monthlyIncomeRangeCOP: [4000000, 8000000], monthsWithIncome: 16, historyMonths: 18, onTimePayments: { total: 36, onTime: 34 }, minMonthlyBalanceAvgCOP: 300000, topClientSharePct: 80, topClientTenureMonths: 18, level: "medium" },
  laura: { monthlyIncomeRangeCOP: [5500000, 6500000], monthsWithIncome: 4, historyMonths: 4, onTimePayments: { total: 8, onTime: 8 }, minMonthlyBalanceAvgCOP: 100000, topClientSharePct: 100, topClientTenureMonths: 4, level: "low" },
};

const mockReserve: Reserve = { personId: "maria", rentCOP: 2000000, months: 1, targetUSD: 500, savedUSD: 0, status: "building" };

export const mockApi = {
  getMetrics(personId: string): Metrics {
    const metrics = mockMetrics[personId];
    if (!metrics) throw new Error("Unknown simulated person");
    return structuredClone(metrics);
  },
  createCertificate(request: CertificateCreateRequest): CertificateCreateResponse {
    if (!getPerson(request.personId)) throw new Error("Unknown simulated person");
    return { token: "mock-unsigned-token", jti: "mock-jti", accessCode: "MOCK23", expiresAt: "2026-12-05T00:00:00.000Z" };
  },
  openCertificate(request: CertificateOpenRequest): CertificateOpenResponse | ApiError {
    if (request.accessCode !== "MOCK23") return { error: { code: "code_not_found", message: "Este código no existe. Revísalo con quien te lo compartió." } };
    const person = getPerson("maria")!;
    const metrics = this.getMetrics(person.id);
    const scope: Array<keyof Metrics> = ["monthlyIncomeRangeCOP", "historyMonths", "onTimePayments", "level"];
    const claims: CertificateClaims = {
      jti: "mock-jti", sub: person.id, name: person.name, country: person.country,
      iat: 1795824000, exp: 1796428800, scope,
      metrics: Object.fromEntries(scope.map((key) => [key, metrics[key]])) as Partial<Metrics>,
    };
    return { claims, valid: true };
  },
  revokeCertificate(_jti: string): RevokeResponse {
    void _jti;
    return { ok: true };
  },
  getReserve(personId: string): Reserve {
    return { ...mockReserve, personId };
  },
  updateReserve(personId: string, _request: ReserveRequest): Reserve {
    void _request;
    return this.getReserve(personId);
  },
  createBond(request: BondRequest): Bond {
    return { id: "mock-bond", certJti: request.jti, rentCOP: request.rentCOP, monthlyFeeCOP: 40000, monthlyFeePct: 2, status: "issued" };
  },
  payRent(request: RentPayRequest): RentPayResponse {
    const transaction = getTransactions(request.personId).find((item) => item.category === "rent");
    if (!transaction) throw new Error("No simulated rent payment");
    return { transaction, metrics: this.getMetrics(request.personId) };
  },
  chat(_request: ChatRequest): ChatResponse {
    void _request;
    return { answer: "María no autorizó compartir eso en este certificado simulado." };
  },
};
