/**
 * Puts the pieces from calc.ts together into one full comparison.
 * The API route calls `buildComparison` and sends the result to the browser.
 */
import { calculateQuote, rankQuotes, roundTo, selectTopPicks, summarizeSavings } from "./calc";
import { PROVIDERS } from "./providers";
import type { ComparisonResponse, PricingSnapshot, PromoComparison, QuoteResult, SnapshotInfo } from "./types";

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
    checkedAmountUsd: snapshot.checkedAmountUsd,
    notes: snapshot.notes ?? [],
    notChecked: (snapshot.notChecked ?? []).map((entry) => ({
      ...entry,
      providerName: PROVIDERS[entry.providerId].name,
      officialUrl: PROVIDERS[entry.providerId].officialUrl,
    })),
    // The API route adds today's market rate; building a comparison never needs the network.
    marketReference: null,
  };
}

export function buildComparison(sendAmountUsd: number, snapshot: PricingSnapshot): ComparisonResponse {
  const { midMarketRate } = snapshot;

  // 1. Standard offers: these are what everyone can get, so ranking uses only these.
  const standardQuotes: QuoteResult[] = snapshot.offers
    .filter((offer) => offer.rateType === "standard")
    .map((offer) => calculateQuote(sendAmountUsd, offer, midMarketRate, PROVIDERS[offer.providerId]));

  // 2. Promo offers: shown separately, each next to the same provider's standard offer,
  //    because most people only qualify once (first transfer, new customer).
  const promos: PromoComparison[] = [];
  for (const offer of snapshot.offers) {
    if (offer.rateType !== "promo") continue;
    // Some providers (Xoom, for example) publish only a promo rate. Show it anyway, with nothing to compare to.
    const standard = standardQuotes.find((q) => q.providerId === offer.providerId) ?? null;
    const promo = calculateQuote(sendAmountUsd, offer, midMarketRate, PROVIDERS[offer.providerId]);
    const extraInrVsStandard =
      promo.available && standard?.available
        ? roundTo(promo.inrReceived - standard.inrReceived, 2)
        : 0;
    promos.push({ promo, standard, extraInrVsStandard });
  }

  const standard = rankQuotes(standardQuotes);

  return {
    ...snapshotInfo(snapshot),
    mode: "send",
    sendAmountUsd,
    standard,
    promos,
    topPicks: selectTopPicks(standard, promos),
    summary: summarizeSavings(standardQuotes, midMarketRate),
  };
}
