import type { PricingSource } from "./PricingSource";
import { demoPricingSource } from "./demoPricingSource";
import { verifiedSnapshotSource } from "./verifiedSnapshotSource";

/**
 * The single place that decides which pricing source the app uses.
 *
 * Default: the latest hand-checked snapshot (real prices from a known date).
 * Set the environment variable PRICING_SOURCE=demo to go back to the made-up
 * demonstration data, for example while testing.
 */
export function getPricingSource(): PricingSource {
  return process.env.PRICING_SOURCE === "demo" ? demoPricingSource : verifiedSnapshotSource;
}

export type { PricingSource };
