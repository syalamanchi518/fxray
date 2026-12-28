/**
 * Turns the published snapshots into the numbers on the trends page.
 *
 * Only real readings are used. If a provider was not in a snapshot, its value
 * is null and its line has a gap: we never fill in or estimate a missing price.
 */
import { calculateFee, calculateMarkupPercent, calculateQuote, roundTo } from "./calc";
import { PROVIDERS } from "./providers";
import type { PricingSnapshot, ProviderId, RateOffer } from "./types";

/**
 * Every snapshot was checked at this amount, so no price here is stretched to another amount.
 * Newer snapshots were also checked at other amounts; the charts leave those out.
 */
export const TREND_AMOUNT_USD = 1000;

/** Below either of these we tell visitors not to read a trend into the lines. */
export const MIN_SNAPSHOTS_FOR_TREND = 5;
export const MIN_DAYS_FOR_TREND = 14;

export interface TrendPoint {
  /** Position on the time axis, in milliseconds. */
  time: number;
  /** "Dec 24" */
  shortDate: string;
  /** "December 24, 2026" */
  longDate: string;
  /** "1:44 pm" in Eastern time, or null if only the date was written down. */
  timeOfDay: string | null;
  /** "between 1:43 and 1:47 pm Eastern time" or "time not recorded" */
  checkedLabel: string;
  marketRate: number;
  marketSource: string;
  /** What $1,000 would be at the market rate with no fee. */
  marketInr: number;
}

export interface TrendValue {
  inrReceived: number;
  /** How far the rate is below the market rate, in percent. Negative = above it. */
  rateMarkupPercent: number;
  /** The fee as a percent of the amount sent. */
  feePercent: number;
  /** The two added together. */
  costPercent: number;
}

export interface TrendSeries {
  providerId: ProviderId;
  name: string;
  /** One entry per snapshot, in the same order as `points`. null = not in that snapshot. */
  values: (TrendValue | null)[];
}

export interface Trends {
  points: TrendPoint[];
  series: TrendSeries[];
  /** Whole days between the first and latest snapshot. */
  daysCovered: number;
  tooEarlyForTrends: boolean;
}

/** Hidden cost: rate markup % plus the fee as a % of the amount. */
export function costVsMarket(offer: RateOffer, marketRate: number, amountUsd: number) {
  const rateMarkupPercent = calculateMarkupPercent(offer.exchangeRate, marketRate);
  const feePercent = (calculateFee(offer.feeRules, amountUsd) / amountUsd) * 100;
  return { rateMarkupPercent, feePercent, costPercent: rateMarkupPercent + feePercent };
}

const eastern = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", ...options });
const SHORT = eastern({ month: "short", day: "numeric" });
const LONG = eastern({ month: "long", day: "numeric", year: "numeric" });
const CLOCK = eastern({ hour: "numeric", minute: "2-digit" });

function toPoint(snapshot: PricingSnapshot): TrendPoint {
  // A date without a time is placed at midday Eastern (17:00 UTC), and labeled as having no time.
  const dateOnly = snapshot.asOf.length === 10;
  const when = new Date(dateOnly ? `${snapshot.asOf}T17:00:00Z` : snapshot.asOf);
  return {
    time: when.getTime(),
    shortDate: SHORT.format(when),
    longDate: LONG.format(when),
    timeOfDay: dateOnly ? null : CLOCK.format(when).replace(/\s/g, " ").toLowerCase(),
    checkedLabel: snapshot.checkedTimeLabel ?? "time not recorded",
    marketRate: snapshot.midMarketRate,
    marketSource: snapshot.midMarketSource ?? "source not recorded",
    marketInr: roundTo(TREND_AMOUNT_USD * snapshot.midMarketRate, 2),
  };
}

function toValue(snapshot: PricingSnapshot, providerId: ProviderId): TrendValue | null {
  const offer = snapshot.offers.find((o) => o.providerId === providerId && o.rateType === "standard");
  if (!offer) return null;
  const quote = calculateQuote(TREND_AMOUNT_USD, offer, snapshot.midMarketRate, PROVIDERS[providerId]);
  if (!quote.available) return null;
  return { inrReceived: quote.inrReceived, ...costVsMarket(offer, snapshot.midMarketRate, TREND_AMOUNT_USD) };
}

export function buildTrends(snapshots: PricingSnapshot[]): Trends {
  // Demo numbers must never appear in a chart of real prices.
  const real = snapshots.filter((s) => s.source === "verified-snapshot");
  const ordered = real.map((snapshot) => ({ snapshot, point: toPoint(snapshot) })).sort((a, b) => a.point.time - b.point.time);
  const points = ordered.map((entry) => entry.point);

  const series = (Object.keys(PROVIDERS) as ProviderId[])
    .map((providerId) => ({
      providerId,
      name: PROVIDERS[providerId].name,
      values: ordered.map((entry) => toValue(entry.snapshot, providerId)),
    }))
    .filter((s) => s.values.some((v) => v !== null));

  const daysCovered = points.length > 1 ? Math.round((points[points.length - 1].time - points[0].time) / 86_400_000) : 0;
  return {
    points,
    series,
    daysCovered,
    tooEarlyForTrends: points.length < MIN_SNAPSHOTS_FOR_TREND || daysCovered < MIN_DAYS_FOR_TREND,
  };
}

/** Splits a line wherever a value is missing, so it never runs across a snapshot the provider was not in. */
export function lineSegments<T>(values: (T | null)[]): { index: number; value: T }[][] {
  const segments: { index: number; value: T }[][] = [];
  let current: { index: number; value: T }[] = [];
  values.forEach((value, index) => {
    if (value === null) {
      if (current.length > 0) segments.push(current);
      current = [];
    } else current.push({ index, value });
  });
  if (current.length > 0) segments.push(current);
  return segments;
}

/** Round axis numbers (steps of 1, 2 or 5 times a power of ten) that cover the data. */
export function niceTicks(min: number, max: number, target = 5): number[] {
  const rough = (max - min || 1) / target;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  const first = Math.floor(min / step + 1e-9);
  const last = Math.ceil(max / step - 1e-9);
  return Array.from({ length: last - first + 1 }, (_, i) => roundTo((first + i) * step, 6));
}
