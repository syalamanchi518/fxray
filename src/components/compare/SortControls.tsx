import type { SortKey } from "@/lib/types";
import { SORT_KEYS, directionLabel, sortDirection, sortLabel } from "@/lib/sortLabels";
import { SortArrows, type SortState } from "./SortHeader";

/** Sort menu and direction button. Phones show cards without column headings, so this is their only way to sort. */
export function SortControls({ mode, sortBy, reversed, onSort }: SortState) {
  return (
    <div>
      <label htmlFor="sort-by" className="mb-2 block text-sm font-medium text-ink-800">
        Sort by
      </label>
      <div className="flex flex-wrap gap-2">
        <select
          id="sort-by"
          value={sortBy}
          onChange={(event) => onSort(event.target.value as SortKey)}
          className="min-h-11 cursor-pointer rounded-lg border border-ink-300 bg-surface px-3 text-base font-semibold text-ink-900 sm:text-sm"
        >
          {SORT_KEYS.map((key) => (
            <option key={key} value={key}>
              {sortLabel(key, mode)}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onSort(sortBy)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-ink-300 bg-surface px-3 text-sm font-semibold text-ink-900 transition-colors hover:bg-raised"
        >
          {directionLabel(sortBy, reversed, mode)}
          <span className="sr-only">. Turn the order around</span>
          <SortArrows direction={sortDirection(sortBy, reversed, mode)} />
        </button>
      </div>
    </div>
  );
}
