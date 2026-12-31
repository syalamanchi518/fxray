/** Shapes used by the price collection system (see docs/AUTOMATION.md). */
import type { PriceOrigin, ProviderId, RateType } from "../types";

/**
 * How the sender pays. The site compares ordinary bank (ACH) payments, so a price
 * for a different payment method is a different price, not a fresher one.
 */
export type PaymentMethod = "ach" | "wire" | "debit-card" | "credit-card" | "other";

/** One price as an integration or the admin form reports it, before any checks. */
export interface CollectedPrice {
  providerId: ProviderId;
  amountUsd: number;
  rateType: RateType;
  exchangeRate: number;
  feeUsd: number;
  paymentMethod: PaymentMethod;
  /** ISO time the provider gave this price. */
  checkedAt: string;
  /** Independent market rate read at the same time, or null if there was none. */
  marketRate: number | null;
  /** Who qualifies. Required for promotions. */
  conditions?: string;
}

/**
 * - published: may be shown to visitors
 * - review:    looks unusual; hidden until the maintainer approves it
 * - monitor:   real, but not comparable with the other prices; never shown to visitors
 * - rejected:  turned down by the maintainer
 * - replaced:  a waiting price that a newer one took over from
 */
export type RecordStatus = "published" | "review" | "monitor" | "rejected" | "replaced";

export interface PriceRecord extends CollectedPrice {
  id: number;
  origin: PriceOrigin;
  status: RecordStatus;
  /** Why it is waiting for review or only monitored. */
  reason: string | null;
  createdAt: string;
}

/** What started a refresh. */
export type RefreshTrigger = "schedule" | "manual";

export interface RefreshAttempt {
  providerId: ProviderId;
  trigger: RefreshTrigger;
  startedAt: string;
  durationMs: number;
  ok: boolean;
  tries: number;
  /** What was saved, or what went wrong. */
  message: string;
}
