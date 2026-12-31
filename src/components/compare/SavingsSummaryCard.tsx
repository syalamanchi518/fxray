import type { ComparisonResponse, ReverseComparisonResponse } from "@/lib/types";
import { formatInr, formatShortDate, formatUsd } from "@/lib/format";
import { costSpread } from "@/lib/resultsView";

/** The dark panel for the one number that says why comparing is worth it. */
function DarkCard({ children }: { children: React.ReactNode }) {
  return (
    <div data-tilt="2" className="spread-card night glow tilt grid gap-4 overflow-hidden rounded-2xl px-5 py-7 sm:grid-cols-[1fr_auto] sm:items-end sm:gap-10 sm:px-8 sm:py-10">
      {children}
    </div>
  );
}

/**
 * The headline difference between the best and worst standard offers.
 * Worded as an ESTIMATE based on the data shown. Confirmed savings would
 * require someone to report what they actually received, which we do not
 * claim here (see docs/ANALYTICS_PLAN.md).
 */
export function SavingsSummaryCard({ data }: { data: ComparisonResponse }) {
  const { summary } = data;

  if (summary.availableCount === 0) {
    return (
      <div className="rounded-xl border border-ink-100 bg-ink-50 p-5 text-sm text-ink-700">
        No provider in this dataset can send {formatUsd(data.sendAmountUsd)}. Try a different amount.
      </div>
    );
  }

  if (summary.availableCount === 1 || summary.spreadInr === 0) {
    return (
      <div className="rounded-xl border border-ink-100 bg-ink-50 p-5 text-sm text-ink-700">
        {summary.availableCount === 1
          ? `Only ${summary.bestProviderName} can send this amount in this dataset.`
          : "All available providers deliver the same amount for this transfer."}
      </div>
    );
  }

  return (
    <DarkCard>
      <div>
        <p className="text-sm font-semibold text-violet-200">
          {data.paused
            ? `Difference between best and worst option on ${formatShortDate(data.paused.checkedAt)}`
            : "Estimated difference between best and worst option"}
        </p>
        <p className="hero-number mt-2 font-extrabold tabular-nums text-white">
          {formatInr(summary.spreadInr)}
          <span className="ml-3 inline-block text-lg font-semibold tracking-normal text-violet-200">about {formatUsd(summary.spreadUsd)}</span>
        </p>
      </div>
      <p className="text-sm text-violet-200 sm:max-w-xs">
        {summary.bestProviderName} {data.paused ? "delivered" : "delivers"} the most and {summary.worstProviderName} the least{" "}
        {data.paused ? "that day" : data.source === "demo" ? "in this demo dataset" : "among the providers ranked here, using the prices we checked"}.
        Estimate only; your actual quote will differ.
      </p>
    </DarkCard>
  );
}

/** The same idea for the reverse search: how many dollars the choice of provider is worth. */
export function CostSummaryCard({ data }: { data: ReverseComparisonResponse }) {
  const { count, bestName, worstName, usd } = costSpread(data);
  if (count < 2 || usd === 0) {
    return (
      <div className="rounded-xl border border-ink-100 bg-ink-50 p-5 text-sm text-ink-700">
        {count === 0
          ? `No provider in this dataset can deliver ${formatInr(data.targetInr)}. Try a different amount.`
          : count === 1
            ? `Only ${bestName} can deliver this amount in this dataset.`
            : "All available providers cost the same for this transfer."}
      </div>
    );
  }
  return (
    <DarkCard>
      <div>
        <p className="text-sm font-semibold text-violet-200">
          {data.paused
            ? `Difference between cheapest and most expensive on ${formatShortDate(data.paused.checkedAt)}`
            : "Estimated difference between cheapest and most expensive"}
        </p>
        <p className="hero-number mt-2 font-extrabold tabular-nums text-white">{formatUsd(usd)}</p>
      </div>
      <p className="text-sm text-violet-200 sm:max-w-xs">
        {bestName} {data.paused ? "cost" : "costs"} the least and {worstName} the most{" "}
        {data.paused ? "that day" : data.source === "demo" ? "in this demo dataset" : "among the providers ranked here, using the prices we checked"}.
        Estimate only; your actual quote will differ.
      </p>
    </DarkCard>
  );
}
