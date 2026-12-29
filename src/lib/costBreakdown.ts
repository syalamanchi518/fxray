/**
 * Splits a quote's total cost into its two parts, for the charts. It adds no
 * new math: calc.ts already worked out the total and the fee, so whatever is
 * not the fee is the part inside the exchange rate.
 */
import { roundTo } from "./calc";
import type { QuoteResult } from "./types";

export interface CostParts {
  feeUsd: number;
  /** What the exchange rate costs you. Negative when the rate beat the market rate we compared with. */
  rateUsd: number;
  totalUsd: number;
}

export function costParts(quote: Pick<QuoteResult, "feeUsd" | "totalCostUsd">): CostParts {
  return {
    feeUsd: quote.feeUsd,
    rateUsd: roundTo(quote.totalCostUsd - quote.feeUsd, 2),
    totalUsd: quote.totalCostUsd,
  };
}
