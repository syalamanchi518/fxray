/**
 * How old a price may be, and what the site may do with it at each age.
 * Change the limits here and every label, warning and ranking follows.
 */
export const FRESHNESS = {
  /** Newer than this: "Recently updated". */
  recentMinutes: 30,
  /** Up to this: "Update delayed". Older: "Stale". */
  delayedMinutes: 60,
  /** Older than this: shown with its date, but never ranked or named as the best. */
  rankingHours: 24,
};

export type Freshness = "recent" | "delayed" | "stale" | "too-old";

export const FRESHNESS_LABELS: Record<Freshness, string> = {
  recent: "Recently updated",
  delayed: "Update delayed",
  stale: "Stale",
  "too-old": "Too old to rank",
};

const MINUTE = 60_000;
/** Clocks differ a little between computers. A price "from the future" by more than this is not trusted. */
const CLOCK_TOLERANCE_MS = 5 * MINUTE;

/** A missing, unreadable or future time counts as too old: we never assume a price is fresh. */
export function freshnessOf(checkedAt: string | undefined, now: Date): Freshness {
  const age = checkedAt ? now.getTime() - Date.parse(checkedAt) : NaN;
  if (Number.isNaN(age) || age < -CLOCK_TOLERANCE_MS) return "too-old";
  if (age < FRESHNESS.recentMinutes * MINUTE) return "recent";
  if (age <= FRESHNESS.delayedMinutes * MINUTE) return "delayed";
  if (age <= FRESHNESS.rankingHours * 60 * MINUTE) return "stale";
  return "too-old";
}

/** "just now", "8 minutes ago", "3 hours ago", "2 days ago" */
export function timeAgo(checkedAt: string, now: Date): string {
  const minutes = Math.floor((now.getTime() - Date.parse(checkedAt)) / MINUTE);
  if (!(minutes >= 1)) return "just now";
  const say = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"} ago`;
  if (minutes < 60) return say(minutes, "minute");
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? say(hours, "hour") : say(Math.floor(hours / 24), "day");
}

/** Two prices can be compared with each other only if they were read around the same time. */
export function checkedTogether(a: string | undefined, b: string | undefined): boolean {
  if (a === b) return true;
  return a !== undefined && b !== undefined && Math.abs(Date.parse(a) - Date.parse(b)) <= FRESHNESS.delayedMinutes * MINUTE;
}

interface Dated {
  checkedAt?: string;
  available: boolean;
}

export interface AgeSplit<T> {
  /** Prices that may be ranked. */
  current: T[];
  /** Prices past the ranking limit. */
  old: T[];
  /** True when fewer than two current prices are left, so there is nothing fair to rank. */
  paused: boolean;
}

/** Without `now` nothing is too old. That is for history pages, which show past prices on purpose. */
export function splitByAge<T extends Dated>(quotes: T[], now: Date | undefined): AgeSplit<T> {
  if (!now) return { current: quotes, old: [], paused: false };
  const old = quotes.filter((quote) => freshnessOf(quote.checkedAt, now) === "too-old");
  const current = quotes.filter((quote) => !old.includes(quote));
  return { current, old, paused: old.some((q) => q.available) && current.filter((q) => q.available).length < 2 };
}
