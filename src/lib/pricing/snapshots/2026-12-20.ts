import type { DeliveryEstimate, PricingSnapshot, RateOffer } from "../../types";

/**
 * VERIFIED SNAPSHOT: December 20, 2026, 6:27 to 6:33 pm Eastern.
 *
 * Every number was read by hand from the provider's own public website, not
 * logged in, for a $1,000 transfer paid from a US bank account and delivered to
 * a bank account in India. Raw readings, with the time of each one, are in
 * data/snapshots/2026-12-20-readings.md.
 *
 * Known limits, also shown to users:
 * - Prices were checked at $1,000 only. At other amounts the site reuses the same
 *   rate and fee, which real providers may not do (Ria's rate, for example, was
 *   different at $500).
 * - Sending limits were not checked; the site's own $1 to $50,000 range is used,
 *   except Ria ($49,999, stated on its page).
 * - Xoom shows only its first-time rate publicly, and ICICI shows its fee only
 *   after login, so neither can be ranked.
 */

/**
 * Reference mid-market rate: Xe's mid-market rate at 23:33 UTC (6:33 pm Eastern),
 * read right after the provider quotes. We did not use the European Central Bank
 * rate this time because the ECB does not publish on weekends. Xe is independent
 * of every provider ranked here, so no ranked provider gets zero markup by definition.
 */
export const SNAPSHOT_2026_12_20_MID_RATE = 92.3479;

const NOT_SHOWN: DeliveryEstimate = {
  // A large number so "fastest delivery" sorts unknown speeds last.
  minHours: 9999,
  maxHours: 9999,
  label: "Not shown by provider",
};
const WISE_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 24, label: "Same day (site said \"in seconds\")" };
const WU_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 96, label: "0 to 4 business days" };
const RIA_DELIVERY: DeliveryEstimate = { minHours: 96, maxHours: 96, label: "Up to 4 days" };

const MAX = 50_000;

const standardOffers: RateOffer[] = [
  {
    providerId: "western-union",
    rateType: "standard",
    // The crossed-out rate on Western Union's quote.
    exchangeRate: 91.8867,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: WU_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
  },
  {
    providerId: "wise",
    rateType: "standard",
    exchangeRate: 92.224,
    // Wise showed $2.91 after a $3.95 first-time discount, so the regular fee was $6.86.
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 6.86, percentFee: 0 }],
    delivery: WISE_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
  },
  {
    providerId: "remitly",
    rateType: "standard",
    // Remitly's "Everyday rate" with the Welcome rate switch off, paying by bank account.
    exchangeRate: 92.03,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: NOT_SHOWN,
    minSendUsd: 1,
    maxSendUsd: MAX,
  },
  {
    providerId: "ria",
    rateType: "standard",
    exchangeRate: 92.04,
    // The crossed-out regular fee for bank payment. Assumed to come out of the amount sent.
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0.99, percentFee: 0 }],
    delivery: RIA_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: 49_999,
  },
];

const promoOffers: RateOffer[] = [
  {
    providerId: "western-union",
    rateType: "promo",
    exchangeRate: 92.9284,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: WU_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "Shown as a discounted rate over the crossed-out regular rate. Western Union's page did not say who qualifies.",
  },
  {
    providerId: "wise",
    rateType: "promo",
    exchangeRate: 92.224,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 2.91, percentFee: 0 }],
    delivery: WISE_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First-time customers only. Same rate, with a $3.95 fee discount on a $1,000 transfer.",
  },
  {
    providerId: "remitly",
    rateType: "promo",
    exchangeRate: 92.72,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: NOT_SHOWN,
    minSendUsd: 1,
    maxSendUsd: 6_000,
    conditions: "New customers only, one per customer. The welcome rate applies to the first $6,000.",
  },
  {
    providerId: "xoom",
    rateType: "promo",
    exchangeRate: 92.1116,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: NOT_SHOWN,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First transfer only. $0 fee paying from a bank account. Xoom's regular rate is shown only after sign-up.",
  },
  {
    providerId: "ria",
    rateType: "promo",
    exchangeRate: 93.0768,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: 0, percentFee: 0 }],
    delivery: RIA_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: 49_999,
    conditions: "First transfer only, with promo code HELLORIA. No fee.",
  },
];

export const SNAPSHOT_2026_12_20: PricingSnapshot = {
  corridor: "USD-INR",
  source: "verified-snapshot",
  sourceLabel: "Prices checked by hand on each provider's website, December 20, 2026",
  // 6:27 pm Eastern (EST, UTC-5), when the first price was read.
  asOf: "2026-12-20T23:27:00Z",
  checkedTimeLabel: "between 6:27 and 6:33 pm Eastern time",
  midMarketRate: SNAPSHOT_2026_12_20_MID_RATE,
  midMarketSource: "Xe mid-market rate at 6:33 pm Eastern, December 20, 2026",
  checkedAmountUsd: 1000,
  offers: [...standardOffers, ...promoOffers],
  notChecked: [
    {
      providerId: "xoom",
      reason:
        "Shows its regular rate only after sign-up, so it isn't ranked. Its first-time rate is listed under promotions.",
    },
    {
      providerId: "icici-money2india",
      reason:
        "Shows its fee only to logged-in customers, so it isn't ranked. Its published rate on December 20 was 91.87 INR per USD for up to $5,000.",
    },
  ],
};
