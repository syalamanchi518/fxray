"use client";
import type { CSSProperties } from "react";
import type { QuoteResult } from "@/lib/types";
import type { NewCustomerCell, ResultRow, ResultsView } from "@/lib/resultsView";
import { formatPercent, formatRate, formatUsd } from "@/lib/format";
import { CATEGORY_LABELS } from "@/lib/providers";
import { ProviderLink } from "./ProviderLink";
import { ProviderBadge } from "./ProviderBadge";
import { TopPicks } from "./TopPicks";

/** First place by the ranking, whichever way the table is sorted. */
const isBest = (quote: ResultRow["quote"]) => quote.available && quote.rank === 1;

/** Tells the entrance animation how long each row waits (see .stagger-rows). */
const rowOrder = (index: number) => ({ "--row": index }) as CSSProperties;

function RankBadge({ quote }: { quote: ResultRow["quote"] }) {
  if (!quote.available) return <span className="text-xs text-navy-500">N/A</span>;
  const best = isBest(quote);
  return (
    <span
      className={`inline-flex h-7 min-w-7 items-center justify-center rounded-full px-2 text-xs font-semibold ${
        best ? "bg-emerald-700 text-white shadow-md shadow-emerald-600/40" : "bg-navy-100 text-navy-700"
      }`}
      title={quote.isTied ? "Tied with another provider" : undefined}
    >
      {quote.isTied ? `T${quote.rank}` : quote.rank}
    </span>
  );
}

/** Small grey label under the provider name: "Bank" or "Money transfer service". */
function CategoryTag({ quote }: { quote: QuoteResult }) {
  return (
    <span className="mt-0.5 block text-xs font-normal text-navy-500">{CATEGORY_LABELS[quote.providerCategory]}</span>
  );
}

function Gap({ row, bestLabel }: { row: ResultRow; bestLabel: string }) {
  if (!row.quote.available) return <span className="text-navy-500">{row.quote.unavailableReason}</span>;
  return (
    <>
      {row.gap === null ? (
        <span className="font-medium text-emerald-700">{bestLabel}</span>
      ) : (
        <span className="text-navy-600">{row.gap}</span>
      )}
      {row.quote.priceNote && <span className="block text-navy-500">{row.quote.priceNote}</span>}
    </>
  );
}

/**
 * The same provider's price for a new customer, and how much better it is.
 * Ranking never uses this number: most people qualify only once.
 */
function NewCustomerAmount({ cell }: { cell: NewCustomerCell }) {
  if (cell.kind === "none") return <span className="text-xs text-navy-500">No offer shown</span>;
  if (cell.kind === "unavailable") return <span className="text-xs text-navy-500">Not at this amount</span>;
  return (
    <>
      <span className="font-semibold tabular-nums text-navy-900">{cell.amount}</span>
      {cell.gain && <span className="block text-xs text-emerald-700">{cell.gain}</span>}
      {cell.unclear && <span className="block text-xs text-navy-500">Check if you qualify</span>}
    </>
  );
}

/** The provider's own delivery estimate, plus a short note such as a quicker way to pay. */
function Delivery({ quote }: { quote: QuoteResult }) {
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
export function ResultsTable({ view }: { view: ResultsView }) {
  const { rows, unranked, midMarketRate } = view;
  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" className="mb-3 text-xl font-bold tracking-tight text-navy-950 sm:text-2xl">
        {view.heading}
      </h2>
      <TopPicks picks={view.picks} />
      {view.notice && <p className="mb-3 text-sm text-navy-700">{view.notice}</p>}
      <p aria-live="polite" className={view.sortNote ? "mb-3 text-sm text-navy-700" : "sr-only"}>
        {view.sortNote}
      </p>

      {/* Desktop table */}
      <div className="card hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            {view.caption} Mid-market reference rate {formatRate(midMarketRate)}.
          </caption>
          <thead className="bg-linear-to-r from-brand-mint to-brand-ice text-xs uppercase tracking-wide text-navy-600">
            <tr>
              <th scope="col" className="px-3 py-3 font-medium">Rank</th>
              <th scope="col" className="px-3 py-3 font-medium">Provider</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Exchange rate</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Fee</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Rate markup</th>
              <th scope="col" className="px-3 py-3 font-medium">Delivery time</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">{view.existingHeading}</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">{view.newHeading}</th>
              <th scope="col" className="px-3 py-3 font-medium"><span className="sr-only">Official site</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-navy-100">
            {rows.map(({ quote, ...row }, index) => (
              <tr
                key={quote.providerId}
                data-row={quote.providerId}
                style={rowOrder(index)}
                className={`transition-colors duration-200 ${isBest(quote) ? "row-best" : "bg-white hover:bg-brand-ice"} ${
                  quote.available ? "" : "text-navy-400"
                }`}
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
                    {quote.available ? row.amount : "N/A"}
                  </div>
                  <div className="text-xs"><Gap row={{ quote, ...row }} bestLabel={view.bestLabel} /></div>
                </td>
                <td className="px-3 py-3 text-right"><NewCustomerAmount cell={row.newCustomer} /></td>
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
            {unranked.map(({ entry, newCustomer }, index) => (
              <tr
                key={entry.providerId}
                data-row={entry.providerId}
                style={rowOrder(rows.length + index)}
                className="bg-navy-50 transition-colors duration-200 hover:bg-brand-ice"
              >
                <td className="px-3 py-3 text-xs text-navy-500">Not ranked</td>
                <th scope="row" className="whitespace-nowrap px-3 py-3 font-semibold text-navy-900">
                  <div className="flex items-center gap-3">
                    <ProviderBadge providerId={entry.providerId} />
                    {entry.providerName}
                  </div>
                </th>
                <td colSpan={5} className="px-3 py-3 text-xs text-navy-600">{entry.reason}</td>
                <td className="px-3 py-3 text-right"><NewCustomerAmount cell={newCustomer} /></td>
                <td className="px-3 py-3 text-right">
                  <ProviderLink
                    href={entry.officialUrl}
                    providerId={entry.providerId}
                    providerName={entry.providerName}
                    rateType={newCustomer.kind === "none" ? "standard" : "promo"}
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
        {rows.map(({ quote, ...row }, index) => (
          <li
            key={quote.providerId}
            data-row={quote.providerId}
            style={rowOrder(index)}
            className={`card p-3 ${isBest(quote) ? "card-best" : ""}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <RankBadge quote={quote} />
                <ProviderBadge providerId={quote.providerId} />
                <h3 className="font-semibold leading-tight text-navy-900">{quote.providerName}</h3>
              </div>
              <div className="text-right">
                <div className="font-semibold tabular-nums">{quote.available ? row.amount : "N/A"}</div>
                <div className="text-xs"><Gap row={{ quote, ...row }} bestLabel={view.bestLabel} /></div>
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
                {row.newCustomer.kind === "offer" && row.newCustomer.unclear ? view.unclearLabel : view.newLabel}
              </span>
              <div className="text-right"><NewCustomerAmount cell={row.newCustomer} /></div>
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
        {unranked.map(({ entry, newCustomer }, index) => (
          <li
            key={entry.providerId}
            data-row={entry.providerId}
            style={rowOrder(rows.length + index)}
            className="rounded-2xl border border-navy-100 bg-navy-50 p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ProviderBadge providerId={entry.providerId} />
                <h3 className="font-semibold leading-tight text-navy-900">{entry.providerName}</h3>
              </div>
              <span className="text-xs text-navy-500">Not ranked</span>
            </div>
            {newCustomer.kind !== "none" && (
              <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm">
                <span className="text-navy-700">
                  {newCustomer.kind === "offer" && newCustomer.unclear ? view.unclearLabel : view.newLabel}
                </span>
                <div className="text-right"><NewCustomerAmount cell={newCustomer} /></div>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-navy-600">{entry.reason}</p>
              <ProviderLink
                href={entry.officialUrl}
                providerId={entry.providerId}
                providerName={entry.providerName}
                rateType={newCustomer.kind === "none" ? "standard" : "promo"}
                rank={0}
              />
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-navy-500">
        {view.footnote} Rate, fee and markup are the regular ones; new-customer amounts use
        first-transfer offers. Rate markup compares each rate with a mid-market reference of {formatRate(midMarketRate)} INR per USD.
        Delivery times are each provider&apos;s own estimate for paying from a bank account, not a guarantee.
        Your bank, weekends and holidays can change them. Rates can differ if you pay by card.
        Rates are rounded to 2 decimals here; totals use the full rate.
      </p>
    </section>
  );
}
