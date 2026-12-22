import type { DeliveryEstimate, FeeRule, PricingSnapshot, RateOffer } from "../../types";

/**
 * VERIFIED SNAPSHOT: December 21, 2026, 6:50 to 7:00 pm Eastern.
 *
 * Read from each provider's own public page, not logged in, for $1,000. Raw
 * readings with times: data/snapshots/2026-12-21-readings.md.
 * All providers were read again when MoneyGram was added, because ranking one
 * provider's price from today against others from yesterday would be unfair.
 *
 * The same limits as earlier snapshots apply (one amount checked, sending limits
 * not checked except Ria's). MoneyGram's payment method is not stated; see `notes`.
 */

/** Xe mid-market rate at 23:58 UTC (6:58 pm Eastern). Independent of every ranked provider. */
export const SNAPSHOT_2026_12_21_MID_RATE = 92.3925;

const NOT_SHOWN: DeliveryEstimate = {
  // A large number so "fastest delivery" sorts unknown speeds last.
  minHours: 9999,
  maxHours: 9999,
  label: "Not shown",
};
const WISE_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 24, label: "Same day" };
const WU_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 96, label: "0-4 business days" };
const RIA_DELIVERY: DeliveryEstimate = { minHours: 96, maxHours: 96, label: "Up to 4 days" };

const MAX = 50_000;
const flatFee = (usd: number): FeeRule[] => [{ upToUsd: Infinity, flatFeeUsd: usd, percentFee: 0 }];

const standardOffers: RateOffer[] = [
  { providerId: "western-union", rateType: "standard", exchangeRate: 91.9095, feeRules: flatFee(0), delivery: WU_DELIVERY, minSendUsd: 1, maxSendUsd: MAX },
  // $2.91 shown after a $3.95 first-time discount, so the regular fee was $6.86.
  { providerId: "wise", rateType: "standard", exchangeRate: 92.3639, feeRules: flatFee(6.86), delivery: WISE_DELIVERY, minSendUsd: 1, maxSendUsd: MAX },
  { providerId: "remitly", rateType: "standard", exchangeRate: 92.09, feeRules: flatFee(0), delivery: NOT_SHOWN, minSendUsd: 1, maxSendUsd: MAX },
  { providerId: "ria", rateType: "standard", exchangeRate: 92.102, feeRules: flatFee(0.99), delivery: RIA_DELIVERY, minSendUsd: 1, maxSendUsd: 49_999 },
  // The crossed-out rate and fee. MoneyGram displays this rate to two decimals only.
  { providerId: "moneygram", rateType: "standard", exchangeRate: 92.0, feeRules: flatFee(1.99), delivery: NOT_SHOWN, minSendUsd: 1, maxSendUsd: MAX },
];

const promoOffers: RateOffer[] = [
  {
    providerId: "western-union",
    rateType: "promo",
    exchangeRate: 92.9514,
    feeRules: flatFee(0),
    delivery: WU_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    eligibilityUnclear: true,
    conditions:
      "Shown as a discounted rate over the crossed-out regular rate. Western Union's page did not say who qualifies.",
  },
  {
    providerId: "wise",
    rateType: "promo",
    exchangeRate: 92.3639,
    feeRules: flatFee(2.91),
    delivery: WISE_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First-time customers only. Same rate, with a $3.95 fee discount on a $1,000 transfer.",
  },
  {
    providerId: "remitly",
    rateType: "promo",
    exchangeRate: 92.79,
    feeRules: flatFee(0),
    delivery: NOT_SHOWN,
    minSendUsd: 1,
    maxSendUsd: 6_000,
    conditions: "New customers only, one per customer. The welcome rate applies to the first $6,000.",
  },
  {
    providerId: "xoom",
    rateType: "promo",
    exchangeRate: 92.1752,
    feeRules: flatFee(0),
    delivery: NOT_SHOWN,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First transfer only. $0 fee paying from a bank account. Xoom's regular rate is shown only after sign-up.",
  },
  {
    providerId: "ria",
    rateType: "promo",
    exchangeRate: 93.1279,
    feeRules: flatFee(0),
    delivery: RIA_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: 49_999,
    conditions: "First transfer only, with promo code HELLORIA. No fee.",
  },
  {
    providerId: "moneygram",
    rateType: "promo",
    exchangeRate: 93.224,
    feeRules: flatFee(0),
    delivery: NOT_SHOWN,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First online transfer only. No fee. Credit card payments are excluded.",
  },
];

export const SNAPSHOT_2026_12_21: PricingSnapshot = {
  corridor: "USD-INR",
  source: "verified-snapshot",
  sourceLabel: "Prices checked by hand on each provider's website, December 21, 2026",
  asOf: "2026-12-21T23:50:00Z",
  checkedTimeLabel: "between 6:50 and 7:00 pm Eastern time",
  midMarketRate: SNAPSHOT_2026_12_21_MID_RATE,
  midMarketSource: "Xe mid-market rate at 6:58 pm Eastern, December 21, 2026",
  checkedAmountUsd: 1000,
  notes: [
    "MoneyGram's page shows one fee without saying which payment method it is for, so its fee may differ when you pay from a bank account.",
  ],
  offers: [...standardOffers, ...promoOffers],
  notChecked: [
    {
      providerId: "xoom",
      reason:
        "Shows its regular rate only after sign-up, so it isn't ranked. Its first-time rate on December 21 was 92.1752 INR per USD with no fee.",
    },
    {
      providerId: "icici-money2india",
      reason:
        "Shows its fee only to logged-in customers, so it isn't ranked. Its published rate on December 21 was 91.93 INR per USD for up to $5,000.",
    },
  ],
};
