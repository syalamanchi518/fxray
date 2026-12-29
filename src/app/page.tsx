/**
 * The home page ( / ). A server component: no state, no browser code, so it
 * is rendered to HTML ahead of time and loads fast.
 *
 * The quick-start form is a plain HTML form with method="get": submitting it
 * sends the browser to /compare?amount=<value>. No JavaScript needed.
 */
import Link from "next/link";
import { WhatsNewHeadline } from "@/components/WhatsNewHeadline";
import { PROVIDER_LIST } from "@/lib/providers";
import { SITE_TAGLINE } from "@/lib/site";

/** Kept to three short lines on purpose: visitors said the page had too much on it. */
const POINTS = [
  "Shows the rupees that actually arrive, after fees and exchange rates.",
  "Ranks by regular prices, not first-time deals.",
  "No ads and no commissions.",
];

export default function HomePage() {
  return (
    <>
      <section className="border-b border-navy-100 bg-gradient-to-b from-navy-50 to-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_1fr] md:items-center md:py-20">
          <div>
            <WhatsNewHeadline />
            <p className="mb-3 inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
              Early preview: real prices checked by hand, not live
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-navy-950 sm:text-5xl">
              Sending money to India? See what actually arrives.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-navy-600">
              {SITE_TAGLINE}
            </p>
          </div>

          <form
            action="/compare"
            method="get"
            className="rounded-2xl border border-navy-100 bg-white p-6 shadow-sm"
          >
            <label htmlFor="home-amount" className="block text-sm font-medium text-navy-800">
              You send (USD)
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-navy-500">$</span>
              <input
                id="home-amount"
                name="amount"
                inputMode="decimal"
                defaultValue="1000"
                autoComplete="off"
                className="w-full rounded-lg border border-navy-200 py-3 pl-7 pr-3 text-lg tabular-nums outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
            <button
              type="submit"
              className="mt-4 w-full rounded-lg bg-navy-900 px-6 py-3 font-medium text-white transition-colors hover:bg-navy-800"
            >
              Compare providers
            </button>
            <p className="mt-3 text-xs text-navy-500">
              Compares {PROVIDER_LIST.map((p) => p.name).join(", ")}.
            </p>
          </form>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
          {POINTS.map((point) => (
            <li key={point} className="border-l-2 border-emerald-600 pl-4 leading-7 text-navy-800">
              {point}
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-navy-600">
          <Link href="/methodology" className="font-medium text-emerald-700 underline underline-offset-2">
            See how the math works
          </Link>
        </p>
      </section>
    </>
  );
}
