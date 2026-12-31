/**
 * Turns either kind of answer (fixed dollars or fixed rupees) into the exact
 * words and amounts the results section shows. Both directions share one table
 * component, so a fix to the table can never apply to one and miss the other.
 */
import { describeSort, sortQuotes, toCents } from "./calc";
import { formatDate, formatInr, formatShortDate, formatUsd } from "./format";
import type {
  ComparisonResponse,
  NotCheckedEntry,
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
  | { kind: "offer"; amount: string; gain: string | null; unclear: boolean };

export interface ResultRow {
  quote: QuoteResult & { rank: number; isTied: boolean };
  /** The number this row is ranked by. */
  amount: string;
  /** How far behind the best row, or null when it is the best. */
  gap: string | null;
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
  /** "Dec 29": the day these rates were read, shown beside each one. Null for demonstration data. */
  ratesFrom: string | null;
}

const joinDetail = (label: string, gap: string | null) => (gap ? `${label}, ${gap}` : label);

const ratesFrom = (data: { source: string; asOf: string }) => (data.source === "demo" ? null : formatShortDate(data.asOf));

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
    sortNote: describeSort(sorted, sortBy, "inr", reversed),
    existingHeading: "Existing customer",
    newHeading: "New customer",
    newLabel: "New customer gets",
    unclearLabel: "With discount",
    bestLabel: "Most received",
    rows: sorted.map((quote) => ({
      quote,
      amount: formatInr(quote.inrReceived),
      gap: quote.inrBehindBest > 0 ? `${formatInr(quote.inrBehindBest)} less` : null,
      newCustomer: newCustomer(quote.providerId),
    })),
    unranked: data.notChecked.map((entry) => ({ entry, newCustomer: newCustomer(entry.providerId) })),
    footnote: "Ranked by what existing customers get.",
    midMarketRate: data.midMarketRate,
    ratesFrom: ratesFrom(data),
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
  const estimate = data.source === "demo" ? "Estimate from demonstration data." : `Estimate from prices checked on ${checked}.`;
  return {
    heading: `What it costs to deliver ${formatInr(data.targetInr)}`,
    caption: `Total US dollars needed with each provider to deliver at least ${formatInr(data.targetInr)}.`,
    notice: `${estimate} Rates can change before you send. Many providers let you type the amount the recipient gets; check the final amount there before paying.`,
    picks,
    sortNote: describeSort(sorted, sortBy, "usd", reversed),
    existingHeading: "Existing customer pays",
    newHeading: "New customer pays",
    newLabel: "New customer pays",
    unclearLabel: "With discount",
    bestLabel: "Lowest cost",
    rows: sorted.map((quote) => ({
      quote,
      amount: formatUsd(quote.sendAmountUsd),
      gap: quote.usdMoreThanBest > 0 ? `${formatUsd(quote.usdMoreThanBest)} more` : null,
      newCustomer: newCustomer(quote.providerId),
    })),
    unranked: data.notChecked.map((entry) => ({ entry, newCustomer: newCustomer(entry.providerId) })),
    footnote:
      "Ranked by the total existing customers pay, fee included. Totals are rounded up to the next cent, so your family gets at least the amount you entered.",
    midMarketRate: data.midMarketRate,
    ratesFrom: ratesFrom(data),
  };
}

export function buildResultsView(
  data: ComparisonResponse | ReverseComparisonResponse,
  sortBy: SortKey,
  reversed = false,
): ResultsView {
  return data.mode === "send" ? forwardView(data, sortBy, reversed) : reverseView(data, sortBy, reversed);
}

/** Dollars between the cheapest and most expensive ranked provider in the reverse search. */
export function costSpread(data: ReverseComparisonResponse) {
  const available = sortQuotes(data.standard, "inr", "usd").filter((q) => q.available);
  const best = available[0];
  const worst = available[available.length - 1];
  return {
    count: available.length,
    bestName: best?.providerName ?? null,
    worstName: worst?.providerName ?? null,
    usd: best && worst ? (toCents(worst.sendAmountUsd) - toCents(best.sendAmountUsd)) / 100 : 0,
  };
}
