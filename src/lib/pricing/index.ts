import type { PricingSource } from "./PricingSource";
import { demoPricingSource } from "./demoPricingSource";
import { hasDatabase } from "../rates/db";
import { storedPricingSource } from "./storedPricingSource";
import { verifiedSnapshotSource } from "./verifiedSnapshotSource";

/**
 * The single place that decides which pricing source the app uses.
 *
 * Default: the latest hand-checked snapshot (real prices from a known date).
 * Set the environment variable PRICING_SOURCE=demo to go back to the made-up
 * demonstration data, for example while testing.
 * With DATABASE_URL set, newer approved prices from the database are added on top.
 */
export function getPricingSource(): PricingSource {
  return process.env.PRICING_SOURCE === "demo" ? demoPricingSource : hasDatabase() ? storedPricingSource : verifiedSnapshotSource;
}

export type { PricingSource };
