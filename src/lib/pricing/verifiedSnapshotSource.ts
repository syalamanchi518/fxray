import type { Corridor, PricingSnapshot } from "../types";
import type { PricingSource } from "./PricingSource";
import { SNAPSHOT_2026_12_21 } from "./snapshots/2026-12-21";

/**
 * The newest hand-checked snapshot. When you record a new one, add a file in
 * ./snapshots and change this line to point at it.
 */
export const LATEST_SNAPSHOT: PricingSnapshot = SNAPSHOT_2026_12_21;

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
