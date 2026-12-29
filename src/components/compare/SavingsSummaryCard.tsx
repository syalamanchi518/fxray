import type { ComparisonResponse, ReverseComparisonResponse } from "@/lib/types";
import { formatInr, formatUsd } from "@/lib/format";
import { costSpread } from "@/lib/resultsView";
import { Icon } from "@/components/Icons";

/** Navy card with emerald and blue light in its corners. */
function DarkCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="glow accent-emerald grid gap-3 overflow-hidden rounded-2xl bg-navy-900 bg-[radial-gradient(28rem_circle_at_0%_0%,rgb(16_185_129/0.35),transparent_70%),radial-gradient(32rem_circle_at_100%_100%,rgb(59_130_246/0.4),transparent_70%)] px-5 py-5 text-white shadow-lg sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-5 sm:px-6">
      <span className="hidden h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-emerald-300 ring-1 ring-white/20 sm:inline-flex">
        <Icon name="spread" className="h-6 w-6" />
      </span>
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
      <div className="rounded-xl border border-navy-100 bg-navy-50 p-5 text-sm text-navy-700">
        No provider in this dataset can send {formatUsd(data.sendAmountUsd)}. Try a different amount.
      </div>
    );
  }

  if (summary.availableCount === 1 || summary.spreadInr === 0) {
    return (
      <div className="rounded-xl border border-navy-100 bg-navy-50 p-5 text-sm text-navy-700">
        {summary.availableCount === 1
          ? `Only ${summary.bestProviderName} can send this amount in this dataset.`
          : "All available providers deliver the same amount for this transfer."}
      </div>
    );
  }

  return (
    <DarkCard>
      <div>
        <p className="text-sm text-navy-200">Estimated difference between best and worst option</p>
        <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">
          {formatInr(summary.spreadInr)}
          <span className="ml-2 text-base font-normal text-navy-200">about {formatUsd(summary.spreadUsd)}</span>
        </p>
      </div>
      <p className="text-sm text-navy-200 sm:max-w-xs">
        {summary.bestProviderName} delivers the most and {summary.worstProviderName} the least{" "}
        {data.source === "demo" ? "in this demo dataset" : "among the providers ranked here, using the prices we checked"}.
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
      <div className="rounded-xl border border-navy-100 bg-navy-50 p-5 text-sm text-navy-700">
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
        <p className="text-sm text-navy-200">Estimated difference between cheapest and most expensive</p>
        <p className="mt-1 text-2xl font-bold tabular-nums sm:text-3xl">{formatUsd(usd)}</p>
      </div>
      <p className="text-sm text-navy-200 sm:max-w-xs">
        {bestName} costs the least and {worstName} the most{" "}
        {data.source === "demo" ? "in this demo dataset" : "among the providers ranked here, using the prices we checked"}.
        Estimate only; your actual quote will differ.
      </p>
    </DarkCard>
  );
}
