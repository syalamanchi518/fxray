/** The December 29, 2026 snapshot, which added Unplex and Xpat. */
import { describe, expect, it } from "vitest";
import { buildComparison } from "@/lib/compare";
import { SNAPSHOT_2026_12_29 as SNAPSHOT } from "@/lib/pricing/snapshots/2026-12-29";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import { buildResultsView } from "@/lib/resultsView";
import { buildReverseComparison } from "@/lib/reverse";
import { buildTrends } from "@/lib/trends";

const AMOUNTS = [200, 1000, 5000];
const ranking = (amount: number) =>
  buildComparison(amount, SNAPSHOT).standard.map((q) => [q.providerName, q.inrReceived, q.rank]);

describe("December 29, 2026 snapshot", () => {
  it("is the snapshot the site shows, and $1,000 is its main check", () => {
    expect(LATEST_SNAPSHOT).toBe(SNAPSHOT);
    expect(SNAPSHOT.offers).toBe(SNAPSHOT.amountChecks!.find((c) => c.amountUsd === SNAPSHOT.checkedAmountUsd)!.offers);
  });

  it("ranks at $200", () => {
    // Crobo 200 x 93.57; Unplex 200 x 93.17; Wise 197.84 x 93.5633; Ria and MoneyGram 198.01 x 93.13;
    // WU 198.01 x 93.0843; Remitly 196.01 x 93.19; ICICI 196 x 92.94
    expect(ranking(200)).toEqual([
      ["Crobo", 18_714, 1], ["Unplex", 18_634, 2], ["Wise", 18_510.56, 3],
      ["Ria", 18_440.67, 4], ["MoneyGram", 18_440.67, 4], ["Western Union", 18_431.62, 6],
      ["Remitly", 18_266.17, 7], ["ICICI Money2India", 18_216.24, 8],
    ]);
  });

  it("ranks at $1,000", () => {
    // Ria 999.01 x 93.181; MoneyGram 998.01 x 93.15; Wise 993.15 x 93.5633
    expect(ranking(1000)).toEqual([
      ["Crobo", 93_570, 1], ["Remitly", 93_290, 2], ["Unplex", 93_170, 3], ["Ria", 93_088.75, 4],
      ["Western Union", 93_084.3, 5], ["MoneyGram", 92_964.63, 6], ["ICICI Money2India", 92_940, 7],
      ["Wise", 92_922.39, 8],
    ]);
  });

  it("ranks at $5,000", () => {
    // Ria 4999.01 x 93.181; Wise 4972.01 x 93.5633; MoneyGram 4996.01 x 93.07
    expect(ranking(5000)).toEqual([
      ["Crobo", 467_850, 1], ["Remitly", 466_600, 2], ["Western Union", 465_889, 3], ["Unplex", 465_850, 4],
      ["Ria", 465_812.75, 5], ["Wise", 465_197.66, 6], ["MoneyGram", 464_978.65, 7],
      ["ICICI Money2India", 464_700, 8],
    ]);
  });

  it("gives the new-customer amounts the providers' own pages showed", () => {
    // Western Union and Xoom round to whole rupees. LemFi is without its ₹467.80 credit.
    const shown: Record<number, Record<string, number>> = {
      200: { wise: 18_712.66, remitly: 18_796, "western-union": 18_828, ria: 18_854.08, moneygram: 18_872.78, crobo: 18_814, lemfi: 18_712, xoom: 18_666 },
      1000: { wise: 93_291.03, remitly: 93_980, "western-union": 94_140, ria: 94_270.4, moneygram: 94_363.9, crobo: 94_070, lemfi: 93_560, xoom: 93_368 },
      5000: { remitly: 469_900, "western-union": 470_698, ria: 469_245, moneygram: 465_879, crobo: 470_350, lemfi: 467_800, xoom: 466_837 },
    };
    for (const [amount, pages] of Object.entries(shown)) {
      const ours = Object.fromEntries(
        buildComparison(Number(amount), SNAPSHOT).promos.map((p) => [p.promo.providerId, p.promo.inrReceived]),
      );
      expect(Object.keys(ours).sort()).toEqual(Object.keys(pages).sort());
      for (const [id, page] of Object.entries(pages)) {
        expect(Math.abs(ours[id] - page)).toBeLessThan(id === "western-union" || id === "xoom" ? 1 : 0.005);
      }
    }
  });

  it("ranks Unplex by the rate family gets, never its higher own-account rate", () => {
    for (const amount of AMOUNTS) {
      const unplex = buildComparison(amount, SNAPSHOT).standard.find((q) => q.providerId === "unplex")!;
      expect(unplex.exchangeRate).toBe(93.17);
      expect(unplex.priceNote).toMatch(/sending to family/);
    }
    expect(SNAPSHOT.offers.some((o) => o.exchangeRate > 94.4)).toBe(false);
  });

  it("lists Xpat with its reason, unranked", () => {
    const { standard, notChecked } = buildComparison(1000, SNAPSHOT);
    expect(standard.some((q) => q.providerId === "xpat")).toBe(false);
    expect(notChecked.map((e) => e.providerId)).toEqual(["xpat", "lemfi", "xoom"]);
    expect(notChecked[0].reason).toMatch(/sending to family isn't shown/);
  });

  it("shows first-$100 offers as words, with no total, in both directions", () => {
    for (const data of [buildComparison(1000, SNAPSHOT), buildReverseComparison(50_000, SNAPSHOT)]) {
      const view = buildResultsView(data, "inr");
      expect(view.rows.find((r) => r.quote.providerId === "unplex")!.newCustomer).toEqual({
        kind: "partial",
        text: "₹103 per $1, first $100 only",
      });
      expect(view.unranked.find((u) => u.entry.providerId === "xpat")!.newCustomer.kind).toBe("partial");
      expect(view.rows.find((r) => r.quote.providerId === "icici-money2india")!.newCustomer).toEqual({ kind: "none" });
    }
  });

  it("starts Unplex's chart line on this date", () => {
    const { series, points } = buildTrends([SNAPSHOT]);
    expect(points[0]).toMatchObject({ shortDate: "Dec 29", timeOfDay: "8:26 pm" });
    expect(series.find((s) => s.providerId === "unplex")!.values[0]!.inrReceived).toBe(93_170);
    expect(series.some((s) => s.providerId === "xpat")).toBe(false);
  });
});
