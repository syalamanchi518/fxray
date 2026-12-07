/**
 * Privacy-conscious analytics: the event design, wired up but OFF by default.
 *
 * Nothing is sent anywhere unless NEXT_PUBLIC_ANALYTICS_ENDPOINT is set
 * (see docs/ANALYTICS_PLAN.md). Until then, `track` only prints to the
 * browser console during local development so you can see what WOULD be sent.
 *
 * Rules built into these types:
 *  - No names, emails, bank details, IP addresses or exact amounts.
 *  - Amounts are bucketed ("500-999") so a single transfer cannot be identified.
 *  - Every event says whether the data shown was demo data, and whether the
 *    visit looks like internal testing, so demo/testing usage is never counted
 *    as real (organic) usage.
 */
import type { DataSourceKind, ProviderId, RateType, SortKey } from "./types";

export type TrafficType = "internal-testing" | "organic";

export type AnalyticsEvent =
  | { name: "comparison_run"; amountBucket: string; sortBy: SortKey; showPromos: boolean }
  | { name: "sort_changed"; sortBy: SortKey }
  | { name: "outbound_click"; providerId: ProviderId; rateType: RateType; rank: number }
  | { name: "feedback_submitted"; category: string };

/** Fields added to every event automatically. */
export interface EventContext {
  dataSource: DataSourceKind;
  trafficType: TrafficType;
  path: string;
}

const BUCKETS = [100, 250, 500, 1000, 2500, 5000, 10000, 25000];

/** Coarse amount ranges, e.g. 1200 -> "1000-2499". Never send the exact amount. */
export function amountBucket(amountUsd: number): string {
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) return "invalid";
  let lower = 0;
  for (const upper of BUCKETS) {
    if (amountUsd < upper) return `${lower}-${upper - 1}`;
    lower = upper;
  }
  return `${lower}+`;
}

const INTERNAL_FLAG_KEY = "tarazu_internal";

/**
 * Visits from localhost, or from a browser where someone opened any page with
 * ?internal=1 once, are marked as internal testing. Do that on your own devices.
 */
export function detectTrafficType(): TrafficType {
  if (typeof window === "undefined") return "internal-testing";
  const { hostname, search } = window.location;
  try {
    if (new URLSearchParams(search).get("internal") === "1") {
      window.localStorage.setItem(INTERNAL_FLAG_KEY, "1");
    }
    if (window.localStorage.getItem(INTERNAL_FLAG_KEY) === "1") return "internal-testing";
  } catch {
    // localStorage can be blocked (private browsing). Fall through to the hostname check.
  }
  if (hostname === "localhost" || hostname === "127.0.0.1") return "internal-testing";
  return "organic";
}

export function track(event: AnalyticsEvent, dataSource: DataSourceKind = "demo"): void {
  if (typeof window === "undefined") return;
  const payload = {
    ...event,
    context: { dataSource, trafficType: detectTrafficType(), path: window.location.pathname } satisfies EventContext,
  };

  const endpoint = process.env.NEXT_PUBLIC_ANALYTICS_ENDPOINT;
  if (!endpoint) {
    if (process.env.NODE_ENV === "development") console.debug("[analytics disabled]", payload);
    return;
  }
  // sendBeacon survives the page closing (useful for outbound clicks).
  const body = JSON.stringify(payload);
  if (!navigator.sendBeacon?.(endpoint, body)) {
    fetch(endpoint, { method: "POST", body, keepalive: true }).catch(() => undefined);
  }
}
