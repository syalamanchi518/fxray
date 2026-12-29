import { describe, expect, it } from "vitest";
import { buildComparison } from "../src/lib/compare";
import { costParts } from "../src/lib/costBreakdown";
import { isLand } from "../src/lib/landShapes";
import { getPricingSource } from "../src/lib/pricing";

describe("costParts", () => {
  it("splits the total into the fee and the exchange-rate part", () => {
    expect(costParts({ feeUsd: 1.99, totalCostUsd: 6.88 })).toEqual({ feeUsd: 1.99, rateUsd: 4.89, totalUsd: 6.88 });
  });

  it("goes negative when the rate beat the market rate", () => {
    expect(costParts({ feeUsd: 0, totalCostUsd: -0.02 }).rateUsd).toBe(-0.02);
  });

  it("always adds back up to the published total, for every real quote", async () => {
    const snapshot = await getPricingSource().getSnapshot("USD-INR");
    for (const amount of [200, 1000, 5000]) {
      for (const quote of buildComparison(amount, snapshot).standard.filter((q) => q.available)) {
        const parts = costParts(quote);
        expect(parts.feeUsd + parts.rateUsd).toBeCloseTo(quote.totalCostUsd, 6);
      }
    }
  });
});

describe("globe outlines", () => {
  it("puts cities on land and oceans in the water", () => {
    for (const [lon, lat] of [[-90, 40], [77, 23], [10, 50], [20, 0], [135, -25]]) expect(isLand(lon, lat)).toBe(true);
    for (const [lon, lat] of [[-40, 35], [-150, 0], [75, -20]]) expect(isLand(lon, lat)).toBe(false);
  });
});
