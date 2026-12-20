import type { NotCheckedEntry } from "@/lib/types";

/**
 * Providers with no usable prices in the current snapshot.
 * Listing them (instead of hiding them or guessing) tells visitors exactly
 * what the comparison does and does not cover.
 */
export function NotCheckedList({ entries }: { entries: NotCheckedEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <section aria-labelledby="not-checked-heading" className="text-sm text-navy-600">
      <h2 id="not-checked-heading" className="font-medium text-navy-800">
        Also available, not ranked
      </h2>
      <ul className="mt-1 space-y-1">
        {entries.map((entry) => (
          <li key={entry.providerId}>
            <a
              href={entry.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-navy-800 underline underline-offset-2 hover:text-emerald-700"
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
