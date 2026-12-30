/**
 * Tests for the hand-checked December 18, 2026 snapshot and the market-rate helpers.
 * Expected values are worked out by hand in the comments, so a wrong edit to the
 * snapshot file (a typo in a rate, say) makes a test fail.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildComparison } from "@/lib/compare";
import { getPricingSource } from "@/lib/pricing";
import { SNAPSHOT_2026_12_18 } from "@/lib/pricing/snapshots/2026-12-18";
import { isReferenceNewer, marketMovePercent, parseMarketRate } from "@/lib/marketRate";
import { daysSince, formatDate } from "@/lib/format";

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

  it("counts full days since the moment when there is a time", () => {
    const evening = "2026-12-30T01:26:00Z"; // 8:26 pm Eastern on December 29
    expect(daysSince(evening, new Date("2027-01-02T01:25:00Z"))).toBe(2);
    expect(daysSince(evening, new Date("2027-01-02T01:26:00Z"))).toBe(3);
  });

  it("shows the Eastern date for a time, and a plain date as written", () => {
    expect(formatDate("2026-12-30T01:26:00Z")).toBe("December 29, 2026");
    expect(formatDate("2026-12-18")).toBe("December 18, 2026");
  });

  it("never returns a negative age", () => {
    expect(daysSince("2026-12-18", new Date("2026-12-01T00:00:00Z"))).toBe(0);
  });
});

import { SNAPSHOT_2026_12_20 } from "@/lib/pricing/snapshots/2026-12-20";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";

describe("December 20, 2026 snapshot at $1,000", () => {
  const comparison = buildComparison(1000, SNAPSHOT_2026_12_20);

  it("records the time of day", () => {
    expect(comparison.asOf).toBe("2026-12-20T23:27:00Z");
    expect(comparison.checkedTimeLabel).toMatch(/6:27.*6:33 pm Eastern/);
  });

  it("ranks the four providers with full public prices by INR received", () => {
    // Remitly:       fee 0.00, 1000.00 x 92.03                    = 92,030.00
    // Ria:           fee 0.99,  999.01 x 92.04                    = 91,948.88
    // Western Union: fee 0.00, 1000.00 x 91.8867                  = 91,886.70
    // Wise:          fee 6.86,  993.14 x 92.224                   = 91,591.34
    expect(comparison.standard.map((q) => [q.providerName, q.inrReceived, q.rank])).toEqual([
      ["Remitly", 92_030, 1],
      ["Ria", 91_948.88, 2],
      ["Western Union", 91_886.7, 3],
      ["Wise", 91_591.34, 4],
    ]);
  });

  it("measures markups against Xe's mid-market rate, 92.3479", () => {
    // Ria: (92.3479 - 92.04) / 92.3479 = 0.3334%
    const ria = comparison.standard.find((q) => q.providerId === "ria")!;
    expect(ria.markupPercent).toBeCloseTo(0.3334, 3);
  });

  it("shows Xoom's promo-only rate with no standard to compare against", () => {
    const xoom = comparison.promos.find((p) => p.promo.providerId === "xoom")!;
    expect(xoom.standard).toBeNull();
    expect(xoom.promo.inrReceived).toBe(92_111.6);
    expect(comparison.standard.some((q) => q.providerId === "xoom")).toBe(false);
  });

  it("compares the other promos with the same provider's standard offer", () => {
    // WU 92,928.40 - 91,886.70 = 1,041.70; Ria 93,076.80 - 91,948.88 = 1,127.92
    const extras = Object.fromEntries(comparison.promos.map((p) => [p.promo.providerId, p.extraInrVsStandard]));
    expect(extras).toMatchObject({ "western-union": 1041.7, wise: 364.29, remitly: 690, ria: 1127.92 });
  });

  it("lists only Xoom and ICICI as not ranked, with reasons about the provider, not about us", () => {
    expect(comparison.notChecked.map((e) => e.providerName)).toEqual(["Xoom", "ICICI Money2India"]);
    for (const entry of comparison.notChecked) {
      expect(entry.reason).not.toMatch(/did not load|could not/i);
    }
  });
});

describe("isReferenceNewer", () => {
  it("only allows a 'market moved since' comparison when the reference is not older than the prices", () => {
    expect(isReferenceNewer("2026-12-18", "2026-12-20T23:27:00Z")).toBe(false); // Friday ECB vs Sunday prices
    expect(isReferenceNewer("2026-12-20", "2026-12-20T23:27:00Z")).toBe(true);
    expect(isReferenceNewer("2026-12-22", "2026-12-20T23:27:00Z")).toBe(true);
    expect(isReferenceNewer("2026-12-18", "2026-12-18")).toBe(true);
  });
});

import { SNAPSHOT_2026_12_21 } from "@/lib/pricing/snapshots/2026-12-21";

describe("December 21, 2026 snapshot at $1,000", () => {
  const comparison = buildComparison(1000, SNAPSHOT_2026_12_21);

  it("ranks five providers, including MoneyGram, by what existing customers get", () => {
    // Remitly 1000 x 92.09; Ria 999.01 x 92.102; WU 1000 x 91.9095;
    // MoneyGram 998.01 x 92.00; Wise 993.14 x 92.3639
    expect(comparison.standard.map((q) => [q.providerName, q.inrReceived, q.rank])).toEqual([
      ["Remitly", 92_090, 1],
      ["Ria", 92_010.82, 2],
      ["Western Union", 91_909.5, 3],
      ["MoneyGram", 91_816.92, 4],
      ["Wise", 91_730.28, 5],
    ]);
  });

  it("gives the new-customer amounts the providers' own pages showed", () => {
    const promo = Object.fromEntries(comparison.promos.map((p) => [p.promo.providerId, p.promo.inrReceived]));
    expect(promo.moneygram).toBe(93_224);
    expect(promo.remitly).toBe(92_790);
    expect(promo.wise).toBe(92_095.12);
    // Ria's page showed 93,127.85: its rate has more decimals than it displays.
    expect(Math.abs(promo.ria - 93_127.85)).toBeLessThan(0.1);
  });

  it("flags only Western Union's discount as having unclear eligibility", () => {
    const unclear = comparison.promos.filter((p) => p.promo.eligibilityUnclear).map((p) => p.promo.providerId);
    expect(unclear).toEqual(["western-union"]);
  });

  it("tells users MoneyGram's payment method is not stated", () => {
    expect(comparison.notes.join(" ")).toMatch(/MoneyGram.*payment method/);
  });
});

import { describeSort, sortQuotes } from "@/lib/calc";
import type { SortKey } from "@/lib/types";
import { SNAPSHOT_2026_12_22 } from "@/lib/pricing/snapshots/2026-12-22";

describe("December 22, 2026 snapshot at $1,000", () => {
  const comparison = buildComparison(1000, SNAPSHOT_2026_12_22);

  it("ranks six providers, including Crobo, by what existing customers get", () => {
    // Crobo 1000 x 92.75; Remitly 1000 x 92.41; Ria 999.01 x 92.42;
    // WU 1000 x 92.2704; MoneyGram 998.01 x 92.44; Wise 993.14 x 92.7914
    expect(comparison.standard.map((q) => [q.providerName, q.inrReceived, q.rank])).toEqual([
      ["Crobo", 92_750, 1],
      ["Remitly", 92_410, 2],
      ["Ria", 92_328.5, 3],
      ["Western Union", 92_270.4, 4],
      ["MoneyGram", 92_256.04, 5],
      ["Wise", 92_154.85, 6],
    ]);
  });

  it("gives the new-customer amounts the providers' own pages showed", () => {
    const promo = Object.fromEntries(comparison.promos.map((p) => [p.promo.providerId, p.promo.inrReceived]));
    expect(promo.moneygram).toBe(93_578.5);
    expect(promo.crobo).toBe(93_250);
    expect(promo.remitly).toBe(93_100);
    expect(promo.wise).toBe(92_521.38);
    // Pages round: Ria showed 93,484.88, Western Union 93,317, Xoom 92,586.
    expect(Math.abs(promo.ria - 93_484.88)).toBeLessThan(0.1);
    expect(Math.abs(promo["western-union"] - 93_317)).toBeLessThan(1);
    expect(Math.abs(promo.xoom - 92_586)).toBeLessThan(1);
  });

  it("names a top pick for each rule", () => {
    expect(comparison.topPicks).toEqual({
      existing: { providerNames: ["Crobo"], inrReceived: 92_750 },
      newCustomer: { providerNames: ["MoneyGram"], inrReceived: 93_578.5 },
      fastest: {
        providerNames: ["Wise"],
        inrReceived: 92_154.85,
        deliveryLabel: "Same day, often in seconds",
        inrBehindBest: 595.15,
      },
    });
  });

  it("tells users what Crobo's page leaves out", () => {
    expect(comparison.notes.join(" ")).toMatch(/Crobo.*previously.*how fast/);
  });
});

describe("top picks rules", () => {
  const base = SNAPSHOT_2026_12_22;
  const only = (keep: (o: (typeof base.offers)[number]) => boolean) =>
    buildComparison(1000, { ...base, offers: base.offers.filter(keep) }).topPicks;

  it("never picks a provider with no stated time as fastest", () => {
    expect(only((o) => o.providerId === "crobo").fastest).toBeNull();
  });

  it("never picks a discount whose page does not say who qualifies", () => {
    const offers = base.offers
      .filter((o) => o.providerId === "western-union")
      .map((o) => ({ ...o, eligibilityUnclear: o.rateType === "promo" }));
    expect(buildComparison(1000, { ...base, offers }).topPicks.newCustomer).toBeNull();
  });

  it("names every provider in a tie for the most money", () => {
    const offers = base.offers
      .filter((o) => o.rateType === "standard" && (o.providerId === "crobo" || o.providerId === "remitly"))
      .map((o) => ({ ...o, exchangeRate: 92.5 }));
    // Equal money and fee, so the one with a stated delivery time is listed first.
    expect(buildComparison(1000, { ...base, offers }).topPicks.existing?.providerNames).toEqual(["Remitly", "Crobo"]);
  });

  it("skips offers that do not cover the amount", () => {
    const picks = buildComparison(7000, {
      ...base,
      offers: base.offers.filter((o) => o.providerId === "remitly"),
    }).topPicks;
    expect(picks.newCustomer).toBeNull();
    expect(picks.existing?.providerNames).toEqual(["Remitly"]);
  });
});

describe("sort order and its explanation", () => {
  const { standard } = buildComparison(1000, SNAPSHOT_2026_12_22);
  const names = (key: SortKey) => sortQuotes(standard, key).map((q) => q.providerName);

  it("moves Western Union ahead of Ria when sorting by fee", () => {
    expect(names("inr")).toEqual(["Crobo", "Remitly", "Ria", "Western Union", "MoneyGram", "Wise"]);
    expect(names("fee")).toEqual(["Crobo", "Remitly", "Western Union", "Ria", "MoneyGram", "Wise"]);
  });

  it("sorts by stated delivery time, with open-ended and unconfirmed times last", () => {
    expect(names("speed")).toEqual(["Wise", "Western Union", "Ria", "Remitly", "MoneyGram", "Crobo"]);
  });

  it("names the providers that tie on fee, and says nothing for the default order", () => {
    expect(describeSort(sortQuotes(standard, "fee"), "fee")).toMatch(
      /^Crobo, Remitly and Western Union tie for the lowest fee \(\$0\.00\)/,
    );
    expect(describeSort(sortQuotes(standard, "speed"), "speed")).toMatch(/^Fastest first/);
    expect(describeSort(standard, "inr")).toBeNull();
    const noTie = standard.filter((q) => q.providerId === "wise" || q.providerId === "ria");
    expect(describeSort(sortQuotes(noTie, "fee"), "fee")).toMatch(/^Lowest fee first/);
  });
});

import { formatRate } from "@/lib/format";
import { SNAPSHOT_2026_12_24 } from "@/lib/pricing/snapshots/2026-12-24";

describe("December 24, 2026 snapshot at $1,000", () => {
  const comparison = buildComparison(1000, SNAPSHOT_2026_12_24);

  it("ranks six providers by what existing customers get", () => {
    // Crobo 1000 x 92.88; Remitly 1000 x 92.56; Ria 999.01 x 92.57;
    // WU 1000 x 92.4458; MoneyGram 998.01 x 92.58; Wise 993.14 x 92.8602
    expect(comparison.standard.map((q) => [q.providerName, q.inrReceived])).toEqual([
      ["Crobo", 92_880],
      ["Remitly", 92_560],
      ["Ria", 92_478.36],
      ["Western Union", 92_445.8],
      ["MoneyGram", 92_395.77],
      ["Wise", 92_223.18],
    ]);
  });

  it("gives the new-customer amounts the providers' own pages showed", () => {
    const promo = Object.fromEntries(comparison.promos.map((p) => [p.promo.providerId, p.promo.inrReceived]));
    expect(promo.moneygram).toBe(93_730.8);
    expect(promo.ria).toBe(93_637.9);
    expect(promo.crobo).toBe(93_380);
    expect(promo.remitly).toBe(93_250);
    expect(promo.wise).toBe(92_589.98);
    // These two pages round to whole rupees.
    expect(Math.abs(promo["western-union"] - 93_494)).toBeLessThan(1);
    expect(Math.abs(promo.xoom - 92_731)).toBeLessThan(1);
  });

  it("names Crobo, MoneyGram and Wise as top picks", () => {
    const { existing, newCustomer, fastest } = comparison.topPicks;
    expect(existing?.providerNames).toEqual(["Crobo"]);
    expect(newCustomer?.providerNames).toEqual(["MoneyGram"]);
    expect(fastest?.providerNames).toEqual(["Wise"]);
  });
});

describe("rate display", () => {
  it("rounds rates to 2 decimals on screen without changing the total", () => {
    const wu = buildComparison(1000, SNAPSHOT_2026_12_24).standard.find((q) => q.providerId === "western-union")!;
    expect(formatRate(wu.exchangeRate)).toBe("92.45");
    expect(wu.inrReceived).toBe(92_445.8); // the rounded rate would give 92,450
  });
});

describe("Crobo delivery time, confirmed by Crobo support on December 26, 2026", () => {
  const comparison = buildComparison(1000, SNAPSHOT_2026_12_24);
  const crobo = comparison.standard.find((q) => q.providerId === "crobo")!;

  it("shows the Crobo Max time, its source, and that Crobo Instant's rate is unchecked", () => {
    expect(crobo.delivery.label).toBe("3-5 business days (Crobo Max)");
    expect(crobo.delivery.note).toMatch(/Confirmed by Crobo support, Dec 26, 2026.*Crobo Instant.*haven't checked its rate/);
    const promo = comparison.promos.find((p) => p.promo.providerId === "crobo")!.promo;
    expect(promo.delivery).toEqual(crobo.delivery);
  });

  it("sorts Crobo by 3-5 business days, so it is never presented as fast", () => {
    const bySpeed = sortQuotes(comparison.standard, "speed");
    expect(bySpeed.map((q) => q.providerName)).toEqual([
      "Wise", "Western Union", "Ria", "Crobo", "Remitly", "MoneyGram",
    ]);
    expect(comparison.topPicks.fastest?.providerNames).toEqual(["Wise"]);
    // Every provider now has a stated time, so the message about missing times is gone.
    expect(describeSort(bySpeed, "speed")).not.toMatch(/without a confirmed time/);
  });
});
