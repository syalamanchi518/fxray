/**
 * Decides what may happen to a new price BEFORE any visitor can see it.
 * Pure function: same inputs, same answer (tests/rates-validate.test.ts).
 */
import type { CollectedPrice } from "./types";

/** Change these to make the checks stricter or looser. */
export const LIMITS = {
  /** A rate outside this range is a broken reply, not a price. */
  minRate: 50,
  maxRate: 200,
  /** A fee above this share of the transfer is a broken reply. */
  maxFeeShare: 0.2,
  /** A bigger change than this since the last approved price needs a person to look. */
  rateChangePercent: 2,
  /** The same for fees: more than this many dollars, or this share of the transfer if that is larger. */
  feeChangeUsd: 5,
  feeChangeShare: 0.01,
  /** How far a regular rate can plausibly be from the market. */
  aboveMarketPercent: 1,
  belowMarketPercent: 3,
  /** An automatic price must be this new when it arrives. */
  maxAutomaticAgeMinutes: 60,
};

export type Verdict =
  | { status: "published" }
  | { status: "review" | "monitor"; reason: string }
  | { status: "invalid"; reason: string };

const invalid = (reason: string): Verdict => ({ status: "invalid", reason });
const percent = (value: number) => `${Math.abs(value).toFixed(2)}%`;

export function checkPrice(
  price: CollectedPrice,
  context: { previous: { exchangeRate: number; feeUsd: number } | null; origin: "hand" | "api"; now: Date },
): Verdict {
  const { exchangeRate, feeUsd, amountUsd, marketRate } = price;
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return invalid("The amount is not a number above zero.");
  if (!Number.isFinite(exchangeRate) || exchangeRate < LIMITS.minRate || exchangeRate > LIMITS.maxRate) {
    return invalid(`The rate ${exchangeRate} is outside ${LIMITS.minRate} to ${LIMITS.maxRate}.`);
  }
  if (!Number.isFinite(feeUsd) || feeUsd < 0 || feeUsd > amountUsd * LIMITS.maxFeeShare) {
    return invalid(`The fee ${feeUsd} is negative or more than ${LIMITS.maxFeeShare * 100}% of the transfer.`);
  }
  if (marketRate !== null && !(marketRate >= LIMITS.minRate && marketRate <= LIMITS.maxRate)) {
    return invalid(`The market rate ${marketRate} is outside ${LIMITS.minRate} to ${LIMITS.maxRate}.`);
  }
  const ageMinutes = (context.now.getTime() - Date.parse(price.checkedAt)) / 60_000;
  if (Number.isNaN(ageMinutes)) return invalid("The time is not readable.");
  if (ageMinutes < -5) return invalid("The time is in the future.");
  if (context.origin === "api" && ageMinutes > LIMITS.maxAutomaticAgeMinutes) {
    return invalid(`The source sent an old price (${Math.round(ageMinutes)} minutes old).`);
  }
  if (price.rateType === "promo" && !price.conditions?.trim()) return invalid("A promotion must say who qualifies.");

  // Real, but not the price the site compares. It must never quietly replace one.
  if (price.paymentMethod !== "ach") {
    return { status: "monitor", reason: `Price is for paying by ${price.paymentMethod}, and the site compares bank (ACH) payments.` };
  }
  if (marketRate === null) {
    return { status: "monitor", reason: "No independent market rate was read at the same time, so the markup is unknown." };
  }

  const concerns: string[] = [];
  const { previous } = context;
  if (previous) {
    const change = (exchangeRate / previous.exchangeRate - 1) * 100;
    if (Math.abs(change) > LIMITS.rateChangePercent) {
      concerns.push(`Rate ${change > 0 ? "up" : "down"} ${percent(change)} from ${previous.exchangeRate}.`);
    }
    if (Math.abs(feeUsd - previous.feeUsd) > Math.max(LIMITS.feeChangeUsd, amountUsd * LIMITS.feeChangeShare)) {
      concerns.push(`Fee changed from $${previous.feeUsd.toFixed(2)} to $${feeUsd.toFixed(2)}.`);
    }
  }
  if (price.rateType === "standard") {
    const gap = (exchangeRate / marketRate - 1) * 100;
    if (gap > LIMITS.aboveMarketPercent) concerns.push(`Rate is ${percent(gap)} above the market. Is it a promotion?`);
    if (gap < -LIMITS.belowMarketPercent) concerns.push(`Rate is ${percent(gap)} below the market.`);
  }
  return concerns.length > 0 ? { status: "review", reason: concerns.join(" ") } : { status: "published" };
}
