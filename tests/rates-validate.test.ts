import { describe, expect, it } from "vitest";
import { readPriceForm } from "@/lib/admin/priceForm";
import type { CollectedPrice } from "@/lib/rates/types";
import { checkPrice } from "@/lib/rates/validate";

const NOW = new Date("2027-01-05T12:00:00Z");
const price = (extra: Partial<CollectedPrice> = {}): CollectedPrice => ({
  providerId: "wise", amountUsd: 1000, rateType: "standard", exchangeRate: 93.5, feeUsd: 6.85, paymentMethod: "ach",
  checkedAt: "2027-01-05T11:58:00Z", marketRate: 93.6, ...extra,
});
const check = (extra: Partial<CollectedPrice> = {}, previous: { exchangeRate: number; feeUsd: number } | null = { exchangeRate: 93.4, feeUsd: 6.85 }) =>
  checkPrice(price(extra), { previous, origin: "api", now: NOW });

describe("checkPrice", () => {
  it("publishes an ordinary change", () => {
    expect(check()).toEqual({ status: "published" });
    expect(check({}, null)).toEqual({ status: "published" });
  });

  it.each([
    ["zero rate", { exchangeRate: 0 }],
    ["not a number", { exchangeRate: NaN }],
    ["decimal point lost", { exchangeRate: 9350 }],
    ["upside down rate", { exchangeRate: 0.0107 }],
    ["negative fee", { feeUsd: -1 }],
    ["fee larger than a fifth of the transfer", { feeUsd: 201 }],
    ["broken market rate", { marketRate: 1 }],
    ["future time", { checkedAt: "2027-01-05T13:00:00Z" }],
    ["unreadable time", { checkedAt: "soon" }],
    ["old automatic price", { checkedAt: "2027-01-05T10:00:00Z" }],
    ["promotion without rules", { rateType: "promo" as const }],
  ])("refuses: %s", (_name, extra) => {
    expect(check(extra).status).toBe("invalid");
  });

  it.each([
    ["a jump of more than 2%", { exchangeRate: 91 }],
    ["a big fee change", { feeUsd: 25 }],
    ["a regular rate well above the market", { exchangeRate: 95 }],
    ["a regular rate more than 3% below the market", { exchangeRate: 92.9, marketRate: 95.9 }],
  ])("holds for review: %s", (_name, extra) => {
    expect(check(extra).status).toBe("review");
  });

  it("only monitors a price for another payment method, or one without a market rate", () => {
    expect(check({ paymentMethod: "wire" }).status).toBe("monitor");
    expect(check({ marketRate: null }).status).toBe("monitor");
  });

  it("allows a promotion above the market", () => {
    expect(check({ rateType: "promo", exchangeRate: 95.2, conditions: "First transfer only" }, { exchangeRate: 95, feeUsd: 6.85 }).status).toBe("published");
  });
});

describe("admin price form", () => {
  const form = (extra: Record<string, string> = {}) => {
    const data = new FormData();
    const values = { provider: "wise", amount: "1000", rateType: "standard", rate: "93.5633", fee: "$6.85", market: "93.578", minutesAgo: "5", confirmed: "on", ...extra };
    for (const [key, value] of Object.entries(values)) data.set(key, value);
    return readPriceForm(data, [200, 1000, 5000], NOW);
  };

  it("reads a complete form", () => {
    expect(form()).toEqual({
      ok: true,
      price: {
        providerId: "wise", amountUsd: 1000, rateType: "standard", exchangeRate: 93.5633, feeUsd: 6.85, marketRate: 93.578,
        paymentMethod: "ach", checkedAt: "2027-01-05T11:55:00.000Z", conditions: undefined,
      },
    });
  });

  it.each([
    ["unknown provider", { provider: "bank-of-me" }],
    ["unchecked amount", { amount: "750" }],
    ["empty rate", { rate: "" }],
    ["words", { rate: "about 93" }],
    ["negative fee", { fee: "-1" }],
    ["empty fee, which must not become $0", { fee: "" }],
    ["no market rate", { market: "" }],
    ["promotion without rules", { rateType: "promo" }],
    ["not confirmed", { confirmed: "" }],
  ])("refuses: %s", (_name, extra) => {
    expect(form(extra).ok).toBe(false);
  });
});
