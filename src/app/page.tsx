/**
 * The home page ( / ). A server component: the page is built ahead of time with
 * the latest hand-checked prices already in it, and only the globe and the
 * X-ray demo run code in the browser.
 *
 * The quick-start form is a plain HTML form with method="get": submitting it
 * sends the browser to /compare?amount=<value>. No JavaScript needed.
 */
import type { CSSProperties } from "react";
import Link from "next/link";
import { Backdrop } from "@/components/Backdrop";
import { Opening } from "@/components/Opening";
import { Reveal } from "@/components/Reveal";
import { ProviderBadge } from "@/components/compare/ProviderBadge";
import { WhatsNewHeadline } from "@/components/WhatsNewHeadline";
import { Globe } from "@/components/home/Globe";
import { Principles } from "@/components/home/Principles";
import { TransferXray } from "@/components/home/TransferXray";
import { buildComparison } from "@/lib/compare";
import { costParts } from "@/lib/costBreakdown";
import { formatShortUsd } from "@/lib/format";
import { getPricingSource } from "@/lib/pricing";
import { PROVIDER_LIST } from "@/lib/providers";
import { SITE_TAGLINE } from "@/lib/site";

/** Starts one piece of the opening sequence after a short wait. */
const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/** The amount used in the X-ray demo. One we checked, so nothing is estimated from another amount. */
const DEMO_USD = 1000;

export default async function HomePage() {
  const comparison = buildComparison(DEMO_USD, await getPricingSource().getSnapshot("USD-INR"));
  const transfers = comparison.standard
    .filter((quote) => quote.available)
    // Most expensive first: that is where an X-ray has something to show.
    .sort((a, b) => b.totalCostUsd - a.totalCostUsd)
    .map((quote) => ({
      providerId: quote.providerId,
      name: quote.providerName,
      sendUsd: quote.sendAmountUsd,
      exchangeRate: quote.exchangeRate,
      inrReceived: quote.inrReceived,
      ...costParts(quote),
    }));

  return (
    <>
      <Opening />
      <section className="relative isolate overflow-hidden">
        <Backdrop />
        <Globe className="hero-globe enter-depth" />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pb-80 pt-8 sm:px-6 md:min-h-[min(48rem,calc(100svh-3.6rem))] md:grid-cols-[1.25fr_1fr] md:items-end md:gap-10 md:pb-10 md:pt-10">
          <div className="md:self-center">
            <div className="enter-up" style={delay(520)}>
              <WhatsNewHeadline />
              <p className="mb-5 inline-flex rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">
                Early preview: real prices checked by hand, not live
              </p>
            </div>
            <h1 className="display text-[clamp(2.4rem,11.5vw,4rem)] md:text-[2.4rem] lg:text-[3.9rem] xl:text-[4.5rem]">
              <span className="headline-line">
                <span style={delay(420)}>Sending money</span>
              </span>{" "}
              <span className="headline-line">
                <span style={delay(500)}>to India? See what</span>
              </span>{" "}
              <span className="headline-line">
                <span style={delay(580)}>
                  <span className="text-gradient">actually arrives.</span>
                </span>
              </span>
            </h1>
            <p className="enter-up mt-5 max-w-md text-lg text-ink-700" style={delay(760)}>
              {SITE_TAGLINE}
            </p>
          </div>

          <div className="enter-depth md:justify-self-end" style={delay(620)}>
            <div className="tilt" data-tilt="7">
              <form action="/compare" method="get" className="beam-panel glow p-4 backdrop-blur-xl sm:p-6 md:w-[24rem]">
                <label htmlFor="home-amount" className="block text-sm font-bold text-ink-800">
                  You send (USD)
                </label>
                <div className="relative mt-2">
                  <span className="pointer-events-none absolute inset-y-0 left-4 z-10 flex items-center text-3xl font-bold text-accent">
                    $
                  </span>
                  <input
                    id="home-amount"
                    name="amount"
                    inputMode="decimal"
                    defaultValue="1000"
                    autoComplete="off"
                    className="field w-full rounded-2xl py-3.5 pl-11 pr-4 text-4xl font-extrabold tabular-nums tracking-tight"
                  />
                </div>
                <button type="submit" data-magnet data-pulse className="btn-primary mt-4 w-full px-6 py-4 text-lg">
                  Compare providers
                </button>
                <div aria-hidden="true" className="mt-4 flex flex-wrap gap-0.5 min-[360px]:justify-between">
                  {PROVIDER_LIST.map((p) => (
                    <ProviderBadge key={p.id} providerId={p.id} />
                  ))}
                </div>
                <p className="mt-2.5 text-xs text-ink-600">Compares {PROVIDER_LIST.map((p) => p.name).join(", ")}.</p>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="xray-heading" className="section-xray relative isolate border-y border-ink-100">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-[1fr_1.15fr] md:items-center md:gap-16 md:py-28">
          <Reveal>
            <h2 id="xray-heading" className="display text-4xl sm:text-6xl">
              The fee isn&apos;t the whole cost.
            </h2>
            <p className="mt-5 max-w-md text-lg text-ink-700">
              Providers can also earn from the exchange rate, by giving you fewer rupees per dollar than the market rate.
              Pick one and scan a {formatShortUsd(DEMO_USD)} transfer.
            </p>
            <p className="mt-5 max-w-md text-sm text-ink-600">
              {comparison.sourceLabel}, {comparison.checkedTimeLabel ?? "not live"}. Regular prices, not live.{" "}
              <Link href="/methodology" className="link">
                See how the math works
              </Link>
            </p>
          </Reveal>
          <Reveal>
            <TransferXray transfers={transfers} marketRate={comparison.midMarketRate} />
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="rules-heading" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-28">
        <Principles />
      </section>

      <section aria-label="Start comparing" className="night relative isolate overflow-hidden">
        <Backdrop className="!mask-none" />
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-20 sm:px-6 md:flex-row md:items-end md:justify-between md:py-32">
          <Reveal className="parallax">
            <p className="text-5xl font-extrabold leading-none tracking-tighter text-white sm:text-7xl lg:text-8xl">
              Look before
              <br />
              you send.
            </p>
          </Reveal>
          <Link href="/compare" data-magnet className="btn-primary px-8 py-4 text-lg">
            Compare providers
          </Link>
        </div>
      </section>
    </>
  );
}
