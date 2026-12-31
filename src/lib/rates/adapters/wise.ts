/**
 * Wise: monitoring only.
 *
 * Source: POST /2026Q4/quotes, which Wise documents as needing no key
 * (https://docs.wise.com/api-reference/quote/quotecreateunauthenticated).
 *
 * Why its prices are not published:
 *   1. For a bank payment it only prices a WIRE. On $1,000 that fee was $11.26, while
 *      Wise's own page showed $6.85 to someone paying by ACH. ACH isn't in the reply.
 *   2. The documents describe these quotes as illustrations for partner interfaces.
 *      Whether a public comparison site may show them needs an answer from Wise.
 * So every price is labelled "wire", which checkPrice() keeps out of the comparison.
 * The rate is still useful: it shows the maintainer when Wise has moved and needs a new check.
 *
 * Keep this switched off until Wise has said yes.
 */
import type { CollectedPrice } from "../types";
import { type AdapterContext, type RateAdapter, SourceError } from "./types";

export const WISE_QUOTE_URL = "https://api.wise.com/2026Q4/quotes";
const AMOUNTS = [200, 1000, 5000];

/** Reads one reply. Anything unexpected is an error, never a guess. */
export function parseWiseQuote(json: unknown, amountUsd: number): CollectedPrice {
  const quote = (json ?? {}) as Record<string, unknown>;
  const bad = (what: string) => new SourceError(`Unexpected reply from Wise: ${what}`, false);
  if (quote.sourceCurrency !== "USD" || quote.targetCurrency !== "INR") throw bad("wrong currencies");
  if (quote.sourceAmount !== amountUsd) throw bad("wrong amount");
  if (typeof quote.rate !== "number") throw bad("no rate");
  if (typeof quote.createdTime !== "string") throw bad("no time");
  const options = Array.isArray(quote.paymentOptions) ? (quote.paymentOptions as Record<string, unknown>[]) : [];
  const option = options.find((o) => o.payIn === "BANK_TRANSFER" && o.payOut === "BANK_TRANSFER" && o.disabled === false);
  if (!option) throw bad("no bank payment option");
  const fee = (option.fee as { total?: unknown } | undefined)?.total;
  if (typeof fee !== "number" || typeof option.targetAmount !== "number") throw bad("no fee or total");
  // Our formula must give Wise's own total, or we have misread the reply.
  if (Math.abs((amountUsd - fee) * quote.rate - option.targetAmount) > 1) throw bad("the total does not match the rate and fee");
  return {
    providerId: "wise",
    amountUsd,
    rateType: "standard",
    exchangeRate: quote.rate,
    feeUsd: fee,
    paymentMethod: "wire",
    checkedAt: quote.createdTime,
    marketRate: null,
  };
}

async function readQuote(amountUsd: number, { fetch }: AdapterContext): Promise<CollectedPrice> {
  let response: Response;
  try {
    response = await fetch(WISE_QUOTE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceCurrency: "USD", targetCurrency: "INR", sourceAmount: amountUsd, targetAmount: null }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch (error) {
    throw new SourceError(`Could not reach Wise (${error instanceof Error ? error.name : "unknown"})`, true);
  }
  if (!response.ok) throw new SourceError(`Wise answered ${response.status}`, response.status === 429 || response.status >= 500);
  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new SourceError("Wise sent something that is not JSON", false);
  }
  return parseWiseQuote(json, amountUsd);
}

export const wiseAdapter: RateAdapter = {
  providerId: "wise",
  description: "Watches Wise's rate so you know when to check it again. Never shown to visitors.",
  switchName: "WISE_MONITOR",
  async collect(context) {
    const prices: CollectedPrice[] = [];
    for (const amount of AMOUNTS) prices.push(await readQuote(amount, context));
    return prices;
  },
};
