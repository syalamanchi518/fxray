import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { demoPricingSource } from "@/lib/pricing/demoPricingSource";
import { PUBLISHED_SNAPSHOTS } from "@/lib/pricing/snapshots";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import type { PricingSnapshot, RateOffer } from "@/lib/types";
import { buildTrends, costVsMarket, lineSegments, niceTicks } from "@/lib/trends";

const trends = buildTrends(PUBLISHED_SNAPSHOTS);
const seriesFor = (id: string) => trends.series.find((s) => s.providerId === id)!;

describe("costVsMarket", () => {
  const offer = (exchangeRate: number, flatFeeUsd: number, percentFee = 0) =>
    ({ exchangeRate, feeRules: [{ upToUsd: Infinity, flatFeeUsd, percentFee }] }) as RateOffer;

  it("adds the rate markup and the fee as a percent of the amount", () => {
    const cost = costVsMarket(offer(99, 5), 100, 1000);
    expect(cost.rateMarkupPercent).toBeCloseTo(1, 10);
    expect(cost.feePercent).toBeCloseTo(0.5, 10);
    expect(cost.costPercent).toBeCloseTo(1.5, 10);
  });

  it("is zero at the market rate with no fee, and negative above it", () => {
    expect(costVsMarket(offer(100, 0), 100, 1000).costPercent).toBe(0);
    expect(costVsMarket(offer(101, 0), 100, 1000).costPercent).toBeCloseTo(-1, 10);
  });

  it("includes percentage fees", () => {
    expect(costVsMarket(offer(100, 1, 2), 100, 1000).feePercent).toBeCloseTo(2.1, 10);
  });
});

describe("published snapshots", () => {
  it("lists every snapshot file, oldest first, ending with the one the compare page uses", () => {
    const files = readdirSync("src/lib/pricing/snapshots").filter((f) => f !== "index.ts").map((f) => f.replace(".ts", ""));
    // Files are named by the Eastern date. An evening check is already the next day in UTC.
    const names = PUBLISHED_SNAPSHOTS.map((s) =>
      s.asOf.length === 10 ? s.asOf : new Date(s.asOf).toLocaleDateString("en-CA", { timeZone: "America/New_York" }),
    );
    expect(names).toEqual(files.sort());
    expect(LATEST_SNAPSHOT).toBe(PUBLISHED_SNAPSHOTS[PUBLISHED_SNAPSHOTS.length - 1]);
  });

  it("were all checked at the $1,000 the charts use", () => {
    expect(PUBLISHED_SNAPSHOTS.every((s) => s.checkedAmountUsd === 1000)).toBe(true);
  });
});

describe("buildTrends", () => {
  it("has exactly one point per published snapshot, with that snapshot's market rate", () => {
    expect(trends.points.map((p) => p.marketRate)).toEqual(PUBLISHED_SNAPSHOTS.map((s) => s.midMarketRate));
    expect(trends.points.slice(0, 5).map((p) => p.shortDate)).toEqual(["Dec 18", "Dec 20", "Dec 21", "Dec 22", "Dec 24"]);
  });

  it("has a value exactly where a snapshot has a regular price, and null everywhere else", () => {
    PUBLISHED_SNAPSHOTS.forEach((snapshot, i) => {
      const charted = trends.series.filter((s) => s.values[i] !== null).map((s) => s.providerId);
      const checked = snapshot.offers.filter((o) => o.rateType === "standard").map((o) => o.providerId);
      expect(charted.sort()).toEqual(checked.sort());
    });
    expect(trends.series.every((s) => s.values.length === PUBLISHED_SNAPSHOTS.length)).toBe(true);
  });

  it("does not fill in checks from before a provider was added", () => {
    expect(seriesFor("western-union").values[0]).toBeNull();
    expect(seriesFor("moneygram").values.slice(0, 2)).toEqual([null, null]);
    expect(seriesFor("crobo").values.slice(0, 3)).toEqual([null, null, null]);
    expect(trends.series.some((s) => s.providerId === "xoom")).toBe(false);
    expect(seriesFor("icici-money2india").values.slice(0, 5).every((v) => v === null)).toBe(true);
  });

  it("matches numbers worked out by hand", () => {
    // Dec 24: Wise (1000 - 6.86) x 92.8602; markup (92.8714 - 92.8602) / 92.8714 = 0.01206%, fee 0.686%.
    const wise = seriesFor("wise").values[4]!;
    expect(wise.inrReceived).toBe(92_223.18);
    expect(wise.costPercent).toBeCloseTo(0.69806, 4);
    // Dec 20: Western Union, no fee; (92.3479 - 91.8867) / 92.3479 = 0.49942%.
    expect(seriesFor("western-union").values[1]!.costPercent).toBeCloseTo(0.49942, 4);
    expect(trends.points[4].marketInr).toBe(92_871.4);
  });

  it("shows Eastern time, and says so when no time was written down", () => {
    expect(trends.points[0]).toMatchObject({ timeOfDay: null, checkedLabel: "time not recorded" });
    expect(trends.points[4]).toMatchObject({ timeOfDay: "1:44 pm", longDate: "December 24, 2026" });
  });

  it("adds a new snapshot automatically, in date order", () => {
    const next: PricingSnapshot = { ...LATEST_SNAPSHOT, asOf: "2027-01-10T18:00:00Z" };
    const more = buildTrends([next, ...PUBLISHED_SNAPSHOTS]);
    expect(more.points).toHaveLength(PUBLISHED_SNAPSHOTS.length + 1);
    expect(more.points[more.points.length - 1].shortDate).toBe("Jan 10");
  });

  it("never charts demo data", async () => {
    const demo = await demoPricingSource.getSnapshot("USD-INR");
    expect(buildTrends([demo, ...PUBLISHED_SNAPSHOTS])).toEqual(trends);
  });

  it("warns until there are at least 5 checks covering at least 14 days", () => {
    const five = PUBLISHED_SNAPSHOTS.slice(0, 5);
    expect(buildTrends(five.slice(0, 3)).tooEarlyForTrends).toBe(true);
    expect(buildTrends(five)).toMatchObject({ daysCovered: 6, tooEarlyForTrends: true });
    const later = { ...LATEST_SNAPSHOT, asOf: "2027-01-10T18:00:00Z" };
    expect(buildTrends([...five, later]).tooEarlyForTrends).toBe(false);
  });
});

describe("chart helpers", () => {
  it("breaks a line at a missing value", () => {
    expect(lineSegments([null, 1, 2, null, 3]).map((s) => s.map((d) => d.index))).toEqual([[1, 2], [4]]);
  });

  it("picks round axis numbers that cover the data", () => {
    expect(niceTicks(-0.01, 0.75)).toEqual([-0.2, 0, 0.2, 0.4, 0.6, 0.8]);
    expect(niceTicks(91_591, 92_880)).toEqual([91_500, 92_000, 92_500, 93_000]);
  });
});
