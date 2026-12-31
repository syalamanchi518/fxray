/** The December 30, 2026 snapshot: the same 11 providers, read again in six minutes. */
import { describe, expect, it } from "vitest";
import { buildComparison } from "@/lib/compare";
import { SNAPSHOT_2026_12_30 as SNAPSHOT } from "@/lib/pricing/snapshots/2026-12-30";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import { formatDate } from "@/lib/format";

const ranking = (amount: number) =>
  buildComparison(amount, SNAPSHOT).standard.map((q) => [q.providerName, q.inrReceived, q.rank]);

describe("December 30, 2026 snapshot", () => {
  it("is the snapshot the site shows, dated in Eastern time", () => {
    expect(LATEST_SNAPSHOT).toBe(SNAPSHOT);
    expect(formatDate(SNAPSHOT.asOf)).toBe("December 30, 2026");
    expect(SNAPSHOT.offers).toBe(SNAPSHOT.amountChecks!.find((c) => c.amountUsd === 1000)!.offers);
  });

  it("ranks at $200", () => {
    // Wise 197.84 x 93.88; MoneyGram 198.01 x 93.23; WU x 93.214; Ria x 92.69; Remitly 196.01 x 93.30; ICICI 196 x 93.03
    expect(ranking(200)).toEqual([
      ["Crobo", 18_772, 1], ["Unplex", 18_660, 2], ["Wise", 18_573.22, 3], ["MoneyGram", 18_460.47, 4],
      ["Western Union", 18_457.3, 5], ["Ria", 18_353.55, 6], ["Remitly", 18_287.73, 7], ["ICICI Money2India", 18_233.88, 8],
    ]);
  });

  it("ranks at $1,000", () => {
    // Wise 993.15 x 93.88; MoneyGram 998.01 x 93.28; Ria 999.01 x 93.09
    expect(ranking(1000)).toEqual([
      ["Crobo", 93_860, 1], ["Remitly", 93_390, 2], ["Unplex", 93_300, 3], ["Wise", 93_236.92, 4],
      ["Western Union", 93_214, 5], ["MoneyGram", 93_094.37, 6], ["ICICI Money2India", 93_030, 7], ["Ria", 92_997.84, 8],
    ]);
  });

  it("ranks at $5,000", () => {
    // Wise 4972.01 x 93.88; MoneyGram 4996.01 x 93.2754; Ria 4999.01 x 93.09
    expect(ranking(5000)).toEqual([
      ["Crobo", 469_300, 1], ["Remitly", 467_150, 2], ["Wise", 466_772.3, 3], ["Western Union", 466_538.5, 4],
      ["Unplex", 466_500, 5], ["MoneyGram", 466_004.83, 6], ["Ria", 465_357.84, 7], ["ICICI Money2India", 465_150, 8],
    ]);
  });

  it("gives the new-customer amounts the providers' own pages showed", () => {
    // Western Union and Xoom round to whole rupees. LemFi is without its ₹469.40 credit.
    const shown: Record<number, Record<string, number>> = {
      200: { wise: 18_776, remitly: 18_818, "western-union": 18_855, ria: 18_888.79, moneygram: 18_907.9, crobo: 18_872, lemfi: 18_776, xoom: 18_688 },
      1000: { wise: 93_606.81, remitly: 94_090, "western-union": 94_271, ria: 94_443.93, moneygram: 94_539.5, crobo: 94_360, lemfi: 93_880, xoom: 93_476 },
      5000: { remitly: 470_450, "western-union": 471_354, ria: 470_106.02, moneygram: 466_377, crobo: 471_800, lemfi: 469_400, xoom: 467_380 },
    };
    for (const [amount, pages] of Object.entries(shown)) {
      const ours = Object.fromEntries(buildComparison(Number(amount), SNAPSHOT).promos.map((p) => [p.promo.providerId, p.promo.inrReceived]));
      expect(Object.keys(ours).sort()).toEqual(Object.keys(pages).sort());
      for (const [id, page] of Object.entries(pages)) {
        expect(Math.abs(ours[id] - page)).toBeLessThan(id === "western-union" || id === "xoom" ? 1 : 0.005);
      }
    }
  });

  it("names a best provider for 24 hours, then stops", () => {
    const at = (iso: string) => buildComparison(1000, SNAPSHOT, new Date(iso)).topPicks.existing?.providerNames ?? null;
    expect(at("2026-12-31T04:00:00Z")).toEqual(["Crobo"]);
    expect(at("2027-01-01T03:10:00Z")).toBeNull();
  });
});
