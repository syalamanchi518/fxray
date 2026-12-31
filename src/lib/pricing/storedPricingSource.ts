/**
 * The hand-checked snapshot plus newer approved prices from the database.
 *
 * Visitors never wait for the database: Next.js keeps the answer and we throw it
 * away only when a price changes (revalidateTag). If the database is down, the
 * hand-checked prices are shown with their real age.
 */
import { unstable_cache } from "next/cache";
import { getDb } from "../rates/db";
import { overlayPrices } from "../rates/overlay";
import { latestPublished } from "../rates/store";
import type { PricingSource } from "./PricingSource";
import { verifiedSnapshotSource } from "./verifiedSnapshotSource";

export const PRICES_TAG = "prices";

const readPublished = unstable_cache(async () => latestPublished(await getDb()), ["published-prices"], {
  tags: [PRICES_TAG],
  revalidate: 3600,
});

/** After a failure we wait a minute, so an outage doesn't slow down every visit. */
let retryAfter = 0;

export const storedPricingSource: PricingSource = {
  kind: "verified-snapshot",
  async getSnapshot(corridor) {
    const snapshot = await verifiedSnapshotSource.getSnapshot(corridor);
    if (Date.now() < retryAfter) return snapshot;
    try {
      return overlayPrices(snapshot, await readPublished());
    } catch (error) {
      retryAfter = Date.now() + 60_000;
      console.error("[prices] database unavailable, showing the hand-checked prices:", error instanceof Error ? error.message : error);
      return snapshot;
    }
  },
};
