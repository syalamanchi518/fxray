/**
 * Shared data shapes ("types") used across the whole app.
 *
 * A TypeScript `type` or `interface` is like a Java class with only fields:
 * it describes what an object must contain, and the compiler warns you if
 * some code forgets a field or uses the wrong kind of value.
 * Types disappear when the code runs; they only exist to catch mistakes early.
 */

/** The providers this MVP compares. Adding one means adding it here first. */
export type ProviderId = "wise" | "remitly" | "western-union" | "xoom" | "ria" | "moneygram" | "crobo" | "lemfi" | "unplex" | "xpat" | "icici-money2india";

/**
 * What kind of company a provider is. Banks and money transfer services are
 * regulated differently and often price differently, so users find it useful to see.
 */
export type ProviderCategory = "bank" | "money-transfer-service";

/** Standard = what an ordinary customer pays. Promo = an introductory offer. */
export type RateType = "standard" | "promo";

/**
 * Where a set of prices came from.
 * - "demo": numbers written by hand to test the logic. Not real.
 * - "verified-snapshot": real prices read by hand from each provider's own site on a known date.
 * - "live-api": every price was fetched automatically from an authorized source. No provider allows this yet;
 *   single automatic prices are marked with `origin: "api"` instead.
 * The UI labels every result with its kind, so nothing is ever mislabeled as live.
 */
export type DataSourceKind = "demo" | "verified-snapshot" | "live-api";

/** Currency pair being compared. Only one corridor exists in the MVP. */
export type Corridor = "USD-INR";

export interface ProviderInfo {
  id: ProviderId;
  name: string;
  category: ProviderCategory;
  /** Provider's own homepage. We link here, never to a scraped or copied page. */
  officialUrl: string;
}

/**
 * One fee rule. A provider's fee schedule is a list of these, sorted by `upToUsd`.
 * The first rule whose `upToUsd` is greater than or equal to the amount applies.
 * fee = flatFeeUsd + (percentFee / 100) * amount
 */
export interface FeeRule {
  /** Upper limit (inclusive) for this rule. Use Infinity for "and above". */
  upToUsd: number;
  flatFeeUsd: number;
  percentFee: number;
}

export interface DeliveryEstimate {
  /** Fastest typical delivery, in hours. Used for sorting by speed. */
  minHours: number;
  /** Slowest typical delivery, in hours. */
  maxHours: number;
  /** Human-readable text, for example "Within 1 business day". */
  label: string;
  /** A short extra line, such as a quicker way to pay: "Under 1 hour by debit card ($7.99 fee)". */
  note?: string;
}

/** The raw pricing inputs for one provider + one rate type. */
export interface RateOffer {
  providerId: ProviderId;
  rateType: RateType;
  /** Indian rupees received per 1 US dollar converted. */
  exchangeRate: number;
  feeRules: FeeRule[];
  delivery: DeliveryEstimate;
  minSendUsd: number;
  maxSendUsd: number;
  /** Plain-language conditions, required for promos (e.g. "First transfer only"). */
  conditions?: string;
  /** True for a discount whose page does not say who qualifies, so we never call it a new-customer rate. */
  eligibilityUnclear?: boolean;
  /** A few words shown right under the amount when the price itself needs a caution. */
  priceNote?: string;
  /** Left out = priced for paying from a US bank account. */
  paymentException?: PaymentException;
  /** When this price was read. Left out when it is the same as the whole snapshot's `asOf`. */
  checkedAt?: string;
  /** Who read it: a person ("hand") or an authorized automatic source ("api"). Left out = "hand". */
  origin?: PriceOrigin;
  /** Market rate read at the same time as this price, when it is not the snapshot's. */
  midMarketRate?: number;
}

export type PriceOrigin = "hand" | "api";

/** Set only when a price is NOT confirmed for paying from a US bank account, the method we choose everywhere we can. */
export type PaymentException = "wire" | "not-shown";

/** The prices read for one amount. */
export interface AmountCheck {
  amountUsd: number;
  offers: RateOffer[];
}

/** Everything a pricing source returns: the offers plus where and when they came from. */
export interface PricingSnapshot {
  corridor: Corridor;
  source: DataSourceKind;
  /** Text shown to users describing the source, e.g. "Demonstration data". */
  sourceLabel: string;
  /** ISO-8601 timestamp of when the data was prepared or collected. */
  asOf: string;
  /** For a hand-checked snapshot: when in the day prices were read, e.g. "between 6:27 and 6:33 pm Eastern time". */
  checkedTimeLabel?: string;
  /** True when some prices are newer than `asOf`. Each offer then carries its own time. */
  mixedTimes?: boolean;
  /** Reference mid-market rate (INR per USD) used to measure markups. */
  midMarketRate: number;
  /** Where that reference rate came from, e.g. "European Central Bank reference rate, Dec 18". */
  midMarketSource?: string;
  offers: RateOffer[];
  /**
   * For a hand-checked snapshot: the amount the prices were checked at.
   * Results at other amounts reuse the same rate and fee, which may not hold.
   */
  checkedAmountUsd?: number;
  /**
   * When prices were checked at several amounts: one entry per amount. `offers` and
   * `checkedAmountUsd` above repeat the $1,000 entry, which every snapshot has.
   * snapshotForAmount in compare.ts picks the entry closest to what the visitor types.
   */
  amountChecks?: AmountCheck[];
  /** Extra caveats about specific prices, shown to users under "Details". */
  notes?: string[];
  /**
   * New-customer offers that cover only part of a transfer, when the page doesn't say what
   * the rest gets. Shown as words in the new-customer column, because a total would be a guess.
   */
  partialOffers?: Partial<Record<ProviderId, string>>;
  /** No-fee rates a page shows that apply only to your own account in India. Never ranked. */
  ownAccountRates?: Partial<Record<ProviderId, number>>;
  /** The most dollars a new-customer rate covers, where the page gives a limit below a whole transfer. */
  offerLimitsUsd?: Partial<Record<ProviderId, number>>;
  /** Providers with no usable prices in this snapshot, and why. Shown to users, never ranked. */
  notChecked?: NotCheckedProvider[];
}

export interface NotCheckedProvider {
  providerId: ProviderId;
  reason: string;
}

/** A not-checked provider, with the name and link the browser needs to display it. */
export interface NotCheckedEntry extends NotCheckedProvider {
  providerName: string;
  officialUrl: string;
}

/**
 * Today's market exchange rate, fetched automatically from a free public source.
 * This is a market reference only. It is NOT any provider's price.
 */
export interface MarketReference {
  /** INR per 1 USD. */
  rate: number;
  /** The date the source published this rate for (YYYY-MM-DD). */
  date: string;
  sourceName: string;
  sourceUrl: string;
}

/** The calculated result for one provider at one amount. */
export interface QuoteResult {
  providerId: ProviderId;
  providerName: string;
  providerCategory: ProviderCategory;
  officialUrl: string;
  rateType: RateType;
  sendAmountUsd: number;
  feeUsd: number;
  amountConvertedUsd: number;
  exchangeRate: number;
  midMarketRate: number;
  /** How far the provider's rate is below mid-market, in percent. Negative = better than mid. */
  markupPercent: number;
  inrReceived: number;
  /** Fee plus exchange-rate markup, expressed in dollars. */
  totalCostUsd: number;
  totalCostPercent: number;
  delivery: DeliveryEstimate;
  available: boolean;
  unavailableReason?: string;
  conditions?: string;
  eligibilityUnclear?: boolean;
  priceNote?: string;
  paymentException?: PaymentException;
  /** When this price was read, and who read it. */
  checkedAt?: string;
  origin?: PriceOrigin;
  /** Past the age limit for ranking (see freshness.ts). Its rank is 0. */
  tooOld?: boolean;
}

/** A standard quote after ranking: its position and how far it is from the best. */
export interface RankedQuote extends QuoteResult {
  /** 1 = most INR received. Providers with identical INR share a rank. 0 = not ranked. */
  rank: number;
  isTied: boolean;
  /** How many fewer rupees than the best available provider (0 for the best). */
  inrBehindBest: number;
}

/** A promo quote shown next to the same provider's standard quote. */
export interface PromoComparison {
  promo: QuoteResult;
  /** The same provider's standard quote, or null if the provider publishes only a promo rate. */
  standard: QuoteResult | null;
  /** Extra INR the promo gives compared with that provider's standard rate. */
  extraInrVsStandard: number;
}

export interface SavingsSummary {
  bestProviderName: string | null;
  worstProviderName: string | null;
  /** Estimated difference between the best and worst available standard offers. */
  spreadInr: number;
  /** The same difference converted to dollars at the mid-market rate. */
  spreadUsd: number;
  availableCount: number;
}

/** One provider named in the "Top picks" box, with the amount its customer gets. */
export interface TopPick {
  providerNames: string[];
  inrReceived: number;
}

/**
 * Winners by three plain rules. Deliberately not one "best overall" score:
 * how much speed is worth in rupees depends on the person sending.
 */
export interface TopPicks {
  /** Most rupees at regular prices. */
  existing: TopPick | null;
  /** Most rupees from an offer whose page says who qualifies. */
  newCustomer: TopPick | null;
  /** Fastest among providers whose public page states a delivery time. */
  fastest: (TopPick & { deliveryLabel: string; inrBehindBest: number }) | null;
}

/** Facts about the price snapshot, the same whichever way the visitor searches. */
export interface SnapshotInfo {
  corridor: Corridor;
  source: DataSourceKind;
  sourceLabel: string;
  asOf: string;
  midMarketRate: number;
  midMarketSource?: string;
  checkedTimeLabel?: string;
  mixedTimes: boolean;
  /** The checked amount these results use. */
  checkedAmountUsd?: number;
  /** Every amount prices were checked at, smallest first. */
  allCheckedAmountsUsd: number[];
  notes: string[];
  partialOffers: Partial<Record<ProviderId, string>>;
  ownAccountRates: Partial<Record<ProviderId, number>>;
  offerLimitsUsd: Partial<Record<ProviderId, number>>;
  notChecked: NotCheckedEntry[];
  /** Today's market rate, or null if it could not be fetched. Filled in by the API route. */
  marketReference: MarketReference | null;
}

/** Added when the prices are too old to rank (see freshness.ts). */
export interface PausedRanking {
  /** Who came first when the prices were read. History, never a recommendation. */
  pastLeader: string[];
  /** When those prices were read. */
  checkedAt: string;
}

/** What /api/quotes?amount=1000 sends back: a fixed number of dollars, compared by rupees. */
export interface ComparisonResponse extends SnapshotInfo {
  mode: "send";
  sendAmountUsd: number;
  standard: RankedQuote[];
  promos: PromoComparison[];
  topPicks: TopPicks;
  /** While `paused` is set, this describes the past prices. */
  summary: SavingsSummary;
  paused: PausedRanking | null;
}

/** A standard quote in the reverse search, ranked by how few dollars it needs. */
export interface ReverseQuote extends QuoteResult {
  /** 1 = fewest dollars. Providers with identical totals share a rank. */
  rank: number;
  isTied: boolean;
  /** How many more dollars than the cheapest available provider (0 for the cheapest). */
  usdMoreThanBest: number;
}

export interface ReversePromo {
  promo: QuoteResult;
  standard: QuoteResult | null;
  /** Dollars saved compared with that provider's standard price. */
  usdSavedVsStandard: number;
}

export interface ReverseTopPick {
  providerNames: string[];
  sendAmountUsd: number;
}

export interface ReverseTopPicks {
  existing: ReverseTopPick | null;
  newCustomer: ReverseTopPick | null;
  fastest: (ReverseTopPick & { deliveryLabel: string; usdMoreThanBest: number }) | null;
}

/** What /api/quotes?receive=50000 sends back: a fixed number of rupees, compared by dollars. */
export interface ReverseComparisonResponse extends SnapshotInfo {
  mode: "receive";
  targetInr: number;
  standard: ReverseQuote[];
  promos: ReversePromo[];
  topPicks: ReverseTopPicks;
  paused: PausedRanking | null;
}

/** "send" = fixed dollars. "receive" = fixed rupees. */
export type CompareMode = "send" | "receive";

/** "inr" is the main order: most rupees, or fewest dollars in the reverse search. */
export type SortKey = "inr" | "newCustomer" | "rate" | "fee" | "markup" | "speed" | "name";
