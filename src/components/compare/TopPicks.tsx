import type { PickRow } from "@/lib/resultsView";

/**
 * Three winners by three plain rules, in place of one "best overall" score.
 * A single score would hide a choice only the sender can make: how much
 * faster delivery is worth to them.
 */
export function TopPicks({ picks }: { picks: PickRow[] }) {
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="picks-heading" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2">
      <h3 id="picks-heading" className="sr-only">
        Top picks from these prices
      </h3>
      <dl className="grid gap-x-6 gap-y-1 text-sm md:grid-cols-3">
        {picks.map((pick) => (
          <div key={pick.title} className="flex items-baseline justify-between gap-3 md:block">
            <dt className="text-xs text-navy-600">{pick.title}</dt>
            <dd className="text-right md:text-left">
              <strong className="text-navy-900">{pick.names}</strong>{" "}
              <span className="text-xs tabular-nums text-navy-600">{pick.detail}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
