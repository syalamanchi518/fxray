/**
 * Unit tests for the money math.
 *
 * How to read a test:
 *   describe("thing")   groups related tests
 *   it("does X", ...)   one test case
 *   expect(a).toBe(b)   fails the test if a is not exactly b
 *
 * Run them with:  npm test
 * Expected values were worked out by hand; the comments show the arithmetic.
 */
import { describe, expect, it } from "vitest";
import {
  MAX_SEND_USD,
  calculateFee,
  calculateMarkupPercent,
  calculateQuote,
  convertCentsToInr,
  parseAmount,
  rankQuotes,
  roundTo,
  sortQuotes,
  summarizeSavings,
  toCents,
} from "@/lib/calc";
import { PROVIDERS } from "@/lib/providers";
import type { FeeRule, QuoteResult, RateOffer } from "@/lib/types";

const MID = 88;

/** Build a test offer with sensible defaults; override only what a test cares about. */
function offer(overrides: Partial<RateOffer> = {}): RateOffer {
  return {
    providerId: "wise",
    rateType: "standard",
    exchangeRate: 88,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: { minHours: 1, maxHours: 24, label: "test" },
    minSendUsd: 1,
    maxSendUsd: 50_000,
    ...overrides,
  };
}

describe("parseAmount: what the user typed", () => {
  it("accepts plain, comma and dollar-sign formats", () => {
    expect(parseAmount("1000")).toEqual({ ok: true, amountUsd: 1000 });
    expect(parseAmount("1,000.50")).toEqual({ ok: true, amountUsd: 1000.5 });
    expect(parseAmount(" $2,500 ")).toEqual({ ok: true, amountUsd: 2500 });
    expect(parseAmount(750)).toEqual({ ok: true, amountUsd: 750 });
  });

  it("rounds extra decimal places to the nearest cent", () => {
    expect(parseAmount("1000.555")).toEqual({ ok: true, amountUsd: 1000.56 });
    expect(parseAmount("1000.554")).toEqual({ ok: true, amountUsd: 1000.55 });
  });

  it("rejects blank and missing input", () => {
    expect(parseAmount("").ok).toBe(false);
    expect(parseAmount("   ").ok).toBe(false);
    expect(parseAmount(null).ok).toBe(false);
    expect(parseAmount(undefined).ok).toBe(false);
  });

  it("rejects zero and negative amounts", () => {
    expect(parseAmount("0").ok).toBe(false);
    expect(parseAmount(0).ok).toBe(false);
    expect(parseAmount("-50").ok).toBe(false);
    expect(parseAmount(-50).ok).toBe(false);
  });

  it("rejects amounts that round to less than the $1 minimum", () => {
    expect(parseAmount("0.001").ok).toBe(false);
    expect(parseAmount("0.99").ok).toBe(false);
    expect(parseAmount("1")).toEqual({ ok: true, amountUsd: 1 });
  });

  it("rejects text, scientific notation and hex", () => {
    expect(parseAmount("abc").ok).toBe(false);
    expect(parseAmount("12abc").ok).toBe(false);
    expect(parseAmount("1e5").ok).toBe(false);
    expect(parseAmount("0x10").ok).toBe(false);
    expect(parseAmount("1.2.3").ok).toBe(false);
  });

  it("rejects huge and non-finite amounts", () => {
    expect(parseAmount(String(MAX_SEND_USD))).toEqual({ ok: true, amountUsd: MAX_SEND_USD });
    expect(parseAmount("50000.01").ok).toBe(false);
    expect(parseAmount("999999999999999999999999").ok).toBe(false);
    expect(parseAmount(Infinity).ok).toBe(false);
    expect(parseAmount(Number.NaN).ok).toBe(false);
  });
});

describe("rounding helpers", () => {
  it("handles values that floating point stores imprecisely", () => {
    // 1.005 * 100 is stored as 100.49999999999999; a naive Math.round gives 100.
    expect(toCents(1.005)).toBe(101);
    expect(toCents(10.005)).toBe(1001);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it("rounds halves away from zero and never returns -0", () => {
    expect(roundTo(2.5, 0)).toBe(3);
    expect(roundTo(-2.5, 0)).toBe(-3);
    expect(roundTo(-0.001, 2)).toBe(0);
    expect(Object.is(roundTo(-0.001, 2), 0)).toBe(true);
  });

  it("converts cents to rupees and rounds to the paisa", () => {
    // 1 cent at 87.4 INR/USD = 87.4 paise -> 87 paise.
    expect(convertCentsToInr(1, 87.4)).toBe(0.87);
    // 5 cents at 87.1 = 435.5 paise -> rounds up to 436 paise.
    expect(convertCentsToInr(5, 87.1)).toBe(4.36);
    // $996.01 at 87.4 = 87,051.274 INR -> 87,051.27
    expect(convertCentsToInr(99_601, 87.4)).toBe(87_051.27);
  });
});

describe("calculateFee", () => {
  const tiered: FeeRule[] = [
    { upToUsd: 1000, flatFeeUsd: 3.99, percentFee: 0 },
    { upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 },
  ];

  it("uses the first rule whose limit covers the amount (limits are inclusive)", () => {
    expect(calculateFee(tiered, 999.99)).toBe(3.99);
    expect(calculateFee(tiered, 1000)).toBe(3.99);
    expect(calculateFee(tiered, 1000.01)).toBe(0);
  });

  it("works even if the rules are listed out of order", () => {
    expect(calculateFee([...tiered].reverse(), 500)).toBe(3.99);
  });

  it("combines flat and percentage fees", () => {
    // 1.50 + 0.55% of 1000 (5.50) = 7.00
    expect(calculateFee([{ upToUsd: Infinity, flatFeeUsd: 1.5, percentFee: 0.55 }], 1000)).toBe(7);
  });

  it("returns 0 when there are no rules", () => {
    expect(calculateFee([], 1000)).toBe(0);
  });
});

describe("calculateMarkupPercent", () => {
  it("is zero at the mid-market rate", () => {
    expect(calculateMarkupPercent(88, 88)).toBe(0);
  });

  it("is positive when the provider gives fewer rupees per dollar", () => {
    // (88 - 87.4) / 88 * 100 = 0.6818...%
    expect(calculateMarkupPercent(87.4, 88)).toBeCloseTo(0.6818, 4);
  });

  it("is negative when the provider beats mid-market (e.g. a promo)", () => {
    expect(calculateMarkupPercent(88.4, 88)).toBeCloseTo(-0.4545, 4);
  });

  it("refuses a zero mid-market rate instead of dividing by zero", () => {
    expect(() => calculateMarkupPercent(88, 0)).toThrow();
  });
});

describe("calculateQuote", () => {
  it("computes fee, converted amount, INR and total cost (fee included in amount)", () => {
    const quote = calculateQuote(
      1000,
      offer({ exchangeRate: 87.4, feeRules: [{ upToUsd: Infinity, flatFeeUsd: 3.99, percentFee: 0 }] }),
      MID,
      PROVIDERS.remitly,
    );
    expect(quote.available).toBe(true);
    expect(quote.feeUsd).toBe(3.99);
    expect(quote.amountConvertedUsd).toBe(996.01);
    expect(quote.inrReceived).toBe(87_051.27);
    // Total cost = 1000 - 87,051.27 / 88 = 1000 - 989.219 = 10.78
    expect(quote.totalCostUsd).toBe(10.78);
    expect(quote.totalCostPercent).toBeCloseTo(1.078, 3);
  });

  it("treats a zero-markup, zero-fee offer as costing nothing", () => {
    const quote = calculateQuote(1000, offer(), MID, PROVIDERS.wise);
    expect(quote.inrReceived).toBe(88_000);
    expect(quote.totalCostUsd).toBe(0);
  });

  it("marks zero and negative amounts as unavailable instead of producing nonsense", () => {
    expect(calculateQuote(0, offer(), MID, PROVIDERS.wise).available).toBe(false);
    expect(calculateQuote(-100, offer(), MID, PROVIDERS.wise).available).toBe(false);
  });

  it("marks amounts outside the provider's limits as unavailable", () => {
    const limited = offer({ minSendUsd: 10, maxSendUsd: 5000 });
    expect(calculateQuote(5, limited, MID, PROVIDERS.xoom).unavailableReason).toMatch(/Minimum/);
    expect(calculateQuote(5000.01, limited, MID, PROVIDERS.xoom).unavailableReason).toMatch(/Maximum/);
    expect(calculateQuote(5000, limited, MID, PROVIDERS.xoom).available).toBe(true);
  });

  it("marks an offer unavailable when the fee would eat the whole amount", () => {
    const quote = calculateQuote(
      1,
      offer({ feeRules: [{ upToUsd: Infinity, flatFeeUsd: 4.99, percentFee: 0 }] }),
      MID,
      PROVIDERS["western-union"],
    );
    expect(quote.available).toBe(false);
    expect(quote.inrReceived).toBe(0);
  });

  it("stays exact at the maximum amount", () => {
    // Fee = 1.50 + 0.55% of 50,000 (275.00) = 276.50; converted 49,723.50 x 88 = 4,375,668.00
    const quote = calculateQuote(
      50_000,
      offer({ feeRules: [{ upToUsd: Infinity, flatFeeUsd: 1.5, percentFee: 0.55 }] }),
      MID,
      PROVIDERS.wise,
    );
    expect(quote.feeUsd).toBe(276.5);
    expect(quote.inrReceived).toBe(4_375_668);
    expect(quote.totalCostUsd).toBe(276.5);
  });

  it("reports a negative total cost when a promo beats mid-market", () => {
    // 1000 x 88.4 = 88,400 INR, worth 1004.55 USD at mid -> cost -4.55
    const quote = calculateQuote(1000, offer({ rateType: "promo", exchangeRate: 88.4 }), MID, PROVIDERS.ria);
    expect(quote.totalCostUsd).toBe(-4.55);
  });
});

/** Shortcut for building QuoteResults directly when testing sorting and ranking. */
function result(
  name: string,
  inrReceived: number,
  feeUsd: number,
  maxHours: number,
  available = true,
): QuoteResult {
  return {
    providerId: "wise",
    providerName: name,
    providerCategory: "money-transfer-service",
    officialUrl: "https://example.com",
    rateType: "standard",
    sendAmountUsd: 1000,
    feeUsd,
    amountConvertedUsd: 1000 - feeUsd,
    exchangeRate: 88,
    midMarketRate: MID,
    markupPercent: 0,
    inrReceived,
    totalCostUsd: 0,
    totalCostPercent: 0,
    delivery: { minHours: 0, maxHours, label: "" },
    available,
  };
}

describe("sortQuotes", () => {
  const quotes = [
    result("Slow", 87_000, 0, 72),
    result("Rich", 87_500, 5, 24),
    result("Fast", 86_900, 3, 1),
    result("Closed", 0, 0, 0, false),
  ];

  it("sorts by INR received (most first) with unavailable offers last", () => {
    expect(sortQuotes(quotes, "inr").map((q) => q.providerName)).toEqual(["Rich", "Slow", "Fast", "Closed"]);
  });

  it("sorts by lowest fee", () => {
    expect(sortQuotes(quotes, "fee").map((q) => q.providerName)).toEqual(["Slow", "Fast", "Rich", "Closed"]);
  });

  it("sorts by fastest delivery", () => {
    expect(sortQuotes(quotes, "speed").map((q) => q.providerName)).toEqual(["Fast", "Rich", "Slow", "Closed"]);
  });

  it("does not change the original array", () => {
    const before = quotes.map((q) => q.providerName);
    sortQuotes(quotes, "speed");
    expect(quotes.map((q) => q.providerName)).toEqual(before);
  });

  it("breaks exact INR ties by lower fee, then by name", () => {
    const tied = [result("Beta", 87_000, 2, 24), result("Alpha", 87_000, 2, 24), result("Cheap", 87_000, 1, 24)];
    expect(sortQuotes(tied, "inr").map((q) => q.providerName)).toEqual(["Cheap", "Alpha", "Beta"]);
  });
});

describe("rankQuotes", () => {
  it("gives tied providers the same rank and skips the next rank (1, 1, 3)", () => {
    const ranked = rankQuotes([
      result("A", 87_000, 0, 24),
      result("B", 87_000, 0, 24),
      result("C", 86_000, 0, 24),
    ]);
    expect(ranked.map((q) => [q.providerName, q.rank, q.isTied])).toEqual([
      ["A", 1, true],
      ["B", 1, true],
      ["C", 3, false],
    ]);
  });

  it("treats amounts equal to the paisa as ties despite floating-point noise", () => {
    const ranked = rankQuotes([result("A", 0.1 + 0.2, 0, 24), result("B", 0.3, 0, 24)]);
    expect(ranked.every((q) => q.rank === 1 && q.isTied)).toBe(true);
  });

  it("measures how far each provider is behind the best", () => {
    const ranked = rankQuotes([result("A", 87_384, 0, 24), result("B", 87_051.27, 0, 24)]);
    expect(ranked[1].inrBehindBest).toBe(332.73);
    expect(ranked[0].inrBehindBest).toBe(0);
  });

  it("gives unavailable offers rank 0 and lists them last", () => {
    const ranked = rankQuotes([result("Closed", 0, 0, 0, false), result("Open", 1000, 0, 24)]);
    expect(ranked.map((q) => [q.providerName, q.rank])).toEqual([
      ["Open", 1],
      ["Closed", 0],
    ]);
  });
});

describe("summarizeSavings", () => {
  it("reports the estimated spread between best and worst available offers", () => {
    const summary = summarizeSavings(
      [result("Best", 87_384, 0, 24), result("Worst", 86_764.87, 0, 24), result("Closed", 0, 0, 0, false)],
      MID,
    );
    expect(summary.bestProviderName).toBe("Best");
    expect(summary.worstProviderName).toBe("Worst");
    expect(summary.spreadInr).toBe(619.13);
    // 619.13 / 88 = 7.0356 -> 7.04
    expect(summary.spreadUsd).toBe(7.04);
    expect(summary.availableCount).toBe(2);
  });

  it("handles the case where nothing is available", () => {
    const summary = summarizeSavings([result("Closed", 0, 0, 0, false)], MID);
    expect(summary).toEqual({
      bestProviderName: null,
      worstProviderName: null,
      spreadInr: 0,
      spreadUsd: 0,
      availableCount: 0,
    });
  });
});
