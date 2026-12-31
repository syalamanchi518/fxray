import type { ReactNode } from "react";
import type { CompareMode, SortKey } from "@/lib/types";
import { sortDirection } from "@/lib/sortLabels";

export interface SortState {
  mode: CompareMode;
  sortBy: SortKey;
  reversed: boolean;
  onSort: (column: SortKey) => void;
}

/** Up = low to high. Down = high to low. Both, faint = click to sort by this. */
export function SortArrows({ direction }: { direction: "ascending" | "descending" | null }) {
  const shade = (on: boolean) => (direction === null ? "opacity-40" : on ? "text-accent" : "opacity-20");
  return (
    <svg aria-hidden="true" viewBox="0 0 10 14" className="h-3.5 w-2.5 shrink-0" fill="currentColor">
      <path className={shade(direction === "ascending")} d="M5 1 9 6H1z" />
      <path className={shade(direction === "descending")} d="M5 13 1 8h8z" />
    </svg>
  );
}

interface SortHeaderProps {
  column: SortKey;
  sort: SortState;
  right?: boolean;
  /** Rank 1 is the best amount, so its numbers run the opposite way to the rupees. */
  isRank?: boolean;
  children: ReactNode;
}

/** A column heading that sorts the table. Click once for best first, again to turn it around. */
export function SortHeader({ column, sort, right = false, isRank = false, children }: SortHeaderProps) {
  const active = sort.sortBy === column;
  const direction = isRank ? (sort.reversed ? "descending" : "ascending") : sortDirection(column, sort.reversed, sort.mode);
  return (
    <th scope="col" aria-sort={active ? direction : undefined} className="p-0 font-semibold">
      <button
        type="button"
        onClick={() => sort.onSort(column)}
        className={`flex w-full cursor-pointer items-center gap-1.5 px-3 py-3 font-semibold transition-colors hover:text-ink-950 focus-visible:-outline-offset-2 ${
          right ? "justify-end text-right" : "text-left"
        } ${active ? "text-ink-950" : ""}`}
      >
        {children}
        <SortArrows direction={active ? direction : null} />
      </button>
    </th>
  );
}
