import type { Corridor, PricingSnapshot } from "../types";
import type { PricingSource } from "./PricingSource";
import { DEMO_SNAPSHOT } from "./demoData";

/** A PricingSource that returns the fixed, clearly labeled demonstration dataset. */
export const demoPricingSource: PricingSource = {
  kind: "demo",
  async getSnapshot(corridor: Corridor): Promise<PricingSnapshot> {
    if (corridor !== DEMO_SNAPSHOT.corridor) {
      throw new Error(`No demo data for corridor ${corridor}`);
    }
    return DEMO_SNAPSHOT;
  },
};
