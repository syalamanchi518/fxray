/**
 * Today's USD to INR market rate, fetched automatically.
 *
 * Source: Frankfurter (https://frankfurter.dev), a free, open service that
 * republishes the European Central Bank's daily reference rates. No API key,
 * no scraping, and nothing about the visitor is sent: our server asks for
 * "USD to INR" and nothing else.
 *
 * This is a MARKET reference, not a price any provider offers. We use it to show
 * how far the market has moved since our prices were checked. We do not mix it
 * into the snapshot's markup math, because comparing December prices with
 * today's market would make every markup wrong.
 *
 * The ECB publishes once per working day (around 16:00 Central European Time),
 * so "today's" rate can be from the last working day.
 */
import type { MarketReference } from "./types";

export const MARKET_RATE_URL = "https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR";

/** Check the reply has the shape we expect. Anything else is treated as "no rate". */
export function parseMarketRate(json: unknown): MarketReference | null {
  if (typeof json !== "object" || json === null) return null;
  const { date, rates } = json as { date?: unknown; rates?: { INR?: unknown } };
  const rate = rates?.INR;
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return null;
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return {
    rate,
    date,
    sourceName: "European Central Bank reference rate, via Frankfurter",
    sourceUrl: "https://frankfurter.dev",
  };
}

/**
 * Fetch today's rate. Returns null on any failure, so the comparison still works
 * when the rate service is down: the page just leaves the market note out.
 */
export async function fetchMarketReference(): Promise<MarketReference | null> {
  try {
    const response = await fetch(MARKET_RATE_URL, {
      // Next.js caches the answer for an hour, so we call the service at most
      // about once an hour no matter how many people use the site.
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return null;
    return parseMarketRate(await response.json());
  } catch {
    return null;
  }
}

/**
 * True if the market reference was published on or after the day prices were
 * checked. On weekends the ECB's latest rate can be OLDER than our prices; then
 * "how far has the market moved since" has no meaning and we must not show it.
 */
export function isReferenceNewer(referenceDate: string, snapshotAsOf: string): boolean {
  return referenceDate >= snapshotAsOf.slice(0, 10);
}

/**
 * How much the market rate has moved since the snapshot, in percent.
 * Positive = one dollar now buys more rupees than when prices were checked.
 */
export function marketMovePercent(snapshotRate: number, currentRate: number): number {
  return Math.round(((currentRate - snapshotRate) / snapshotRate) * 100 * 100) / 100;
}
