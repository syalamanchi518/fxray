/** The December 28, 2026 snapshot, the first one checked at three amounts. */
import { describe, expect, it } from "vitest";
import { buildComparison, snapshotForAmount } from "@/lib/compare";
import { formatAmountList, formatShortUsd } from "@/lib/format";
import { SNAPSHOT_2026_12_24 } from "@/lib/pricing/snapshots/2026-12-24";
import { SNAPSHOT_2026_12_28 as SNAPSHOT } from "@/lib/pricing/snapshots/2026-12-28";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import { buildResultsView } from "@/lib/resultsView";
import { buildReverseComparison } from "@/lib/reverse";
import { buildTrends } from "@/lib/trends";

const ranking = (amount: number) =>
  buildComparison(amount, SNAPSHOT).standard.map((q) => [q.providerName, q.inrReceived, q.rank]);
const promos = (amount: number) =>
  Object.fromEntries(buildComparison(amount, SNAPSHOT).promos.map((p) => [p.promo.providerId, p.promo.inrReceived]));

describe("choosing the closest checked amount", () => {
  it.each([
    [1, 200], [200, 200], [599.99, 200],
    [600, 200], // exactly halfway: the smaller one
    [600.01, 1000], [1000, 1000], [3000, 1000],
    [3000.01, 5000], [5000, 5000], [50_000, 5000],
  ])("$%s uses the $%s prices", (typed, used) => {
    const result = buildComparison(typed, SNAPSHOT);
    expect(result.checkedAmountUsd).toBe(used);
    expect(result.allCheckedAmountsUsd).toEqual([200, 1000, 5000]);
  });

  it("changes the rates and fees, not just the label", () => {
    const wiseFee = (amount: number) => buildComparison(amount, SNAPSHOT).standard.find((q) => q.providerId === "wise")!.feeUsd;
    expect([wiseFee(250), wiseFee(900), wiseFee(4000)]).toEqual([2.16, 6.85, 27.99]);
  });

  it("leaves snapshots checked at one amount alone", () => {
    expect(snapshotForAmount(SNAPSHOT_2026_12_24, 200)).toBe(SNAPSHOT_2026_12_24);
    expect(buildComparison(200, SNAPSHOT_2026_12_24).allCheckedAmountsUsd).toEqual([1000]);
  });

  it("uses one check for every provider in the reverse search", () => {
    expect(buildReverseComparison(18_500, SNAPSHOT).checkedAmountUsd).toBe(200); // about $198
    expect(buildReverseComparison(50_000, SNAPSHOT).checkedAmountUsd).toBe(200); // about $535
    expect(buildReverseComparison(100_000, SNAPSHOT).checkedAmountUsd).toBe(1000);
    expect(buildReverseComparison(400_000, SNAPSHOT).checkedAmountUsd).toBe(5000);
  });
});

describe("December 28, 2026 snapshot", () => {
  it("is the snapshot the site shows, and $1,000 is its main check", () => {
    expect(LATEST_SNAPSHOT).toBe(SNAPSHOT);
    expect(SNAPSHOT.offers).toBe(SNAPSHOT.amountChecks!.find((c) => c.amountUsd === SNAPSHOT.checkedAmountUsd)!.offers);
  });

  // Every fee comes out of the total paid, whether the provider adds it on top or deducts it.
  it("ranks at $200", () => {
    // Crobo 200 x 93.5; Wise 197.84 x 93.453; Ria 198.01 x 93.08; WU 198.01 x 93.0255;
    // MoneyGram 198.01 x 92.99; Remitly 196.01 x 93.12
    expect(ranking(200)).toEqual([
      ["Crobo", 18_700, 1], ["Wise", 18_488.74, 2], ["Ria", 18_430.77, 3],
      ["Western Union", 18_419.98, 4], ["MoneyGram", 18_412.95, 5], ["Remitly", 18_252.45, 6],
      ["ICICI Money2India", 18_202.52, 7], // 196 x 92.87
    ]);
  });

  it("ranks at $1,000", () => {
    // Remitly 1000 x 93.21; Ria 999.01 x 93.13; WU 1000 x 93.0255; MoneyGram 998.01 x 93.04; Wise 993.15 x 93.453
    expect(ranking(1000)).toEqual([
      ["Crobo", 93_500, 1], ["Remitly", 93_210, 2], ["Ria", 93_037.8, 3],
      ["Western Union", 93_025.5, 4], ["ICICI Money2India", 92_870, 5], ["MoneyGram", 92_854.85, 6],
      ["Wise", 92_812.85, 7],
    ]);
  });

  it("ranks at $5,000", () => {
    // WU 5000 x 93.119; Ria 4999.01 x 93.13; Wise 4972.01 x 93.453; MoneyGram 4996.01 x 93
    expect(ranking(5000)).toEqual([
      ["Crobo", 467_500, 1], ["Remitly", 466_250, 2], ["Western Union", 465_595, 3],
      ["Ria", 465_557.8, 4], ["Wise", 464_649.25, 5], ["MoneyGram", 464_628.93, 6],
      ["ICICI Money2India", 464_350, 7],
    ]);
  });

  it("gives the new-customer amounts the providers' own pages showed", () => {
    // Western Union and Xoom round to whole rupees on their pages.
    const shown: Record<number, Record<string, number>> = {
      200: { wise: 18_690.6, remitly: 18_782, "western-union": 18_817, ria: 18_852.04, moneygram: 18_870.74, crobo: 18_800, lemfi: 18_700, xoom: 18_651 },
      1000: { wise: 93_181.05, remitly: 93_910, "western-union": 94_081, ria: 94_260.2, moneygram: 94_353.7, crobo: 94_000, lemfi: 93_500, xoom: 93_294 },
      5000: { remitly: 469_550, "western-union": 470_401, ria: 469_194.5, moneygram: 465_182, crobo: 470_000, lemfi: 467_500, xoom: 466_470 },
    };
    for (const [amount, pages] of Object.entries(shown)) {
      const ours = promos(Number(amount));
      expect(Object.keys(ours).sort()).toEqual(Object.keys(pages).sort());
      for (const [id, page] of Object.entries(pages)) {
        expect(Math.abs(ours[id] - page)).toBeLessThan(id === "western-union" || id === "xoom" ? 1 : 0.005);
      }
    }
  });

  it("picks new-customer winners, which change with the amount, and never LemFi", () => {
    const best = (amount: number) => buildComparison(amount, SNAPSHOT).topPicks.newCustomer?.providerNames;
    expect([best(200), best(1000), best(5000)]).toEqual([["MoneyGram"], ["MoneyGram"], ["Western Union"]]);
  });

  it("lists LemFi with its reason, unranked, and flags that its rate may not apply to you", () => {
    const view = buildResultsView(buildComparison(1000, SNAPSHOT), "inr");
    expect(view.rows.some((r) => r.quote.providerId === "lemfi")).toBe(false);
    const lemfi = view.unranked.find((u) => u.entry.providerId === "lemfi")!;
    expect(lemfi.entry.reason).toMatch(/doesn't show a fee/);
    expect(lemfi.newCustomer).toMatchObject({ kind: "offer", unclear: true, gain: null });
  });

  it("labels Crobo's and ICICI's prices on their own rows at every amount", () => {
    for (const amount of [200, 1000, 5000]) {
      const labeled = buildComparison(amount, SNAPSHOT).standard.filter((q) => q.priceNote);
      expect(labeled.map((q) => q.providerId).sort()).toEqual(["crobo", "icici-money2india"]);
    }
  });

  it("never calls ICICI the fastest, because only some accounts get its 4-hour delivery", () => {
    const comparison = buildComparison(1000, SNAPSHOT);
    expect(comparison.topPicks.fastest?.providerNames).toEqual(["Wise"]);
    expect(comparison.notChecked.map((e) => e.providerId)).toEqual(["lemfi", "xoom"]);
  });

  it("says Wise's $5,000 price is for a bank transfer, not ACH", () => {
    const note = (amount: number) => buildComparison(amount, SNAPSHOT).standard.find((q) => q.providerId === "wise")!.delivery.note;
    expect(note(5000)).toMatch(/bank transfer, not ACH/);
    expect(note(1000)).toBeUndefined();
  });

  it("charts only the $1,000 prices", () => {
    const { series, points } = buildTrends([SNAPSHOT]);
    expect(series.find((s) => s.providerId === "wise")!.values[0]!.inrReceived).toBe(92_812.85);
    expect(series.some((s) => s.providerId === "lemfi")).toBe(false);
    expect(points[0]).toMatchObject({ shortDate: "Dec 28", timeOfDay: "6:13 pm" });
  });
});

describe("amount wording", () => {
  it("drops .00 but keeps real cents", () => {
    expect(formatShortUsd(1000)).toBe("$1,000");
    expect(formatShortUsd(1000.5)).toBe("$1,000.50");
    expect(formatAmountList([200, 1000, 5000])).toBe("$200, $1,000 and $5,000");
    expect(formatAmountList([1000])).toBe("$1,000");
  });
});
