# Architecture

## The big picture

```
 Browser (visitor's computer)                    Server (Vercel, or your PC during `npm run dev`)
 ─────────────────────────────                   ────────────────────────────────────────────────
 /compare page                                    src/app/api/quotes/route.ts
   ComparisonTool (React, "use client")             1. parseAmount()        validate input again
     user types 1000, clicks Compare                2. getPricingSource()   pick the data source
     fetch("/api/quotes?amount=1000")  ─── HTTP ──► 3. getSnapshot()        latest snapshot
                                                    4. buildComparison()    calc.ts math
     receives JSON, stores it in state ◄── JSON ─── 5. return JSON
     React re-draws the table
     sortQuotes() runs in the browser when the
     user changes the sort (no server call)
```

There are three layers, and each only talks to the one below it:

1. **User interface** (`src/app/**/page.tsx`, `src/components/`): what people see and click.
2. **API routes** (`src/app/api/`): small server functions the browser calls over HTTP.
3. **Domain logic** (`src/lib/`): plain TypeScript with no React and no web code. The math (`calc.ts`), the assembly of a full comparison (`compare.ts`), and the pricing sources (`pricing/`).

The rule that matters most: **all money math lives in `src/lib/calc.ts` as pure functions.** A pure function depends only on its inputs, so the same input always gives the same output. That makes the math easy to test, easy to reason about, and usable on both the server and in the browser.

## Folder structure

```
.
├── README.md                     how to run, test and deploy
├── docs/                         the documents you are reading
├── package.json                  dependencies and npm scripts
├── tsconfig.json                 TypeScript settings ("@/..." means "src/...")
├── next.config.ts                Next.js settings
├── postcss.config.mjs            plugs Tailwind into the build
├── vitest.config.ts              test runner settings
├── tests/
│   ├── calc.test.ts              formulas, rounding, validation, sorting, ties
│   ├── compare.test.ts           full comparisons using the demo dataset
│   └── feedback-analytics.test.ts
└── src/
    ├── app/                      every folder here is a URL (see "Routing")
    │   ├── layout.tsx            wraps every page: header, footer, <html>
    │   ├── globals.css           Tailwind import + navy colour tokens
    │   ├── page.tsx              /            landing page
    │   ├── compare/page.tsx      /compare     comparison page
    │   ├── methodology/page.tsx  /methodology
    │   ├── about/page.tsx        /about
    │   ├── feedback/page.tsx     /feedback
    │   ├── privacy/page.tsx      /privacy
    │   ├── not-found.tsx         shown for unknown URLs
    │   └── api/
    │       ├── quotes/route.ts   GET  /api/quotes?amount=1000
    │       └── feedback/route.ts POST /api/feedback
    ├── components/
    │   ├── SiteHeader.tsx, SiteFooter.tsx, PageShell.tsx
    │   ├── DataSourceNotice.tsx  the data-source label (demo / checked by hand / live)
    │   ├── FeedbackForm.tsx
    │   └── compare/              pieces of the comparison page
    │       ├── ComparisonTool.tsx      owns the state, calls the API
    │       ├── AmountForm.tsx          amount input
    │       ├── SortControls.tsx        sort buttons
    │       ├── ResultsTable.tsx        table (desktop) + cards (mobile)
    │       ├── SavingsSummaryCard.tsx  estimated best-vs-worst difference
    │       ├── PromoSection.tsx        promotions, kept separate
    │       └── ProviderLink.tsx        link to official site
    └── lib/
        ├── types.ts              shared data shapes
        ├── calc.ts               all formulas (pure functions)
        ├── compare.ts            builds a full ComparisonResponse
        ├── providers.ts          names and official URLs
        ├── format.ts             number formatting for display
        ├── feedback.ts           feedback validation (shared by form and API)
        ├── analytics.ts          event design, off by default
        ├── site.ts               site name and nav links
        └── pricing/
            ├── PricingSource.ts       the interface every data source implements
            ├── demoData.ts            the hand-written demo dataset
            ├── demoPricingSource.ts   PricingSource that returns demoData
            ├── snapshots/2026-12-18.ts real prices checked by hand on Dec 18, 2026
            ├── verifiedSnapshotSource.ts PricingSource that returns the latest snapshot
            └── index.ts               picks which source the app uses (snapshot by default)
```

## Routing

Next.js uses **file-based routing**: the folder path under `src/app` is the URL. `src/app/methodology/page.tsx` is served at `/methodology`. A `route.ts` file instead of `page.tsx` makes an API endpoint that returns data rather than a page. To add a page at `/faq`, create `src/app/faq/page.tsx` that exports a component.

## Server components and client components

By default, every component in `src/app` is a **server component**: Next.js runs it on the server and sends finished HTML. These load fast and can read secrets, but cannot respond to clicks.

A file that starts with `"use client"` is a **client component**: its code is also sent to the browser so it can use state and react to typing and clicking. We use client components only where needed (the comparison tool, the feedback form, links that record clicks). Everything else, like the methodology and privacy pages, is server-rendered.

## The pricing-source seam

`PricingSource` (in `src/lib/pricing/PricingSource.ts`) is an interface with one method, `getSnapshot(corridor)`. Two objects implement it: `verifiedSnapshotSource` (the default, real prices checked by hand) and `demoPricingSource` (made-up numbers, used when `PRICING_SOURCE=demo`). Every snapshot carries a `source` field (`"demo"`, `"verified-snapshot"` or `"live-api"`) and an `asOf` timestamp, and the UI label (`DataSourceNotice`) is chosen from that field. So:

- Adding real data means writing a new `PricingSource` and changing one line in `pricing/index.ts`. No page or component changes.
- It is structurally impossible for demo data to be shown with a "live" label, because the label comes from the data itself.
- Today's market rate comes from `src/lib/marketRate.ts`, which the API route calls alongside the pricing source. It is shown as a separate note and never mixed into the snapshot's markups, because comparing older prices with today's market would make every markup wrong. If the rate service is down, the note is simply left out.

- `storedPricingSource` is used when `DATABASE_URL` is set. It puts newer approved prices on top of the hand-checked snapshot. See [AUTOMATION.md](AUTOMATION.md).

## Key decisions and trade-offs

| Decision | Why | Trade-off |
| --- | --- | --- |
| **Next.js App Router** | Pages and API endpoints in one project, one deploy, first-class on Vercel. | More concepts to learn (server vs client components) than a plain React app. |
| **TypeScript** | Catches mistakes like a misspelled field before the code runs, much like Java's compiler. | Slightly more typing; type errors can feel strict at first. |
| **Tailwind CSS** | Styles live next to the markup, so a component is one file. No naming CSS classes. | Long `className` strings. They read naturally once you know the common utilities. |
| **Math in pure functions, computed on the server** | One source of truth, easy to test, and ready for real data that needs secret keys. | One network round trip per comparison. Sorting runs in the browser to avoid extra calls. |
| **Fee included in the amount entered** | Every provider is compared on the same budget, so "INR received" is directly comparable. | Some providers show fees on top. The methodology page explains the choice. |
| **Money in integer cents and paise** | Avoids floating-point errors like 0.1 + 0.2 = 0.30000000000000004. | A little extra conversion code. |
| **Promotions separate from ranking** | Most people get a promo once; ranking by it would mislead regular senders. | Users who are new customers must look at a second section. |
| **Database is optional** | Prices added on `/admin` or by an integration live in Postgres. Without one, the site still works from the snapshots in the code. | Two places can hold prices. `overlayPrices` merges them, and the newer one wins. |
| **Vitest for tests** | Fast, works with TypeScript and the `@/` imports out of the box. | None significant for this project. |
| **No ESLint yet** | Fewer tools to learn at first; `typecheck` and tests catch the most important problems. | Add ESLint in Milestone 2 for style and React-specific checks. |

## Where to put new code

- A new formula: `src/lib/calc.ts`, with tests in `tests/calc.test.ts`.
- A new data source: a new file in `src/lib/pricing/` implementing `PricingSource`.
- A new page: `src/app/<name>/page.tsx`, and add it to `NAV_LINKS` in `src/lib/site.ts` if it belongs in the menu.
- A new reusable piece of UI: `src/components/`.
