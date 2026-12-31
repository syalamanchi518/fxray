"use client";
import { Fragment, type ReactNode, useId, useState } from "react";
import type { QuoteResult } from "@/lib/types";
import type { NewCustomerCell, ResultRow, ResultsView } from "@/lib/resultsView";
import { formatPercent, formatRate, formatUsd } from "@/lib/format";
import { CATEGORY_LABELS } from "@/lib/providers";
import { Collapse } from "@/components/Collapse";
import { AppRating } from "./AppRating";
import { CostBreakdown } from "./CostBreakdown";
import { ProviderLink } from "./ProviderLink";
import { type SortState, SortHeader } from "./SortHeader";
import { ProviderBadge } from "./ProviderBadge";
import { PausedPicks } from "./PausedPicks";
import { PriceAge, useNow } from "./PriceAge";
import { TopPicks } from "./TopPicks";
import Link from "next/link";

/** First place by the ranking, whichever way the table is sorted. */
const isBest = (quote: ResultRow["quote"]) => quote.available && quote.rank === 1;

/** Opens the step-by-step costs under a provider. */
function BreakdownButton({ name, open, controls, onClick }: { name: string; open: boolean; controls: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onClick}
      className="mt-1 inline-flex min-h-6 cursor-pointer items-center gap-1 text-xs font-semibold text-accent transition-colors hover:text-ink-950"
    >
      Cost breakdown<span className="sr-only"> for {name}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 12 12"
        className={`h-3 w-3 transition-transform duration-300 ease-spring ${open ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <path d="M2.500 4.500 6 8l3.500-3.500" />
      </svg>
    </button>
  );
}

function RankBadge({ quote }: { quote: ResultRow["quote"] }) {
  if (!quote.available) return <span className="text-xs text-ink-500">N/A</span>;
  if (quote.rank === 0) {
    return (
      <span className="text-xs text-ink-500">
        <span aria-hidden="true">–</span>
        <span className="sr-only">Not ranked</span>
      </span>
    );
  }
  const best = isBest(quote);
  return (
    <span
      className={`rank ${best ? "rank-best" : "text-ink-800"}`}
      title={quote.isTied ? "Tied with another provider" : undefined}
    >
      {quote.isTied ? `T${quote.rank}` : quote.rank}
    </span>
  );
}

/** App rating under the name. Only a bank is labeled, since every other provider is a transfer service. */
function NameDetails({ quote }: { quote: QuoteResult }) {
  return <AppRating providerId={quote.providerId} prefix={quote.providerCategory === "bank" ? CATEGORY_LABELS.bank : undefined} />;
}

function Gap({ row, bestLabel }: { row: ResultRow; bestLabel: string }) {
  if (!row.quote.available) return <span className="text-ink-500">{row.quote.unavailableReason}</span>;
  return (
    <>
      {row.gap === null ? (
        <span className="font-medium text-emerald-700">{bestLabel}</span>
      ) : (
        <span className="text-ink-600">{row.gap}</span>
      )}
      {row.quote.priceNote && <span className="block text-ink-500">{row.quote.priceNote}</span>}
    </>
  );
}

/**
 * The same provider's price for a new customer, and how much better it is.
 * Ranking never uses this number: most people qualify only once.
 */
function NewCustomerAmount({ cell }: { cell: NewCustomerCell }) {
  if (cell.kind === "none") return <span className="text-xs text-ink-500">No offer shown</span>;
  if (cell.kind === "unavailable") return <span className="text-xs text-ink-500">Not at this amount</span>;
  if (cell.kind === "partial") return <span className="text-xs text-ink-700">{cell.text}</span>;
  return (
    <>
      <span className="font-semibold tabular-nums text-ink-900">{cell.amount}</span>
      {cell.gain && <span className="block text-xs text-emerald-700">{cell.gain}</span>}
      {cell.readOn && <span className="block text-xs text-ink-500">on {cell.readOn}</span>}
      {cell.unclear && <span className="block text-xs text-ink-500">Check if you qualify</span>}
    </>
  );
}

/** The provider's own delivery estimate, plus a short note such as a quicker way to pay. */
function Delivery({ quote }: { quote: QuoteResult }) {
  return (
    <>
      {quote.delivery.label}
      {quote.delivery.note && (
        <span className="block text-xs text-ink-500">{quote.delivery.note}</span>
      )}
    </>
  );
}

/**
 * Shows the same data two ways: a table on wide screens (lg: and up) and
 * stacked cards on phones and tablets, where the columns would not fit.
 * `hidden lg:block` = hidden by default, shown from the "lg" breakpoint (1024px) up.
 */
export function ResultsTable({ view, sort, controls }: { view: ResultsView; sort: SortState; controls: ReactNode }) {
  const { rows, unranked, midMarketRate } = view;
  // Which providers have their breakdown open. Shared by the table and the phone cards.
  const [opened, setOpened] = useState<string[]>([]);
  const id = useId();
  const now = useNow();
  const toggle = (providerId: string) =>
    setOpened((list) => (list.includes(providerId) ? list.filter((p) => p !== providerId) : [...list, providerId]));
  return (
    <section aria-labelledby="results-heading">
      <h2 id="results-heading" className="display mb-5 text-3xl sm:text-5xl">
        {view.heading}
      </h2>
      {/* The answer first, then the ways to re-order the full list. */}
      {view.paused ? <PausedPicks paused={view.paused} /> : <TopPicks picks={view.picks} />}
      {controls}
      {view.notice && <p className="mb-3 text-sm text-ink-700">{view.notice}</p>}
      <p aria-live="polite" className={view.sortNote ? "mb-3 text-sm text-ink-700" : "sr-only"}>
        {view.sortNote}
      </p>

      {/* Desktop table */}
      <div className="card hidden overflow-x-auto overflow-y-hidden lg:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">
            {view.caption} Mid-market reference rate {formatRate(midMarketRate)}.
          </caption>
          <thead className="bg-ink-50 text-xs text-ink-600">
            <tr>
              <SortHeader column="inr" sort={sort} isRank>Rank</SortHeader>
              <SortHeader column="name" sort={sort}>Provider</SortHeader>
              <SortHeader column="rate" sort={sort} right>Exchange rate</SortHeader>
              <SortHeader column="fee" sort={sort} right>Fee</SortHeader>
              <SortHeader column="markup" sort={sort} right>Rate markup</SortHeader>
              <SortHeader column="speed" sort={sort}>Delivery time</SortHeader>
              <SortHeader column="inr" sort={sort} right>{view.existingHeading}</SortHeader>
              <SortHeader column="newCustomer" sort={sort} right>{view.newHeading}</SortHeader>
              <th scope="col" className="px-3 py-3 font-semibold"><span className="sr-only">Official site</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ quote, ...row }) => (
              <Fragment key={quote.providerId}>
              <tr
                data-row={quote.providerId}
                className={`border-t border-ink-100 transition-colors duration-200 ${isBest(quote) ? "row-best" : "hover:bg-raised"} ${
                  quote.available ? "" : "text-ink-400"
                }`}
              >
                <td className="px-3 py-3"><RankBadge quote={quote} /></td>
                <th scope="row" className="whitespace-nowrap px-3 py-3 font-semibold text-ink-900">
                  <div className="flex items-center gap-3">
                    <ProviderBadge providerId={quote.providerId} />
                    <div>
                      {quote.providerName}
                      <NameDetails quote={quote} />
                      <PriceAge quote={quote} now={now} />
                      {quote.available && (
                        <BreakdownButton
                          name={quote.providerName}
                          open={opened.includes(quote.providerId)}
                          controls={`${id}-table-${quote.providerId}`}
                          onClick={() => toggle(quote.providerId)}
                        />
                      )}
                    </div>
                  </div>
                </th>
                <td className="px-3 py-3 text-right tabular-nums">
                  <span data-lit>{formatRate(quote.exchangeRate)}</span>
                  {row.readOn && <span className="block whitespace-nowrap text-xs text-ink-500">on {row.readOn}</span>}
                </td>
                <td className="px-3 py-3 text-right tabular-nums"><span data-lit>{quote.available ? formatUsd(quote.feeUsd) : "N/A"}</span></td>
                <td className="px-3 py-3 text-right tabular-nums"><span data-lit>{formatPercent(quote.markupPercent)}</span></td>
                <td className="px-3 py-3"><Delivery quote={quote} /></td>
                <td className="px-3 py-3 text-right">
                  <div className="whitespace-nowrap text-xl font-extrabold tabular-nums tracking-tight text-ink-950">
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
              {quote.available && (
                <tr data-row={`${quote.providerId}-breakdown`}>
                  <td colSpan={9} className="p-0">
                    <Collapse id={`${id}-table-${quote.providerId}`} open={opened.includes(quote.providerId)}>
                      <CostBreakdown quote={quote} />
                    </Collapse>
                  </td>
                </tr>
              )}
              </Fragment>
            ))}
            {unranked.map(({ entry, newCustomer }) => (
              <tr
                key={entry.providerId}
                data-row={entry.providerId}
                className="border-t border-ink-100 bg-ink-50 transition-colors duration-200 hover:bg-raised"
              >
                <td className="px-3 py-3 text-xs text-ink-500">Not ranked</td>
                <th scope="row" className="whitespace-nowrap px-3 py-3 font-semibold text-ink-900">
                  <div className="flex items-center gap-3">
                    <ProviderBadge providerId={entry.providerId} />
                    <div>
                      {entry.providerName}
                      <AppRating providerId={entry.providerId} />
                    </div>
                  </div>
                </th>
                <td colSpan={5} className="px-3 py-3 text-xs text-ink-600">{entry.reason}</td>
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
      <ul className="space-y-3 lg:hidden">
        {rows.map(({ quote, ...row }) => (
          <li
            key={quote.providerId}
            data-row={quote.providerId}
            className={`card p-4 ${isBest(quote) ? "card-best" : ""}`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <RankBadge quote={quote} />
                <ProviderBadge providerId={quote.providerId} />
                <h3 className="font-semibold leading-tight text-ink-900">{quote.providerName}</h3>
              </div>
              <div className="text-right">
                <div className="whitespace-nowrap text-xl font-extrabold tabular-nums tracking-tight text-ink-950">{quote.available ? row.amount : "N/A"}</div>
                <div className="text-xs"><Gap row={{ quote, ...row }} bestLabel={view.bestLabel} /></div>
              </div>
            </div>
            {/* On its own line: next to the name it would push the amount off a phone's card. */}
            <NameDetails quote={quote} />
            <PriceAge quote={quote} now={now} />
            {/* Three small stats side by side, then delivery on one line: far shorter than a 4-row list. */}
            <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
              <div>
                <dt className="text-xs text-ink-500">Rate{row.readOn && ` on ${row.readOn}`}</dt>
                <dd className="tabular-nums">{formatRate(quote.exchangeRate)}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Fee</dt>
                <dd className="tabular-nums">{quote.available ? formatUsd(quote.feeUsd) : "N/A"}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Markup</dt>
                <dd className="tabular-nums">{formatPercent(quote.markupPercent)}</dd>
              </div>
            </dl>
            <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm">
              {/* Never call a discount a new-customer rate when the provider does not say who gets it. */}
              <span className="text-ink-700">
                {row.newCustomer.kind === "offer" && row.newCustomer.unclear ? view.unclearLabel : view.newLabel}
              </span>
              <div className="text-right"><NewCustomerAmount cell={row.newCustomer} /></div>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-sm text-ink-800"><span className="text-ink-500">Arrives:</span> <Delivery quote={quote} /></p>
              <ProviderLink
                href={quote.officialUrl}
                providerId={quote.providerId}
                providerName={quote.providerName}
                rateType={quote.rateType}
                rank={quote.rank}
              />
            </div>
            {quote.available && (
              <>
                <BreakdownButton
                  name={quote.providerName}
                  open={opened.includes(quote.providerId)}
                  controls={`${id}-card-${quote.providerId}`}
                  onClick={() => toggle(quote.providerId)}
                />
                <Collapse id={`${id}-card-${quote.providerId}`} open={opened.includes(quote.providerId)}>
                  <div className="-mx-4 -mb-4">
                    <CostBreakdown quote={quote} />
                  </div>
                </Collapse>
              </>
            )}
          </li>
        ))}
        {unranked.map(({ entry, newCustomer }) => (
          <li
            key={entry.providerId}
            data-row={entry.providerId}
            className="rounded-2xl border border-ink-100 bg-ink-50 p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ProviderBadge providerId={entry.providerId} />
                <h3 className="font-semibold leading-tight text-ink-900">{entry.providerName}</h3>
              </div>
              <span className="text-xs text-ink-500">Not ranked</span>
            </div>
            <AppRating providerId={entry.providerId} />
            {newCustomer.kind !== "none" && (
              <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-1.5 text-sm">
                <span className="text-ink-700">
                  {newCustomer.kind === "offer" && newCustomer.unclear ? view.unclearLabel : view.newLabel}
                </span>
                <div className="text-right"><NewCustomerAmount cell={newCustomer} /></div>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between gap-3">
              <p className="text-xs text-ink-600">{entry.reason}</p>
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

      <p className="mt-3 text-sm text-ink-700">
        Final rates can change before checkout.{" "}
        <Link href="/feedback?report=rate" className="link">
          Saw a different rate? Report it
        </Link>
      </p>
      <p className="mt-2 text-xs text-ink-500">
        {view.footnote} Rate, fee and markup are the regular ones; new-customer amounts use
        first-transfer offers. Rate markup compares each rate with a mid-market reference of {formatRate(midMarketRate)} INR per USD.
        Delivery times are each provider&apos;s own estimate for paying from a bank account, not a guarantee.
        Your bank, weekends and holidays can change them. Rates can differ if you pay by card.
        Rates are rounded to 2 decimals here; totals use the full rate. Stars are US App Store ratings and don&apos;t affect the ranking.
      </p>
    </section>
  );
}
