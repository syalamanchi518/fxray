/**
 * "Advertised vs. what family gets": how far the best amount a provider shows is
 * from what family receives on a regular transfer. Both numbers come from the
 * same check and the same total paid, so the only difference is who qualifies.
 */
import { roundTo } from "./calc";
import { checkedTogether } from "./freshness";
import type { ComparisonResponse, ProviderId } from "./types";

export interface AdvertisedGap {
  providerId: ProviderId;
  providerName: string;
  advertisedInr: number;
  familyInr: number;
  gapInr: number;
  /** Who the advertised amount is really for. */
  reason: string;
}

/** Largest gap first. Leaves out anything we would have to guess. */
export function advertisedGaps(data: ComparisonResponse): AdvertisedGap[] {
  const gaps: AdvertisedGap[] = [];
  for (const regular of data.standard) {
    if (!regular.available) continue;
    const { providerId, providerName, inrReceived: familyInr } = regular;
    const candidates: { inr: number; reason: string }[] = [];

    const ownRate = data.ownAccountRates[providerId];
    if (ownRate !== undefined) {
      candidates.push({ inr: roundTo(data.sendAmountUsd * ownRate, 2), reason: "Only for your own account in India" });
    }
    const offer = data.promos.find((p) => p.promo.providerId === providerId)?.promo;
    const coversAll = data.sendAmountUsd <= (data.offerLimitsUsd[providerId] ?? Infinity);
    if (offer?.available && !offer.eligibilityUnclear && coversAll && checkedTogether(offer.checkedAt, regular.checkedAt)) {
      candidates.push({ inr: offer.inrReceived, reason: "New customers only" });
    }

    const best = candidates.sort((a, b) => b.inr - a.inr)[0];
    const gapInr = best ? roundTo(best.inr - familyInr, 2) : 0;
    if (best && gapInr > 0) {
      gaps.push({ providerId, providerName, advertisedInr: best.inr, familyInr, gapInr, reason: best.reason });
    }
  }
  return gaps.sort((a, b) => b.gapInr - a.gapInr);
}
