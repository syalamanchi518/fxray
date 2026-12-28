/**
 * Display formatting. Kept separate from calc.ts so the math never depends on
 * how numbers look on screen. Intl.NumberFormat is built into every browser.
 */

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

// en-IN groups digits the Indian way: 1,23,456.78 (lakh / crore).
const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUsd(value: number): string {
  return usd.format(value);
}

/** For amounts people type: "$1,000", but "$1,000.50" when there are cents. */
export function formatShortUsd(value: number): string {
  return usd.format(value).replace(/\.00$/, "");
}

/** "$200, $1,000 and $5,000" */
export function formatAmountList(amounts: number[]): string {
  const names = amounts.map(formatShortUsd);
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

export function formatInr(value: number): string {
  return inr.format(value);
}

/**
 * Exchange rates are shown with 2 decimals, e.g. 92.45, because that is easier to read.
 * Display only: calc.ts always uses the full rate (92.4458), so totals stay exact.
 */
export function formatRate(value: number): string {
  return value.toFixed(2);
}

/** Percent with 2 decimals. Uses a real minus sign for negatives. */
export function formatPercent(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const text = Math.abs(rounded).toFixed(2) + "%";
  return rounded < 0 ? "−" + text : text;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/**
 * Whole days between a date like "2026-12-18" and now, counted in UTC.
 * Used to warn visitors when hand-checked prices are getting old.
 */
export function daysSince(isoDate: string, now: Date = new Date()): number {
  const then = Date.parse(isoDate.length === 10 ? `${isoDate}T00:00:00Z` : isoDate);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.max(0, Math.floor((today - then) / 86_400_000));
}
