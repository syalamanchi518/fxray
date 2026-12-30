import { DELIVERY_NOT_STATED_HOURS } from "../../calc";
import type { AmountCheck, DeliveryEstimate, FeeRule, PricingSnapshot, ProviderId, RateOffer } from "../../types";

/**
 * VERIFIED SNAPSHOT: December 29, 2026, 8:26 to 8:34 pm Eastern.
 *
 * Adds Unplex and Xpat. Every other provider was read again in the same few
 * minutes, so the ranking never mixes prices from different days. The one
 * exception is ICICI's fee, which is visible only after login and is from
 * December 28. Raw readings with times: data/snapshots/2026-12-29-readings.md.
 *
 * Fees: some providers add the fee on top ($200 plus $3.99). We record the fee
 * as charged, and calc.ts takes it out of the total you pay, the same way for everyone.
 */

/** Xe mid-market rate at 01:26 UTC on December 30 (8:26 pm Eastern on the 29th). Independent of every ranked provider. */
export const SNAPSHOT_2026_12_29_MID_RATE = 93.57800958;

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
const ICICI_NOTE = { priceNote: "Fee seen in one customer's account on Dec 28; yours may differ" };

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

const RIA_LIMIT = { maxSendUsd: 49_999 };
const WU_NEW = "New customers only. No fee.";
const REMITLY_NEW = "New customers only, one per customer. No fee. The welcome rate applies to the first $6,000 (terms last read December 28).";
const RIA_NEW = "First transfer only. No fee.";
const MONEYGRAM_NEW = "First transfer only. No fee.";
const XOOM_NEW =
  "First transfer only. Xoom advertises no transfer fee on eligible transactions; confirm the fee before you pay. Its regular rate is shown only after sign-up.";

/** Unplex, Crobo and LemFi showed the same rates at all three amounts. */
const sameAtEveryAmount: RateOffer[] = [
  // The rate its page labels "To NRE & Others". The higher "To Self" rate (94.56) is
  // only for your own NRO or savings account, so it is not what family receives.
  standard("unplex", 93.17, 0, UNPLEX_DELIVERY, { priceNote: "Rate for sending to family; your own account gets more" }),
  // The crossed-out rate, which Crobo labels "previously". Same treatment as in earlier snapshots.
  standard("crobo", 93.57, 0, CROBO_DELIVERY, { priceNote: "Uses a rate Crobo's page labels \"previously\"" }),
  promo("crobo", 94.07, 0, CROBO_DELIVERY, "New customers only. No fee. Crobo's page does not say how much or how many transfers it covers."),
  promo(
    "lemfi",
    93.56,
    0,
    NOT_SHOWN,
    "LemFi's page crosses out 93.36 next to this rate and doesn't say who gets it. It advertises zero transfer fees, but its calculator doesn't show the fee. A separate $5.00 LemFi Cash credit is not included.",
    { eligibilityUnclear: true },
  ),
];

const AT_200: AmountCheck = {
  amountUsd: 200,
  offers: [
    standard("wise", 93.5633, 2.16, WISE_DELIVERY),
    standard("remitly", 93.19, 3.99, REMITLY_DELIVERY),
    standard("western-union", 93.0843, 1.99, WU_DELIVERY),
    standard("ria", 93.13, 1.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 93.13, 1.99, MONEYGRAM_DELIVERY),
    standard("icici-money2india", 92.94, 4, ICICI_DELIVERY, ICICI_NOTE),
    promo("wise", 93.5633, 0, WISE_DELIVERY, "First-time customers only. Same rate, with the $2.16 fee removed on a $200 transfer."),
    promo("remitly", 93.98, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.1396, 0, WU_DELIVERY, WU_NEW),
    promo("ria", 94.2704, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    // The page's 94,363.90 INR for $1,000 gives the full rate.
    promo("moneygram", 94.3639, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW),
    promo("xoom", 93.329, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

const AT_1000: AmountCheck = {
  amountUsd: 1000,
  offers: [
    // $2.91 shown after a $3.94 first-time discount, so the regular fee was $6.85.
    standard("wise", 93.5633, 6.85, WISE_DELIVERY),
    standard("remitly", 93.29, 0, REMITLY_DELIVERY),
    standard("western-union", 93.0843, 0, WU_DELIVERY),
    standard("ria", 93.181, 0.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 93.15, 1.99, MONEYGRAM_DELIVERY),
    standard("icici-money2india", 92.94, 0, ICICI_DELIVERY, ICICI_NOTE),
    promo("wise", 93.5633, 2.91, WISE_DELIVERY, "First-time customers only. Same rate, with a $3.94 fee discount on a $1,000 transfer."),
    promo("remitly", 93.98, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.1396, 0, WU_DELIVERY, WU_NEW),
    promo("ria", 94.2704, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    promo("moneygram", 94.3639, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW),
    promo("xoom", 93.3676, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

const AT_5000: AmountCheck = {
  amountUsd: 5000,
  offers: [
    // No first-time discount was shown at this amount, so Wise has no new-customer offer here.
    standard("wise", 93.5633, 27.99, WISE_5000_DELIVERY),
    standard("remitly", 93.32, 0, REMITLY_DELIVERY),
    standard("western-union", 93.1778, 0, WU_DELIVERY),
    standard("ria", 93.181, 0.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 93.07, 3.99, MONEYGRAM_DELIVERY),
    standard("icici-money2india", 92.94, 0, ICICI_DELIVERY, ICICI_NOTE),
    promo("remitly", 93.98, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.1396, 0, WU_DELIVERY, WU_NEW),
    // The welcome rate is lower at this amount.
    promo("ria", 93.849, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    // The page's 465,879.00 INR gives the full rate.
    promo("moneygram", 93.1758, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW),
    promo("xoom", 93.3674, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

export const SNAPSHOT_2026_12_29: PricingSnapshot = {
  corridor: "USD-INR",
  source: "verified-snapshot",
  sourceLabel: "Prices checked by hand on each provider's website, December 29, 2026",
  // 8:26 pm Eastern on December 29 is already December 30 in UTC.
  asOf: "2026-12-30T01:26:00Z",
  checkedTimeLabel: "between 8:26 and 8:34 pm Eastern time",
  midMarketRate: SNAPSHOT_2026_12_29_MID_RATE,
  midMarketSource: "Xe mid-market rate at 8:26 pm Eastern, December 29, 2026",
  // The $1,000 check is the main one, so it can be compared with every earlier snapshot.
  checkedAmountUsd: AT_1000.amountUsd,
  offers: AT_1000.offers,
  amountChecks: [AT_200, AT_1000, AT_5000],
  notes: [
    "Some providers add their fee on top of the amount you type on their site. Here the amount you enter is everything you pay, fee included, so our rupee amounts can be a little lower than the ones on their pages.",
    "Unplex has two rates. We rank it by the one for sending to family or an NRE account (93.17). Sending to your own NRO or savings account in India gets 94.56, which its FAQ says goes through stablecoins (digital dollars). First-time users may get 103 on the first $100 only; its page doesn't say which rate the rest gets, so we don't work out a total.",
    "Crobo's regular rate is the crossed-out one its page labels \"previously\", next to its new-customer rate. It may not be what an existing customer gets today, so check in the app before you send.",
    "Western Union's price is from its send-money form, where you see it before paying. On December 28 its homepage showed a lower regular rate at the same minute.",
    "At $5,000, Wise's price is for paying by wire transfer instead of ACH.",
    "MoneyGram's page doesn't say which payment method its fee is for, so its fee may differ when you pay from a bank account.",
    "ICICI Money2India's rate is the public one from December 29. It shows its fee only after login, so the fee is the one we saw in one existing customer's account on December 28. It may differ for other accounts. The payment method wasn't shown.",
  ],
  partialOffers: {
    unplex: "₹103 per $1, first $100 only",
    xpat: "₹102 per $1, first $100 only",
  },
  // Unplex's "To Self" and Xpat's "Prime". Both the same at every amount, with no fee.
  ownAccountRates: { unplex: 94.56, xpat: 93.56 },
  offerLimitsUsd: { remitly: 6000 },
  notChecked: [
    {
      providerId: "xpat",
      reason:
        "Its public calculator shows only the \"Prime\" rate (93.56, no fee), which is for sending to your own account in India. The rate for sending to family isn't shown, so it isn't ranked.",
    },
    {
      providerId: "lemfi",
      reason:
        "Its calculator doesn't show a fee or say who gets its 93.56 rate (93.36 is crossed out next to it), so it isn't ranked. LemFi advertises zero transfer fees.",
    },
    {
      providerId: "xoom",
      reason:
        "Shows its regular rate only after sign-up, so it isn't ranked. Its first-time rate on December 29 was 93.33 to 93.37 INR per USD. Its page says deposits to major banks take minutes under ₹5 lakh, otherwise up to 2 hours.",
    },
  ],
};
