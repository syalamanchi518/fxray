/**
 * Tests for the full comparison using the demo dataset.
 * If someone edits demoData.ts, these numbers will change and the tests will
 * fail on purpose, so the edit is noticed and the expected values are re-checked.
 */
import { describe, expect, it } from "vitest";
import { buildComparison } from "@/lib/compare";
import { DEMO_SNAPSHOT } from "@/lib/pricing/demoData";
import { demoPricingSource } from "@/lib/pricing/demoPricingSource";

describe("buildComparison with demo data at $1,000", () => {
  const comparison = buildComparison(1000, DEMO_SNAPSHOT);

  it("labels the result as demonstration data", () => {
    expect(comparison.source).toBe("demo");
    expect(comparison.sourceLabel).toMatch(/demonstration/i);
  });

  it("ranks standard offers by INR received", () => {
    // Wise:     fee 7.00, 993.00 x 88.0 = 87,384.00
    // ICICI:    fee 3.00, 997.00 x 87.55 = 87,287.35
    // W. Union: fee 0.00, 1000 x 87.1    = 87,100.00
    // Remitly:  fee 3.99, 996.01 x 87.4  = 87,051.27
    // Ria:      fee 2.99, 997.01 x 87.3  = 87,038.97
    // Xoom:     fee 4.99, 995.01 x 87.2  = 86,764.87
    // (Ria has the lower fee but the worse rate, and the rate wins here: a good
    //  example of why ranking by fee alone misleads.)
    expect(comparison.standard.map((q) => [q.providerName, q.inrReceived, q.rank])).toEqual([
      ["Wise", 87_384, 1],
      ["ICICI Money2India", 87_287.35, 2],
      ["Western Union", 87_100, 3],
      ["Remitly", 87_051.27, 4],
      ["Ria", 87_038.97, 5],
      ["Xoom", 86_764.87, 6],
    ]);
  });

  it("only uses standard rates in the main ranking", () => {
    expect(comparison.standard.every((q) => q.rateType === "standard")).toBe(true);
    expect(comparison.standard).toHaveLength(6);
  });

  it("labels ICICI Money2India as a bank and the others as money transfer services", () => {
    const categories = Object.fromEntries(comparison.standard.map((q) => [q.providerId, q.providerCategory]));
    expect(categories["icici-money2india"]).toBe("bank");
    expect(categories["wise"]).toBe("money-transfer-service");
    expect(comparison.standard.find((q) => q.providerId === "icici-money2india")?.officialUrl).toBe(
      "https://money2india.icici.bank.in/",
    );
  });

  it("keeps promos separate and compares each with the same provider's standard rate", () => {
    const byProvider = Object.fromEntries(comparison.promos.map((p) => [p.promo.providerId, p]));
    expect(byProvider["remitly"].promo.available).toBe(false); // $1,000 is above the $500 promo cap
    expect(byProvider["remitly"].extraInrVsStandard).toBe(0);
    expect(byProvider["western-union"].promo.inrReceived).toBe(87_600);
    expect(byProvider["western-union"].extraInrVsStandard).toBe(500);
    expect(byProvider["ria"].promo.inrReceived).toBe(88_400);
    // 88,400.00 - 87,038.97 = 1,361.03
    expect(byProvider["ria"].extraInrVsStandard).toBe(1_361.03);
    // ICICI promo: 1000 x 87.85 = 87,850.00; minus standard 87,287.35 = 562.65
    expect(byProvider["icici-money2india"].promo.inrReceived).toBe(87_850);
    expect(byProvider["icici-money2india"].extraInrVsStandard).toBe(562.65);
  });

  it("does not let ICICI's promo change the main ranking", () => {
    const icici = comparison.standard.find((q) => q.providerId === "icici-money2india");
    expect(icici?.rateType).toBe("standard");
    expect(icici?.inrReceived).toBe(87_287.35);
  });

  it("summarizes the estimated spread between best and worst", () => {
    expect(comparison.summary.bestProviderName).toBe("Wise");
    expect(comparison.summary.worstProviderName).toBe("Xoom");
    expect(comparison.summary.spreadInr).toBe(619.13);
    expect(comparison.summary.spreadUsd).toBe(7.04);
  });
});

describe("buildComparison edge cases with demo data", () => {
  it("drops providers whose limits exclude the amount to the bottom", () => {
    // Western Union's demo limit is $5,000.
    const comparison = buildComparison(6000, DEMO_SNAPSHOT);
    const last = comparison.standard[comparison.standard.length - 1];
    expect(last.providerName).toBe("Western Union");
    expect(last.available).toBe(false);
    expect(last.rank).toBe(0);
    expect(comparison.summary.availableCount).toBe(5);
  });

  it("ranks ICICI first at $6,000, where its demo fee drops to zero", () => {
    // ICICI: 6000 x 87.55 = 525,300.00. Wise: (6000 - 34.50) x 88 = 524,964.00
    const comparison = buildComparison(6000, DEMO_SNAPSHOT);
    expect(comparison.standard[0].providerName).toBe("ICICI Money2India");
    expect(comparison.standard[0].inrReceived).toBe(525_300);
    expect(comparison.standard[1].inrReceived).toBe(524_964);
  });

  it("marks ICICI unavailable above its $25,000 demo limit", () => {
    const comparison = buildComparison(25_000.01, DEMO_SNAPSHOT);
    const icici = comparison.standard.find((q) => q.providerId === "icici-money2india");
    expect(icici?.available).toBe(false);
    expect(icici?.unavailableReason).toMatch(/Maximum/);
  });

  it("handles the smallest amount, where fees exceed the amount for some providers", () => {
    const comparison = buildComparison(1, DEMO_SNAPSHOT);
    const available = comparison.standard.filter((q) => q.available).map((q) => q.providerName);
    // Wise's fee ($1.51) and the flat fees are all larger than $1; Xoom's minimum is $10.
    expect(available).toEqual([]);
    expect(comparison.summary.bestProviderName).toBeNull();
  });

  it("works at the maximum amount", () => {
    const comparison = buildComparison(50_000, DEMO_SNAPSHOT);
    expect(comparison.standard[0].providerName).toBe("Wise");
    expect(comparison.standard[0].inrReceived).toBe(4_375_668);
  });
});

describe("demoPricingSource", () => {
  it("returns the demo snapshot for USD-INR", async () => {
    const snapshot = await demoPricingSource.getSnapshot("USD-INR");
    expect(snapshot.source).toBe("demo");
    expect(demoPricingSource.kind).toBe("demo");
  });
});
