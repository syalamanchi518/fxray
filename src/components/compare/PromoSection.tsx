"use client";
import type { PromoComparison } from "@/lib/types";
import { formatInr, formatPercent, formatRate, formatUsd } from "@/lib/format";
import { ProviderLink } from "./ProviderLink";
import { ProviderBadge } from "./ProviderBadge";

/**
 * Promotions are kept out of the main ranking on purpose: they usually apply
 * once (first transfer, new customers), so ranking by them would make a
 * provider look better than it is for every transfer after the first.
 */
export function PromoSection({ promos }: { promos: PromoComparison[] }) {
  return (
    <section aria-labelledby="promo-heading" className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5">
      <h2 id="promo-heading" className="text-lg font-semibold text-navy-900">
        First-transfer promotions
      </h2>
      <p className="mt-1 text-sm text-navy-700">
        Introductory offers, usually for new customers only. They are not included in the ranking above. Each one is
        compared with the same provider&apos;s standard rate where one is published.
      </p>

      {promos.length === 0 ? (
        <p className="mt-4 text-sm text-navy-600">No promotions in this dataset.</p>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {promos.map(({ promo, standard, extraInrVsStandard }) => (
            <li key={promo.providerId} className="rounded-lg border border-navy-100 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ProviderBadge providerId={promo.providerId} />
                  <h3 className="font-semibold text-navy-900">{promo.providerName}</h3>
                </div>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                  Promo
                </span>
              </div>
              <p className="mt-1 text-xs text-navy-600">{promo.conditions}</p>

              {promo.available ? (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <dt className="text-navy-500">Promo rate</dt>
                  <dd className="text-right tabular-nums">{formatRate(promo.exchangeRate)}</dd>
                  <dt className="text-navy-500">Promo fee</dt>
                  <dd className="text-right tabular-nums">{formatUsd(promo.feeUsd)}</dd>
                  <dt className="text-navy-500">Rate markup</dt>
                  <dd className="text-right tabular-nums">{formatPercent(promo.markupPercent)}</dd>
                  <dt className="text-navy-500">Recipient gets</dt>
                  <dd className="text-right font-semibold tabular-nums">{formatInr(promo.inrReceived)}</dd>
                  <dt className="text-navy-500">Vs. standard</dt>
                  <dd className="text-right tabular-nums text-emerald-700">
                    {standard === null
                      ? "Regular rate not public"
                      : standard.available
                        ? `${extraInrVsStandard >= 0 ? "+" : ""}${formatInr(extraInrVsStandard)}`
                        : "Standard N/A"}
                  </dd>
                </dl>
              ) : (
                <p className="mt-3 text-sm text-navy-600">Not available for this amount. {promo.unavailableReason}</p>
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
          ))}
        </ul>
      )}
    </section>
  );
}
