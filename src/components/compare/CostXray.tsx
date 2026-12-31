"use client";
import type { CSSProperties } from "react";
import { Reveal } from "@/components/Reveal";
import { costParts } from "@/lib/costBreakdown";
import { formatShortDate, formatUsd } from "@/lib/format";
import type { QuoteResult } from "@/lib/types";
import { ProviderBadge } from "./ProviderBadge";

/**
 * What each ranked transfer really costs in dollars: the fee, plus the part
 * inside the exchange rate. Bars start at zero and share one scale. The two
 * parts differ by color and by texture, and every number is written out.
 */
export function CostXray({ quotes, pastDate }: { quotes: QuoteResult[]; pastDate?: string }) {
  const items = quotes
    // Old and current prices never share one chart.
    .filter((quote) => quote.available && Boolean(quote.tooOld) === Boolean(pastDate))
    .map((quote) => ({ quote, ...costParts(quote) }))
    .sort((a, b) => a.totalUsd - b.totalUsd);
  const longest = Math.max(...items.map((item) => item.feeUsd + Math.max(0, item.rateUsd)));
  if (items.length < 2 || !(longest > 0)) return null;

  return (
    <Reveal className="card p-5 sm:p-8">
      <section aria-labelledby="cost-heading">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h2 id="cost-heading" className="text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">
              {pastDate ? `What each one cost on ${formatShortDate(pastDate)}` : "What each one really costs"}
            </h2>
            <p className="mt-1 text-sm text-ink-700">At regular prices, compared with the market rate. Shorter is better.</p>
          </div>
          <ul className="flex gap-5 text-sm text-ink-700">
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="bar-fee h-3 w-6 rounded-sm" /> Fee
            </li>
            <li className="flex items-center gap-2">
              <span aria-hidden="true" className="bar-markup h-3 w-6 rounded-sm" /> Inside the rate
            </li>
          </ul>
        </div>
        <ul className="mt-6 space-y-4">
          {items.map(({ quote, feeUsd, rateUsd, totalUsd }, index) => {
            const width = (value: number) => ({ width: `${(Math.max(0, value) / longest) * 100}%` });
            return (
              <li key={quote.providerId} style={{ "--row": index } as CSSProperties} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 md:grid-cols-[13rem_1fr_5rem]">
                <span className="flex items-center gap-2.5 font-semibold text-ink-900">
                  <ProviderBadge providerId={quote.providerId} />
                  {quote.providerName}
                </span>
                <span className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto">
                  {/* The dark gap between the parts keeps them apart without relying on color. */}
                  <span aria-hidden="true" className="flex h-5 gap-0.5 rounded bg-ink-50">
                    {feeUsd > 0 && <span className="bar bar-fee rounded-sm" style={width(feeUsd)} />}
                    {rateUsd > 0 && <span className="bar bar-markup rounded-sm" style={width(rateUsd)} />}
                  </span>
                  <span className="mt-1 block text-xs tabular-nums text-ink-600">
                    {formatUsd(feeUsd)} fee, {rateUsd > 0 ? `${formatUsd(rateUsd)} inside the rate` : "nothing inside the rate"}
                  </span>
                </span>
                <span className="text-right text-lg font-bold tabular-nums text-ink-950">{formatUsd(Math.max(0, totalUsd))}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </Reveal>
  );
}
