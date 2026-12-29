import type { CSSProperties } from "react";
import type { PickRow } from "@/lib/resultsView";
import { Icon } from "@/components/Icons";

/**
 * Three winners by three plain rules, in place of one "best overall" score.
 * A single score would hide a choice only the sender can make: how much
 * faster delivery is worth to them.
 *
 * The first pick is the one the table is ranked by, so it gets the big panel.
 */
export function TopPicks({ picks }: { picks: PickRow[] }) {
  if (picks.length === 0) return null;
  const [leader, ...others] = picks;
  return (
    <section aria-labelledby="picks-heading" className="mb-5">
      <h3 id="picks-heading" className="sr-only">
        Top picks from these prices
      </h3>
      <dl className="grid gap-3 md:grid-cols-[1.55fr_1fr] md:gap-4">
        <div className="leader glow tilt card overflow-hidden p-5 sm:p-8 md:row-span-2" data-tilt="3" data-scan-in style={{ "--glow-color": "16 185 129" } as CSSProperties}>
          <dt className="flex items-center gap-2.5 text-sm font-semibold text-emerald-800">
            <Icon name="trophy" />
            {leader.title}
          </dt>
          <dd className="mt-3 sm:mt-6">
            <strong className="block text-2xl font-extrabold leading-tight tracking-tight text-ink-950 sm:text-3xl">{leader.names}</strong>
            <span data-lit className="hero-number mt-1 block font-extrabold tabular-nums text-emerald-700">
              {leader.detail}
            </span>
          </dd>
        </div>
        {others.map((pick) => (
          <div key={pick.title} data-scan-in className="glow card flex flex-col justify-center gap-1 px-5 py-4 sm:px-6">
            <dt className="flex items-center gap-2 text-sm font-semibold text-accent">
              <Icon name={pick.title.startsWith("Fastest") ? "bolt" : "gift"} className="h-4 w-4 shrink-0" />
              {pick.title}
            </dt>
            <dd>
              <strong className="block text-xl font-extrabold leading-snug tracking-tight text-ink-950">{pick.names}</strong>
              <span className="block text-sm tabular-nums text-ink-700">{pick.detail}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
