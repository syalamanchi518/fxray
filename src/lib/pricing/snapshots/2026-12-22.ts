import { DELIVERY_NOT_STATED_HOURS } from "../../calc";
import type { DeliveryEstimate, FeeRule, PricingSnapshot, RateOffer } from "../../types";

/**
 * VERIFIED SNAPSHOT: December 22, 2026, 5:45 to 5:52 pm Eastern.
 *
 * Read from each provider's own public page, not logged in, for $1,000. Raw
 * readings with times: data/snapshots/2026-12-22-readings.md.
 * All ranked providers were read again when Crobo was added, so the ranking
 * compares prices from the same few minutes.
 *
 * The same limits as earlier snapshots apply (one amount checked, sending limits
 * not checked except Ria's and Western Union's). See `notes` for Crobo and MoneyGram.
 *
 * Added December 24 from the providers' own pages (prices unchanged): delivery
 * times for Remitly, MoneyGram and Xoom, and Western Union's "New customer offer" label.
 */

/** Xe mid-market rate at 22:51 UTC (5:51 pm Eastern). Independent of every ranked provider. */
export const SNAPSHOT_2026_12_22_MID_RATE = 92.7518;

const NOT_SHOWN: DeliveryEstimate = {
  // A large number so "fastest delivery" sorts unknown speeds last.
  minHours: DELIVERY_NOT_STATED_HOURS,
  maxHours: DELIVERY_NOT_STATED_HOURS,
  label: "Not shown",
};
const WISE_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 24, label: "Same day, often in seconds" };
const WU_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 96, label: "0-4 business days", note: "Real time by debit card ($0 fee)" };
const RIA_DELIVERY: DeliveryEstimate = { minHours: 96, maxHours: 96, label: "Up to 4 days", note: "Under 1 hour by debit card ($7.99 fee)" };

const REMITLY_DELIVERY: DeliveryEstimate = { minHours: 72, maxHours: 144, label: "3-6 days", note: "Faster by card" };
// "At least 3 business days" has no upper limit, so it sorts after every time that has one.
const MONEYGRAM_DELIVERY: DeliveryEstimate = {
  minHours: 72,
  maxHours: DELIVERY_NOT_STATED_HOURS - 1,
  label: "At least 3 business days",
};
// Crobo's app listing advertises "seconds", but nothing ties that speed to the rate shown, so it never wins "fastest".
const CROBO_DELIVERY: DeliveryEstimate = {
  ...NOT_SHOWN,
  label: "Not confirmed",
  note: "Advertises \"in seconds\", but not for a specific rate",
};

const MAX = 50_000;
const flatFee = (usd: number): FeeRule[] => [{ upToUsd: Infinity, flatFeeUsd: usd, percentFee: 0 }];

const standardOffers: RateOffer[] = [
  { providerId: "western-union", rateType: "standard", exchangeRate: 92.2704, feeRules: flatFee(0), delivery: WU_DELIVERY, minSendUsd: 1, maxSendUsd: MAX },
  // $2.91 shown after a $3.95 first-time discount, so the regular fee was $6.86.
  { providerId: "wise", rateType: "standard", exchangeRate: 92.7914, feeRules: flatFee(6.86), delivery: WISE_DELIVERY, minSendUsd: 1, maxSendUsd: MAX },
  { providerId: "remitly", rateType: "standard", exchangeRate: 92.41, feeRules: flatFee(0), delivery: REMITLY_DELIVERY, minSendUsd: 1, maxSendUsd: MAX },
  { providerId: "ria", rateType: "standard", exchangeRate: 92.42, feeRules: flatFee(0.99), delivery: RIA_DELIVERY, minSendUsd: 1, maxSendUsd: 49_999 },
  // The crossed-out rate and fee. MoneyGram displays this rate to two decimals only.
  { providerId: "moneygram", rateType: "standard", exchangeRate: 92.44, feeRules: flatFee(1.99), delivery: MONEYGRAM_DELIVERY, minSendUsd: 1, maxSendUsd: MAX },
  // The crossed-out rate, which Crobo labels "previously". Displayed to two decimals only.
  { providerId: "crobo", rateType: "standard", exchangeRate: 92.75, feeRules: flatFee(0), delivery: CROBO_DELIVERY, minSendUsd: 1, maxSendUsd: MAX },
];

const promoOffers: RateOffer[] = [
  {
    providerId: "western-union",
    rateType: "promo",
    exchangeRate: 93.3164,
    feeRules: flatFee(0),
    delivery: WU_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "New customers only: Western Union's India page labels it \"New customer offer\". No fee.",
  },
  {
    providerId: "wise",
    rateType: "promo",
    exchangeRate: 92.7914,
    feeRules: flatFee(2.91),
    delivery: WISE_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First-time customers only. Same rate, with a $3.95 fee discount on a $1,000 transfer.",
  },
  {
    providerId: "remitly",
    rateType: "promo",
    exchangeRate: 93.1,
    feeRules: flatFee(0),
    delivery: REMITLY_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: 6_000,
    conditions: "New customers only, one per customer. The welcome rate applies to the first $6,000.",
  },
  {
    providerId: "xoom",
    rateType: "promo",
    exchangeRate: 92.5862,
    feeRules: flatFee(0),
    delivery: NOT_SHOWN,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First transfer only. $0 fee paying from a bank account. Xoom's regular rate is shown only after sign-up.",
  },
  {
    providerId: "ria",
    rateType: "promo",
    exchangeRate: 93.4849,
    feeRules: flatFee(0),
    delivery: RIA_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: 49_999,
    conditions: "First transfer only, with promo code HELLORIA. No fee.",
  },
  {
    providerId: "moneygram",
    rateType: "promo",
    // Displayed as 93.58; the page's 93,578.50 INR for $1,000 gives the full rate.
    exchangeRate: 93.5785,
    feeRules: flatFee(0),
    delivery: MONEYGRAM_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "First online transfer only. No fee. Credit card payments are excluded.",
  },
  {
    providerId: "crobo",
    rateType: "promo",
    exchangeRate: 93.25,
    feeRules: flatFee(0),
    delivery: CROBO_DELIVERY,
    minSendUsd: 1,
    maxSendUsd: MAX,
    conditions: "New customers only. No fee. Crobo's page does not say how much or how many transfers it covers.",
  },
];

export const SNAPSHOT_2026_12_22: PricingSnapshot = {
  corridor: "USD-INR",
  source: "verified-snapshot",
  sourceLabel: "Prices checked by hand on each provider's website, December 22, 2026",
  asOf: "2026-12-22T22:45:00Z",
  checkedTimeLabel: "between 5:45 and 5:52 pm Eastern time",
  midMarketRate: SNAPSHOT_2026_12_22_MID_RATE,
  midMarketSource: "Xe mid-market rate at 5:51 pm Eastern, December 22, 2026",
  checkedAmountUsd: 1000,
  notes: [
    "MoneyGram's page shows one fee without saying which payment method it is for, so its fee may differ when you pay from a bank account.",
    "Crobo's regular rate is the crossed-out one its page labels \"previously\", next to its new-customer rate. Crobo advertises transfers \"in seconds\" but doesn't say how fast the money arrives at that rate, so check both in its app before you send.",
  ],
  offers: [...standardOffers, ...promoOffers],
  notChecked: [
    {
      providerId: "xoom",
      reason:
        "Shows its regular rate only after sign-up, so it isn't ranked. Its first-time rate on December 22 was 92.5862 INR per USD with no fee. Its page says bank deposits typically arrive in minutes.",
    },
    {
      providerId: "icici-money2india",
      reason:
        "Shows its fee only to logged-in customers, so it isn't ranked. Its published rate on December 22 was 92.34 INR per USD for up to $5,000.",
    },
  ],
};
