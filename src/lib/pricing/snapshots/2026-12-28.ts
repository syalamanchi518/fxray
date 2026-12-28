import { DELIVERY_NOT_STATED_HOURS } from "../../calc";
import type { AmountCheck, DeliveryEstimate, FeeRule, PricingSnapshot, ProviderId, RateOffer } from "../../types";

/**
 * VERIFIED SNAPSHOT: December 28, 2026, 6:00 to 6:34 pm Eastern.
 *
 * The first snapshot checked at three amounts: $200, $1,000 and $5,000. Each
 * amount has its own rates and fees below, because providers price them
 * differently. Raw readings with times: data/snapshots/2026-12-28-readings.md.
 *
 * Fees: some providers add the fee on top ($200 plus $3.99). We record the fee
 * as charged, and calc.ts takes it out of the total you pay, the same way for everyone.
 */

/** Xe mid-market rate at 23:13 UTC (6:13 pm Eastern). Independent of every ranked provider. */
export const SNAPSHOT_2026_12_28_MID_RATE = 93.49814176;

const NOT_SHOWN: DeliveryEstimate = {
  // A large number so "fastest delivery" sorts unknown speeds last.
  minHours: DELIVERY_NOT_STATED_HOURS,
  maxHours: DELIVERY_NOT_STATED_HOURS,
  label: "Not shown",
};
const WISE_DELIVERY: DeliveryEstimate = { minHours: 0, maxHours: 24, label: "Same day, often in seconds" };
// Wise switched to this payment method by itself at $5,000. Checked on a Monday evening.
const WISE_5000_DELIVERY: DeliveryEstimate = {
  minHours: 0,
  maxHours: 30,
  label: "By the next day",
  note: "Price is for paying by bank transfer, not ACH",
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

// The page offered this account "Express Delivery" but gave no general time, so ICICI can't win "fastest".
const ICICI_DELIVERY: DeliveryEstimate = { ...NOT_SHOWN, note: "Some accounts qualify for delivery within 4 hours" };
/** ICICI shows its fee only after login, so this price comes from one existing customer's account. */
const ICICI_NOTE = { priceNote: "Seen in one customer's account; your fee may differ" };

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
const REMITLY_NEW = "New customers only, one per customer. No fee. The welcome rate applies to the first $6,000.";
const RIA_NEW = "First transfer only. No fee.";
const MONEYGRAM_NEW = "First transfer only. No fee.";
const XOOM_NEW =
  "First transfer only. Xoom advertises no transfer fee on eligible transactions; confirm the fee before you pay. Its regular rate is shown only after sign-up.";

/** Crobo and LemFi showed the same rates at all three amounts. */
const sameAtEveryAmount: RateOffer[] = [
  // The crossed-out rate, which Crobo labels "previously". Same treatment as in earlier snapshots.
  standard("crobo", 93.5, 0, CROBO_DELIVERY, { priceNote: "Uses a rate Crobo's page labels \"previously\"" }),
  promo("crobo", 94, 0, CROBO_DELIVERY, "New customers only. No fee. Crobo's page does not say how much or how many transfers it covers."),
  promo(
    "lemfi",
    93.5,
    0,
    NOT_SHOWN,
    "LemFi's page crosses out 93.26 next to this rate and doesn't say who gets it. It advertises zero transfer fees, but its calculator doesn't show the fee. A separate $5.00 LemFi Cash credit is not included.",
    { eligibilityUnclear: true },
  ),
];

const AT_200: AmountCheck = {
  amountUsd: 200,
  offers: [
    standard("wise", 93.453, 2.16, WISE_DELIVERY),
    standard("remitly", 93.12, 3.99, REMITLY_DELIVERY),
    standard("western-union", 93.0255, 1.99, WU_DELIVERY),
    standard("ria", 93.08, 1.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 92.99, 1.99, MONEYGRAM_DELIVERY),
    standard("icici-money2india", 92.87, 4, ICICI_DELIVERY, ICICI_NOTE),
    promo("wise", 93.453, 0, WISE_DELIVERY, "First-time customers only. Same rate, with the $2.16 fee removed on a $200 transfer."),
    promo("remitly", 93.91, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.0801, 0, WU_DELIVERY, WU_NEW),
    promo("ria", 94.2602, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    // Displayed as 94.35; the page's 94,353.70 INR for $1,000 gives the full rate.
    promo("moneygram", 94.3537, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW),
    promo("xoom", 93.2555, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

const AT_1000: AmountCheck = {
  amountUsd: 1000,
  offers: [
    // $2.91 shown after a $3.94 first-time discount, so the regular fee was $6.85.
    standard("wise", 93.453, 6.85, WISE_DELIVERY),
    standard("remitly", 93.21, 0, REMITLY_DELIVERY),
    standard("western-union", 93.0255, 0, WU_DELIVERY),
    standard("ria", 93.13, 0.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 93.04, 1.99, MONEYGRAM_DELIVERY),
    standard("icici-money2india", 92.87, 0, ICICI_DELIVERY, ICICI_NOTE),
    promo("wise", 93.453, 2.91, WISE_DELIVERY, "First-time customers only. Same rate, with a $3.94 fee discount on a $1,000 transfer."),
    promo("remitly", 93.91, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.0801, 0, WU_DELIVERY, WU_NEW),
    promo("ria", 94.2602, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    promo("moneygram", 94.3537, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW),
    promo("xoom", 93.294, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

const AT_5000: AmountCheck = {
  amountUsd: 5000,
  offers: [
    // No first-time discount was shown at this amount, so Wise has no new-customer offer here.
    standard("wise", 93.453, 27.99, WISE_5000_DELIVERY),
    standard("remitly", 93.25, 0, REMITLY_DELIVERY),
    standard("western-union", 93.119, 0, WU_DELIVERY),
    standard("ria", 93.13, 0.99, RIA_DELIVERY, RIA_LIMIT),
    standard("moneygram", 93, 3.99, MONEYGRAM_DELIVERY),
    standard("icici-money2india", 92.87, 0, ICICI_DELIVERY, ICICI_NOTE),
    promo("remitly", 93.91, 0, REMITLY_DELIVERY, REMITLY_NEW),
    promo("western-union", 94.0801, 0, WU_DELIVERY, WU_NEW),
    // The welcome rate is lower at this amount.
    promo("ria", 93.8389, 0, RIA_DELIVERY, RIA_NEW, RIA_LIMIT),
    // Displayed as 93.04; the page's 465,182.00 INR gives the full rate.
    promo("moneygram", 93.0364, 0, MONEYGRAM_DELIVERY, MONEYGRAM_NEW),
    promo("xoom", 93.2939, 0, NOT_SHOWN, XOOM_NEW),
    ...sameAtEveryAmount,
  ],
};

export const SNAPSHOT_2026_12_28: PricingSnapshot = {
  corridor: "USD-INR",
  source: "verified-snapshot",
  sourceLabel: "Prices checked by hand on each provider's website, December 28, 2026",
  asOf: "2026-12-28T23:13:00Z",
  checkedTimeLabel: "between 6:00 and 6:34 pm Eastern time",
  midMarketRate: SNAPSHOT_2026_12_28_MID_RATE,
  midMarketSource: "Xe mid-market rate at 6:13 pm Eastern, December 28, 2026",
  // The $1,000 check is the main one, so it can be compared with every earlier snapshot.
  checkedAmountUsd: AT_1000.amountUsd,
  offers: AT_1000.offers,
  amountChecks: [AT_200, AT_1000, AT_5000],
  notes: [
    "Some providers add their fee on top of the amount you type on their site. Here the amount you enter is everything you pay, fee included, so our rupee amounts can be a little lower than the ones on their pages.",
    "Crobo's regular rate is the crossed-out one its page labels \"previously\", next to its new-customer rate. It may not be what an existing customer gets today, so check in the app before you send.",
    "Western Union's homepage showed a lower regular rate (92.18 at $200 and $1,000, 92.84 at $5,000, paying by debit card) than its send-money form at the same minute (93.03 and 93.12). We use the form, where you see the price before paying.",
    "At $5,000, Wise's price is for paying by bank transfer instead of ACH.",
    "MoneyGram's page doesn't say which payment method its fee is for, so its fee may differ when you pay from a bank account.",
    "ICICI Money2India shows its fee only after login. We used the price shown in one existing customer's account, without its rewards bonus or a promo code. The rate matches the one ICICI publishes, but the fee may differ for other accounts. The payment method wasn't shown.",
  ],
  notChecked: [
    {
      providerId: "lemfi",
      reason:
        "Its calculator doesn't show a fee or say who gets its 93.50 rate (93.26 is crossed out next to it), so it isn't ranked. LemFi advertises zero transfer fees.",
    },
    {
      providerId: "xoom",
      reason:
        "Shows its regular rate only after sign-up, so it isn't ranked. Its first-time rate on December 28 was 93.26 to 93.29 INR per USD. Its page says deposits to major banks take minutes under ₹5 lakh, otherwise up to 2 hours.",
    },
  ],
};
