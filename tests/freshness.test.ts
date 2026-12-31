import { describe, expect, it } from "vitest";
import { buildComparison } from "@/lib/compare";
import { formatShortDate } from "@/lib/format";
import { checkedTogether, freshnessOf, timeAgo } from "@/lib/freshness";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import { overlayPrices } from "@/lib/rates/overlay";
import type { PriceRecord } from "@/lib/rates/types";
import { buildResultsView, costSpread } from "@/lib/resultsView";
import { buildReverseComparison } from "@/lib/reverse";
import type { ProviderId } from "@/lib/types";

const NOW = new Date("2027-01-05T12:00:00Z");
const ago = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const DAY = 24 * 60;

let nextId = 1;
const record = (providerId: ProviderId, minutes: number, extra: Partial<PriceRecord> = {}): PriceRecord => ({
  id: nextId++, providerId, amountUsd: 1000, rateType: "standard", exchangeRate: 94, feeUsd: 0, paymentMethod: "ach",
  checkedAt: ago(minutes), marketRate: 94.2, origin: "hand", status: "published", reason: null, createdAt: ago(minutes), ...extra,
});
const compare = (records: PriceRecord[], amount = 1000) => buildComparison(amount, overlayPrices(LATEST_SNAPSHOT, records), NOW);

describe("price age", () => {
  it("uses the 30 minute, 60 minute and 24 hour limits", () => {
    expect([0, 29, 30, 60, 61, DAY, DAY + 1].map((m) => freshnessOf(ago(m), NOW))).toEqual([
      "recent", "recent", "delayed", "delayed", "stale", "stale", "too-old",
    ]);
  });

  it("never trusts a missing, broken or future time", () => {
    for (const bad of [undefined, "", "yesterday", ago(-6)]) expect(freshnessOf(bad, NOW)).toBe("too-old");
    expect(freshnessOf(ago(-2), NOW)).toBe("recent"); // two clocks can differ a little
  });

  it("says how long ago in plain words", () => {
    expect([0, 1, 8, 60, 47 * 60, 48 * 60].map((m) => timeAgo(ago(m), NOW))).toEqual([
      "just now", "1 minute ago", "8 minutes ago", "1 hour ago", "47 hours ago", "2 days ago",
    ]);
  });

  it("compares two prices only when they were read within an hour", () => {
    expect(checkedTogether(ago(0), ago(60))).toBe(true);
    expect(checkedTogether(ago(0), ago(61))).toBe(false);
    expect(checkedTogether(ago(0), undefined)).toBe(false);
  });
});

describe("ranking and old prices", () => {
  it("names no best provider when every price is over 24 hours old", () => {
    const result = compare([]);
    expect(result.topPicks).toEqual({ existing: null, newCustomer: null, fastest: null });
    expect(result.standard.length).toBeGreaterThan(0);
    expect(result.standard.every((q) => q.rank === 0 && q.tooOld)).toBe(true);
    expect(result.paused?.checkedAt).toBe(LATEST_SNAPSHOT.asOf);
    // The history sentence names who really was first that day.
    const thatDay = buildComparison(1000, LATEST_SNAPSHOT);
    expect(result.paused?.pastLeader).toEqual(thatDay.topPicks.existing?.providerNames);
    expect(result.summary).toEqual(thatDay.summary);

    const view = buildResultsView(result, "inr");
    expect(view.paused?.title).toBe("No top pick right now");
    expect(view.picks).toEqual([]);
    expect(view.sortNote).toBeNull();
    expect(view.rows.every((row) => row.gap !== null)).toBe(true); // null would print "Most received"
  });

  it("does the same in the rupee search", () => {
    const result = buildReverseComparison(50_000, LATEST_SNAPSHOT, NOW);
    expect(result.topPicks).toEqual({ existing: null, newCustomer: null, fastest: null });
    expect(result.paused?.pastLeader).toEqual(buildReverseComparison(50_000, LATEST_SNAPSHOT).topPicks.existing?.providerNames);
    expect(costSpread(result)).toEqual(costSpread(buildReverseComparison(50_000, LATEST_SNAPSHOT)));
  });

  it("does not rank one current price against old ones", () => {
    const result = compare([record("wise", 5, { exchangeRate: 99 })]);
    expect(result.paused).not.toBeNull();
    expect(result.topPicks.existing).toBeNull();
    expect(result.paused?.pastLeader).not.toContain("Wise");
  });

  it("ranks two current prices and keeps an old one below them, even if it paid more", () => {
    const old = record("ria", 3 * DAY, { exchangeRate: 99 });
    const result = compare([old, record("wise", 5, { exchangeRate: 94.1 }), record("remitly", 20)]);
    expect(result.paused).toBeNull();
    expect(result.topPicks.existing?.providerNames).toEqual(["Wise"]);
    expect(result.standard.slice(0, 2).map((q) => [q.providerId, q.rank])).toEqual([["wise", 1], ["remitly", 2]]);
    expect(result.standard.slice(2).every((q) => q.rank === 0 && q.tooOld)).toBe(true);
    expect(result.summary).toMatchObject({ availableCount: 2, bestProviderName: "Wise", worstProviderName: "Remitly" });
    for (const reversed of [false, true]) {
      const rows = buildResultsView(result, "rate", reversed).rows;
      expect(rows.slice(0, 2).every((row) => row.quote.rank > 0)).toBe(true);
      expect(rows.at(-1)?.gap).toBe("Too old to rank");
    }
  });

  it("never picks an old promotion as the new-customer winner", () => {
    expect(compare([record("wise", 5), record("remitly", 5)]).topPicks.newCustomer).toBeNull();
    const fresh = record("remitly", 5, { rateType: "promo", exchangeRate: 95, conditions: "First transfer only" });
    expect(compare([record("wise", 5), record("remitly", 5), fresh]).topPicks.newCustomer?.providerNames).toEqual(["Remitly"]);
  });

  it("a promotion never changes the regular ranking", () => {
    const promo = record("remitly", 5, { rateType: "promo", exchangeRate: 99, conditions: "First transfer only" });
    const withPromo = compare([record("wise", 5, { exchangeRate: 94.5 }), record("remitly", 5), promo]);
    expect(withPromo.topPicks.existing?.providerNames).toEqual(["Wise"]);
  });

  it("does not show a promotion's gain against a regular price from another day", () => {
    const result = compare([record("wise", 5), record("remitly", 5)]);
    const remitly = result.promos.find((p) => p.promo.providerId === "remitly");
    expect(remitly).toMatchObject({ standard: null, extraInrVsStandard: 0 });
    // The older amount carries its own date, so it can't pass for today's.
    const row = buildResultsView(result, "inr").rows.find((r) => r.quote.providerId === "remitly");
    expect(row?.newCustomer).toMatchObject({ kind: "offer", gain: null, readOn: formatShortDate(LATEST_SNAPSHOT.asOf) });
  });
});

describe("newer prices on top of the snapshot", () => {
  it("changes nothing without newer approved prices", () => {
    expect(overlayPrices(LATEST_SNAPSHOT, [])).toBe(LATEST_SNAPSHOT);
    const ignored = [
      record("wise", 5, { status: "review" }),
      record("wise", 5, { status: "monitor" }),
      record("wise", 5, { amountUsd: 777 }), // an amount we never check
      record("wise", 0, { checkedAt: "2026-12-01T00:00:00Z" }), // older than the snapshot
    ];
    expect(overlayPrices(LATEST_SNAPSHOT, ignored)).toBe(LATEST_SNAPSHOT);
  });

  it("changes only that provider at that amount, and keeps everyone else's own time", () => {
    const merged = overlayPrices(LATEST_SNAPSHOT, [record("wise", 5, { exchangeRate: 94.1, feeUsd: 7 })]);
    const at1000 = buildComparison(1000, merged, NOW).standard;
    // (1000 - 7) x 94.1 = 93,441.30
    expect(at1000.find((q) => q.providerId === "wise")).toMatchObject({ inrReceived: 93_441.3, feeUsd: 7, midMarketRate: 94.2, checkedAt: ago(5) });
    expect(at1000.find((q) => q.providerId === "ria")?.checkedAt).toBe(LATEST_SNAPSHOT.asOf);
    expect(buildComparison(200, merged, NOW).standard.find((q) => q.providerId === "wise")?.checkedAt).toBe(LATEST_SNAPSHOT.asOf);
  });

  it("moves a provider out of the not-ranked list only at the amount that has a price", () => {
    const merged = overlayPrices(LATEST_SNAPSHOT, [record("xpat", 5)]);
    const listed = (amount: number) => buildComparison(amount, merged, NOW).notChecked.some((e) => e.providerId === "xpat");
    expect([listed(1000), listed(200)]).toEqual([false, true]);
  });

  it("drops old side numbers for an updated provider", () => {
    expect(LATEST_SNAPSHOT.ownAccountRates?.unplex).toBeDefined();
    const merged = overlayPrices(LATEST_SNAPSHOT, [record("unplex", 5)]);
    expect(merged.ownAccountRates?.unplex).toBeUndefined();
    expect(merged.partialOffers?.unplex).toBeUndefined();
    expect(merged.ownAccountRates?.xpat).toBe(LATEST_SNAPSHOT.ownAccountRates?.xpat);
  });
});
