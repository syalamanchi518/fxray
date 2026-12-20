"use client";
/**
 * Vercel Web Analytics with our privacy rules applied.
 * This must be a client component because `beforeSend` is a function, and
 * functions cannot be passed from the server-rendered layout to the browser.
 */
import { Analytics } from "@vercel/analytics/next";
import { detectTrafficType } from "@/lib/analytics";
import { prepareAnalyticsEvent } from "@/lib/analyticsPrivacy";

export function VercelAnalytics() {
  return <Analytics beforeSend={(event) => prepareAnalyticsEvent(event, detectTrafficType())} />;
}
