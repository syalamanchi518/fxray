import type { CompareMode, SortKey } from "./types";

/** Every column that can be sorted, in the order the menu lists them. */
export const SORT_KEYS: SortKey[] = ["inr", "newCustomer", "rate", "fee", "markup", "speed", "name"];

/** Whether the best value in a column is its smallest one. "Best first" is then low to high. */
export function bestIsLowest(sortBy: SortKey, mode: CompareMode): boolean {
  if (sortBy === "inr" || sortBy === "newCustomer") return mode === "receive";
  return sortBy !== "rate";
}

/** The arrow for the current order: "ascending" means low to high, fast to slow, or A to Z. */
export function sortDirection(sortBy: SortKey, reversed: boolean, mode: CompareMode): "ascending" | "descending" {
  return bestIsLowest(sortBy, mode) !== reversed ? "ascending" : "descending";
}

export function sortLabel(sortBy: SortKey, mode: CompareMode): string {
  const receive = mode === "receive";
  const labels: Record<SortKey, string> = {
    inr: receive ? "Total cost" : "Rupees received",
    newCustomer: receive ? "New customer cost" : "New customer rupees",
    rate: "Exchange rate",
    fee: "Fee",
    markup: "Rate markup",
    speed: "Delivery time",
    name: "Provider name",
  };
  return labels[sortBy];
}

/** Says the order in words, such as "Lowest first". */
export function directionLabel(sortBy: SortKey, reversed: boolean, mode: CompareMode): string {
  const ascending = sortDirection(sortBy, reversed, mode) === "ascending";
  if (sortBy === "name") return ascending ? "A to Z" : "Z to A";
  if (sortBy === "speed") return ascending ? "Fastest first" : "Slowest first";
  return ascending ? "Lowest first" : "Highest first";
}
