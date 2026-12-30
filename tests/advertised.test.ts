import { describe, expect, it } from "vitest";
import { advertisedGaps } from "@/lib/advertised";
import { buildComparison } from "@/lib/compare";
import { SNAPSHOT_2026_12_29 as SNAPSHOT } from "@/lib/pricing/snapshots/2026-12-29";

const gaps = (amount: number, snapshot = SNAPSHOT) => advertisedGaps(buildComparison(amount, snapshot));

describe("advertised vs. what family gets", () => {
  it("compares the best amount shown with the regular family amount at $1,000", () => {
    // MoneyGram 94,363.90 - 92,964.63; Unplex 94,560 - 93,170; Ria 94,270.40 - 93,088.75
    expect(gaps(1000).map((g) => [g.providerName, g.advertisedInr, g.familyInr, g.gapInr])).toEqual([
      ["MoneyGram", 94_363.9, 92_964.63, 1399.27],
      ["Unplex", 94_560, 93_170, 1390],
      ["Ria", 94_270.4, 93_088.75, 1181.65],
      ["Western Union", 94_139.6, 93_084.3, 1055.3],
      ["Remitly", 93_980, 93_290, 690],
      ["Crobo", 94_070, 93_570, 500],
      ["Wise", 93_291.03, 92_922.39, 368.64],
    ]);
  });

  it("says who the advertised amount is for", () => {
    const reason = (id: string) => gaps(1000).find((g) => g.providerId === id)!.reason;
    expect(reason("unplex")).toBe("Only for your own account in India");
    expect(reason("moneygram")).toBe("New customers only");
  });

  it("matches the ranking table's family amounts at every checked amount", () => {
    for (const amount of [200, 1000, 5000]) {
      const { standard } = buildComparison(amount, SNAPSHOT);
      for (const gap of gaps(amount)) {
        expect(gap.familyInr).toBe(standard.find((q) => q.providerId === gap.providerId)!.inrReceived);
        expect(gap.gapInr).toBeGreaterThan(0);
      }
    }
  });

  it("leaves out providers whose regular family price or offer rules are not public", () => {
    const ids = gaps(1000).map((g) => g.providerId);
    for (const id of ["xpat", "xoom", "lemfi", "icici-money2india"]) expect(ids).not.toContain(id);
  });

  it("leaves out an offer that doesn't cover the whole amount", () => {
    expect(gaps(6000).some((g) => g.providerId === "remitly")).toBe(true);
    expect(gaps(6001).some((g) => g.providerId === "remitly")).toBe(false);
  });

  it("is empty when nothing better than the regular price is shown", () => {
    const plain = { ...SNAPSHOT, ownAccountRates: undefined, amountChecks: undefined, offers: SNAPSHOT.offers.filter((o) => o.rateType === "standard") };
    expect(gaps(1000, plain)).toEqual([]);
  });
});
