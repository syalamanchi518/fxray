/**
 * Puts newer approved prices from the database on top of the hand-checked snapshot in the code.
 * Anything without a newer price keeps its old price AND its old time, so nothing looks fresher than it is.
 */
import { DELIVERY_NOT_STATED_HOURS, MAX_SEND_USD, calculateFee } from "../calc";
import type { AmountCheck, PricingSnapshot, RateOffer } from "../types";
import type { PriceRecord } from "./types";

function toOffer(record: PriceRecord, base: RateOffer | undefined): RateOffer {
  return {
    providerId: record.providerId,
    rateType: record.rateType,
    delivery: base?.delivery ?? {
      minHours: DELIVERY_NOT_STATED_HOURS,
      maxHours: DELIVERY_NOT_STATED_HOURS,
      label: "Not shown",
    },
    minSendUsd: base?.minSendUsd ?? 1,
    maxSendUsd: base?.maxSendUsd ?? MAX_SEND_USD,
    eligibilityUnclear: base?.eligibilityUnclear,
    conditions: record.conditions ?? base?.conditions,
    exchangeRate: record.exchangeRate,
    feeRules: [{ upToUsd: Infinity, flatFeeUsd: record.feeUsd, percentFee: 0 }],
    checkedAt: record.checkedAt,
    origin: record.origin,
    midMarketRate: record.marketRate ?? undefined,
  };
}

export function overlayPrices(snapshot: PricingSnapshot, records: PriceRecord[]): PricingSnapshot {
  const checks = snapshot.amountChecks ?? [];
  const isNewer = (record: PriceRecord) =>
    record.status === "published" &&
    Date.parse(record.checkedAt) > Date.parse(snapshot.asOf) &&
    checks.some((check) => check.amountUsd === record.amountUsd);
  const newer = records.filter(isNewer);
  if (newer.length === 0) return snapshot;

  const amountChecks: AmountCheck[] = checks.map((check) => {
    const here = newer.filter((record) => record.amountUsd === check.amountUsd);
    const matches = (offer: RateOffer) => (record: PriceRecord) =>
      record.providerId === offer.providerId && record.rateType === offer.rateType;
    const kept = check.offers.filter((offer) => !here.some(matches(offer)));
    const added = here.map((record) => toOffer(record, check.offers.find((offer) => matches(offer)(record))));
    return { amountUsd: check.amountUsd, offers: [...kept, ...added] };
  });

  // Side numbers from the old check don't belong next to a newer price.
  const updated = new Set(newer.map((record) => record.providerId));
  const withoutUpdated = <T,>(values: Partial<Record<string, T>> | undefined) =>
    Object.fromEntries(Object.entries(values ?? {}).filter(([id]) => !updated.has(id as PriceRecord["providerId"])));

  const main = amountChecks.find((check) => check.amountUsd === snapshot.checkedAmountUsd) ?? amountChecks[0];
  return {
    ...snapshot,
    sourceLabel: "Prices from each provider, checked at different times",
    checkedTimeLabel: undefined,
    mixedTimes: true,
    amountChecks,
    offers: main.offers,
    partialOffers: withoutUpdated(snapshot.partialOffers),
    ownAccountRates: withoutUpdated(snapshot.ownAccountRates),
  };
}

/** The price visitors see now for one provider, amount and rate type. New prices are checked against it. */
export function shownPrice(
  snapshot: PricingSnapshot,
  { providerId, amountUsd, rateType }: Pick<PriceRecord, "providerId" | "amountUsd" | "rateType">,
): { exchangeRate: number; feeUsd: number } | null {
  const check = snapshot.amountChecks?.find((c) => c.amountUsd === amountUsd);
  const offer = check?.offers.find((o) => o.providerId === providerId && o.rateType === rateType);
  return offer ? { exchangeRate: offer.exchangeRate, feeUsd: calculateFee(offer.feeRules, amountUsd) } : null;
}
