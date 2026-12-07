import type { PricingSnapshot, RateOffer } from "../types";

/**
 * DEMONSTRATION DATA. NOT REAL PRICES.
 *
 * Every number in this file was written by hand to exercise the comparison
 * logic (different fee shapes, limits, promos and delivery speeds). None of it
 * was collected from, published by, or confirmed with any provider. Real
 * prices change many times a day and differ by payment method, payout method,
 * customer and state.
 *
 * The site labels these results as demonstration data everywhere they appear.
 * Do not edit these values to "look realistic" and then present them as real;
 * real data must come through a documented source (docs/DATA_SOURCING_PLAN.md).
 */

/** Illustrative mid-market USD to INR reference rate. Not a live rate. */
export const DEMO_MID_MARKET_RATE = 88.0;

/** When this demo dataset was written. It is a fixed example, not a price snapshot. */
export const DEMO_DATA_PREPARED_AT = "2026-12-01T00:00:00.000Z";

const standardOffers: RateOffer[] = [
  {
    providerId: "wise",
    rateType: "standard",
    exchangeRate: 88.0,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 1.5, percentFee: 0.55 }],
    delivery: { minHours: 1, maxHours: 24, label: "Within 1 business day" },
    minSendUsd: 1,
    maxSendUsd: 50_000,
  },
  {
    providerId: "remitly",
    rateType: "standard",
    exchangeRate: 87.4,
    feeRules: [
      { upToUsd: 1000, flatFeeUsd: 3.99, percentFee: 0 },
      { upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 },
    ],
    delivery: { minHours: 0.25, maxHours: 4, label: "Minutes to a few hours" },
    minSendUsd: 1,
    maxSendUsd: 30_000,
  },
  {
    providerId: "western-union",
    rateType: "standard",
    exchangeRate: 87.1,
    feeRules: [
      { upToUsd: 500, flatFeeUsd: 4.99, percentFee: 0 },
      { upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 },
    ],
    delivery: { minHours: 24, maxHours: 72, label: "1 to 3 business days" },
    minSendUsd: 1,
    maxSendUsd: 5_000,
  },
  {
    providerId: "xoom",
    rateType: "standard",
    exchangeRate: 87.2,
    feeRules: [
      { upToUsd: 1000, flatFeeUsd: 4.99, percentFee: 0 },
      { upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 },
    ],
    delivery: { minHours: 0.25, maxHours: 2, label: "Minutes to 2 hours" },
    minSendUsd: 10,
    maxSendUsd: 25_000,
  },
  {
    providerId: "ria",
    rateType: "standard",
    exchangeRate: 87.3,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 2.99, percentFee: 0 }],
    delivery: { minHours: 24, maxHours: 48, label: "1 to 2 business days" },
    minSendUsd: 1,
    maxSendUsd: 10_000,
  },
  {
    // Demo values only. Not taken from ICICI's site or confirmed by ICICI.
    providerId: "icici-money2india",
    rateType: "standard",
    exchangeRate: 87.55,
    feeRules: [
      { upToUsd: 1000, flatFeeUsd: 3.0, percentFee: 0 },
      { upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 },
    ],
    delivery: { minHours: 2, maxHours: 24, label: "Same day to 1 business day" },
    minSendUsd: 1,
    maxSendUsd: 25_000,
  },
];

const promoOffers: RateOffer[] = [
  {
    providerId: "remitly",
    rateType: "promo",
    exchangeRate: 89.1,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: { minHours: 0.25, maxHours: 4, label: "Minutes to a few hours" },
    minSendUsd: 1,
    maxSendUsd: 500,
    conditions: "New customers, first transfer only, up to $500 (demo terms).",
  },
  {
    providerId: "western-union",
    rateType: "promo",
    exchangeRate: 87.6,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: { minHours: 24, maxHours: 72, label: "1 to 3 business days" },
    minSendUsd: 1,
    maxSendUsd: 5_000,
    conditions: "New customers, first online transfer only (demo terms).",
  },
  {
    providerId: "ria",
    rateType: "promo",
    exchangeRate: 88.4,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: { minHours: 24, maxHours: 48, label: "1 to 2 business days" },
    minSendUsd: 1,
    maxSendUsd: 1_000,
    conditions: "New customers, first transfer only, up to $1,000 (demo terms).",
  },
  {
    providerId: "icici-money2india",
    rateType: "promo",
    exchangeRate: 87.85,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: { minHours: 2, maxHours: 24, label: "Same day to 1 business day" },
    minSendUsd: 1,
    maxSendUsd: 2_500,
    conditions: "Promotional code, first transfer only, up to $2,500 (demo terms).",
  },
];

export const DEMO_SNAPSHOT: PricingSnapshot = {
  corridor: "USD-INR",
  source: "demo",
  sourceLabel: "Demonstration data, not live prices",
  asOf: DEMO_DATA_PREPARED_AT,
  midMarketRate: DEMO_MID_MARKET_RATE,
  offers: [...standardOffers, ...promoOffers],
};
