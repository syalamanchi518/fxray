import type { PickRow } from "@/lib/resultsView";
import { Icon } from "@/components/Icons";

/** Each kind of pick has its own icon and color. The words still say everything. */
function lookFor(title: string) {
  if (title.startsWith("Fastest")) return { icon: "bolt", accent: "accent-teal" } as const;
  if (title.includes("new customer")) return { icon: "gift", accent: "accent-blue" } as const;
  return { icon: "trophy", accent: "accent-emerald" } as const;
}

/**
 * Three winners by three plain rules, in place of one "best overall" score.
 * A single score would hide a choice only the sender can make: how much
 * faster delivery is worth to them.
 */
export function TopPicks({ picks }: { picks: PickRow[] }) {
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="picks-heading" className="mb-4">
      <h3 id="picks-heading" className="sr-only">
        Top picks from these prices
      </h3>
      <dl className="grid gap-2 text-sm md:grid-cols-3 md:gap-4">
        {picks.map((pick) => {
          const look = lookFor(pick.title);
          return (
            <div key={pick.title} className={`pick-card glow ${look.accent}`}>
              <dt className="flex min-w-0 flex-1 items-center gap-3 text-xs text-navy-700 md:flex-none">
                <span className="icon-tile h-9 w-9 rounded-lg md:h-11 md:w-11">
                  <Icon name={look.icon} />
                </span>
                <span className="md:sr-only">{pick.title}</span>
              </dt>
              <dd className="max-w-[58%] text-right md:max-w-none md:text-left">
                <span aria-hidden="true" className="hidden text-xs text-navy-700 md:block">
                  {pick.title}
                </span>
                <strong className="block text-base leading-snug text-navy-950 md:text-lg">{pick.names}</strong>
                <span className="block text-xs tabular-nums text-navy-700">{pick.detail}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
