import type { ProviderId } from "../../types";
import type { CollectedPrice } from "../types";

/** What an integration may use. Passed in, so tests can replace the network. */
export interface AdapterContext {
  fetch: typeof fetch;
  env: Record<string, string | undefined>;
}

/**
 * One provider's automatic source. Each stands alone: if one breaks, the others keep working.
 * Add one only when the provider's own documents or a written permission allow it,
 * and list that in docs/AUTOMATION.md.
 */
export interface RateAdapter {
  providerId: ProviderId;
  /** Shown on the admin page. */
  description: string;
  /** The environment variable that switches it on. Off unless set to "true". */
  switchName: string;
  /** Reads the current prices. Throws SourceError when it can't. */
  collect(context: AdapterContext): Promise<CollectedPrice[]>;
}

/** A failed read. `retry` is true only when trying again could help. */
export class SourceError extends Error {
  constructor(message: string, readonly retry: boolean) {
    super(message);
    this.name = "SourceError";
  }
}
