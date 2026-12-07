import type { PricingSource } from "./PricingSource";
import { demoPricingSource } from "./demoPricingSource";

/**
 * The single place that decides which pricing source the app uses.
 * When an authorized source exists, this is the line that changes, for example:
 *   return process.env.PRICING_SOURCE === "verified" ? verifiedSnapshotSource : demoPricingSource;
 */
export function getPricingSource(): PricingSource {
  return demoPricingSource;
}

export type { PricingSource };
