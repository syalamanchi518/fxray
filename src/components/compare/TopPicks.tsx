import type { TopPicks as Picks } from "@/lib/types";
import { formatInr } from "@/lib/format";

/**
 * Three winners by three plain rules, in place of one "best overall" score.
 * A single score would hide a choice only the sender can make: how many
 * rupees faster delivery is worth to them.
 */
export function TopPicks({ picks }: { picks: Picks }) {
  const { existing, newCustomer, fastest } = picks;
  if (!existing) return null;
  const rows = [
    { title: "Most money, existing customer", pick: existing, detail: formatInr(existing.inrReceived) },
    newCustomer && { title: "Most money, new customer", pick: newCustomer, detail: formatInr(newCustomer.inrReceived) },
    fastest && {
      title: "Fastest stated time",
      pick: fastest,
      detail:
        fastest.inrBehindBest > 0
          ? `${fastest.deliveryLabel}, ${formatInr(fastest.inrBehindBest)} less`
          : fastest.deliveryLabel,
    },
  ].filter((row) => row !== null);
  return (
    <section aria-labelledby="picks-heading" className="mb-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-2">
      <h3 id="picks-heading" className="sr-only">
        Top picks from these prices
      </h3>
      <dl className="grid gap-x-6 gap-y-1 text-sm md:grid-cols-3">
        {rows.map((row) => (
          <div key={row.title} className="flex items-baseline justify-between gap-3 md:block">
            <dt className="text-xs text-navy-600">{row.title}</dt>
            <dd className="text-right md:text-left">
              <strong className="text-navy-900">{row.pick.providerNames.join(", ")}</strong>{" "}
              <span className="text-xs tabular-nums text-navy-600">{row.detail}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
