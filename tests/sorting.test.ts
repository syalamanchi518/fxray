import { describe, expect, it } from "vitest";
import { buildComparison } from "@/lib/compare";
import { buildResultsView } from "@/lib/resultsView";
import { SORT_KEYS, directionLabel, sortDirection } from "@/lib/sortLabels";
import { PUBLISHED_SNAPSHOTS } from "@/lib/pricing/snapshots";
import type { SortKey } from "@/lib/types";

const data = buildComparison(1000, PUBLISHED_SNAPSHOTS[PUBLISHED_SNAPSHOTS.length - 1]);
const rows = (key: SortKey, reversed = false) => buildResultsView(data, key, reversed).rows;
const isOrdered = (values: number[], direction: "ascending" | "descending") =>
  values.every((v, i) => i === 0 || (direction === "ascending" ? values[i - 1] <= v : values[i - 1] >= v));

describe("sorting any column", () => {
  const columns = {
    inr: (r) => r.quote.inrReceived,
    rate: (r) => r.quote.exchangeRate,
    fee: (r) => r.quote.feeUsd,
    markup: (r) => r.quote.markupPercent,
  } satisfies Partial<Record<SortKey, (row: ReturnType<typeof rows>[number]) => number>>;

  for (const [key, value] of Object.entries(columns) as [keyof typeof columns, (r: ReturnType<typeof rows>[number]) => number][]) {
    for (const reversed of [false, true]) {
      it(`${key} ${reversed ? "reversed" : "best first"} matches its arrow`, () => {
        expect(isOrdered(rows(key, reversed).map(value), sortDirection(key, reversed, "send"))).toBe(true);
      });
    }
  }

  it("keeps every provider and its rank in every order", () => {
    const ranks = (list: ReturnType<typeof rows>) => list.map((r) => `${r.quote.providerId}:${r.quote.rank}`).sort();
    for (const key of SORT_KEYS) for (const reversed of [false, true]) expect(ranks(rows(key, reversed))).toEqual(ranks(rows("inr")));
  });

  it("keeps providers without a new-customer total last in both directions", () => {
    for (const reversed of [false, true]) {
      const hasTotal = rows("newCustomer", reversed).map((r) => r.newCustomer.kind === "offer");
      expect(hasTotal).toContain(true);
      expect(hasTotal).toContain(false);
      expect(hasTotal.lastIndexOf(true)).toBeLessThan(hasTotal.indexOf(false));
    }
  });

  it("sorts names A to Z and Z to A", () => {
    const names = rows("name").map((r) => r.quote.providerName);
    expect(rows("name", true).map((r) => r.quote.providerName)).toEqual([...names].reverse());
  });

  it("names the direction in words", () => {
    expect(directionLabel("fee", false, "send")).toBe("Lowest first");
    expect(directionLabel("inr", false, "send")).toBe("Highest first");
    expect(directionLabel("inr", false, "receive")).toBe("Lowest first");
    expect(directionLabel("speed", true, "send")).toBe("Slowest first");
  });

  it("shows the day the rates were read beside them", () => {
    expect(buildResultsView(data, "inr").rows[0].readOn).toMatch(/^[A-Z][a-z]{2} \d{1,2}$/);
  });
});
