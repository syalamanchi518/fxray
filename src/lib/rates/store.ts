/**
 * Every database query in one place. Values always travel as parameters ($1, $2),
 * never glued into the text, so typed input can't change a query.
 */
import type { PriceOrigin, ProviderId } from "../types";
import type { Db, Row } from "./db";
import type { CollectedPrice, PriceRecord, RecordStatus, RefreshAttempt } from "./types";

/** Safe to run again: nothing that exists is changed. */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS price_records (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id text NOT NULL,
    amount_usd double precision NOT NULL CHECK (amount_usd > 0),
    rate_type text NOT NULL CHECK (rate_type IN ('standard', 'promo')),
    exchange_rate double precision NOT NULL CHECK (exchange_rate > 0),
    fee_usd double precision NOT NULL CHECK (fee_usd >= 0),
    payment_method text NOT NULL,
    checked_at timestamptz NOT NULL,
    market_rate double precision,
    conditions text,
    origin text NOT NULL CHECK (origin IN ('hand', 'api')),
    status text NOT NULL CHECK (status IN ('published', 'review', 'monitor', 'rejected', 'replaced')),
    reason text,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (provider_id, amount_usd, rate_type, checked_at)
  )`,
  `CREATE INDEX IF NOT EXISTS price_records_latest ON price_records (status, provider_id, amount_usd, rate_type, checked_at DESC)`,
  `CREATE TABLE IF NOT EXISTS refresh_attempts (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    provider_id text NOT NULL,
    trigger text NOT NULL,
    started_at timestamptz NOT NULL,
    duration_ms integer NOT NULL,
    ok boolean NOT NULL,
    tries integer NOT NULL,
    message text NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS refresh_attempts_latest ON refresh_attempts (provider_id, started_at DESC)`,
  `CREATE TABLE IF NOT EXISTS disabled_integrations (provider_id text PRIMARY KEY, disabled_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS locks (name text PRIMARY KEY, expires_at timestamptz NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_logins (at timestamptz NOT NULL DEFAULT now(), ok boolean NOT NULL)`,
];

export async function ensureSchema(db: Db): Promise<void> {
  for (const statement of SCHEMA) await db.query(statement);
}

const iso = (value: unknown) => new Date(value as string | Date).toISOString();

function toRecord(row: Row): PriceRecord {
  return {
    id: Number(row.id),
    providerId: row.provider_id as ProviderId,
    amountUsd: Number(row.amount_usd),
    rateType: row.rate_type as PriceRecord["rateType"],
    exchangeRate: Number(row.exchange_rate),
    feeUsd: Number(row.fee_usd),
    paymentMethod: row.payment_method as PriceRecord["paymentMethod"],
    checkedAt: iso(row.checked_at),
    marketRate: row.market_rate === null ? null : Number(row.market_rate),
    conditions: (row.conditions as string | null) ?? undefined,
    origin: row.origin as PriceOrigin,
    status: row.status as RecordStatus,
    reason: (row.reason as string | null) ?? null,
    createdAt: iso(row.created_at),
  };
}

/**
 * Saves one price. Returns null if this exact reading is already stored.
 * A new reading takes over from an older one still waiting for review, so the list never fills with repeats.
 */
export async function savePrice(
  db: Db,
  price: CollectedPrice,
  how: { origin: PriceOrigin; status: RecordStatus; reason?: string | null },
): Promise<PriceRecord | null> {
  const rows = await db.query(
    `INSERT INTO price_records
      (provider_id, amount_usd, rate_type, exchange_rate, fee_usd, payment_method, checked_at, market_rate, conditions, origin, status, reason)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     ON CONFLICT (provider_id, amount_usd, rate_type, checked_at) DO NOTHING
     RETURNING *`,
    [
      price.providerId, price.amountUsd, price.rateType, price.exchangeRate, price.feeUsd, price.paymentMethod,
      price.checkedAt, price.marketRate, price.conditions ?? null, how.origin, how.status, how.reason ?? null,
    ],
  );
  if (rows.length === 0) return null;
  const saved = toRecord(rows[0]);
  if (saved.status === "published" || saved.status === "review") {
    await db.query(
      `UPDATE price_records SET status = 'replaced'
       WHERE status = 'review' AND id <> $1 AND provider_id = $2 AND amount_usd = $3 AND rate_type = $4 AND checked_at <= $5`,
      [saved.id, saved.providerId, saved.amountUsd, saved.rateType, saved.checkedAt],
    );
  }
  return saved;
}

/** The newest approved price for each provider, amount and rate type. */
export async function latestPublished(db: Db): Promise<PriceRecord[]> {
  const rows = await db.query(
    `SELECT DISTINCT ON (provider_id, amount_usd, rate_type) * FROM price_records
     WHERE status = 'published' ORDER BY provider_id, amount_usd, rate_type, checked_at DESC`,
  );
  return rows.map(toRecord);
}

export async function latestMonitored(db: Db): Promise<PriceRecord[]> {
  const rows = await db.query(
    `SELECT DISTINCT ON (provider_id, amount_usd, rate_type) * FROM price_records
     WHERE status = 'monitor' ORDER BY provider_id, amount_usd, rate_type, checked_at DESC`,
  );
  return rows.map(toRecord);
}

export async function waitingForReview(db: Db): Promise<PriceRecord[]> {
  return (await db.query(`SELECT * FROM price_records WHERE status = 'review' ORDER BY checked_at DESC`)).map(toRecord);
}

export async function priceHistory(db: Db, providerId: ProviderId | null, limit = 100): Promise<PriceRecord[]> {
  const rows = await db.query(
    `SELECT * FROM price_records WHERE ($1::text IS NULL OR provider_id = $1) ORDER BY checked_at DESC, id DESC LIMIT $2`,
    [providerId, limit],
  );
  return rows.map(toRecord);
}

/** Only a price that is still waiting can be decided, so a double click does nothing. */
export async function decideReview(db: Db, id: number, decision: "published" | "rejected"): Promise<boolean> {
  const rows = await db.query(`UPDATE price_records SET status = $2 WHERE id = $1 AND status = 'review' RETURNING id`, [id, decision]);
  return rows.length > 0;
}

/** Takes a published mistake off the site. The record stays in the history, and the previous price shows again. */
export async function withdrawPrice(db: Db, id: number): Promise<boolean> {
  const rows = await db.query(
    `UPDATE price_records SET status = 'rejected', reason = 'Taken off the site by the maintainer'
     WHERE id = $1 AND status = 'published' RETURNING id`,
    [id],
  );
  return rows.length > 0;
}

export async function recordAttempt(db: Db, attempt: RefreshAttempt): Promise<void> {
  await db.query(
    `INSERT INTO refresh_attempts (provider_id, trigger, started_at, duration_ms, ok, tries, message) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [attempt.providerId, attempt.trigger, attempt.startedAt, attempt.durationMs, attempt.ok, attempt.tries, attempt.message],
  );
}

export async function recentAttempts(db: Db, limit = 40): Promise<RefreshAttempt[]> {
  const rows = await db.query(`SELECT * FROM refresh_attempts ORDER BY started_at DESC, id DESC LIMIT $1`, [limit]);
  return rows.map((row) => ({
    providerId: row.provider_id as ProviderId,
    trigger: row.trigger as RefreshAttempt["trigger"],
    startedAt: iso(row.started_at),
    durationMs: Number(row.duration_ms),
    ok: row.ok === true,
    tries: Number(row.tries),
    message: String(row.message),
  }));
}

export interface IntegrationHealth {
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  /** Failures since the last success. */
  failuresInARow: number;
}

export async function integrationHealth(db: Db, providerId: ProviderId): Promise<IntegrationHealth> {
  const [row] = await db.query(
    `SELECT max(started_at) AS last_attempt, max(started_at) FILTER (WHERE ok) AS last_success,
       (count(*) FILTER (WHERE NOT ok AND started_at > coalesce(
         (SELECT max(started_at) FROM refresh_attempts WHERE provider_id = $1 AND ok), '-infinity')))::int AS failures
     FROM refresh_attempts WHERE provider_id = $1`,
    [providerId],
  );
  return {
    lastAttemptAt: row.last_attempt ? iso(row.last_attempt) : null,
    lastSuccessAt: row.last_success ? iso(row.last_success) : null,
    failuresInARow: Number(row.failures),
  };
}

export async function disabledIntegrations(db: Db): Promise<Set<ProviderId>> {
  return new Set((await db.query(`SELECT provider_id FROM disabled_integrations`)).map((row) => row.provider_id as ProviderId));
}

export async function setIntegrationDisabled(db: Db, providerId: ProviderId, disabled: boolean): Promise<void> {
  await db.query(
    disabled
      ? `INSERT INTO disabled_integrations (provider_id) VALUES ($1) ON CONFLICT DO NOTHING`
      : `DELETE FROM disabled_integrations WHERE provider_id = $1`,
    [providerId],
  );
}

/** True if we got the lock. It runs out by itself, so a crashed refresh can't block later ones forever. */
export async function takeLock(db: Db, name: string, seconds: number): Promise<boolean> {
  const rows = await db.query(
    `INSERT INTO locks (name, expires_at) VALUES ($1, now() + make_interval(secs => $2))
     ON CONFLICT (name) DO UPDATE SET expires_at = EXCLUDED.expires_at WHERE locks.expires_at < now() RETURNING name`,
    [name, seconds],
  );
  return rows.length > 0;
}

export async function releaseLock(db: Db, name: string): Promise<void> {
  await db.query(`DELETE FROM locks WHERE name = $1`, [name]);
}

/** Error logs older than 90 days go. Prices are kept: they are the site's history. */
export async function clearOldLogs(db: Db): Promise<void> {
  await db.query(`DELETE FROM refresh_attempts WHERE started_at < now() - interval '90 days'`);
  await db.query(`DELETE FROM admin_logins WHERE at < now() - interval '90 days'`);
}

export async function recordLogin(db: Db, ok: boolean): Promise<void> {
  await db.query(`INSERT INTO admin_logins (ok) VALUES ($1)`, [ok]);
}

export async function recentFailedLogins(db: Db, minutes: number): Promise<number> {
  const [row] = await db.query(
    `SELECT count(*)::int AS failures FROM admin_logins WHERE NOT ok AND at > now() - make_interval(mins => $1)`,
    [minutes],
  );
  return Number(row.failures);
}
