import type { Corridor, PricingSnapshot } from "../types";
import type { PricingSource } from "./PricingSource";
import { PUBLISHED_SNAPSHOTS } from "./snapshots";

/**
 * The newest hand-checked snapshot: the last one in the list in ./snapshots/index.ts.
 * When you record a new one, add it there.
 */
export const LATEST_SNAPSHOT: PricingSnapshot = PUBLISHED_SNAPSHOTS[PUBLISHED_SNAPSHOTS.length - 1];

/** A PricingSource that returns real prices checked by hand on a known date. */
export const verifiedSnapshotSource: PricingSource = {
  kind: "verified-snapshot",
  async getSnapshot(corridor: Corridor): Promise<PricingSnapshot> {
    if (corridor !== LATEST_SNAPSHOT.corridor) {
      throw new Error(`No verified snapshot for corridor ${corridor}`);
    }
    return LATEST_SNAPSHOT;
  },
};
