/**
 * Every hand-checked snapshot that was published on the site, oldest first.
 *
 * TO PUBLISH A NEW SNAPSHOT: add its file to this folder, then add it to the
 * END of this list. The compare page uses the last one, and the trends page
 * charts all of them. A test fails if a file in this folder is missing here.
 */
import type { PricingSnapshot } from "../../types";
import { SNAPSHOT_2026_12_18 } from "./2026-12-18";
import { SNAPSHOT_2026_12_20 } from "./2026-12-20";
import { SNAPSHOT_2026_12_21 } from "./2026-12-21";
import { SNAPSHOT_2026_12_22 } from "./2026-12-22";
import { SNAPSHOT_2026_12_24 } from "./2026-12-24";
import { SNAPSHOT_2026_12_28 } from "./2026-12-28";
import { SNAPSHOT_2026_12_29 } from "./2026-12-29";
import { SNAPSHOT_2026_12_30 } from "./2026-12-30";

export const PUBLISHED_SNAPSHOTS: PricingSnapshot[] = [
  SNAPSHOT_2026_12_18,
  SNAPSHOT_2026_12_20,
  SNAPSHOT_2026_12_21,
  SNAPSHOT_2026_12_22,
  SNAPSHOT_2026_12_24,
  SNAPSHOT_2026_12_28,
  SNAPSHOT_2026_12_29,
  SNAPSHOT_2026_12_30,
];
