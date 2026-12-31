/**
 * REVERSE SEARCH: "my family needs exactly this many rupees. What is the least I have to send?"
 *
 * The normal comparison fixes the dollars and compares rupees. This fixes the
 * rupees and compares dollars. The basic idea is one line of algebra:
 *   dollars = rupees / rate + fee
 * Two things make it trickier than that:
 *   1. We always round UP to the next cent, so the family never gets less than they need.
 *   2. The fee can depend on the dollars, which is the number we are looking for.
 *      So we search for the smallest amount that works, using the same
 *      calculateFee and calculateQuote as the normal comparison.
 */
import {
  DELIVERY_NOT_STATED_HOURS,
  MAX_SEND_USD,
  calculateFee,
  calculateQuote,
  parsePositiveNumber,
  roundTo,
  sortQuotes,
  toCents,
} from "./calc";
import { rankByAge, snapshotForAmount, snapshotInfo, withSnapshotDefaults } from "./compare";
import { checkedTogether, splitByAge } from "./freshness";
import { PROVIDERS } from "./providers";
import type {
  FeeRule,
  PricingSnapshot,
  ProviderInfo,
  QuoteResult,
  RateOffer,
  ReverseComparisonResponse,
  ReversePromo,
  ReverseQuote,
  ReverseTopPick,
  ReverseTopPicks,
} from "./types";

export interface InrLimits {
  min: number;
  max: number;
}

/**
 * The dollar limits ($1 to $50,000) turned into round rupee numbers.
 * We round inward, so every amount we accept also fits the dollar limits.
 */
export function inrLimits(midMarketRate: number): InrLimits {
  return { min: 100, max: Math.floor((MAX_SEND_USD * midMarketRate) / 100_000) * 100_000 };
}

export type InrValidation = { ok: true; targetInr: number } | { ok: false; error: string };

const wholeRupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

/** Turn typed text such as "50,000", "₹1,00,000" or "Rs. 50000" into rupees, or explain the problem. */
export function parseInrTarget(input: string | null | undefined, limits: InrLimits): InrValidation {
  const withoutCurrency = (input ?? "").trim().replace(/^(₹|rs\.?|inr)\s*/i, "");
  const parsed = parsePositiveNumber(withoutCurrency, {
    empty: "Enter the amount they need in rupees.",
    invalid: "Enter a number, for example 50000 or 1,00,000.",
  });
  if (!parsed.ok) return parsed;
  const targetInr = roundTo(parsed.value, 2);
  if (targetInr < limits.min) return { ok: false, error: `The minimum is ${wholeRupees(limits.min)}.` };
  if (targetInr > limits.max) {
    return {
      ok: false,
      error: `This search covers up to ${wholeRupees(limits.max)}, which is about $${MAX_SEND_USD.toLocaleString("en-US")}.`,
    };
  }
  return { ok: true, targetInr };
}

/**
 * Cents that must be converted (after the fee) to get at least `targetInr`.
 * One cent times the rate gives paise, so cents = paise / rate, rounded UP.
 * toPrecision(15) removes tiny storage errors first; without it, an exact
 * 100000 could be stored as 100000.00000000001 and wrongly become 100001.
 */
export function centsToConvert(targetInr: number, exchangeRate: number): number {
  const paise = Math.round(targetInr * 100);
  return Math.ceil(Number((paise / exchangeRate).toPrecision(15)));
}

/** Search limit: far above any amount we accept, so "over the maximum" is reported by the offer's own limit. */
const SEARCH_LIMIT_CENTS = MAX_SEND_USD * 100 * 10;

/**
 * The smallest total in cents (fee included) that still leaves `neededCents` to convert.
 *
 * We go through the fee levels from smallest to largest. Inside one level,
 * paying more never leaves less to convert, so a binary search finds the first
 * amount that works. If the answer would pass the top of a level, that level
 * has no answer and we step up to the next one, which uses its own fee.
 * Returns null if nothing works.
 */
export function smallestTotalCents(neededCents: number, feeRules: FeeRule[]): number | null {
  const worksFor = (totalCents: number) =>
    totalCents - toCents(calculateFee(feeRules, totalCents / 100)) >= neededCents;

  const levels = feeRules.length > 0 ? [...feeRules].sort((a, b) => a.upToUsd - b.upToUsd) : [null];
  let low = 1;
  for (const [index, level] of levels.entries()) {
    // calculateFee keeps using the last rule above its limit, so the last level has no top.
    const isLast = index === levels.length - 1;
    const top = isLast || !level ? SEARCH_LIMIT_CENTS : Math.min(toCents(level.upToUsd), SEARCH_LIMIT_CENTS);
    if (top >= low && worksFor(top)) {
      let high = top;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (worksFor(middle)) high = middle;
        else low = middle + 1;
      }
      return low;
    }
    low = top + 1;
  }
  return null;
}

/**
 * The cheapest way to deliver `targetInr` with one offer. The final numbers come
 * from calculateQuote, so the offer's own minimum and maximum apply to the
 * dollars we worked out: a promo outside its limits comes back as unavailable.
 */
export function quoteForTarget(
  targetInr: number,
  offer: RateOffer,
  midMarketRate: number,
  provider: ProviderInfo,
): QuoteResult {
  const totalCents = smallestTotalCents(centsToConvert(targetInr, offer.exchangeRate), offer.feeRules);
  const sendAmountUsd = totalCents === null ? Number.POSITIVE_INFINITY : totalCents / 100;
  return calculateQuote(sendAmountUsd, offer, midMarketRate, provider);
}

/** Rank 1 = fewest dollars. Equal amounts share a rank, and the next rank is skipped. */
export function rankByCost(quotes: QuoteResult[]): ReverseQuote[] {
  const sorted = sortQuotes(quotes, "inr", "usd");
  const costs = sorted.filter((q) => q.available).map((q) => toCents(q.sendAmountUsd));
  return sorted.map((quote) => {
    if (!quote.available) return { ...quote, rank: 0, isTied: false, usdMoreThanBest: 0 };
    const cost = toCents(quote.sendAmountUsd);
    return {
      ...quote,
      rank: 1 + costs.filter((c) => c < cost).length,
      isTied: costs.filter((c) => c === cost).length > 1,
      usdMoreThanBest: (cost - costs[0]) / 100,
    };
  });
}

/** The same three rules as the normal top picks, with "fewest dollars" in place of "most rupees". */
function selectReversePicks(standard: ReverseQuote[], promos: ReversePromo[]): ReverseTopPicks {
  const pick = (quotes: QuoteResult[]): ReverseTopPick => ({
    providerNames: quotes.map((q) => q.providerName),
    sendAmountUsd: quotes[0].sendAmountUsd,
  });
  const winners = standard.filter((q) => q.rank === 1);
  const offers = promos.map((p) => p.promo).filter((q) => q.available && !q.eligibilityUnclear);
  const bestOffer = sortQuotes(offers, "inr", "usd")[0];
  const timed = standard.filter((q) => q.available && q.delivery.maxHours < DELIVERY_NOT_STATED_HOURS);
  const fastest = sortQuotes(timed, "speed", "usd")[0];
  return {
    existing: winners.length > 0 ? pick(winners) : null,
    newCustomer: bestOffer ? pick([bestOffer]) : null,
    fastest: fastest
      ? { ...pick([fastest]), deliveryLabel: fastest.delivery.label, usdMoreThanBest: fastest.usdMoreThanBest }
      : null,
  };
}

/** Pass `now` for anything shown as today's comparison, so old prices are never ranked. */
export function buildReverseComparison(
  targetInr: number,
  published: PricingSnapshot,
  now?: Date,
): ReverseComparisonResponse {
  // Every provider needs slightly different dollars. We pick the checked amount once, from the
  // dollars at the market rate, so all providers are compared using the same check.
  const snapshot = snapshotForAmount(published, targetInr / published.midMarketRate);
  const quotesFor = (rateType: RateOffer["rateType"]) =>
    snapshot.offers
      .filter((offer) => offer.rateType === rateType)
      .map((offer) => withSnapshotDefaults(offer, snapshot))
      .map((offer) => quoteForTarget(targetInr, offer, offer.midMarketRate, PROVIDERS[offer.providerId]));

  const { ranked: standard, current, paused } = rankByAge(quotesFor("standard"), now, rankByCost);
  const promos = quotesFor("promo").map((promo): ReversePromo => {
    const regular =
      standard.find((q) => q.providerId === promo.providerId && checkedTogether(q.checkedAt, promo.checkedAt)) ?? null;
    const usdSavedVsStandard =
      promo.available && regular?.available ? roundTo(regular.sendAmountUsd - promo.sendAmountUsd, 2) : 0;
    return { promo, standard: regular, usdSavedVsStandard };
  });

  return {
    ...snapshotInfo(snapshot),
    mode: "receive",
    targetInr,
    standard,
    promos,
    topPicks: selectReversePicks(
      current,
      paused ? [] : promos.filter((p) => splitByAge([p.promo], now).current.length > 0),
    ),
    paused,
  };
}
