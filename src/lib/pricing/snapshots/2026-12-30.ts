import { DELIVERY_NOT_STATED_HOURS } from "../../calc";
import type { AmountCheck, DeliveryEstimate, FeeRule, PricingSnapshot, ProviderId, RateOffer } from "../../types";

/**
 * VERIFIED SNAPSHOT: December 30, 2026, 10:09 to 10:15 pm Eastern.
 *
 * All 11 providers read in the same few minutes, at $200, $1,000 and $5,000. The
 * one exception is ICICI's fee, which is visible only after login and is from
 * December 28. Raw readings with times: data/snapshots/2026-12-30-readings.md.
 *
 * Fees: some providers add the fee on top ($200 plus $3.99). We record the fee
 * as charged, and calc.ts takes it out of the total you pay, the same way for everyone.
 */

/** Xe mid-market rate at 03:08 UTC on December 31 (10:08 pm Eastern on the 30th). Independent of every ranked provider. */
export const SNAPSHOT_2026_12_30_MID_RATE = 93.89336924;

const NOT_SHOWN: DeliveryEstimate = {
  // A large number so "fastest delivery" sorts unknown speeds last.
  minHours: DELIVERY_NOT_STATED_HOURS,
  maxHours: DELIVERY_NOT_STATED_HOURS,
  label: "Not shown",
};
const WISE_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 24, label: "Same day, often in seconds" };
// Its fee details list a "wire transfer fee" at $5,000, so this price is not for ACH.
const WISE_5000_DELIVERY: DeliveryEstimate = {
  minHours: 0,
  maxHours: 30,
  label: "By the next day",
  note: "Price is for paying by wire transfer, not ACH",
};
const WU_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 96, label: "0-4 business days", note: "Real time by debit card ($0 fee)" };
const RIA_DELIVERY: DeliveryEstimate = { minHours: 96, maxHours: 96, label: "Up to 4 days" };
// Not on the price pages. Both times come from other pages of their sites (see 2026-12-22-readings.md).
const REMITLY_DELIVERY: DeliveryEstimate = { minHours: 72, maxHours: 144, label: "3-6 days", note: "Faster by card" };
const MONEYGRAM_DELIVERY: DeliveryEstimate = {
  minHours: 72,
  maxHours: DELIVERY_NOT_STATED_HOURS - 1,
  label: "At least 3 business days",
};
const CROBO_DELIVERY: DeliveryEstimate = {
  minHours: 72,
  maxHours: 120,
  label: "3-5 business days (Crobo Max)",
  note: "Confirmed by Crobo support, Dec 26, 2026. Crobo Instant takes about 15 minutes, but we haven't checked its rate.",
};
// From Unplex's FAQ: "1 to 4 business days depending on your transaction history".
const UNPLEX_DELIVERY: DeliveryEstimate = { minHours: 24, maxHours: 96, label: "1-4 business days" };
// The page offered one account "Express Delivery" but gave no general time, so ICICI can't win "fastest".
const ICICI_DELIVERY: DeliveryEstimate = { ...NOT_SHOWN, note: "Some accounts qualify for delivery within 4 hours" };

/** Tonight's public rate, with the fee one existing customer's account showed on December 28. */
const ICICI_NOTE: Partial<RateOffer> = { paymentException: "not-shown", priceNote: "Fee seen in one customer's account on Dec 28; yours may differ" };

const MAX = 50_000;
const flatFee = (usd: number): FeeRule[] => [{ upToUsd: Infinity, flatFeeUsd: usd, percentFee: 0 }];

const standard = (
  providerId: ProviderId,
  exchangeRate: number,
  feeUsd: number,
  delivery: DeliveryEstimate,
  extra: Partial<RateOffer> = {},
): RateOffer => ({
  providerId,
  rateType: "standard",
  exchangeRate,
  feeRules: flatFee(feeUsd),
  delivery,
  minSendUsd: 1,
  maxSendUsd: MAX,
  ...extra,
});
const promo = (
  providerId: ProviderId,
  exchangeRate: number,
  feeUsd: number,
  delivery: DeliveryEstimate,
  conditions: string,
  extra: Partial<RateOffer> = {},
): RateOffer => ({ ...standard(providerId, exchangeRate, feeUsd, delivery, extra), rateType: "promo", conditions });

/** MoneyGram's page doesn't say which payment method its fee is for. */
const NOT_STATED: Partial<RateOffer> = { paymentException: "not-shown" };
const RIA_LIMIT = { maxSendUsd: 49_999 };
const WU_NEW = "New customers only. No fee.";
const REMITLY_NEW = "New customers only, one per customer. No fee. The welcome rate applies to the first $6,000 (terms last read December 28).";
const RIA_NEW = "First transfer only. No fee.";
const MONEYGRAM_NEW = "First transfer only. No fee.";
const XOOM_NEW =
  "First transfer only. Xoom advertises no transfer fee on eligible transactions; confirm the fee before you pay. Its regular rate is shown only after sign-up.";

/** Unplex, Crobo and LemFi showed the same rates at all three amounts. */
const sameAtEveryAmount: RateOffer[] = [
  // The rate its page labels "To NRE & Others". The higher "To Self" rate (94.40) is
  // only for your own NRO or savings account, so it is not what family receives.
  standard("unplex", 93.3, 0, UNPLEX_DELIVERY, { priceNote: "Rate for sending to family; your own account gets more" }),
  // The crossed-out rate, which Crobo labels "previously". Same treatment as in earlier snapshots.
  standard("crobo", 93.86, 0, CROBO_DELIVERY, { priceNote: "Uses a rate Crobo's page labels \"previously\"" }),
  promo("crobo", 94.36, 0, CROBO_DELIVERY, "New customers only. No fee. Crobo's page does not say how much or how many transfers it covers."),
  promo(
    "lemfi",
    93.88,
    0,
    NOT_SHOWN,
    "LemFi's page crosses out 93.53 next to this rate and doesn't say who gets it. It advertises zero transfer fees, but its calculator doesn't show the fee. A separate $5.00 LemFi Cash credit is not included.",
    { eligibilityUnclear: true },
  ),
];

const AT_200: AmountCheck = {
  amountUsd: 200,
  offers: [
    standard("wise", 93.88, 2.16, WISE_DELIVERY),
    standard("remitly", 93.3, 3.99, REMITLY_DELIVERY),
    standard("western-union", 93.214, 1.99, WU_DELIVERY),
    standard("ria", 92.69, 1.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 93.23, 1.99, MONEYGRAM_DELIVERY, NOT_STATED),
    standard("icici-money2india", 93.03, 4, ICICI_DELIVERY, ICICI_NOTE),
    promo("wise", 93.88, 0, WISE_DELIVERY, "First-time customers only. Same rate, with the $2.16 fee removed on a $200 transfer."),
    promo("remitly", 94.09, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.2708, 0, WU_DELIVERY, WU_NEW),
    promo("ria", 94.44393, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    // The page's 94,539.50 INR for $1,000 gives the full rate.
    promo("moneygram", 94.5395, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW, NOT_STATED),
    promo("xoom", 93.4375, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

const AT_1000: AmountCheck = {
  amountUsd: 1000,
  offers: [
    // $2.91 shown after a $3.94 first-time discount, so the regular fee was $6.85.
    standard("wise", 93.88, 6.85, WISE_DELIVERY),
    standard("remitly", 93.39, 0, REMITLY_DELIVERY),
    standard("western-union", 93.214, 0, WU_DELIVERY),
    standard("ria", 93.09, 0.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 93.28, 1.99, MONEYGRAM_DELIVERY, NOT_STATED),
    standard("icici-money2india", 93.03, 0, ICICI_DELIVERY, ICICI_NOTE),
    promo("wise", 93.88, 2.91, WISE_DELIVERY, "First-time customers only. Same rate, with a $3.94 fee discount on a $1,000 transfer."),
    promo("remitly", 94.09, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.2708, 0, WU_DELIVERY, WU_NEW),
    promo("ria", 94.44393, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    promo("moneygram", 94.5395, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW, NOT_STATED),
    promo("xoom", 93.4761, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

const AT_5000: AmountCheck = {
  amountUsd: 5000,
  offers: [
    // No first-time discount was shown at this amount, so Wise has no new-customer offer here.
    standard("wise", 93.88, 27.99, WISE_5000_DELIVERY, { paymentException: "wire" }),
    standard("remitly", 93.43, 0, REMITLY_DELIVERY),
    standard("western-union", 93.3077, 0, WU_DELIVERY),
    standard("ria", 93.09, 0.99, RIA_DELIVERY, RIA_LIMIT),
    // Shown as "93.28", for everyone. The page's 466,377.00 INR gives the full rate.
    standard("moneygram", 93.2754, 3.99, MONEYGRAM_DELIVERY, NOT_STATED),
    standard("icici-money2india", 93.03, 0, ICICI_DELIVERY, ICICI_NOTE),
    promo("remitly", 94.09, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.2708, 0, WU_DELIVERY, WU_NEW),
    // The welcome rate is lower at this amount.
    promo("ria", 94.021204, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    // No special rate at this amount: new customers only save the $3.99 fee.
    promo("moneygram", 93.2754, 0, MONEYGRAM_DELIVERY, "First transfer only. Same rate, with the $3.99 fee removed.", NOT_STATED),
    promo("xoom", 93.476, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

export const SNAPSHOT_2026_12_30: PricingSnapshot = {
  corridor: "USD-INR",
  source: "verified-snapshot",
  sourceLabel: "Prices checked by hand on each provider's website, December 30, 2026",
  // 10:09 pm Eastern on December 30 is already December 31 in UTC.
  asOf: "2026-12-31T03:09:00Z",
  checkedTimeLabel: "between 10:09 and 10:15 pm Eastern time",
  midMarketRate: SNAPSHOT_2026_12_30_MID_RATE,
  midMarketSource: "Xe mid-market rate at 10:08 pm Eastern, December 30, 2026",
  // The $1,000 check is the main one, so it can be compared with every earlier snapshot.
  checkedAmountUsd: AT_1000.amountUsd,
  offers: AT_1000.offers,
  amountChecks: [AT_200, AT_1000, AT_5000],
  notes: [
    "Some providers add their fee on top of the amount you type on their site. Here the amount you enter is everything you pay, fee included, so our rupee amounts can be a little lower than the ones on their pages.",
    "Unplex has two rates. We rank it by the one for sending to family or an NRE account (93.30). Sending to your own NRO or savings account in India gets 94.40, which its FAQ says goes through stablecoins (digital dollars). First-time users may get 103 on the first $100 only; its page doesn't say which rate the rest gets, so we don't work out a total.",
    "Crobo's regular rate is the crossed-out one its page labels \"previously\", next to its new-customer rate. It may not be what an existing customer gets today, so check in the app before you send.",
    "Western Union's price is from its send-money form, where you see it before paying. On December 28 its homepage showed a lower regular rate at the same minute.",
    "At $5,000, Wise's price is for paying by wire transfer instead of ACH.",
    "MoneyGram's page doesn't say which payment method its fee is for, so its fee may differ when you pay from a bank account.",
    "ICICI Money2India's rate is the public one from December 30. It shows its fee only after login, so the fee is the one we saw in one existing customer's account on December 28. It may differ for other accounts. The payment method wasn't shown.",
  ],
  partialOffers: {
    unplex: "₹103 per $1, first $100 only",
    xpat: "₹102 per $1, first $100 only",
  },
  // Unplex's "To Self" and Xpat's "Prime". Both the same at every amount, with no fee.
  ownAccountRates: { unplex: 94.4, xpat: 93.9 },
  offerLimitsUsd: { remitly: 6000 },
  notChecked: [
    {
      providerId: "xpat",
      reason:
        "Its public calculator shows only the \"Prime\" rate (93.90, no fee), which is for sending to your own account in India. The rate for sending to family isn't shown, so it isn't ranked.",
    },
    {
      providerId: "lemfi",
      reason:
        "Its calculator doesn't show a fee or say who gets its 93.88 rate (93.53 is crossed out next to it), so it isn't ranked. LemFi advertises zero transfer fees.",
    },
    {
      providerId: "xoom",
      reason:
        "Shows its regular rate only after sign-up, so it isn't ranked. Its first-time rate on December 30 was 93.44 to 93.48 INR per USD. Its page says deposits to major banks take minutes under ₹5 lakh, otherwise up to 2 hours.",
    },
  ],
};
