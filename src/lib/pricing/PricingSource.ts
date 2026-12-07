import type { Corridor, DataSourceKind, PricingSnapshot } from "../types";

/**
 * The contract every pricing source must follow.
 *
 * This is the same idea as a Java `interface`: it lists what a pricing source
 * can do without saying how. Today the only implementation is
 * `demoPricingSource` (hard-coded illustrative numbers). Later we can add, say,
 * `verifiedSnapshotSource` (prices checked by hand, with timestamps) or a
 * source backed by an authorized partner API. The rest of the app only ever
 * talks to this interface, so swapping sources changes one line in index.ts.
 */
export interface PricingSource {
  /** Which kind of data this source returns. Shown to users on every result. */
  readonly kind: DataSourceKind;

  /**
   * Return the current offers for a corridor.
   * `async` / `Promise` means the answer may take time (a real API call would),
   * so callers must `await` it. The demo source answers instantly.
   */
  getSnapshot(corridor: Corridor): Promise<PricingSnapshot>;
}
