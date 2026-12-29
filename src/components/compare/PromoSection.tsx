"use client";
import type { PromoComparison, ReversePromo } from "@/lib/types";
import { formatInr, formatPercent, formatRate, formatUsd } from "@/lib/format";
import { ProviderLink } from "./ProviderLink";
import { ProviderBadge } from "./ProviderBadge";

/**
 * Promotions are kept out of the main ranking on purpose: they usually apply
 * once (first transfer, new customers), so ranking by them would make a
 * provider look better than it is for every transfer after the first.
 */
export function PromoSection({ promos }: { promos: PromoComparison[] | ReversePromo[] }) {
  return (
    <section aria-labelledby="promo-heading" className="card p-5 sm:p-8">
      <h2 id="promo-heading" className="text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">
        Promotions
      </h2>
      <p className="mt-1 text-sm text-ink-700">
        Mostly first-transfer offers for new customers. They are not included in the ranking above. Each one is
        compared with the same provider&apos;s standard rate where one is published.
      </p>

      {promos.length === 0 ? (
        <p className="mt-4 text-sm text-ink-600">No promotions in this dataset.</p>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {promos.map((item) => {
            const { promo, standard } = item;
            // The reverse search fixes the rupees, so there the offer changes what you pay instead.
            const reverse = "usdSavedVsStandard" in item;
            const gain = reverse
              ? `${formatUsd(item.usdSavedVsStandard)} less`
              : `${item.extraInrVsStandard >= 0 ? "+" : ""}${formatInr(item.extraInrVsStandard)}`;
            return (
            <li key={promo.providerId} className="glow rounded-2xl border border-ink-100 bg-raised p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ProviderBadge providerId={promo.providerId} />
                  <h3 className="font-semibold text-ink-900">{promo.providerName}</h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                  Promo
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-600">{promo.conditions}</p>

              {promo.available ? (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <dt className="text-ink-500">Promo rate</dt>
                  <dd className="text-right tabular-nums">{formatRate(promo.exchangeRate)}</dd>
                  <dt className="text-ink-500">Promo fee</dt>
                  <dd className="text-right tabular-nums">{formatUsd(promo.feeUsd)}</dd>
                  <dt className="text-ink-500">Rate markup</dt>
                  <dd className="text-right tabular-nums">{formatPercent(promo.markupPercent)}</dd>
                  <dt className="text-ink-500">{reverse ? "You pay" : "Recipient gets"}</dt>
                  <dd className="text-right font-semibold tabular-nums">
                    {reverse ? formatUsd(promo.sendAmountUsd) : formatInr(promo.inrReceived)}
                  </dd>
                  <dt className="text-ink-500">Vs. standard</dt>
                  <dd className="text-right tabular-nums text-emerald-700">
                    {standard === null
                      ? "Regular rate not public"
                      : standard.available
                        ? gain
                        : "Standard N/A"}
                  </dd>
                </dl>
              ) : (
                <p className="mt-3 text-sm text-ink-600">Not available for this amount. {promo.unavailableReason}</p>
              )}

              <div className="mt-3">
                <ProviderLink
                  href={promo.officialUrl}
                  providerId={promo.providerId}
                  providerName={promo.providerName}
                  rateType="promo"
                  rank={0}
                />
              </div>
            </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
