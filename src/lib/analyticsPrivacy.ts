/**
 * Privacy rules applied to Vercel Web Analytics before anything leaves the browser.
 *
 * Vercel records the address of every page view. Our compare page puts the exact
 * amount in the address (/compare?amount=1000), and our privacy page promises we
 * never record exact amounts. So we remove everything after "?" or "#" first.
 *
 * Visits marked as the maintainer's own testing are not sent at all, so they are
 * never counted as real usage (see detectTrafficType in analytics.ts).
 */
import type { TrafficType } from "./analytics";

/** "https://site/compare?amount=1000#x" -> "https://site/compare" */
export function scrubAnalyticsUrl(url: string): string {
  const cut = url.search(/[?#]/);
  return cut === -1 ? url : url.slice(0, cut);
}

/** Return the event with a scrubbed address, or null to send nothing. */
export function prepareAnalyticsEvent<T extends { url: string }>(event: T, trafficType: TrafficType): T | null {
  if (trafficType === "internal-testing") return null;
  const url = scrubAnalyticsUrl(event.url);
  // Only the maintainer opens the admin page.
  if (/\/admin\/?$/.test(url)) return null;
  return { ...event, url };
}
