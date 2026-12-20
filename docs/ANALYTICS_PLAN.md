# Privacy-conscious analytics plan

**Status: page-view counting is on; custom events are not.** Vercel Web Analytics counts page views (`src/components/VercelAnalytics.tsx`). Before each page view is sent, `src/lib/analyticsPrivacy.ts` removes everything after "?" in the address, so exact amounts are never recorded, and drops visits marked as the maintainer's own testing. The privacy page describes exactly this.

The custom events below are designed but not enabled. `src/lib/analytics.ts` defines the events and a `track()` function. It sends nothing unless the environment variable `NEXT_PUBLIC_ANALYTICS_ENDPOINT` is set. In development it prints what it would send to the browser console, so you can check it.

## Principles

1. **Measure the product, not the person.** Count actions; do not build profiles.
2. **Collect the minimum.** No names, emails, IP addresses, bank or identity data, and no exact transfer amounts.
3. **Never fabricate or inflate.** Report only numbers that come from recorded events. If tracking was off or broken for a period, say so instead of estimating.
4. **Separate testing from real use.** Your own visits must never be counted as users.
5. **Separate estimates from confirmations.** Estimated savings (from quotes) and confirmed savings (reported by users after a real transfer) are different metrics and are never added together.
6. **Update the privacy page before turning anything on.**

## What to measure

| Metric | How it is measured | Event or source |
| --- | --- | --- |
| Unique visitors | Count of distinct anonymous visitor IDs per day/week/month | Analytics tool (see below) |
| Returning visitors | Visitors whose anonymous ID was seen on an earlier day | Analytics tool |
| Comparisons run | Count of `comparison_run` events | `comparison_run` |
| Typical amounts | Distribution of `amountBucket` (for example "1000-2499") | `comparison_run` |
| Sort preferences | Count by `sortBy` | `sort_changed` |
| Outbound clicks | Count by provider, by rank position, standard vs promo | `outbound_click` |
| Click-through rate | outbound clicks / comparisons run | derived |
| Feedback | Count by category (message content stays in the feedback store) | `feedback_submitted` |
| Estimated savings shown | Sum or median of the spread between the best and worst providers at the time of comparison, labeled "estimated" | derived from `comparison_run` (add `spreadBucket` later) |
| Confirmed savings | Only from an optional post-transfer survey where a user reports what was delivered | Future, separate store |

Every event carries:

- `context.dataSource`: `demo`, `verified-snapshot` or `live-api`. While the site uses demo data, **all** usage is demo usage and should be reported that way.
- `context.trafficType`: `internal-testing` or `organic`. Visits from `localhost`, or from any browser where a page was opened once with `?internal=1`, are internal. Open the deployed site with `?internal=1` on every device you use.

When reporting numbers anywhere (including applications), report **organic usage only**, and say which data source was live during that period.

## Visitor counting without personal data

Two privacy-respecting choices:

1. **Use a privacy-focused analytics service** that does not use cookies and counts unique visitors with a daily-rotating, salted hash (examples include Plausible, Umami and Vercel Web Analytics; check each one's current documentation and pricing). This is the simplest path and avoids building it yourself. Configure it to send the custom events above.
2. **Self-hosted:** an API route that receives events and stores them in your database. Generate a random anonymous ID in `localStorage` (no cookie, no fingerprinting), rotate it every 90 days, and store only the fields listed above. This is more work but a good learning project.

Either way: no third-party advertising scripts, no session recordings, no cross-site tracking.

## Data retention

- Raw events: delete after 13 months.
- Aggregated counts (for example "comparisons per week"): can be kept indefinitely because they describe no individual.
- Feedback: keep until resolved, then delete any email address that was provided.

## Turning it on (Milestone 2 checklist)

1. Pick option 1 or 2 above.
2. Set `NEXT_PUBLIC_ANALYTICS_ENDPOINT` in Vercel's environment variables (or install the chosen service's script).
3. Update `/privacy` to name the service and describe exactly what is collected.
4. Visit the site with `?internal=1` on your own devices.
5. Verify in the dashboard that test visits are labeled `internal-testing`.
6. Write down the date tracking started, so any future report states the period it covers.
