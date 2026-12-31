/**
 * The financial math. Every function here is "pure": it only looks at its
 * inputs and returns an output. No network, no clock, no randomness.
 * That is what makes it easy to unit test (see tests/calc.test.ts) and safe
 * to run both on the server and in the browser.
 *
 * Money handling rule: we convert dollars to whole cents before doing
 * arithmetic, because computers store decimals like 0.1 imprecisely
 * (0.1 + 0.2 = 0.30000000000000004 in JavaScript, Java and Python alike).
 * Whole numbers of cents do not have that problem.
 */
import type {
  DeliveryEstimate,
  FeeRule,
  PromoComparison,
  ProviderInfo,
  QuoteResult,
  RankedQuote,
  RateOffer,
  SavingsSummary,
  ProviderId,
  SortKey,
  TopPicks,
} from "./types";

/** Smallest and largest amounts the comparison accepts. */
export const MIN_SEND_USD = 1;
export const MAX_SEND_USD = 50_000;

// ---------------------------------------------------------------------------
// Rounding helpers
// ---------------------------------------------------------------------------

/**
 * Round to the nearest whole number; exact halves go away from zero (2.5 -> 3, -2.5 -> -3).
 *
 * Why the toPrecision step: 1.005 * 100 is stored as 100.49999999999999, so a
 * plain Math.round would give 100 instead of 101. Trimming to 15 significant
 * digits removes that tiny storage error first. (`+ 0` turns -0 into 0.)
 */
export function roundHalfAwayFromZero(value: number): number {
  const cleaned = Number(value.toPrecision(15));
  return Math.sign(cleaned) * Math.round(Math.abs(cleaned)) + 0;
}

/** Dollars -> whole cents. 1.005 becomes 101. */
export function toCents(usd: number): number {
  return roundHalfAwayFromZero(usd * 100);
}

/** Round to a number of decimal places, e.g. roundTo(10.781, 2) = 10.78. */
export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return roundHalfAwayFromZero(value * factor) / factor;
}

// ---------------------------------------------------------------------------
// Input validation
// ---------------------------------------------------------------------------

export type AmountValidation =
  | { ok: true; amountUsd: number }
  | { ok: false; error: string };

/**
 * Read a number a person typed: commas and spaces are fine, letters, blanks,
 * zero and negatives are not. Shared by the dollar and rupee boxes.
 */
export function parsePositiveNumber(
  text: string,
  messages: { empty: string; invalid: string },
): { ok: true; value: number } | { ok: false; error: string } {
  const cleaned = text.replace(/[,\s]/g, "");
  if (cleaned === "") return { ok: false, error: messages.empty };
  if (cleaned.startsWith("-")) return { ok: false, error: "The amount must be greater than zero." };
  // Only digits with an optional decimal part. This rejects "abc", "1e5", "0x10".
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return { ok: false, error: messages.invalid };
  const value = Number(cleaned);
  if (!Number.isFinite(value)) return { ok: false, error: messages.invalid };
  if (value <= 0) return { ok: false, error: "The amount must be greater than zero." };
  return { ok: true, value };
}

/**
 * Turn whatever the user typed into a safe dollar amount, or explain the problem.
 * Accepts "1000", "1,000", "$1,000.50". Rejects blanks, letters, negatives,
 * zero, amounts below MIN_SEND_USD and above MAX_SEND_USD.
 * More than two decimal places are rounded to the nearest cent.
 */
export function parseAmount(input: string | number | null | undefined): AmountValidation {
  const messages = {
    empty: "Enter an amount in US dollars.",
    invalid: "Enter a number, for example 1000 or 1,000.50.",
  };
  let value: number;
  if (typeof input === "number") {
    if (!Number.isFinite(input)) return { ok: false, error: messages.invalid };
    if (input <= 0) return { ok: false, error: "The amount must be greater than zero." };
    value = input;
  } else {
    const parsed = parsePositiveNumber((input ?? "").replace(/\$/g, ""), messages);
    if (!parsed.ok) return parsed;
    value = parsed.value;
  }

  const amountUsd = toCents(value) / 100;
  if (amountUsd < MIN_SEND_USD) {
    return { ok: false, error: `The minimum amount is $${MIN_SEND_USD}.` };
  }
  if (amountUsd > MAX_SEND_USD) {
    return {
      ok: false,
      error: `This comparison covers amounts up to $${MAX_SEND_USD.toLocaleString("en-US")}.`,
    };
  }
  return { ok: true, amountUsd };
}

// ---------------------------------------------------------------------------
// Core formulas (documented in docs/METHODOLOGY.md and on /methodology)
// ---------------------------------------------------------------------------

/** Pick the fee rule for this amount and compute the fee in dollars. */
export function calculateFee(feeRules: FeeRule[], amountUsd: number): number {
  if (feeRules.length === 0) return 0;
  const sorted = [...feeRules].sort((a, b) => a.upToUsd - b.upToUsd);
  const rule = sorted.find((r) => amountUsd <= r.upToUsd) ?? sorted[sorted.length - 1];
  const feeCents = toCents(rule.flatFeeUsd) + toCents((rule.percentFee / 100) * amountUsd);
  return feeCents / 100;
}

/**
 * Markup = how much worse the provider's rate is than the mid-market rate, in percent.
 *   markup% = (midMarketRate - providerRate) / midMarketRate * 100
 * Positive = provider gives fewer rupees per dollar than mid-market (a hidden cost).
 * Negative = provider gives more (sometimes happens with promotions).
 */
export function calculateMarkupPercent(providerRate: number, midMarketRate: number): number {
  if (midMarketRate <= 0) throw new Error("Mid-market rate must be positive.");
  return ((midMarketRate - providerRate) / midMarketRate) * 100;
}

/**
 * INR received for a number of US cents at a given rate, rounded to the paisa.
 * One cent times the rate (INR per USD) equals exactly `rate` paise, which is
 * why multiplying cents by the rate gives paise directly.
 */
export function convertCentsToInr(cents: number, exchangeRate: number): number {
  const paise = roundHalfAwayFromZero(cents * exchangeRate);
  return paise / 100;
}

function unavailable(
  base: Omit<QuoteResult, "available" | "unavailableReason">,
  reason: string,
): QuoteResult {
  return {
    ...base,
    feeUsd: 0,
    amountConvertedUsd: 0,
    inrReceived: 0,
    totalCostUsd: 0,
    totalCostPercent: 0,
    available: false,
    unavailableReason: reason,
  };
}

/**
 * Calculate what the recipient gets from one offer.
 *
 * Fee model used everywhere on this site: the amount you enter is the TOTAL you
 * pay, fee included. So:
 *   fee              = flat fee + percentage fee (from the matching fee rule)
 *   amountConverted  = sendAmount - fee
 *   inrReceived      = amountConverted * exchangeRate   (rounded to the paisa)
 *   totalCost (USD)  = sendAmount - inrReceived / midMarketRate
 * The last line answers: "compared with converting all my money at the
 * mid-market rate with no fee, how many dollars did I lose?" It combines the
 * visible fee and the hidden exchange-rate markup into one number.
 */
export function calculateQuote(
  sendAmountUsd: number,
  offer: RateOffer,
  midMarketRate: number,
  provider: ProviderInfo,
): QuoteResult {
  const base = {
    providerId: provider.id,
    providerName: provider.name,
    providerCategory: provider.category,
    officialUrl: provider.officialUrl,
    rateType: offer.rateType,
    sendAmountUsd,
    exchangeRate: offer.exchangeRate,
    midMarketRate,
    markupPercent: calculateMarkupPercent(offer.exchangeRate, midMarketRate),
    delivery: offer.delivery,
    conditions: offer.conditions,
    eligibilityUnclear: offer.eligibilityUnclear,
    priceNote: offer.priceNote,
    paymentException: offer.paymentException,
    checkedAt: offer.checkedAt,
    origin: offer.origin,
    feeUsd: 0,
    amountConvertedUsd: 0,
    inrReceived: 0,
    totalCostUsd: 0,
    totalCostPercent: 0,
  };

  if (sendAmountUsd < offer.minSendUsd) {
    return unavailable(base, `Minimum for this offer is $${offer.minSendUsd.toLocaleString("en-US")}.`);
  }
  if (sendAmountUsd > offer.maxSendUsd) {
    return unavailable(base, `Maximum for this offer is $${offer.maxSendUsd.toLocaleString("en-US")}.`);
  }

  const sendCents = toCents(sendAmountUsd);
  const feeCents = toCents(calculateFee(offer.feeRules, sendAmountUsd));
  const convertedCents = sendCents - feeCents;
  if (convertedCents <= 0) {
    return unavailable(base, "The fee is larger than the amount sent.");
  }

  const inrReceived = convertCentsToInr(convertedCents, offer.exchangeRate);
  const totalCostUsd = roundTo(sendAmountUsd - inrReceived / midMarketRate, 2);

  return {
    ...base,
    feeUsd: feeCents / 100,
    amountConvertedUsd: convertedCents / 100,
    inrReceived,
    totalCostUsd,
    totalCostPercent: (totalCostUsd / sendAmountUsd) * 100,
    available: true,
  };
}

// ---------------------------------------------------------------------------
// Ranking, sorting and savings
// ---------------------------------------------------------------------------

/** INR compared as whole paise so 1000.10 and 1000.1 are always treated as equal. */
function toPaise(inr: number): number {
  return roundHalfAwayFromZero(inr * 100);
}

function speedCompare(a: DeliveryEstimate, b: DeliveryEstimate): number {
  return a.maxHours - b.maxHours || a.minHours - b.minHours;
}

export interface SortOptions {
  /** Worst first instead of best first. */
  reversed?: boolean;
  /** What a new customer gets (or pays), or null when there is no total to compare. */
  newCustomerAmount?: (providerId: ProviderId) => number | null;
}

/**
 * Sort quotes for display. Unavailable offers always go last.
 * Tie-breakers make the order predictable, so the same input always gives
 * the same order (important for trust and for tests):
 *   inr:   most INR, then lower fee, then faster, then name A-Z
 *   fee:   lowest fee, then most INR, then faster, then name A-Z
 *   speed: fastest (by max then min hours), then most INR, then name A-Z
 *   rate, markup, newCustomer, name: best value (or A-Z) first, then the same order as "inr"
 * In the reverse search (`basis` "usd") the rupees are fixed, so "most INR" becomes "fewest dollars".
 * `reversed` flips the chosen column only: ties keep the usual order, and missing values stay last.
 * Returns a new array; the input is not modified.
 */
export function sortQuotes<T extends QuoteResult>(
  quotes: T[],
  sortBy: SortKey,
  basis: "inr" | "usd" = "inr",
  { reversed = false, newCustomerAmount = () => null }: SortOptions = {},
): T[] {
  const byName = (a: T, b: T) => a.providerName.localeCompare(b.providerName);
  const byInr = (a: T, b: T) =>
    basis === "usd"
      ? toCents(a.sendAmountUsd) - toCents(b.sendAmountUsd)
      : toPaise(b.inrReceived) - toPaise(a.inrReceived);
  const byFee = (a: T, b: T) => toCents(a.feeUsd) - toCents(b.feeUsd);
  const bySpeed = (a: T, b: T) => speedCompare(a.delivery, b.delivery);

  const byNewCustomer = (a: T, b: T) => {
    const difference = toCents(newCustomerAmount(b.providerId) ?? 0) - toCents(newCustomerAmount(a.providerId) ?? 0);
    return basis === "usd" ? -difference : difference;
  };

  const comparators: Record<SortKey, Array<(a: T, b: T) => number>> = {
    inr: [byInr, byFee, bySpeed, byName],
    fee: [byFee, byInr, bySpeed, byName],
    speed: [bySpeed, byInr, byName],
    rate: [(a, b) => b.exchangeRate - a.exchangeRate, byInr, byFee, byName],
    markup: [(a, b) => a.markupPercent - b.markupPercent, byInr, byFee, byName],
    newCustomer: [byNewCustomer, byInr, byFee, byName],
    name: [byName],
  };
  // A provider with nothing to show in the chosen column goes last in both directions.
  const isMissing = (quote: T) =>
    (sortBy === "speed" && quote.delivery.maxHours >= DELIVERY_NOT_STATED_HOURS) ||
    (sortBy === "newCustomer" && newCustomerAmount(quote.providerId) === null);

  return [...quotes].sort((a, b) => {
    if (a.available !== b.available) return a.available ? -1 : 1;
    // Prices too old to rank stay below the ranked ones, whichever column is chosen.
    if (Boolean(a.tooOld) !== Boolean(b.tooOld)) return a.tooOld ? 1 : -1;
    const missing = Number(isMissing(a)) - Number(isMissing(b));
    if (missing !== 0) return missing;
    for (const [position, compare] of comparators[sortBy].entries()) {
      const result = compare(a, b);
      if (result !== 0) return reversed && position === 0 ? -result : result;
    }
    return 0;
  });
}

/**
 * Give each available quote a rank by INR received ("1" = most INR).
 * Equal INR amounts share a rank, and the next rank skips ahead
 * (1, 1, 3), which is how sports standings handle ties.
 * Unavailable quotes get rank 0 and are listed last.
 */
export function rankQuotes(quotes: QuoteResult[]): RankedQuote[] {
  const sorted = sortQuotes(quotes, "inr");
  const available = sorted.filter((q) => q.available);
  const bestPaise = available.length > 0 ? toPaise(available[0].inrReceived) : 0;

  return sorted.map((quote) => {
    if (!quote.available) {
      return { ...quote, rank: 0, isTied: false, inrBehindBest: 0 };
    }
    const paise = toPaise(quote.inrReceived);
    const rank = 1 + available.filter((q) => toPaise(q.inrReceived) > paise).length;
    const tiedCount = available.filter((q) => toPaise(q.inrReceived) === paise).length;
    return {
      ...quote,
      rank,
      isTied: tiedCount > 1,
      inrBehindBest: (bestPaise - paise) / 100,
    };
  });
}

/**
 * Estimated spread between the best and worst available standard offers.
 * This is an ESTIMATE based on the data shown, not a confirmed saving.
 */
export function summarizeSavings(quotes: QuoteResult[], midMarketRate: number): SavingsSummary {
  const available = sortQuotes(quotes, "inr").filter((q) => q.available);
  if (available.length === 0) {
    return { bestProviderName: null, worstProviderName: null, spreadInr: 0, spreadUsd: 0, availableCount: 0 };
  }
  const best = available[0];
  const worst = available[available.length - 1];
  const spreadInr = (toPaise(best.inrReceived) - toPaise(worst.inrReceived)) / 100;
  return {
    bestProviderName: best.providerName,
    worstProviderName: worst.providerName,
    spreadInr,
    spreadUsd: roundTo(spreadInr / midMarketRate, 2),
    availableCount: available.length,
  };
}

/**
 * One sentence explaining the current order, or null for the default order.
 * Needed because several providers charge the same fee: sorting by fee then
 * looks almost the same as sorting by rupees, which testers took for a bug.
 */
export function describeSort(
  sorted: QuoteResult[],
  sortBy: SortKey,
  basis: "inr" | "usd" = "inr",
  reversed = false,
): string | null {
  const available = sorted.filter((q) => q.available);
  if (available.length === 0 || (sortBy === "inr" && !reversed)) return null;
  const rankNote =
    basis === "usd" ? "Rank numbers still show who costs the least." : "Rank numbers still show who delivers the most rupees.";
  const tieOrder = basis === "usd" ? "total dollars" : "rupees received";
  if (sortBy === "newCustomer") {
    return `Sorted by new-customer offers. Providers without a total for a new customer are last. ${rankNote}`;
  }
  if (sortBy !== "speed" && (reversed || sortBy !== "fee")) return rankNote;
  if (sortBy === "speed") {
    const someUnknown = available.some((q) => q.delivery.maxHours >= DELIVERY_NOT_STATED_HOURS);
    const unknownNote = someUnknown ? " Providers without a confirmed time are last." : "";
    return `${reversed ? "Slowest" : "Fastest"} first, paying from a bank account.${unknownNote} ${rankNote}`;
  }
  const lowest = toCents(available[0].feeUsd);
  const tied = available.filter((q) => toCents(q.feeUsd) === lowest).map((q) => q.providerName);
  if (tied.length === 1) return `Lowest fee first. ${rankNote}`;
  const names = `${tied.slice(0, -1).join(", ")} and ${tied[tied.length - 1]}`;
  return `${names} tie for the lowest fee ($${(lowest / 100).toFixed(2)}), so they are ordered by ${tieOrder}. ${rankNote}`;
}

/** Delivery times that a provider does not state are stored as this many hours, so they sort last. */
export const DELIVERY_NOT_STATED_HOURS = 9999;

/**
 * Pick the winners shown above the results. The rules are simple on purpose, so
 * anyone can check them against the table:
 *   existing:    most INR at regular prices (ties name every winner)
 *   newCustomer: most INR from a new-customer offer; discounts with unclear eligibility are skipped
 *   fastest:     shortest stated delivery time paying by bank; an unconfirmed time never wins
 */
export function selectTopPicks(standard: RankedQuote[], promos: PromoComparison[]): TopPicks {
  const winners = standard.filter((q) => q.available && q.rank === 1);
  const offers = promos.map((p) => p.promo).filter((q) => q.available && !q.eligibilityUnclear);
  const bestOffer = sortQuotes(offers, "inr")[0];
  const timed = standard.filter((q) => q.available && q.delivery.maxHours < DELIVERY_NOT_STATED_HOURS);
  const fastest = sortQuotes(timed, "speed")[0];
  return {
    existing: winners.length
      ? { providerNames: winners.map((q) => q.providerName), inrReceived: winners[0].inrReceived }
      : null,
    newCustomer: bestOffer ? { providerNames: [bestOffer.providerName], inrReceived: bestOffer.inrReceived } : null,
    fastest: fastest
      ? {
          providerNames: [fastest.providerName],
          inrReceived: fastest.inrReceived,
          deliveryLabel: fastest.delivery.label,
          inrBehindBest: fastest.inrBehindBest,
        }
      : null,
  };
}
