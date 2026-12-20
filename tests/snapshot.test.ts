/**
 * Tests for the hand-checked December 18, 2026 snapshot and the market-rate helpers.
 * Expected values are worked out by hand in the comments, so a wrong edit to the
 * snapshot file (a typo in a rate, say) makes a test fail.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildComparison } from "@/lib/compare";
import { getPricingSource } from "@/lib/pricing";
import { SNAPSHOT_2026_12_18 } from "@/lib/pricing/snapshots/2026-12-18";
import { marketMovePercent, parseMarketRate } from "@/lib/marketRate";
import { daysSince } from "@/lib/format";

describe("December 18, 2026 snapshot at $1,000", () => {
  const comparison = buildComparison(1000, SNAPSHOT_2026_12_18);

  it("is labeled as a hand-checked snapshot, not demo or live", () => {
    expect(comparison.source).toBe("verified-snapshot");
    expect(comparison.asOf).toBe("2026-12-18");
    expect(comparison.checkedAmountUsd).toBe(1000);
  });

  it("ranks the three providers with real prices by INR received", () => {
    // Remitly: fee 0.00, 1000.00 x 91.99 = 91,990.00
    // Ria:     fee 0.99,  999.01 x 92.02 = 91,928.90
    // Wise:    fee 6.86,  993.14 x 92.30 = 91,666.82
    // Wise has the best rate but the highest fee, so it comes last at this amount.
    expect(comparison.standard.map((q) => [q.providerName, q.inrReceived, q.rank])).toEqual([
      ["Remitly", 91_990, 1],
      ["Ria", 91_928.9, 2],
      ["Wise", 91_666.82, 3],
    ]);
  });

  it("measures markups against the independent ECB reference rate", () => {
    // Ria: (92.31 - 92.02) / 92.31 = 0.31%
    const ria = comparison.standard.find((q) => q.providerId === "ria")!;
    expect(ria.markupPercent).toBeCloseTo(0.31, 2);
    // Wise's rate is 0.01 below the ECB rate, so its markup is small but not zero.
    const wise = comparison.standard.find((q) => q.providerId === "wise")!;
    expect(wise.markupPercent).toBeGreaterThan(0);
  });

  it("lists providers with missing prices as not ranked, with a reason", () => {
    expect(comparison.notChecked.map((e) => e.providerName)).toEqual([
      "Western Union",
      "Xoom",
      "ICICI Money2India",
    ]);
    for (const entry of comparison.notChecked) {
      expect(entry.reason.length).toBeGreaterThan(20);
      expect(entry.officialUrl).toMatch(/^https:\/\//);
    }
    const ranked = new Set(comparison.standard.map((q) => q.providerId));
    for (const entry of comparison.notChecked) expect(ranked.has(entry.providerId)).toBe(false);
  });

  it("keeps promos separate and shows the extra rupees each gives", () => {
    // Ria promo 1000 x 93.0156 = 93,015.60, minus standard 91,928.90 = 1,086.70
    // Remitly promo 1000 x 92.69 = 92,690.00, minus 91,990.00 = 700.00
    // Wise promo fee 2.91: 997.09 x 92.30 = 92,031.41, minus 91,666.82 = 364.59
    const extras = Object.fromEntries(comparison.promos.map((p) => [p.promo.providerId, p.extraInrVsStandard]));
    expect(extras).toEqual({ wise: 364.59, remitly: 700, ria: 1086.7 });
    expect(comparison.standard.every((q) => q.rateType === "standard")).toBe(true);
  });

  it("leaves the market rate empty: only the API route fetches it", () => {
    expect(comparison.marketReference).toBeNull();
  });

  it("marks Remitly's welcome rate unavailable above its $6,000 limit", () => {
    const big = buildComparison(7000, SNAPSHOT_2026_12_18);
    const remitlyPromo = big.promos.find((p) => p.promo.providerId === "remitly")!;
    expect(remitlyPromo.promo.available).toBe(false);
  });
});

describe("choosing the pricing source", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the hand-checked snapshot by default", () => {
    vi.stubEnv("PRICING_SOURCE", "");
    expect(getPricingSource().kind).toBe("verified-snapshot");
  });

  it("switches to demo data when PRICING_SOURCE=demo", () => {
    vi.stubEnv("PRICING_SOURCE", "demo");
    expect(getPricingSource().kind).toBe("demo");
  });
});

describe("market rate helpers", () => {
  it("reads a valid Frankfurter reply", () => {
    expect(parseMarketRate({ amount: 1, base: "USD", date: "2026-12-18", rates: { INR: 92.31 } })).toMatchObject({
      rate: 92.31,
      date: "2026-12-18",
    });
  });

  it("rejects replies with a missing, zero or non-numeric rate, or a bad date", () => {
    expect(parseMarketRate(null)).toBeNull();
    expect(parseMarketRate({ date: "2026-12-18", rates: {} })).toBeNull();
    expect(parseMarketRate({ date: "2026-12-18", rates: { INR: 0 } })).toBeNull();
    expect(parseMarketRate({ date: "2026-12-18", rates: { INR: "92.31" } })).toBeNull();
    expect(parseMarketRate({ date: "yesterday", rates: { INR: 92.31 } })).toBeNull();
  });

  it("measures how far the market moved since the snapshot", () => {
    // (93.23 - 92.31) / 92.31 = 0.9967% -> 1.00
    expect(marketMovePercent(92.31, 93.23)).toBe(1);
    expect(marketMovePercent(92.31, 92.31)).toBe(0);
    expect(marketMovePercent(92.31, 91.39)).toBe(-1);
  });
});

describe("daysSince", () => {
  it("counts whole days since a snapshot date, in UTC", () => {
    expect(daysSince("2026-12-18", new Date("2026-12-18T23:00:00Z"))).toBe(0);
    expect(daysSince("2026-12-18", new Date("2026-12-20T01:00:00Z"))).toBe(2);
    expect(daysSince("2026-12-18", new Date("2027-01-01T12:00:00Z"))).toBe(14);
  });

  it("never returns a negative age", () => {
    expect(daysSince("2026-12-18", new Date("2026-12-01T00:00:00Z"))).toBe(0);
  });
});
