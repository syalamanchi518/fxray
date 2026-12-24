# Roadmap

Each milestone ends with something working, tested and committed. Do not start the next one until the current one is done. Rough time estimates assume a few hours per week alongside school.

## Milestone 1: MVP with demonstration data (this version)

- [x] Next.js + TypeScript + Tailwind project, tracked in Git
- [x] Calculation engine with unit tests (validation, fees, markup, rounding, ties, promos, limits)
- [x] `PricingSource` interface with a clearly labeled demo source
- [x] `/api/quotes` endpoint and interactive comparison page (sort by INR, fee, speed; promos separate)
- [x] Landing, methodology, about, feedback and privacy pages
- [x] Analytics event design (disabled), architecture and data-sourcing documents
- [x] First hand-checked snapshot of real prices (December 18, 2026) shown by default, with today's ECB market rate alongside
- [x] Second snapshot (December 20, 2026) with the time of day recorded and Western Union added
- [x] Third snapshot (December 21, 2026) with MoneyGram added, and new-customer amounts shown beside existing-customer amounts
- [x] Fourth snapshot (December 22, 2026) with Crobo added, faster-by-card delivery notes, and a top picks box
- [x] Fifth snapshot (December 24, 2026): same eight providers, same order, rates up slightly

**Your learning goals:** run the app, read every file in `src/lib`, change a demo number and watch a test fail, then fix the test. Rewrite the About page in your own words.

## Milestone 2: Launch-ready foundation (2 to 3 weeks)

Required before sharing the site with anyone outside friends and family.

- [ ] Store feedback in a database (for example Vercel Postgres, Neon or Supabase free tier). Add a `FeedbackStore` interface the same way `PricingSource` works.
- [ ] Deploy to Vercel; connect a custom domain if you want one.
- [ ] Add ESLint and a GitHub Actions workflow that runs `npm test`, `npm run typecheck` and `npm run build` on every push.
- [ ] Accessibility pass: keyboard-only walkthrough, screen reader check (NVDA on Windows is free), Lighthouse score.
- [ ] Turn on privacy-conscious analytics (see `ANALYTICS_PLAN.md`) and update the privacy page **before** it goes live.

## Milestone 3: First real data (3 to 6 weeks)

- [ ] Implement `verifiedSnapshotSource`: prices you check by hand on each provider's own site, saved as JSON with a timestamp, the exact amount quoted, payment and payout method, and who checked. See `DATA_SOURCING_PLAN.md`.
- [ ] Add a licensed or official mid-market reference rate with its timestamp.
- [ ] Show the "as of" time prominently and hide (or grey out) data older than a set limit, for example 48 hours.
- [ ] Contact providers about official quote APIs or partner programs. Record responses.
- [ ] Write the honest launch announcement: what the site does, what data it uses, and its limits.

## Milestone 4: Learn from real users (ongoing)

- [ ] Review analytics weekly: unique visitors, comparisons, returning visitors, outbound clicks, feedback. Always exclude internal testing.
- [ ] Optional post-transfer survey: "How much did your recipient actually receive?" This is the only source of **confirmed** savings, kept separate from estimates.
- [ ] Fix the most-reported problems first.

## Later (do not build yet)

Ideas to revisit only after Milestones 2 to 4 are solid:

- More corridors (for example UK to India, US to Mexico)
- Historical rate charts
- Rate alerts by email
- Markup statistics over time (a good statistics and economics project once you have verified data)
- An admin dashboard for entering verified snapshots and reviewing feedback
- Payout-method and payment-method options (UPI, cash pickup, debit card)
