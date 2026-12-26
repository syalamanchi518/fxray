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

const STEPS = [
  {
    title: "Enter what you will spend",
    body: "Type the total in US dollars, fee included. That is the number that leaves your account.",
  },
  {
    title: "See every cost separately",
    body: "Each provider's upfront fee and the markup hidden in its exchange rate are shown side by side.",
  },
  {
    title: "Compare what arrives in rupees",
    body: "Providers are ranked by the amount your recipient receives, which is the number that matters.",
  },
];

const PRINCIPLES = [
  {
    title: "Data is labeled honestly",
    body: "Every result states where its numbers came from and when. Today that is a snapshot of real prices checked by hand on a known date, and the site says so on every comparison.",
  },
  {
    title: "Promotions are kept apart",
    body: "First-transfer offers are shown separately from standard rates, so a one-time deal never decides the ranking.",
  },
  {
    title: "The math is public",
    body: "Every formula is written out on the methodology page, along with its limitations.",
  },
  {
    title: "No paid placement",
    body: "Providers cannot pay to be ranked higher. Links go to their official homepages without affiliate codes.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="border-b border-navy-100 bg-gradient-to-b from-navy-50 to-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1.2fr_1fr] md:items-center md:py-24">
          <div>
            <WhatsNewHeadline />
            <p className="mb-3 inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
              Early preview: real prices checked by hand, not live
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-navy-950 sm:text-5xl">
              Sending money to India? See what actually arrives.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-navy-600">
              {SITE_TAGLINE} Fees, exchange-rate markups and delivery times for up to {PROVIDER_LIST.length} providers,
              including money transfer services and a bank, compared in one place.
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

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight text-navy-900">How it works</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-xl border border-navy-100 p-6 transition-shadow hover:shadow-sm">
              <span className="text-sm font-semibold text-emerald-700">Step {index + 1}</span>
              <h3 className="mt-2 font-semibold text-navy-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-navy-600">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-navy-100 bg-navy-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight text-navy-900">Why the exchange rate matters</h2>
          <div className="mt-6 grid gap-8 md:grid-cols-2">
            <p className="leading-7 text-navy-700">
              A transfer can advertise a low or zero fee and still cost more, because the provider converts your
              dollars at a rate below the mid-market rate (the midpoint between what banks pay to buy and sell
              currency) and keeps the difference. That markup does not appear as a fee.
            </p>
            <p className="leading-7 text-navy-700">
              This site turns both costs into one comparable number: the rupees your recipient gets. The{" "}
              <Link href="/methodology" className="font-medium text-emerald-700 underline underline-offset-2">
                methodology page
              </Link>{" "}
              shows exactly how that number is calculated.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="text-2xl font-semibold tracking-tight text-navy-900">Our commitments</h2>
        <ul className="mt-8 grid gap-6 sm:grid-cols-2">
          {PRINCIPLES.map((item) => (
            <li key={item.title} className="border-l-2 border-emerald-600 pl-4">
              <h3 className="font-semibold text-navy-900">{item.title}</h3>
              <p className="mt-1 text-sm leading-6 text-navy-600">{item.body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-12">
          <Link
            href="/compare"
            className="inline-flex rounded-lg bg-emerald-600 px-6 py-3 font-medium text-white transition-colors hover:bg-emerald-700"
          >
            Start a comparison
          </Link>
        </div>
      </section>
    </>
  );
}
