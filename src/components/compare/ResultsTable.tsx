"use client";
import type { RankedQuote } from "@/lib/types";
import { formatInr, formatPercent, formatRate, formatUsd } from "@/lib/format";
import { CATEGORY_LABELS } from "@/lib/providers";
import { ProviderLink } from "./ProviderLink";

interface ResultsTableProps {
  quotes: RankedQuote[];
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
 * Shows the same data two ways: a table on wider screens (md: and up) and
 * stacked cards on phones, where seven columns would not fit.
 * `hidden md:block` = hidden by default, shown from the "md" breakpoint (768px) up.
 */
export function ResultsTable({ quotes, sendAmountUsd, midMarketRate }: ResultsTableProps) {
  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" className="mb-3 text-lg font-semibold text-navy-900">
        Standard rates for {formatUsd(sendAmountUsd)}
      </h2>

      {/* Desktop table */}
      <div className="hidden overflow-x-auto rounded-xl border border-navy-100 md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            Provider comparison for sending {formatUsd(sendAmountUsd)} to India. Mid-market reference rate{" "}
            {formatRate(midMarketRate)}.
          </caption>
          <thead className="bg-navy-50 text-xs uppercase tracking-wide text-navy-600">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Rank</th>
              <th scope="col" className="px-4 py-3 font-medium">Provider</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Exchange rate</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Fee</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Rate markup</th>
              <th scope="col" className="px-4 py-3 font-medium">Delivery</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Recipient gets</th>
              <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Official site</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {quotes.map((quote) => (
              <tr
                key={quote.providerId}
                className={`transition-colors hover:bg-navy-50/60 ${quote.available ? "" : "text-navy-400"}`}
              >
                <td className="px-4 py-4"><RankBadge quote={quote} /></td>
                <th scope="row" className="px-4 py-4 font-semibold text-navy-900">
                  {quote.providerName}
                  <CategoryTag quote={quote} />
                </th>
                <td className="px-4 py-4 text-right tabular-nums">{formatRate(quote.exchangeRate)}</td>
                <td className="px-4 py-4 text-right tabular-nums">{quote.available ? formatUsd(quote.feeUsd) : "N/A"}</td>
                <td className="px-4 py-4 text-right tabular-nums">{formatPercent(quote.markupPercent)}</td>
                <td className="px-4 py-4">{quote.delivery.label}</td>
                <td className="px-4 py-4 text-right">
                  <div className="text-base font-semibold tabular-nums text-navy-900">
                    {quote.available ? formatInr(quote.inrReceived) : "N/A"}
                  </div>
                  <div className="text-xs"><BehindBest quote={quote} /></div>
                </td>
                <td className="px-4 py-4 text-right">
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
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-3 md:hidden">
        {quotes.map((quote) => (
          <li key={quote.providerId} className="rounded-xl border border-navy-100 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <RankBadge quote={quote} />
                <h3 className="font-semibold text-navy-900">
                  {quote.providerName}
                  <CategoryTag quote={quote} />
                </h3>
              </div>
              <div className="text-right">
                <div className="font-semibold tabular-nums">{quote.available ? formatInr(quote.inrReceived) : "N/A"}</div>
                <div className="text-xs"><BehindBest quote={quote} /></div>
              </div>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-navy-500">Exchange rate</dt>
              <dd className="text-right tabular-nums">{formatRate(quote.exchangeRate)}</dd>
              <dt className="text-navy-500">Fee</dt>
              <dd className="text-right tabular-nums">{quote.available ? formatUsd(quote.feeUsd) : "N/A"}</dd>
              <dt className="text-navy-500">Rate markup</dt>
              <dd className="text-right tabular-nums">{formatPercent(quote.markupPercent)}</dd>
              <dt className="text-navy-500">Delivery</dt>
              <dd className="text-right">{quote.delivery.label}</dd>
            </dl>
            <div className="mt-3">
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
      </ul>

      <p className="mt-3 text-xs text-navy-500">
        Rate markup compares each rate with a mid-market reference of {formatRate(midMarketRate)} INR per USD.
        Delivery times assume a bank-funded transfer to an Indian bank account.
      </p>
    </section>
  );
}
