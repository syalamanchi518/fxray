/**
 * The home page ( / ). A server component: no state, no browser code, so it
 * is rendered to HTML ahead of time and loads fast.
 *
 * The quick-start form is a plain HTML form with method="get": submitting it
 * sends the browser to /compare?amount=<value>. No JavaScript needed.
 */
import type { CSSProperties } from "react";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { FeatureCards } from "@/components/FeatureCards";
import { ProviderBadge } from "@/components/compare/ProviderBadge";
import { WhatsNewHeadline } from "@/components/WhatsNewHeadline";
import { PROVIDER_LIST } from "@/lib/providers";
import { SITE_TAGLINE } from "@/lib/site";

/** Starts one piece of the opening sequence after a short wait. */
const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

export default function HomePage() {
  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Backdrop />
        <div className="mx-auto grid max-w-6xl gap-9 px-4 pb-12 pt-8 sm:px-6 md:grid-cols-[1.2fr_1fr] md:items-center md:gap-12 md:pb-24 md:pt-20">
          <div>
            <div className="enter-pop origin-left" style={delay(120)}>
              <WhatsNewHeadline />
              <p className="mb-4 inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-900">
                Early preview: real prices checked by hand, not live
              </p>
            </div>
            <h1 className="text-[clamp(2rem,10vw,3.75rem)] font-bold leading-[1.08] tracking-tight text-navy-950 md:text-[2.5rem] lg:text-[3.3rem] xl:text-6xl">
              <span className="headline-line">
                <span style={delay(180)}>Sending money</span>
              </span>{" "}
              <span className="headline-line">
                <span style={delay(270)}>to India? See what</span>
              </span>{" "}
              <span className="headline-line">
                <span style={delay(360)}>
                  <span className="text-gradient">actually arrives.</span>
                </span>
              </span>
            </h1>
            <p className="enter-up mt-5 max-w-xl text-lg text-navy-600" style={delay(500)}>
              {SITE_TAGLINE}
            </p>
          </div>

          <div className="enter-side" style={delay(260)}>
            <form action="/compare" method="get" className="card-highlight glow p-5 sm:p-7">
              <label htmlFor="home-amount" className="block text-sm font-semibold text-navy-800">
                You send (USD)
              </label>
              <div className="relative mt-2">
                <span className="pointer-events-none absolute inset-y-0 left-4 z-10 flex items-center text-2xl font-semibold text-emerald-700">
                  $
                </span>
                <input
                  id="home-amount"
                  name="amount"
                  inputMode="decimal"
                  defaultValue="1000"
                  autoComplete="off"
                  className="field w-full rounded-xl py-3.5 pl-10 pr-4 text-2xl font-semibold tabular-nums"
                />
              </div>
              <button type="submit" className="btn-primary group mt-4 w-full px-6 py-4 text-lg">
                Compare providers
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="ml-2 inline-block h-4 w-4 transition-transform duration-300 ease-spring motion-safe:group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <path d="M2 8h11M9 3.5 13.5 8 9 12.5" />
                </svg>
              </button>
              <div aria-hidden="true" className="mt-5 flex flex-wrap gap-1.5">
                {PROVIDER_LIST.map((p) => (
                  <ProviderBadge key={p.id} providerId={p.id} />
                ))}
              </div>
              <p className="mt-2 text-xs text-navy-500">Compares {PROVIDER_LIST.map((p) => p.name).join(", ")}.</p>
            </form>
          </div>
        </div>
      </section>

      <section aria-label="How FXray compares" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:-mt-6 md:pb-20">
        <FeatureCards />
        <p className="mt-8 text-sm text-navy-600">
          <Link
            href="/methodology"
            className="font-medium text-emerald-700 underline underline-offset-2 transition-colors hover:text-emerald-800"
          >
            See how the math works
          </Link>
        </p>
      </section>
    </>
  );
}
