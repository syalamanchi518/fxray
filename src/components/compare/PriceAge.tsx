"use client";
import { useEffect, useState } from "react";
import { FRESHNESS_LABELS, type Freshness, freshnessOf, timeAgo } from "@/lib/freshness";
import type { QuoteResult } from "@/lib/types";

const DOT: Record<Freshness, string> = {
  recent: "bg-emerald-500",
  delayed: "bg-amber-400",
  stale: "bg-amber-600",
  "too-old": "bg-ink-400",
};

/** The current time, updated once a minute so "8 minutes ago" keeps counting. */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** "● By hand, 3 hours ago" with "Stale" below it. The words carry the meaning; the dot only repeats it. */
export function PriceAge({ quote, now }: { quote: QuoteResult; now: Date }) {
  if (!quote.checkedAt) return null;
  const freshness = freshnessOf(quote.checkedAt, now);
  const exact = new Date(quote.checkedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  return (
    <span className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-xs font-normal text-ink-600" title={`Last updated ${exact}, your time`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT[freshness]}`} />
      <span>
        {quote.origin === "api" ? "Updated " : "By hand, "}<time dateTime={quote.checkedAt}>{timeAgo(quote.checkedAt, now)}</time>
        {freshness !== "recent" && (
          <span className="text-ink-500 lg:block"><span className="lg:hidden"> · </span>{FRESHNESS_LABELS[freshness]}</span>
        )}
      </span>
    </span>
  );
}
