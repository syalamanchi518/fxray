/**
 * Turns either kind of answer (fixed dollars or fixed rupees) into the exact
 * words and amounts the results section shows. Both directions share one table
 * component, so a fix to the table can never apply to one and miss the other.
 */
import { describeSort, sortQuotes, toCents } from "./calc";
import { formatDate, formatInr, formatShortDate, formatUsd } from "./format";
import { FRESHNESS, checkedTogether } from "./freshness";
import type {
  ComparisonResponse,
  NotCheckedEntry,
  PausedRanking,
  ProviderId,
  QuoteResult,
  ReverseComparisonResponse,
  SortKey,
} from "./types";

/**
 * What a new customer gets or pays. "none" = no offer; "unavailable" = the offer does not cover this amount;
 * "partial" = the offer covers only part of the transfer, so there are words instead of a total.
 */
export type NewCustomerCell =
  | { kind: "none" }
  | { kind: "unavailable" }
  | { kind: "partial"; text: string }
  | { kind: "offer"; amount: string; gain: string | null; unclear: boolean; /** Set when it was read on a different check than the regular price. */ readOn: string | null };

export interface ResultRow {
  quote: QuoteResult & { rank: number; isTied: boolean };
  /** The number this row is ranked by. */
  amount: string;
  /** How far behind the best row, or null when it is the best. */
  gap: string | null;
  /** "Dec 29": the day this rate was read, shown beside it. Null for demonstration data. */
  readOn: string | null;
  newCustomer: NewCustomerCell;
}

export interface PickRow {
  title: string;
  names: string;
  detail: string;
}

export interface ResultsView {
  heading: string;
  caption: string;
  /** Shown above the results when there is something to know before reading them. */
  notice: string | null;
  picks: PickRow[];
  /** Shown in place of the picks when the prices are too old to rank. */
  paused: PausedView | null;
  sortNote: string | null;
  existingHeading: string;
  newHeading: string;
  /** Phone label for the new-customer amount, and for a discount with unclear rules. */
  newLabel: string;
  unclearLabel: string;
  bestLabel: string;
  rows: ResultRow[];
  unranked: { entry: NotCheckedEntry; newCustomer: NewCustomerCell }[];
  footnote: string;
  midMarketRate: number;
}

export interface PausedView {
  title: string;
  body: string;
}

const joinDetail = (label: string, gap: string | null) => (gap ? `${label}, ${gap}` : label);

const readOn = (data: { source: string; asOf: string }, quote: QuoteResult) =>
  data.source === "demo" ? null : formatShortDate(quote.checkedAt ?? data.asOf);

/** The promotion's own date, when the regular price beside it is from another check. */
const otherCheck = (standard: QuoteResult[], promo: QuoteResult) => {
  const regular = standard.find((quote) => quote.providerId === promo.providerId);
  return promo.checkedAt && regular && !checkedTogether(regular.checkedAt, promo.checkedAt) ? formatShortDate(promo.checkedAt) : null;
};

/** A gap for ranked rows; a reason for a row that is not ranked. While the whole ranking is paused, the card on top explains it. */
const gapText = (quote: ResultRow["quote"], gap: string | null, paused: PausedRanking | null) => {
  if (!quote.available || quote.rank > 0) return gap;
  return paused ? "" : "Too old to rank";
};

function pausedView(paused: PausedRanking | null, did: string): PausedView | null {
  if (!paused) return null;
  const leaders = paused.pastLeader;
  const history = leaders.length > 0 ? ` On ${formatShortDate(paused.checkedAt)}, ${leaders.join(" and ")} ${did}.` : "";
  return {
    title: "No top pick right now",
    body: `These prices are more than ${FRESHNESS.rankingHours} hours old, so we don't rank them.${history} That may have changed. Open two or three providers and compare today's price before you send.`,
  };
}

function forwardView(data: ComparisonResponse, sortBy: SortKey, reversed: boolean): ResultsView {
  const newCustomerAmount = (providerId: ProviderId) => {
    const promo = data.promos.find((p) => p.promo.providerId === providerId)?.promo;
    return promo?.available ? promo.inrReceived : null;
  };
  const sorted = sortQuotes(data.standard, sortBy, "inr", { reversed, newCustomerAmount });
  const newCustomer = (providerId: ProviderId): NewCustomerCell => {
    const match = data.promos.find((p) => p.promo.providerId === providerId);
    const partial = data.partialOffers[providerId];
    if (!match) return partial ? { kind: "partial", text: partial } : { kind: "none" };
    if (!match.promo.available) return { kind: "unavailable" };
    return {
      kind: "offer",
      amount: formatInr(match.promo.inrReceived),
      gain: match.standard?.available ? `+${formatInr(match.extraInrVsStandard)}` : null,
      unclear: match.promo.eligibilityUnclear ?? false,
      readOn: otherCheck(data.standard, match.promo),
    };
  };
  const { existing, newCustomer: bestNew, fastest } = data.topPicks;
  const picks: PickRow[] = [];
  if (existing) {
    picks.push({
      title: "Most money, existing customer",
      names: existing.providerNames.join(", "),
      detail: formatInr(existing.inrReceived),
    });
    if (bestNew) {
      picks.push({
        title: "Most money, new customer",
        names: bestNew.providerNames.join(", "),
        detail: formatInr(bestNew.inrReceived),
      });
    }
    if (fastest) {
      const gap = fastest.inrBehindBest > 0 ? `${formatInr(fastest.inrBehindBest)} less` : null;
      picks.push({
        title: "Fastest stated time",
        names: fastest.providerNames.join(", "),
        detail: joinDetail(fastest.deliveryLabel, gap),
      });
    }
  }
  return {
    heading: `What ${formatUsd(data.sendAmountUsd)} becomes in India`,
    caption: `Provider comparison for sending ${formatUsd(data.sendAmountUsd)} to India.`,
    notice: null,
    picks,
    paused: pausedView(data.paused, "delivered the most rupees"),
    sortNote: data.paused ? null : describeSort(sorted, sortBy, "inr", reversed),
    existingHeading: "Existing customer",
    newHeading: "New customer",
    newLabel: "New customer gets",
    unclearLabel: "With discount",
    bestLabel: "Most received",
    rows: sorted.map((quote) => ({
      quote,
      amount: formatInr(quote.inrReceived),
      gap: gapText(quote, quote.inrBehindBest > 0 ? `${formatInr(quote.inrBehindBest)} less` : null, data.paused),
      readOn: readOn(data, quote),
      newCustomer: newCustomer(quote.providerId),
    })),
    unranked: data.notChecked.map((entry) => ({ entry, newCustomer: newCustomer(entry.providerId) })),
    footnote: `${data.paused ? "Listed" : "Ranked"} by what existing customers get.`,
    midMarketRate: data.midMarketRate,
  };
}

function reverseView(data: ReverseComparisonResponse, sortBy: SortKey, reversed: boolean): ResultsView {
  const newCustomerAmount = (providerId: ProviderId) => {
    const promo = data.promos.find((p) => p.promo.providerId === providerId)?.promo;
    return promo?.available ? promo.sendAmountUsd : null;
  };
  const sorted = sortQuotes(data.standard, sortBy, "usd", { reversed, newCustomerAmount });
  const newCustomer = (providerId: ProviderId): NewCustomerCell => {
    const match = data.promos.find((p) => p.promo.providerId === providerId);
    const partial = data.partialOffers[providerId];
    if (!match) return partial ? { kind: "partial", text: partial } : { kind: "none" };
    if (!match.promo.available) return { kind: "unavailable" };
    return {
      kind: "offer",
      amount: formatUsd(match.promo.sendAmountUsd),
      gain: match.standard?.available ? `${formatUsd(match.usdSavedVsStandard)} less` : null,
      unclear: match.promo.eligibilityUnclear ?? false,
      readOn: otherCheck(data.standard, match.promo),
    };
  };
  const { existing, newCustomer: bestNew, fastest } = data.topPicks;
  const picks: PickRow[] = [];
  if (existing) {
    picks.push({
      title: "Lowest cost, existing customer",
      names: existing.providerNames.join(", "),
      detail: formatUsd(existing.sendAmountUsd),
    });
    if (bestNew) {
      picks.push({
        title: "Lowest cost, new customer",
        names: bestNew.providerNames.join(", "),
        detail: formatUsd(bestNew.sendAmountUsd),
      });
    }
    if (fastest) {
      const gap = fastest.usdMoreThanBest > 0 ? `${formatUsd(fastest.usdMoreThanBest)} more` : null;
      picks.push({
        title: "Fastest stated time",
        names: fastest.providerNames.join(", "),
        detail: joinDetail(fastest.deliveryLabel, gap),
      });
    }
  }
  const checked = `${formatDate(data.asOf)}${data.checkedTimeLabel ? `, ${data.checkedTimeLabel}` : ""}`;
  const estimate = data.source === "demo" ? "Estimate from demonstration data." : data.mixedTimes ? "Estimate from the prices below." : `Estimate from prices checked on ${checked}.`;
  return {
    heading: `What it costs to deliver ${formatInr(data.targetInr)}`,
    caption: `Total US dollars needed with each provider to deliver at least ${formatInr(data.targetInr)}.`,
    notice: `${estimate} Rates can change before you send. Many providers let you type the amount the recipient gets; check the final amount there before paying.`,
    picks,
    paused: pausedView(data.paused, "cost the least"),
    sortNote: data.paused ? null : describeSort(sorted, sortBy, "usd", reversed),
    existingHeading: "Existing customer pays",
    newHeading: "New customer pays",
    newLabel: "New customer pays",
    unclearLabel: "With discount",
    bestLabel: "Lowest cost",
    rows: sorted.map((quote) => ({
      quote,
      amount: formatUsd(quote.sendAmountUsd),
      gap: gapText(quote, quote.usdMoreThanBest > 0 ? `${formatUsd(quote.usdMoreThanBest)} more` : null, data.paused),
      readOn: readOn(data, quote),
      newCustomer: newCustomer(quote.providerId),
    })),
    unranked: data.notChecked.map((entry) => ({ entry, newCustomer: newCustomer(entry.providerId) })),
    footnote:
      `${data.paused ? "Listed" : "Ranked"} by the total existing customers pay, fee included. Totals are rounded up to the next cent, so your family gets at least the amount you entered.`,
    midMarketRate: data.midMarketRate,
  };
}

export function buildResultsView(
  data: ComparisonResponse | ReverseComparisonResponse,
  sortBy: SortKey,
  reversed = false,
): ResultsView {
  return data.mode === "send" ? forwardView(data, sortBy, reversed) : reverseView(data, sortBy, reversed);
}

/**
 * Dollars between the cheapest and most expensive ranked provider in the reverse search.
 * While the ranking is paused it describes the old prices, and the card says so.
 */
export function costSpread(data: ReverseComparisonResponse) {
  const available = sortQuotes(data.standard, "inr", "usd").filter((q) => q.available && Boolean(q.tooOld) === Boolean(data.paused));
  const best = available[0];
  const worst = available[available.length - 1];
  return {
    count: available.length,
    bestName: best?.providerName ?? null,
    worstName: worst?.providerName ?? null,
    usd: best && worst ? (toCents(worst.sendAmountUsd) - toCents(best.sendAmountUsd)) / 100 : 0,
  };
}
