import type { NotCheckedEntry } from "@/lib/types";

/**
 * Providers with no usable prices in the current snapshot.
 * Listing them (instead of hiding them or guessing) tells visitors exactly
 * what the comparison does and does not cover.
 */
export function NotCheckedList({ entries }: { entries: NotCheckedEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <section aria-labelledby="not-checked-heading" className="rounded-xl border border-navy-100 p-4">
      <h2 id="not-checked-heading" className="text-base font-semibold text-navy-900">
        Not ranked in this snapshot
      </h2>
      <ul className="mt-2 space-y-2 text-sm text-navy-700">
        {entries.map((entry) => (
          <li key={entry.providerId}>
            <a
              href={entry.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-navy-900 underline underline-offset-2 hover:text-emerald-700"
            >
              {entry.providerName}
              <span className="sr-only"> (official website, opens in a new tab)</span>
            </a>
            : {entry.reason}
          </li>
        ))}
      </ul>
    </section>
  );
}
