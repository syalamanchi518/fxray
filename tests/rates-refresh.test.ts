/** The whole collection system against a real (in-memory) Postgres, with a pretend network. */
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SourceError, type RateAdapter } from "@/lib/rates/adapters/types";
import { ADAPTERS, isSwitchedOn } from "@/lib/rates/adapters";
import { parseWiseQuote, wiseAdapter } from "@/lib/rates/adapters/wise";
import type { Db, Row } from "@/lib/rates/db";
import { type RefreshOptions, runRefresh } from "@/lib/rates/refresh";
import * as store from "@/lib/rates/store";
import type { CollectedPrice } from "@/lib/rates/types";

const pg = new PGlite();
const db: Db = { query: async (text, params) => (await pg.query<Row>(text, params)).rows };

beforeAll(async () => {
  await store.ensureSchema(db);
  await store.ensureSchema(db); // safe to run on every request
}, 30_000);
afterAll(() => pg.close());
beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  await pg.exec("DELETE FROM price_records; DELETE FROM refresh_attempts; DELETE FROM disabled_integrations; DELETE FROM locks; DELETE FROM admin_logins;");
});

const NOW = new Date("2026-12-31T12:00:00Z");
const good = (extra: Partial<CollectedPrice> = {}): CollectedPrice => ({
  providerId: "ria", amountUsd: 1000, rateType: "standard", exchangeRate: 93.4, feeUsd: 0, paymentMethod: "ach",
  checkedAt: NOW.toISOString(), marketRate: 93.6, ...extra,
});
const adapter = (collect: RateAdapter["collect"], providerId: RateAdapter["providerId"] = "ria"): RateAdapter => ({
  providerId, description: "test", switchName: "TEST_SWITCH", collect,
});
const run = (adapters: RateAdapter[], extra: Partial<RefreshOptions> = {}) =>
  runRefresh({ db, trigger: "schedule", adapters, env: { TEST_SWITCH: "true" }, now: () => NOW, wait: async () => {}, ...extra });

/** The parts of Wise's real $1,000 reply (December 30, 2026) that we read. */
const WISE_1000 = {
  sourceCurrency: "USD", targetCurrency: "INR", sourceAmount: 1000, rate: 93.8584, createdTime: "2026-12-31T02:23:46Z",
  paymentOptions: [
    { payIn: "DEBIT", payOut: "BANK_TRANSFER", disabled: false, fee: { total: 17.39 }, targetAmount: 92226.2 },
    { payIn: "BANK_TRANSFER", payOut: "BANK_TRANSFER", disabled: false, fee: { total: 11.26 }, targetAmount: 92801.55 },
  ],
};

describe("refresh", () => {
  it("saves and publishes a good price, and records the attempt", async () => {
    const report = await run([adapter(async () => [good()])]);
    expect(report.outcomes).toMatchObject([{ result: "ok", published: 1 }]);
    expect(await store.latestPublished(db)).toMatchObject([{ providerId: "ria", exchangeRate: 93.4, feeUsd: 0, origin: "api" }]);
    expect(await store.recentAttempts(db)).toMatchObject([{ ok: true, tries: 1 }]);
  });

  it("does nothing at all when no integration is switched on", async () => {
    const collect = vi.fn();
    expect(await run([adapter(collect)], { env: {} })).toEqual({ ran: true, outcomes: [] });
    expect(collect).not.toHaveBeenCalled();
  });

  it("every real integration is off by default", () => {
    expect(ADAPTERS.filter((a) => isSwitchedOn(a, {}))).toEqual([]);
  });

  it("tries again after a passing error, then succeeds", async () => {
    let calls = 0;
    const flaky = adapter(async () => {
      if (++calls < 3) throw new SourceError("503", true);
      return [good()];
    });
    expect((await run([flaky])).outcomes[0].result).toBe("ok");
    expect((await store.recentAttempts(db))[0].tries).toBe(3);
  });

  it("does not repeat a request that can't work", async () => {
    const collect = vi.fn(async () => { throw new SourceError("403", false); });
    expect((await run([adapter(collect)])).outcomes[0].result).toBe("failed");
    expect(collect).toHaveBeenCalledTimes(1);
  });

  it("keeps the last good price, with its real time, when a refresh fails", async () => {
    await run([adapter(async () => [good()])]);
    const later = new Date(NOW.getTime() + 3_600_000);
    await run([adapter(async () => { throw new SourceError("down", true); })], { now: () => later });
    expect(await store.latestPublished(db)).toMatchObject([{ exchangeRate: 93.4, checkedAt: NOW.toISOString() }]);
    expect(await store.integrationHealth(db, "ria")).toMatchObject({ failuresInARow: 1, lastSuccessAt: NOW.toISOString() });
  });

  it("reads less often at night, but retries a failure at the next run", async () => {
    const night = new Date("2027-01-06T00:00:00Z");
    const after = (minutes: number) => ({ now: () => new Date(night.getTime() + minutes * 60_000) });
    const at = (minutes: number) => adapter(async () => [good({ checkedAt: new Date(night.getTime() + minutes * 60_000).toISOString() })]);
    expect((await run([at(0)], after(0))).outcomes[0].result).toBe("ok");
    expect((await run([at(15)], after(15))).outcomes[0].result).toBe("skipped");
    const down = adapter(async () => { throw new SourceError("down", false); });
    expect((await run([down], after(180))).outcomes[0].result).toBe("failed");
    expect((await run([at(195)], after(195))).outcomes[0].result).toBe("ok");
  });

  it("one broken provider doesn't stop another", async () => {
    const report = await run([
      adapter(async () => { throw new TypeError("bug"); }, "xoom"),
      adapter(async () => [good()]),
    ]);
    expect(report.outcomes.map((o) => o.result)).toEqual(["failed", "ok"]);
  });

  it("holds a suspicious price back until it is approved", async () => {
    await run([adapter(async () => [good()])]);
    const later = new Date(NOW.getTime() + 900_000);
    await run([adapter(async () => [good({ exchangeRate: 97, marketRate: 97.2, checkedAt: later.toISOString() })])], { now: () => later });
    expect((await store.latestPublished(db))[0].exchangeRate).toBe(93.4);
    const [waiting] = await store.waitingForReview(db);
    expect(waiting.reason).toMatch(/Rate up/);

    expect(await store.decideReview(db, waiting.id, "published")).toBe(true);
    expect(await store.decideReview(db, waiting.id, "rejected")).toBe(false); // already decided
    expect((await store.latestPublished(db))[0].exchangeRate).toBe(97);
    // Taking it down brings the earlier price back; nothing is deleted.
    expect(await store.withdrawPrice(db, waiting.id)).toBe(true);
    expect((await store.latestPublished(db))[0].exchangeRate).toBe(93.4);
    expect(await store.priceHistory(db, "ria")).toHaveLength(2);
  });

  it("checks against the hand-checked price when the database is still empty", async () => {
    await run([adapter(async () => [good({ exchangeRate: 99, marketRate: 99.1 })])]);
    expect(await store.latestPublished(db)).toEqual([]);
    expect(await store.waitingForReview(db)).toHaveLength(1);
  });

  it("counts a nonsense or empty reply as a failure and saves nothing", async () => {
    expect((await run([adapter(async () => [good({ exchangeRate: 0 })])])).outcomes[0].result).toBe("failed");
    expect((await run([adapter(async () => [])], { trigger: "manual" })).outcomes[0].result).toBe("failed");
    expect(await store.priceHistory(db, null)).toEqual([]);
  });

  it("does not run twice at once, and skips a provider read moments ago", async () => {
    expect(await store.takeLock(db, "refresh", 60)).toBe(true);
    expect((await run([adapter(async () => [good()])])).ran).toBe(false);
    await store.releaseLock(db, "refresh");

    const collect = vi.fn(async () => [good()]);
    await run([adapter(collect)]);
    expect((await run([adapter(collect)])).outcomes[0].result).toBe("skipped");
    expect(collect).toHaveBeenCalledTimes(1);
  });

  it("frees the lock after a crash", async () => {
    await expect(run([adapter(async () => [good()])], {
      db: { query: (text, params) => (text.includes("disabled_integrations") ? Promise.reject(new Error("db down")) : db.query(text, params)) },
    })).rejects.toThrow("db down");
    expect(await store.takeLock(db, "refresh", 60)).toBe(true);
  });

  it("saves the same reading only once", async () => {
    await run([adapter(async () => [good()])]);
    await run([adapter(async () => [good()])], { trigger: "manual" });
    expect(await store.priceHistory(db, null)).toHaveLength(1);
  });

  it("respects the off switch on the admin page", async () => {
    await store.setIntegrationDisabled(db, "ria", true);
    const collect = vi.fn(async () => [good()]);
    expect((await run([adapter(collect)])).outcomes[0].result).toBe("skipped");
    await store.setIntegrationDisabled(db, "ria", false);
    expect((await run([adapter(collect)])).outcomes[0].result).toBe("ok");
  });

  it("alerts once, on the third failure in a row", async () => {
    const alert = vi.fn(async () => {});
    const broken = adapter(async () => { throw new SourceError("down", false); });
    for (let i = 0; i < 5; i++) await run([broken], { alert, now: () => new Date(NOW.getTime() + i * 900_000) });
    expect(alert).toHaveBeenCalledTimes(1);
  });
});

describe("Wise monitor", () => {
  const reply = (body: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));

  it("reads the bank option and labels it as a wire", () => {
    expect(parseWiseQuote(WISE_1000, 1000)).toEqual({
      providerId: "wise", amountUsd: 1000, rateType: "standard", exchangeRate: 93.8584, feeUsd: 11.26,
      paymentMethod: "wire", checkedAt: "2026-12-31T02:23:46Z", marketRate: null,
    });
  });

  it.each([
    ["nothing", null],
    ["other currency", { ...WISE_1000, targetCurrency: "EUR" }],
    ["other amount", { ...WISE_1000, sourceAmount: 999 }],
    ["rate as text", { ...WISE_1000, rate: "93.8" }],
    ["no options", { ...WISE_1000, paymentOptions: [] }],
    ["bank option switched off", { ...WISE_1000, paymentOptions: [{ ...WISE_1000.paymentOptions[1], disabled: true }] }],
    ["a total that doesn't add up", { ...WISE_1000, rate: 90 }],
  ])("refuses an unexpected reply: %s", (_name, body) => {
    expect(() => parseWiseQuote(body, 1000)).toThrow(/Unexpected reply/);
  });

  it("is monitored but never published", async () => {
    const fetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const amount = JSON.parse(String(init?.body)).sourceAmount as number;
      const total = (amount - 11.26) * WISE_1000.rate;
      return new Response(JSON.stringify({
        ...WISE_1000, sourceAmount: amount, paymentOptions: [{ ...WISE_1000.paymentOptions[1], targetAmount: total }],
      }));
    });
    const report = await run([wiseAdapter], { env: { WISE_MONITOR: "true" }, fetch: fetch as typeof globalThis.fetch, now: () => new Date("2026-12-31T02:25:00Z") });
    expect(report.outcomes).toMatchObject([{ result: "ok", published: 0 }]);
    expect(await store.latestPublished(db)).toEqual([]);
    expect(await store.latestMonitored(db)).toHaveLength(3);
  });

  it("retries busy and broken servers but not refusals", async () => {
    for (const [status, calls] of [[503, 3], [429, 3], [403, 1]] as const) {
      const fetch = reply({}, status);
      await run([wiseAdapter], { trigger: "manual", env: { WISE_MONITOR: "true" }, fetch: fetch as unknown as typeof globalThis.fetch });
      expect(fetch).toHaveBeenCalledTimes(calls);
    }
  });
});

describe("sign-in log", () => {
  it("counts only recent failures", async () => {
    await store.recordLogin(db, false);
    await store.recordLogin(db, true);
    await db.query("INSERT INTO admin_logins (at, ok) VALUES (now() - interval '1 hour', false)");
    expect(await store.recentFailedLogins(db, 15)).toBe(1);
  });
});
