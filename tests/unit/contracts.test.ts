import { describe, expect, it } from "vitest";
import { getBalances, getPerson, getTransactions } from "../../lib/data/source";
import { mockApi } from "../../lib/mocks/api";

describe("simulated contract adapter", () => {
  it("uses one deterministic source for person, transactions and balances", () => {
    expect(getPerson("maria")?.name).toBe("María");
    expect(getTransactions("maria").length).toBeGreaterThan(2);
    expect(getBalances("maria")?.USD).toBe(500);
    expect(getPerson("unknown")).toBeUndefined();
  });

  it("returns every route shape without mutating money state", () => {
    expect(mockApi.getMetrics("maria").level).toBe("high");
    const certificate = mockApi.createCertificate({ personId: "maria", scope: ["level"] });
    expect(certificate).toEqual({ token: expect.any(String), jti: expect.any(String), accessCode: expect.any(String), expiresAt: expect.any(String) });
    const opened = mockApi.openCertificate({ accessCode: certificate.accessCode });
    expect("valid" in opened && opened.valid).toBe(true);
    expect("claims" in opened && opened.claims?.metrics).not.toHaveProperty("topClientSharePct");
    expect("claims" in opened && opened.claims).not.toHaveProperty("transactions");
    expect(mockApi.openCertificate({ accessCode: "INVALID" })).toMatchObject({ error: { code: "code_not_found" } });
    expect(mockApi.revokeCertificate(certificate.jti)).toEqual({ ok: true });
    const reserve = mockApi.getReserve("maria");
    expect(mockApi.updateReserve("maria", { action: "lock" })).toEqual(reserve);
    expect(mockApi.createBond({ jti: certificate.jti, rentCOP: 2000000 })).toEqual({ id: "mock-bond", certJti: certificate.jti, rentCOP: 2000000, monthlyFeeCOP: 40000, monthlyFeePct: 2, status: "issued" });
    expect(mockApi.payRent({ personId: "maria" }).transaction.category).toBe("rent");
    expect(mockApi.chat({ jti: certificate.jti, question: "¿Cuánto paga cada cliente?" }).answer).toContain("no autorizó");
    expect(mockApi.getReserve("maria")).toEqual(reserve);
  });
});
