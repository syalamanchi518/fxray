/**
 * Saves feedback by sending it to a private Google Sheet.
 *
 * How it works: the maintainer adds a small Google Apps Script to their own
 * Google Sheet and publishes it as a "web app" (steps in docs/FEEDBACK_SETUP.md).
 * That gives a private web address. Our server POSTs each message there, with
 * a shared secret so nobody else can write to the sheet. Both values live in
 * environment variables, never in the code:
 *   FEEDBACK_WEBHOOK_URL     the web app address
 *   FEEDBACK_WEBHOOK_SECRET  any long random text, also pasted into the script
 */
import type { CleanFeedback, FeedbackCategory } from "./feedback";

export interface FeedbackRecord {
  receivedAt: string;
  category: string;
  message: string;
  email: string;
}

/**
 * A spreadsheet treats text starting with = + - or @ as a formula. Someone
 * could type "=IMPORTXML(...)" into the form, so we put an apostrophe in front,
 * which tells Sheets "this is plain text".
 */
export function sheetSafe(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

export function toFeedbackRecord(
  feedback: Omit<CleanFeedback, "category"> & { category: FeedbackCategory | "quick-answer" | "system-alert" },
  now: Date = new Date(),
): FeedbackRecord {
  return {
    receivedAt: now.toISOString(),
    category: sheetSafe(feedback.category),
    message: sheetSafe(feedback.message),
    email: sheetSafe(feedback.email ?? ""),
  };
}

export type DeliveryResult = "saved" | "not-configured" | "failed";

export async function deliverFeedback(
  record: FeedbackRecord,
  config: { url?: string; secret?: string },
  fetchImpl: typeof fetch = fetch,
): Promise<DeliveryResult> {
  if (!config.url || !config.secret) return "not-configured";
  try {
    const response = await fetchImpl(config.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...record, secret: config.secret }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return "failed";
    // Apps Script always answers "200 OK", so the script reports success in the body.
    const reply = (await response.json().catch(() => null)) as { ok?: unknown } | null;
    return reply?.ok === true ? "saved" : "failed";
  } catch {
    return "failed";
  }
}
