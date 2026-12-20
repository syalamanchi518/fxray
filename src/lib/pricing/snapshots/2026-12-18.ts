import type { DeliveryEstimate, PricingSnapshot, RateOffer } from "../../types";

/**
 * VERIFIED SNAPSHOT: December 18, 2026.
 *
 * Every number here was read by hand from the provider's own public website,
 * the same way any visitor would see it, for a $1,000 transfer paid from a US
 * bank account and delivered to a bank account in India. The raw readings are
 * kept in data/snapshots/2026-12-18-usd-inr.tsv.
 *
 * Known limits, also shown to users:
 * - Prices were checked at $1,000 only. At other amounts the site reuses the
 *   same rate and fee, which real providers may not do.
 * - The time of day was not recorded, only the date.
 * - Sending limits were not checked; the site's own $1 to $50,000 range is used,
 *   except Ria, whose page stated a $49,999 maximum.
 * - Western Union, Xoom (standard rate) and ICICI (fee) could not be read, so they
 *   are listed as "not checked" instead of being guessed.
 *
 * To add a new snapshot: copy this file, rename it to the new date, replace the
 * numbers with new readings, and point verifiedSnapshotSource.ts at it.
 */

/**
 * Reference mid-market rate: the European Central Bank's USD to INR reference
 * rate for Dec 18, 2026 (via frankfurter.dev). We use an independent source on
 * purpose: if we used one provider's own "mid-market" rate, that provider would
 * show zero markup by definition.
 */
export const SNAPSHOT_2026_12_18_MID_RATE = 92.31;

const NOT_RECORDED: DeliveryEstimate = {
  // A large number so "fastest delivery" sorts unknown speeds last.
  minHours: 9999,
  maxHours: 9999,
  label: "Not recorded",
};

const WISE_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 24, label: "Same day (site said \"in seconds\")" };
const RIA_DELIVERY: DeliveryEstimate = { minHours: 96, maxHours: 96, label: "Up to 4 days (bank payment)" };

const MAX = 50_000;

const standardOffers: RateOffer[] = [
  {
    providerId: "wise",
    rateType: "standard",
    exchangeRate: 92.3,
    // Wise showed $2.91 after a $3.95 first-time discount, so the regular fee was $6.86.
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 6.86, percentFee: 0 }],
    delivery: WISE_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
  },
  {
    providerId: "remitly",
    rateType: "standard",
    // Remitly's "Everyday rate" when paying by bank account.
    exchangeRate: 91.99,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: NOT_RECORDED,
    minSendUsd: 1,
    maxSendUsd: MAX,
  },
  {
    providerId: "ria",
    rateType: "standard",
    exchangeRate: 92.02,
    // Shown as the regular fee for bank payment. Assumed to come out of the amount sent.
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0.99, percentFee: 0 }],
    delivery: RIA_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: 49_999,
  },
];

const promoOffers: RateOffer[] = [
  {
    providerId: "wise",
    rateType: "promo",
    exchangeRate: 92.3,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 2.91, percentFee: 0 }],
    delivery: WISE_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First-time customers only. Same rate, with a $3.95 fee discount on a $1,000 transfer.",
  },
  {
    providerId: "remitly",
    rateType: "promo",
    exchangeRate: 92.69,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: NOT_RECORDED,
    minSendUsd: 1,
    maxSendUsd: 6_000,
    conditions: "New customers only, one per customer. The welcome rate applies to the first $6,000.",
  },
  {
    providerId: "ria",
    rateType: "promo",
    exchangeRate: 93.0156,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: RIA_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: 49_999,
    conditions: "First transfer only, with promo code HELLORIA. No fee.",
  },
];

export const SNAPSHOT_2026_12_18: PricingSnapshot = {
  corridor: "USD-INR",
  source: "verified-snapshot",
  sourceLabel: "Prices checked by hand on each provider's website, December 18, 2026",
  // Date only: the time of day was not recorded.
  asOf: "2026-12-18",
  midMarketRate: SNAPSHOT_2026_12_18_MID_RATE,
  midMarketSource: "European Central Bank reference rate for December 18, 2026",
  checkedAmountUsd: 1000,
  offers: [...standardOffers, ...promoOffers],
  notChecked: [
    {
      providerId: "western-union",
      reason: "Western Union's website did not load when we checked, so no prices were recorded.",
    },
    {
      providerId: "xoom",
      reason:
        "Xoom showed only a first-time rate (91.9041 INR per USD, $0 fee paying by bank). Its regular rate was not shown, so it is not ranked.",
    },
    {
      providerId: "icici-money2india",
      reason:
        "ICICI publishes its rate (91.78 INR per USD for up to $5,000), but its fee and delivery time appear only after logging in, so it is not ranked.",
    },
  ],
};
