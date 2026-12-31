# FXray

*FXray* is FX (foreign exchange) plus x-ray: the site sees through the markups hidden in exchange rates.

Live at [fxray.org](https://fxray.org).

A comparison website for sending money from the United States to India. Enter a US dollar amount and see what a recipient would get from Wise, Remitly, Western Union, Xoom, Ria, MoneyGram, Crobo, LemFi and ICICI Money2India after fees and exchange-rate markup.

> **Status: MVP showing hand-checked snapshots of real prices (latest: December 30, 2026, 10:09 to 10:15 pm Eastern).** The rates and fees were read by hand from each provider's own website for bank-to-bank transfers of $200, $1,000 and $5,000; the site uses the closest of the three. They are not live, and the site shows their date and time on every comparison. Xoom, LemFi and Xpat are listed as "not ranked" because their public pages leave out a regular rate or a fee. ICICI's fee comes from one existing customer's logged-in account on December 28, and its row says so. The comparison page also shows today's market rate, fetched automatically from the European Central Bank's free reference rates, so visitors can see how far the market has moved since. Set `PRICING_SOURCE=demo` to run on the made-up demonstration data instead.

Built with Next.js (App Router), React, TypeScript and Tailwind CSS. Tests use Vitest. Designed to deploy on Vercel.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/LEARNING_GUIDE.md](docs/LEARNING_GUIDE.md) | **Start here.** Components, props, state, routing, APIs and debugging, explained from a Java/Python background, with a tour of the code. |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the app is built, the folder structure, how the browser and server talk, and why each decision was made. |
| [docs/METHODOLOGY.md](docs/METHODOLOGY.md) | Every financial formula, rounding rule and ranking rule. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones from this MVP to a product with real users. |
| [docs/DATA_SOURCING_PLAN.md](docs/DATA_SOURCING_PLAN.md) | How to get reliable, authorized pricing data. |
| [docs/AUTOMATION.md](docs/AUTOMATION.md) | Automatic prices: what each provider allows, the admin page, setup steps and costs. |
| [docs/FEEDBACK_SETUP.md](docs/FEEDBACK_SETUP.md) | Connecting the feedback form to a private Google Sheet (needed before sharing the site). |
| [docs/ANALYTICS_PLAN.md](docs/ANALYTICS_PLAN.md) | Privacy-conscious analytics design: what to measure and how to keep the numbers honest. |

## Run it on your computer

You need **Node.js 20 or newer** (which includes `npm`) and **Git**.

1. Open a terminal in this folder.
2. Install the libraries the project depends on (only needed the first time, or after `package.json` changes):

   ```powershell
   npm install
   ```

3. Start the development server:

   ```powershell
   npm run dev
   ```

4. Open http://localhost:3000 in your browser. Edit any file under `src/` and the page refreshes by itself.
5. Press `Ctrl+C` in the terminal to stop the server.

You can also look at the raw data the backend sends: http://localhost:3000/api/quotes?amount=1000

## Test it

| Command | What it does |
| --- | --- |
| `npm test` | Runs all unit tests once (the files in `tests/`). |
| `npm run test:watch` | Re-runs the tests every time you save a file. Good while you are changing the math. |
| `npm run typecheck` | Asks TypeScript to check every file for type mistakes without running anything. |
| `npm run build` | Builds the production version, exactly as Vercel will. If this passes, a deploy should work. |
| `npm start` | Serves the production build locally (run `npm run build` first). |

Run `npm test`, `npm run typecheck` and `npm run build` before every commit you plan to deploy.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Sign in at vercel.com with GitHub and choose **Add New > Project**, then pick the repository.
3. Keep the defaults (Vercel detects Next.js) and click **Deploy**.
4. Every later `git push` to the main branch deploys automatically. Pull requests get preview URLs.

**Before sharing the site publicly**, connect the feedback form to a Google Sheet by following [docs/FEEDBACK_SETUP.md](docs/FEEDBACK_SETUP.md). Until then, the live site tells visitors their feedback could not be saved, rather than losing it.

## Project rules

- Never present demonstration or estimated numbers as live or confirmed.
- No scraping provider websites. See the data sourcing plan.
- No fabricated testimonials, user counts or savings figures.
- Collect no financial or identity information from visitors.
