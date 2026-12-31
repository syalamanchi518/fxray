/**
 * Puts the pieces from calc.ts together into one full comparison.
 * The API route calls `buildComparison` and sends the result to the browser.
 */
import { calculateQuote, rankQuotes, roundTo, selectTopPicks, summarizeSavings } from "./calc";
import { checkedTogether, splitByAge } from "./freshness";
import { PROVIDERS } from "./providers";
import type {
  ComparisonResponse,
  PausedRanking,
  PricingSnapshot,
  PromoComparison,
  QuoteResult,
  RateOffer,
  SnapshotInfo,
} from "./types";

/**
 * Uses the prices checked at the amount closest to `amountUsd`. Exactly halfway
 * between two, the smaller one is used. A snapshot checked at one amount is
 * returned unchanged. We never blend two checks: that would invent a price.
 */
export function snapshotForAmount(snapshot: PricingSnapshot, amountUsd: number): PricingSnapshot {
  const checks = [...(snapshot.amountChecks ?? [])].sort((a, b) => a.amountUsd - b.amountUsd);
  if (checks.length === 0) return snapshot;
  const distance = (check: { amountUsd: number }) => Math.abs(check.amountUsd - amountUsd);
  const closest = checks.reduce((best, check) => (distance(check) < distance(best) ? check : best));
  return { ...snapshot, checkedAmountUsd: closest.amountUsd, offers: closest.offers };
}

/** The parts of a response that describe the prices themselves. Shared with the reverse search. */
export function snapshotInfo(snapshot: PricingSnapshot): SnapshotInfo {
  return {
    corridor: snapshot.corridor,
    source: snapshot.source,
    sourceLabel: snapshot.sourceLabel,
    asOf: snapshot.asOf,
    midMarketRate: snapshot.midMarketRate,
    midMarketSource: snapshot.midMarketSource,
    checkedTimeLabel: snapshot.checkedTimeLabel,
    mixedTimes: snapshot.mixedTimes ?? false,
    checkedAmountUsd: snapshot.checkedAmountUsd,
    allCheckedAmountsUsd: (snapshot.amountChecks?.map((check) => check.amountUsd) ?? [snapshot.checkedAmountUsd ?? []])
      .flat()
      .sort((a, b) => a - b),
    notes: snapshot.notes ?? [],
    partialOffers: snapshot.partialOffers ?? {},
    ownAccountRates: snapshot.ownAccountRates ?? {},
    offerLimitsUsd: snapshot.offerLimitsUsd ?? {},
    notChecked: (snapshot.notChecked ?? [])
      // A regular price added later on the admin page moves a provider into the main list.
      .filter((entry) => !snapshot.offers.some((o) => o.providerId === entry.providerId && o.rateType === "standard"))
      .map((entry) => ({
        ...entry,
        providerName: PROVIDERS[entry.providerId].name,
        officialUrl: PROVIDERS[entry.providerId].officialUrl,
      })),
    // The API route adds today's market rate; building a comparison never needs the network.
    marketReference: null,
  };
}

/** Fills in what an offer leaves out because it is the same for the whole snapshot. */
export function withSnapshotDefaults(offer: RateOffer, snapshot: PricingSnapshot) {
  return {
    ...offer,
    checkedAt: offer.checkedAt ?? snapshot.asOf,
    origin: offer.origin ?? "hand",
    midMarketRate: offer.midMarketRate ?? snapshot.midMarketRate,
  } satisfies RateOffer;
}

/**
 * Ranks only prices that are recent enough. Older ones stay visible with rank 0.
 * With fewer than two recent prices the ranking pauses: nobody is named the best,
 * and we only say who came first on the day the old prices were read.
 */
export function rankByAge<Q extends QuoteResult, R extends Q & { rank: number }>(
  quotes: Q[],
  now: Date | undefined,
  rank: (quotes: Q[]) => R[],
): { ranked: R[]; current: R[]; past: R[]; paused: PausedRanking | null } {
  const { current, old, paused } = splitByAge(quotes, now);
  const unranked = (list: Q[], tooOld: boolean) => rank(list).map((quote) => ({ ...quote, rank: 0, isTied: false, tooOld }));
  if (!paused) {
    const ranked = rank(current);
    return { ranked: [...ranked, ...unranked(old, true)], current: ranked, past: [], paused: null };
  }
  // Compare the old prices only with others from the same check.
  const newest = old.map((q) => q.checkedAt ?? "").sort().at(-1) ?? "";
  const past = rank(old.filter((q) => checkedTogether(q.checkedAt, newest)));
  const pastLeader = past.filter((q) => q.rank === 1).map((q) => q.providerName);
  return {
    ranked: [...unranked(current, false), ...unranked(old, true)],
    current: [],
    past,
    paused: { pastLeader, checkedAt: newest },
  };
}

/** Pass `now` for anything shown as today's comparison, so old prices are never ranked. */
export function buildComparison(sendAmountUsd: number, published: PricingSnapshot, now?: Date): ComparisonResponse {
  const snapshot = snapshotForAmount(published, sendAmountUsd);
  const { midMarketRate } = snapshot;
  const offers = snapshot.offers.map((offer) => withSnapshotDefaults(offer, snapshot));

  // 1. Standard offers: these are what everyone can get, so ranking uses only these.
  const standardQuotes: QuoteResult[] = offers
    .filter((offer) => offer.rateType === "standard")
    .map((offer) => calculateQuote(sendAmountUsd, offer, offer.midMarketRate, PROVIDERS[offer.providerId]));

  // 2. Promo offers: shown separately, each next to the same provider's standard offer,
  //    because most people only qualify once (first transfer, new customer).
  const promos: PromoComparison[] = [];
  for (const offer of offers) {
    if (offer.rateType !== "promo") continue;
    // Some providers (Xoom, for example) publish only a promo rate. Show it anyway, with nothing to compare to.
    // A regular price read at another time is left out too: the gap would partly be the market moving.
    const standard =
      standardQuotes.find((q) => q.providerId === offer.providerId && checkedTogether(q.checkedAt, offer.checkedAt)) ?? null;
    const promo = calculateQuote(sendAmountUsd, offer, offer.midMarketRate, PROVIDERS[offer.providerId]);
    const extraInrVsStandard =
      promo.available && standard?.available
        ? roundTo(promo.inrReceived - standard.inrReceived, 2)
        : 0;
    promos.push({ promo, standard, extraInrVsStandard });
  }

  const { ranked: standard, current, past, paused } = rankByAge(standardQuotes, now, rankQuotes);
  const currentPromos = paused ? [] : promos.filter((p) => splitByAge([p.promo], now).current.length > 0);

  return {
    ...snapshotInfo(snapshot),
    mode: "send",
    sendAmountUsd,
    standard,
    promos,
    topPicks: selectTopPicks(current, currentPromos),
    summary: summarizeSavings(paused ? past : current, midMarketRate),
    paused,
  };
}
