import { describe, expect, it } from "vitest";
import { formatCOP, formatDate, formatUSD, parseCOP } from "../../lib/format";

describe("display formats", () => {
  it("writes pesos as $2.000.000 and dollars as US$500", () => {
    expect(formatCOP(2000000)).toBe("$2.000.000");
    expect(formatCOP(40000)).toBe("$40.000");
    expect(formatUSD(500)).toBe("US$500");
    expect(formatUSD(379.9)).toBe("US$379,9");
    expect(formatUSD(1350)).toBe("US$1.350");
  });

  it("reads typed peso amounts with or without separators", () => {
    expect(parseCOP("2.000.000")).toBe(2000000);
    expect(parseCOP("$2,000,000")).toBe(2000000);
    expect(parseCOP(" 2000000 ")).toBe(2000000);
    expect(parseCOP("")).toBeNull();
    expect(parseCOP("canon")).toBeNull();
    expect(parseCOP("2.000.000,50")).toBeNull();
    expect(parseCOP("-2000000")).toBeNull();
    expect(parseCOP("0")).toBeNull();
    expect(parseCOP("20.00.000")).toBeNull();
    expect(parseCOP("2.000,000")).toBeNull();
  });

  it("reads ISO dates as calendar dates, without shifting the day", () => {
    expect(formatDate("2026-12-05")).toBe("5 de diciembre de 2026");
    expect(formatDate("2026-11-30T00:00:00.000Z")).toBe("30 de noviembre de 2026");
  });
});
