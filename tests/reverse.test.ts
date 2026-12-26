import { describe, expect, it } from "vitest";
import { calculateFee, calculateQuote, describeSort, sortQuotes, toCents } from "@/lib/calc";
import { buildReverseComparison, centsToConvert, inrLimits, parseInrTarget, quoteForTarget, smallestTotalCents } from "@/lib/reverse";
import { SNAPSHOT_2026_12_24 } from "@/lib/pricing/snapshots/2026-12-24";
import { PROVIDERS } from "@/lib/providers";
import type { FeeRule, RateOffer } from "@/lib/types";

const flat = (usd: number): FeeRule[] => [{ upToUsd: Infinity, flatFeeUsd: usd, percentFee: 0 }];
const offer = (extra: Partial<RateOffer> = {}): RateOffer => ({
  providerId: "ria",
  rateType: "standard",
  exchangeRate: 90,
  feeRules: flat(0),
  delivery: { minHours: 1, maxHours: 24, label: "Same day" },
  minSendUsd: 1,
  maxSendUsd: 50_000,
  ...extra,
});
const quote = (target: number, extra: Partial<RateOffer> = {}) => quoteForTarget(target, offer(extra), 91, PROVIDERS.ria);

describe("rounding up", () => {
  it("rounds up to the next cent, never to the nearest", () => {
    // 50,000 / 92.88 = 538.3290..., so $538.32 would fall short.
    expect(centsToConvert(50_000, 92.88)).toBe(53_833);
  });

  it("does not add a cent when the division is exact", () => {
    expect(centsToConvert(92_880, 92.88)).toBe(100_000);
    expect(centsToConvert(9_000, 90)).toBe(10_000);
  });

  it("adds the fee on top", () => {
    expect(quote(9_000, { feeRules: flat(1.99) })).toMatchObject({ sendAmountUsd: 101.99, feeUsd: 1.99, inrReceived: 9_000 });
  });
});

describe("fees that depend on the amount", () => {
  const rising: FeeRule[] = [
    { upToUsd: 500, flatFeeUsd: 2, percentFee: 0 },
    { upToUsd: Infinity, flatFeeUsd: 5, percentFee: 0 },
  ];
  const falling: FeeRule[] = [
    { upToUsd: 500, flatFeeUsd: 5, percentFee: 0 },
    { upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 },
  ];

  it("stays in the lower level when the total lands exactly on its limit", () => {
    expect(smallestTotalCents(49_800, rising)).toBe(50_000); // $498 + $2 = $500
  });

  it("steps up and uses the higher fee one cent past the limit", () => {
    expect(smallestTotalCents(49_801, rising)).toBe(50_301); // $498.01 + $5, not + $2
  });

  it("uses the smallest amount of the next level when that is what works", () => {
    // $498 + $5 = $503 is over the first level, so $500.01 with no fee is cheapest.
    expect(smallestTotalCents(49_800, falling)).toBe(50_001);
  });

  it("handles percentage fees", () => {
    const rules: FeeRule[] = [{ upToUsd: Infinity, flatFeeUsd: 1, percentFee: 1 }];
    const total = smallestTotalCents(100_000, rules)!;
    expect(total - toCents(calculateFee(rules, total / 100))).toBeGreaterThanOrEqual(100_000);
    expect(total - 1 - toCents(calculateFee(rules, (total - 1) / 100))).toBeLessThan(100_000);
  });
});

describe("promo limits", () => {
  const promo = { rateType: "promo" as const, minSendUsd: 100, maxSendUsd: 6_000 };

  it("applies a promo only when the dollars we worked out are inside its limits", () => {
    expect(quote(540_000, promo)).toMatchObject({ available: true, sendAmountUsd: 6_000 });
    expect(quote(540_001, promo).available).toBe(false);
    expect(quote(9_000, promo).available).toBe(true);
    expect(quote(8_999, promo).available).toBe(false);
  });

  it("drops Remitly's welcome rate over $6,000 but keeps its regular price", () => {
    const { standard, promos } = buildReverseComparison(600_000, SNAPSHOT_2026_12_24);
    expect(promos.find((p) => p.promo.providerId === "remitly")).toMatchObject({
      promo: { available: false },
      usdSavedVsStandard: 0,
    });
    expect(standard.find((q) => q.providerId === "remitly")?.available).toBe(true);
  });
});

describe("reverse search on the December 24, 2026 snapshot", () => {
  it("ranks by fewest dollars for ₹50,000", () => {
    const { standard, topPicks } = buildReverseComparison(50_000, SNAPSHOT_2026_12_24);
    // Each is 50,000 / rate rounded up, plus the fee. Example: Wise 538.45 + 6.86.
    expect(standard.map((q) => [q.providerName, q.sendAmountUsd, q.rank])).toEqual([
      ["Crobo", 538.33, 1],
      ["Remitly", 540.2, 2],
      ["Western Union", 540.86, 3],
      ["Ria", 541.13, 4],
      ["MoneyGram", 542.07, 5],
      ["Wise", 545.31, 6],
    ]);
    expect(topPicks.existing).toEqual({ providerNames: ["Crobo"], sendAmountUsd: 538.33 });
    expect(topPicks.newCustomer).toEqual({ providerNames: ["MoneyGram"], sendAmountUsd: 533.45 });
    expect(topPicks.fastest).toMatchObject({ providerNames: ["Wise"], usdMoreThanBest: 6.98 });
  });

  it("always delivers at least the target, and one cent less would not", () => {
    const { min, max } = inrLimits(SNAPSHOT_2026_12_24.midMarketRate);
    const targets = [min, 101.37, 999.99, 18_500, 50_000, 92_880, 123_456.78, 556_000, 2_500_000, max];
    for (const target of targets) {
      for (const real of SNAPSHOT_2026_12_24.offers) {
        const result = quoteForTarget(target, real, SNAPSHOT_2026_12_24.midMarketRate, PROVIDERS[real.providerId]);
        if (!result.available) continue;
        expect(result.inrReceived).toBeGreaterThanOrEqual(target);
        // Exact (unrounded) rupees for one cent less must fall short.
        const convertedCents = toCents(result.amountConvertedUsd) - 1;
        expect(convertedCents * real.exchangeRate).toBeLessThan(target * 100);
      }
    }
  });

  it("agrees with the normal comparison when you send the answer", () => {
    const { standard } = buildReverseComparison(75_000, SNAPSHOT_2026_12_24);
    for (const q of standard) {
      const real = SNAPSHOT_2026_12_24.offers.find((o) => o.providerId === q.providerId && o.rateType === "standard")!;
      const forward = calculateQuote(q.sendAmountUsd, real, SNAPSHOT_2026_12_24.midMarketRate, PROVIDERS[q.providerId]);
      expect(forward.inrReceived).toBe(q.inrReceived);
    }
  });

  it("keeps Xoom and ICICI out of the ranking", () => {
    const { standard, notChecked } = buildReverseComparison(50_000, SNAPSHOT_2026_12_24);
    expect(notChecked.map((e) => e.providerId)).toEqual(["xoom", "icici-money2india"]);
    expect(standard.some((q) => q.providerId === "xoom")).toBe(false);
  });

  it("explains fee sorting in dollars", () => {
    const { standard } = buildReverseComparison(50_000, SNAPSHOT_2026_12_24);
    expect(describeSort(sortQuotes(standard, "fee", "usd"), "fee", "usd")).toMatch(/ordered by total dollars.*costs the least/);
  });

  it("every ranked provider can handle the largest amount we accept", () => {
    const { max } = inrLimits(SNAPSHOT_2026_12_24.midMarketRate);
    expect(max).toBe(4_600_000);
    expect(buildReverseComparison(max, SNAPSHOT_2026_12_24).standard.every((q) => q.available)).toBe(true);
  });
});

describe("parseInrTarget", () => {
  const limits = { min: 100, max: 4_600_000 };
  it.each([
    ["50000", 50_000],
    ["1,00,000", 100_000],
    ["₹ 50,000.50", 50_000.5],
    ["Rs. 2500", 2_500],
  ])("accepts %s", (text, targetInr) => {
    expect(parseInrTarget(text, limits)).toEqual({ ok: true, targetInr });
  });

  it.each([
    ["", /Enter the amount they need/],
    [null, /Enter the amount they need/],
    ["rent", /Enter a number/],
    ["1e5", /Enter a number/],
    ["-500", /greater than zero/],
    ["0", /greater than zero/],
    ["99", /minimum is ₹100/],
    ["4600001", /up to ₹46,00,000/],
  ])("rejects %s with a plain message", (text, message) => {
    const result = parseInrTarget(text, limits);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(message);
  });
});
