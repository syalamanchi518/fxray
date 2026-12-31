"use client";
/**
 * FRONTEND: the interactive comparison.
 *
 * "use client" (first line) tells Next.js this component runs in the browser,
 * because it reacts to typing and clicking. Pages without it are rendered on
 * the server and sent as finished HTML.
 *
 * STATE is data a component remembers between renders. `useState` returns the
 * current value and a function to change it. Calling that function makes React
 * re-draw the component with the new value: you never edit the page by hand.
 *
 * How frontend and backend talk:
 *   1. User submits an amount.
 *   2. We call fetch("/api/quotes?amount=...") (or ?receive=... for a rupee target), which sends an HTTP request
 *      to src/app/api/quotes/route.ts on the server.
 *   3. The server replies with JSON (a ComparisonResponse).
 *   4. We store it in state; React re-draws the results.
 */
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseAmount } from "@/lib/calc";
import { buildResultsView } from "@/lib/resultsView";
import { type InrLimits, parseInrTarget } from "@/lib/reverse";
import { amountBucket, track } from "@/lib/analytics";
import type { CompareMode, ComparisonResponse, ReverseComparisonResponse, SortKey } from "@/lib/types";
import { DataSourceNotice } from "@/components/DataSourceNotice";
import { Collapse } from "@/components/Collapse";
import { AmountForm } from "./AmountForm";
import { SortControls } from "./SortControls";
import { CompanyBackground } from "./CompanyBackground";
import { CostXray } from "./CostXray";
import { AdvertisedGap } from "./AdvertisedGap";
import { ResultsTable } from "./ResultsTable";
import { CostSummaryCard, SavingsSummaryCard } from "./SavingsSummaryCard";
import { PromoSection } from "./PromoSection";
import { QuickQuestion } from "./QuickQuestion";
import { MarketReferenceNote } from "./MarketReferenceNote";
import { prefersReducedMotion, useScanReveal, useSlidingRows } from "@/lib/motion";

type Status = "idle" | "loading" | "ready" | "error";

interface ComparisonToolProps {
  initialMode: CompareMode;
  /** The starting text for each direction. Each keeps its own number when you switch. */
  initialAmounts: Record<CompareMode, string>;
  inrLimits: InrLimits;
}

export function ComparisonTool({ initialMode, initialAmounts, inrLimits }: ComparisonToolProps) {
  const [mode, setMode] = useState<CompareMode>(initialMode);
  const [amounts, setAmounts] = useState(initialAmounts);
  const [inputError, setInputError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [requestError, setRequestError] = useState<string | null>(null);
  const [data, setData] = useState<ComparisonResponse | ReverseComparisonResponse | null>(null);
  const [sortBy, setSortBy] = useState<SortKey>("inr");
  // False = best first (or A to Z). True = the other way round.
  const [sortReversed, setSortReversed] = useState(false);
  const [showPromos, setShowPromos] = useState(false);
  // A ref points at a real element on the page, here so we can scroll to it.
  const promoRef = useRef<HTMLDivElement>(null);
  // New results are scanned in from the top; changing the order slides the rows to their new places.
  const resultsRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  // Counts requests, so a slow old answer can never replace a newer one.
  const latestRequest = useRef(0);
  const loadedAt = useRef(0);

  const runComparison = useCallback(
    async (searchMode: CompareMode, rawAmount: string, { quiet = false } = {}) => {
      // Check the input in the browser first for an instant message.
      // The server checks again, because it can never trust the browser.
      const requestId = ++latestRequest.current;
      const param = searchMode === "receive" ? "receive" : "amount";
      let value: number;
      if (searchMode === "receive") {
        const parsed = parseInrTarget(rawAmount, inrLimits);
        if (!parsed.ok) {
          setInputError(parsed.error);
          setStatus("idle");
          return;
        }
        value = parsed.targetInr;
      } else {
        const parsed = parseAmount(rawAmount);
        if (!parsed.ok) {
          setInputError(parsed.error);
          setStatus("idle");
          return;
        }
        value = parsed.amountUsd;
      }
      if (!quiet) {
        setInputError(null);
        setStatus("loading");
        setRequestError(null);
      }

      try {
        const response = await fetch(`/api/quotes?${param}=${encodeURIComponent(value)}`);
        const json = await response.json();
        if (requestId !== latestRequest.current) return;
        if (!response.ok) throw new Error(json.error ?? "Request failed");
        const result = json as ComparisonResponse | ReverseComparisonResponse;
        loadedAt.current = Date.now();
        setData(result);
        if (quiet) return;
        setStatus("ready");

        // Keep the amount in the address bar so the comparison can be bookmarked or shared.
        const url = new URL(window.location.href);
        url.searchParams.delete(searchMode === "receive" ? "amount" : "receive");
        url.searchParams.set(param, String(value));
        window.history.replaceState(null, "", url);

        const usd = result.mode === "send" ? result.sendAmountUsd : result.targetInr / result.midMarketRate;
        track({ name: "comparison_run", amountBucket: amountBucket(usd), sortBy, showPromos });
      } catch (error) {
        // A failed quiet update keeps what is on screen. Each price still shows its real age.
        if (requestId !== latestRequest.current || quiet) return;
        setStatus("error");
        setRequestError(error instanceof Error ? error.message : "Something went wrong.");
      }
    },
    [sortBy, showPromos, inrLimits],
  );

  // useEffect runs code after the component appears on screen.
  // The empty [] list means "only once", so we compare the starting amount on page load.
  useEffect(() => {
    runComparison(initialMode, initialAmounts[initialMode]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A page left open must not keep yesterday's best provider on screen, so it reloads the prices
  // every 15 minutes while someone is looking at it. This is not counted as a comparison.
  useEffect(() => {
    if (!data || status !== "ready") return;
    const reloadIfOld = () => {
      if (document.visibilityState !== "visible" || Date.now() - loadedAt.current < 15 * 60_000) return;
      runComparison(data.mode, String(data.mode === "send" ? data.sendAmountUsd : data.targetInr), { quiet: true });
    };
    const timer = setInterval(reloadIfOld, 60_000);
    document.addEventListener("visibilitychange", reloadIfOld);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", reloadIfOld);
    };
  }, [data, status, runComparison]);

  // The details open far below the checkbox, so take the visitor there.
  // Moving focus too means keyboard and screen reader users land in the same place.
  useEffect(() => {
    if (!showPromos || !promoRef.current) return;
    promoRef.current.focus({ preventScroll: true });
    // Wait until the section has opened: before that the page is too short to scroll to it.
    const reduceMotion = prefersReducedMotion();
    const timer = setTimeout(
      () => promoRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }),
      reduceMotion ? 0 : 340,
    );
    return () => clearTimeout(timer);
  }, [showPromos]);

  // useMemo re-sorts only when the data or the sort choice changes.
  const view = useMemo(() => (data ? buildResultsView(data, sortBy, sortReversed) : null), [data, sortBy, sortReversed]);
  useSlidingRows(tableRef, view);
  useScanReveal(resultsRef, data);

  // Switching direction compares right away, so the results always match the chosen button.
  function handleModeChange(next: CompareMode) {
    if (next === mode) return;
    setMode(next);
    runComparison(next, amounts[next]);
  }

  // A new column starts best first. The same column again turns the order around.
  function handleSort(next: SortKey) {
    setSortReversed(next === sortBy && !sortReversed);
    setSortBy(next);
    track({ name: "sort_changed", sortBy: next });
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <AmountForm
        mode={mode}
        value={amounts[mode]}
        inrLimits={inrLimits}
        onModeChange={handleModeChange}
        error={inputError}
        loading={status === "loading"}
        onChange={(text) => setAmounts((current) => ({ ...current, [mode]: text }))}
        onSubmit={() => runComparison(mode, amounts[mode])}
      />

      {/* aria-live makes screen readers announce status changes. */}
      <div aria-live="polite" className="sr-only">
        {status === "loading" && "Loading comparison."}
        {status === "ready" && data &&
          (data.mode === "send"
            ? `Comparison updated for ${data.sendAmountUsd} US dollars.`
            : `Comparison updated for ${data.targetInr} Indian rupees received.`)}
        {status === "error" && requestError}
      </div>

      {status === "error" && (
        <p role="alert" className="fade-in rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {requestError}
        </p>
      )}

      {/* Holds the space while the first results load, so the footer does not jump. */}
      {!data && !inputError && status !== "error" && (
        <div aria-hidden="true" className="space-y-3">
          <div className="skeleton h-20" />
          <div className="skeleton h-12 max-w-sm" />
          <div className="skeleton h-56" />
          <div className="skeleton h-[36rem]" />
        </div>
      )}

      {/* After an invalid entry we hide results from the other direction, which would not match the form.
          While new ones load, the old ones stay (dimmed) so the page does not jump. */}
      {data && view && (data.mode === mode || status === "loading") && (
        <div
          ref={resultsRef}
          className={`relative space-y-4 transition-opacity sm:space-y-6 ${status === "loading" ? "opacity-60" : ""}`}
        >
          <DataSourceNotice
            source={data.source}
            asOf={data.asOf}
            mixedTimes={data.mixedTimes}
            checkedTimeLabel={data.checkedTimeLabel}
            checkedAmountUsd={data.checkedAmountUsd}
            allCheckedAmountsUsd={data.allCheckedAmountsUsd}
            sendAmountUsd={data.mode === "send" ? data.sendAmountUsd : undefined}
            amountsVary={data.mode === "receive"}
          >
            {data.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
            {data.source !== "demo" && (
              <MarketReferenceNote
                reference={data.marketReference}
                snapshotMidRate={data.midMarketRate}
                snapshotAsOf={data.asOf}
              />
            )}
          </DataSourceNotice>
          <div ref={tableRef}>
            <ResultsTable
              view={view}
              sort={{ mode: data.mode, sortBy, reversed: sortReversed, onSort: handleSort }}
              controls={
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <SortControls mode={data.mode} sortBy={sortBy} reversed={sortReversed} onSort={handleSort} />
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-700">
                    <input
                      type="checkbox"
                      className="switch"
                      checked={showPromos}
                      onChange={(event) => setShowPromos(event.target.checked)}
                    />
                    Show promotion details
                  </label>
                </div>
              }
            />
          </div>
          <p className="text-sm">
            <Link href="/trends" className="link">
              See how prices changed →
            </Link>
          </p>
          <CompanyBackground />
          {data.mode === "send" && <AdvertisedGap data={data} />}
          <CostXray quotes={data.standard} pastDate={data.paused?.checkedAt} />
          {data.mode === "send" ? <SavingsSummaryCard data={data} /> : <CostSummaryCard data={data} />}
          <QuickQuestion />
          <Collapse open={showPromos}>
            <div ref={promoRef} tabIndex={-1} className="scroll-mt-20 outline-none">
              <PromoSection promos={data.promos} />
            </div>
          </Collapse>
        </div>
      )}
    </div>
  );
}
