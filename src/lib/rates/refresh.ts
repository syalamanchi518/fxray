/**
 * Collects prices from every switched-on integration. Runs on a schedule or from
 * the admin page, never because a visitor opened a page.
 */
import { LATEST_SNAPSHOT } from "../pricing/verifiedSnapshotSource";
import type { PricingSnapshot, ProviderId } from "../types";
import { ADAPTERS, isSwitchedOn } from "./adapters";
import { type RateAdapter, SourceError } from "./adapters/types";
import type { Db } from "./db";
import { overlayPrices, shownPrice } from "./overlay";
import { BUSY_GAP_MINUTES, minGapMinutes } from "./pace";
import {
  clearOldLogs, disabledIntegrations, integrationHealth, latestPublished, recordAttempt, releaseLock, savePrice, takeLock,
} from "./store";
import type { CollectedPrice, RefreshTrigger } from "./types";
import { checkPrice } from "./validate";

const MAX_TRIES = 3;
/** Longer than a whole run can take, so two runs never overlap. */
const LOCK_SECONDS = 180;
/** The maintainer is told once, when this many runs in a row have failed. */
export const ALERT_AFTER_FAILURES = 3;

export interface ProviderOutcome {
  providerId: ProviderId;
  result: "ok" | "failed" | "skipped";
  message: string;
  published: number;
}

export interface RefreshReport {
  /** False when another refresh was already running. */
  ran: boolean;
  outcomes: ProviderOutcome[];
}

export interface RefreshOptions {
  db: Db;
  trigger: RefreshTrigger;
  adapters?: RateAdapter[];
  env?: Record<string, string | undefined>;
  fetch?: typeof fetch;
  now?: () => Date;
  wait?: (ms: number) => Promise<unknown>;
  /** Called once when an integration keeps failing. */
  alert?: (text: string) => Promise<unknown>;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Unknown error").slice(0, 300);

/** Up to three tries, waiting longer each time. Stops at once when trying again can't help. */
async function collectWithRetry(adapter: RateAdapter, options: Required<Pick<RefreshOptions, "env" | "fetch" | "wait">>) {
  for (let tries = 1; ; tries++) {
    try {
      return { prices: await adapter.collect({ fetch: options.fetch, env: options.env }), tries, error: null };
    } catch (error) {
      if (tries >= MAX_TRIES || !(error instanceof SourceError && error.retry)) return { prices: [], tries, error };
      await options.wait(tries * 1000);
    }
  }
}

async function savePrices(db: Db, prices: CollectedPrice[], shown: PricingSnapshot, now: Date) {
  const counts = { published: 0, review: 0, monitor: 0, repeated: 0 };
  const problems: string[] = [];
  for (const price of prices) {
    const verdict = checkPrice(price, { previous: shownPrice(shown, price), origin: "api", now });
    if (verdict.status === "invalid") {
      problems.push(`$${price.amountUsd}: ${verdict.reason}`);
      continue;
    }
    const saved = await savePrice(db, price, {
      origin: "api",
      status: verdict.status,
      reason: "reason" in verdict ? verdict.reason : null,
    });
    counts[saved ? verdict.status : "repeated"]++;
  }
  return { counts, problems };
}

export async function runRefresh({
  db,
  trigger,
  adapters = ADAPTERS,
  env = process.env,
  fetch: fetchImpl = fetch,
  now = () => new Date(),
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  alert,
}: RefreshOptions): Promise<RefreshReport> {
  const active = adapters.filter((adapter) => isSwitchedOn(adapter, env));
  if (active.length === 0) return { ran: true, outcomes: [] };
  if (!(await takeLock(db, "refresh", LOCK_SECONDS))) return { ran: false, outcomes: [] };

  try {
    const disabled = await disabledIntegrations(db);
    const shown = overlayPrices(LATEST_SNAPSHOT, await latestPublished(db));
    const refreshOne = async (adapter: RateAdapter): Promise<ProviderOutcome> => {
      const { providerId } = adapter;
      const startedAt = now();
      const skip = (message: string): ProviderOutcome => ({ providerId, result: "skipped", message, published: 0 });
      let tries = 0;
      try {
        if (disabled.has(providerId)) return skip("Turned off on the admin page");
        const before = await integrationHealth(db, providerId);
        // A failed read is tried again at the next run, even at night.
        const gapMinutes = before.failuresInARow > 0 ? BUSY_GAP_MINUTES : minGapMinutes(startedAt);
        if (trigger === "schedule" && before.lastAttemptAt && startedAt.getTime() - Date.parse(before.lastAttemptAt) < gapMinutes * 60_000) {
          return skip(gapMinutes === BUSY_GAP_MINUTES ? "Read a moment ago" : "Quiet hours, so read every 3 hours");
        }
        const collected = await collectWithRetry(adapter, { env, fetch: fetchImpl, wait });
        tries = collected.tries;
        let ok = collected.error === null;
        let message = ok ? "" : messageOf(collected.error);
        let publishedCount = 0;
        if (ok) {
          const { counts, problems } = await savePrices(db, collected.prices, shown, now());
          publishedCount = counts.published;
          ok = problems.length === 0 && collected.prices.length > 0;
          message = [
            `${counts.published} published, ${counts.review} to review, ${counts.monitor} monitored`,
            counts.repeated > 0 ? `${counts.repeated} already stored` : "",
            collected.prices.length === 0 ? "the source sent no prices" : "",
            ...problems,
          ].filter(Boolean).join("; ");
        }
        await recordAttempt(db, {
          providerId, trigger, startedAt: startedAt.toISOString(),
          durationMs: Math.max(0, now().getTime() - startedAt.getTime()), ok, tries, message,
        });
        if (!ok) {
          console.error(`[refresh] ${providerId} failed: ${message}`);
          if (before.failuresInARow + 1 === ALERT_AFTER_FAILURES) {
            await alert?.(`${providerId} has failed ${ALERT_AFTER_FAILURES} times in a row. Last error: ${message}`);
          }
        }
        return { providerId, result: ok ? "ok" : "failed", message, published: publishedCount };
      } catch (error) {
        // A database problem with one provider must not stop the others.
        console.error(`[refresh] ${providerId} could not be saved: ${messageOf(error)}`);
        return { providerId, result: "failed", message: messageOf(error), published: 0 };
      }
    };
    const outcomes = await Promise.all(active.map(refreshOne));
    await clearOldLogs(db);
    return { ran: true, outcomes };
  } finally {
    await releaseLock(db, "refresh").catch(() => {});
  }
}
