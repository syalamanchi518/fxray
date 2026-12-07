# Tarazu

*Tarazu* (ترازو / तराज़ू) is Hindi and Urdu for a weighing scale: the site weighs money transfer providers against each other.

A comparison website for sending money from the United States to India. Enter a US dollar amount and see what a recipient would get from Wise, Remitly, Western Union, Xoom, Ria and ICICI Money2India after fees and exchange-rate markup.

> **Status: MVP with demonstration data only.** Every rate, fee and delivery time in this project was written by hand to test the logic. None of it is a real quote, and the site says so on every comparison.

Built with Next.js (App Router), React, TypeScript and Tailwind CSS. Tests use Vitest. Designed to deploy on Vercel.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/LEARNING_GUIDE.md](docs/LEARNING_GUIDE.md) | **Start here.** Components, props, state, routing, APIs and debugging, explained from a Java/Python background, with a tour of the code. |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | How the app is built, the folder structure, how the browser and server talk, and why each decision was made. |
| [docs/METHODOLOGY.md](docs/METHODOLOGY.md) | Every financial formula, rounding rule and ranking rule. |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Milestones from this MVP to a product with real users. |
| [docs/DATA_SOURCING_PLAN.md](docs/DATA_SOURCING_PLAN.md) | How to get reliable, authorized pricing data. |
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

**Before sharing the site publicly**, finish Milestone 2 in the roadmap: feedback is currently written only to server logs, and Vercel keeps those for a short time on the free plan. Connect a database so no feedback is lost.

## Project rules

- Never present demonstration or estimated numbers as live or confirmed.
- No scraping provider websites. See the data sourcing plan.
- No fabricated testimonials, user counts or savings figures.
- Collect no financial or identity information from visitors.
