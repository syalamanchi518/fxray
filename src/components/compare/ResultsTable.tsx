"use client";
import type { NotCheckedEntry, PromoComparison, RankedQuote, TopPicks as Picks } from "@/lib/types";
import { formatInr, formatPercent, formatRate, formatUsd } from "@/lib/format";
import { CATEGORY_LABELS } from "@/lib/providers";
import { ProviderLink } from "./ProviderLink";
import { ProviderBadge } from "./ProviderBadge";
import { TopPicks } from "./TopPicks";

interface ResultsTableProps {
  quotes: RankedQuote[];
  promos: PromoComparison[];
  picks: Picks;
  /** Providers we list but cannot rank, shown at the bottom so nobody wonders where they went. */
  unranked: NotCheckedEntry[];
  /** Explains the current order when it is not the default one. */
  sortNote: string | null;
  sendAmountUsd: number;
  midMarketRate: number;
}

function RankBadge({ quote }: { quote: RankedQuote }) {
  if (!quote.available) return <span className="text-xs text-navy-500">N/A</span>;
  const best = quote.rank === 1;
  return (
    <span
      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-semibold ${
        best ? "bg-emerald-600 text-white" : "bg-navy-100 text-navy-700"
      }`}
      title={quote.isTied ? "Tied with another provider" : undefined}
    >
      {quote.isTied ? `T${quote.rank}` : quote.rank}
    </span>
  );
}

/** Small grey label under the provider name: "Bank" or "Money transfer service". */
function CategoryTag({ quote }: { quote: RankedQuote }) {
  return (
    <span className="mt-0.5 block text-xs font-normal text-navy-500">{CATEGORY_LABELS[quote.providerCategory]}</span>
  );
}

function BehindBest({ quote }: { quote: RankedQuote }) {
  if (!quote.available) return <span className="text-navy-500">{quote.unavailableReason}</span>;
  if (quote.inrBehindBest === 0) return <span className="font-medium text-emerald-700">Most received</span>;
  return <span className="text-navy-600">{formatInr(quote.inrBehindBest)} less</span>;
}

/**
 * What a new customer would get from the same provider, and how much more that is.
 * Ranking never uses this number: most people qualify only once.
 */
function NewCustomerAmount({ comparison }: { comparison: PromoComparison | undefined }) {
  if (!comparison) return <span className="text-xs text-navy-500">No offer shown</span>;
  const { promo, standard, extraInrVsStandard } = comparison;
  if (!promo.available) return <span className="text-xs text-navy-500">Not at this amount</span>;
  return (
    <>
      <span className="font-semibold tabular-nums text-navy-900">{formatInr(promo.inrReceived)}</span>
      {standard?.available && (
        <span className="block text-xs text-emerald-700">+{formatInr(extraInrVsStandard)}</span>
      )}
      {promo.eligibilityUnclear && <span className="block text-xs text-navy-500">Check if you qualify</span>}
    </>
  );
}

/** The provider's own delivery estimate, plus a short note such as a quicker way to pay. */
function Delivery({ quote }: { quote: RankedQuote }) {
  return (
    <>
      {quote.delivery.label}
      {quote.delivery.note && (
        <span className="block text-xs text-navy-500">{quote.delivery.note}</span>
      )}
    </>
  );
}

/**
 * Shows the same data two ways: a table on wider screens (md: and up) and
 * stacked cards on phones, where seven columns would not fit.
 * `hidden md:block` = hidden by default, shown from the "md" breakpoint (768px) up.
 */
export function ResultsTable({ quotes, promos, picks, unranked, sortNote, sendAmountUsd, midMarketRate }: ResultsTableProps) {
  const promoFor = (entry: { providerId: string }) => promos.find((p) => p.promo.providerId === entry.providerId);
  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" className="mb-2 text-lg font-semibold text-navy-900">
        What {formatUsd(sendAmountUsd)} becomes in India
      </h2>
      <TopPicks picks={picks} />
      <p aria-live="polite" className={sortNote ? "mb-3 text-sm text-navy-700" : "sr-only"}>
        {sortNote}
      </p>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-navy-100 md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            Provider comparison for sending {formatUsd(sendAmountUsd)} to India. Mid-market reference rate{" "}
            {formatRate(midMarketRate)}.
          </caption>
          <thead className="bg-navy-50 text-xs uppercase tracking-wide text-navy-600">
            <tr>
              <th scope="col" className="px-3 py-3 font-medium">Rank</th>
              <th scope="col" className="px-3 py-3 font-medium">Provider</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Exchange rate</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Fee</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Rate markup</th>
              <th scope="col" className="px-3 py-3 font-medium">Delivery time</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Existing customer</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">New customer</th>
              <th scope="col" className="px-3 py-3 font-medium"><span className="sr-only">Official site</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {quotes.map((quote) => (
              <tr
                key={quote.providerId}
                className={`transition-colors hover:bg-navy-50/60 ${quote.available ? "" : "text-navy-400"}`}
              >
                <td className="px-3 py-3"><RankBadge quote={quote} /></td>
                <th scope="row" className="whitespace-nowrap px-3 py-3 font-semibold text-navy-900">
                  <div className="flex items-center gap-3">
                    <ProviderBadge providerId={quote.providerId} />
                    <div>
                      {quote.providerName}
                      <CategoryTag quote={quote} />
                    </div>
                  </div>
                </th>
                <td className="px-3 py-3 text-right tabular-nums">{formatRate(quote.exchangeRate)}</td>
                <td className="px-3 py-3 text-right tabular-nums">{quote.available ? formatUsd(quote.feeUsd) : "N/A"}</td>
                <td className="px-3 py-3 text-right tabular-nums">{formatPercent(quote.markupPercent)}</td>
                <td className="px-3 py-3"><Delivery quote={quote} /></td>
                <td className="px-3 py-3 text-right">
                  <div className="text-base font-semibold tabular-nums text-navy-900">
                    {quote.available ? formatInr(quote.inrReceived) : "N/A"}
                  </div>
                  <div className="text-xs"><BehindBest quote={quote} /></div>
                </td>
                <td className="px-3 py-3 text-right"><NewCustomerAmount comparison={promoFor(quote)} /></td>
                <td className="px-3 py-3 text-right">
                  <ProviderLink
                    href={quote.officialUrl}
                    providerId={quote.providerId}
                    providerName={quote.providerName}
                    rateType={quote.rateType}
                    rank={quote.rank}
                  />
                </td>
              </tr>
            ))}
            {unranked.map((entry) => (
              <tr key={entry.providerId} className="bg-navy-50/40">
                <td className="px-3 py-3 text-xs text-navy-500">Not ranked</td>
                <th scope="row" className="whitespace-nowrap px-3 py-3 font-semibold text-navy-900">
                  <div className="flex items-center gap-3">
                    <ProviderBadge providerId={entry.providerId} />
                    {entry.providerName}
                  </div>
                </th>
                <td colSpan={5} className="px-3 py-3 text-xs text-navy-600">{entry.reason}</td>
                <td className="px-3 py-3 text-right"><NewCustomerAmount comparison={promoFor(entry)} /></td>
                <td className="px-3 py-3 text-right">
                  <ProviderLink
                    href={entry.officialUrl}
                    providerId={entry.providerId}
                    providerName={entry.providerName}
                    rateType={promoFor(entry) ? "promo" : "standard"}
                    rank={0}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-2 md:hidden">
        {quotes.map((quote) => (
          <li key={quote.providerId} className="rounded-xl border border-navy-100 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <RankBadge quote={quote} />
                <ProviderBadge providerId={quote.providerId} />
                <h3 className="font-semibold leading-tight text-navy-900">{quote.providerName}</h3>
              </div>
              <div className="text-right">
                <div className="font-semibold tabular-nums">{quote.available ? formatInr(quote.inrReceived) : "N/A"}</div>
                <div className="text-xs"><BehindBest quote={quote} /></div>
              </div>
            </div>
            {/* Three small stats side by side, then delivery on one line: far shorter than a 4-row list. */}
            <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-xs text-navy-500">Rate</dt>
                <dd className="tabular-nums">{formatRate(quote.exchangeRate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Fee</dt>
                <dd className="tabular-nums">{quote.available ? formatUsd(quote.feeUsd) : "N/A"}</dd>
              </div>
              <div>
                <dt className="text-xs text-navy-500">Markup</dt>
                <dd className="tabular-nums">{formatPercent(quote.markupPercent)}</dd>
              </div>
            </dl>
            <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm">
              {/* Never call a discount a new-customer rate when the provider does not say who gets it. */}
              <span className="text-navy-700">
                {promoFor(quote)?.promo.eligibilityUnclear ? "With discount" : "New customer gets"}
              </span>
              <div className="text-right"><NewCustomerAmount comparison={promoFor(quote)} /></div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-sm text-navy-800"><span className="text-navy-500">Arrives:</span> <Delivery quote={quote} /></p>
              <ProviderLink
                href={quote.officialUrl}
                providerId={quote.providerId}
                providerName={quote.providerName}
                rateType={quote.rateType}
                rank={quote.rank}
              />
            </div>
          </li>
        ))}
        {unranked.map((entry) => (
          <li key={entry.providerId} className="rounded-xl border border-navy-100 bg-navy-50/40 p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ProviderBadge providerId={entry.providerId} />
                <h3 className="font-semibold leading-tight text-navy-900">{entry.providerName}</h3>
              </div>
              <span className="text-xs text-navy-500">Not ranked</span>
            </div>
            {promoFor(entry) && (
              <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm">
                <span className="text-navy-700">New customer gets</span>
                <div className="text-right"><NewCustomerAmount comparison={promoFor(entry)} /></div>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-navy-600">{entry.reason}</p>
              <ProviderLink
                href={entry.officialUrl}
                providerId={entry.providerId}
                providerName={entry.providerName}
                rateType={promoFor(entry) ? "promo" : "standard"}
                rank={0}
              />
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-navy-500">
        Ranked by what existing customers get. Rate, fee and markup are the regular ones; new-customer amounts use
        first-transfer offers. Rate markup compares each rate with a mid-market reference of {formatRate(midMarketRate)} INR per USD.
        Delivery times are each provider&apos;s own estimate for paying from a bank account, not a guarantee.
        Your bank, weekends and holidays can change them. Rates can differ if you pay by card.
        Rates are rounded to 2 decimals here; totals use the full rate.
      </p>
    </section>
  );
}
