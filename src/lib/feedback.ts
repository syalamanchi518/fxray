/**
 * Feedback validation, shared by the form (browser) and the API route (server).
 * The server always re-checks, because anyone can send a request without using our form.
 */

export const FEEDBACK_CATEGORIES = ["accuracy", "missing-provider", "usability", "other"] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_MAX_LENGTH = 2000;

export interface FeedbackInput {
  category: string;
  message: string;
  /** Optional. Only if the person wants a reply. */
  email?: string;
  /** Hidden "honeypot" field. Real people leave it empty; simple spam bots fill it in. */
  website?: string;
}

export interface CleanFeedback {
  category: FeedbackCategory;
  message: string;
  email: string | null;
}

/** The lines a "report a different rate" message starts with, so the useful details don't get forgotten. */
export function rateReportTemplate(providerName: string | null): string {
  return `Provider: ${providerName ?? ""}\nAmount I was sending: \nRate I saw: \nFee I saw: \nPaying by (bank or card): `;
}

export type FeedbackValidation =
  | { ok: true; value: CleanFeedback }
  | { ok: false; errors: Partial<Record<"category" | "message" | "email" | "form", string>> };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateFeedback(input: FeedbackInput): FeedbackValidation {
  const errors: Partial<Record<"category" | "message" | "email" | "form", string>> = {};

  if (input.website && input.website.trim() !== "") {
    errors.form = "Submission rejected.";
  }

  const category = input.category as FeedbackCategory;
  if (!FEEDBACK_CATEGORIES.includes(category)) {
    errors.category = "Choose a topic.";
  }

  const message = (input.message ?? "").trim();
  if (message.length < 10) {
    errors.message = "Please write at least 10 characters.";
  } else if (message.length > FEEDBACK_MAX_LENGTH) {
    errors.message = `Please keep it under ${FEEDBACK_MAX_LENGTH} characters.`;
  }

  const email = (input.email ?? "").trim();
  if (email !== "" && !EMAIL_PATTERN.test(email)) {
    errors.email = "That email address does not look right. You can also leave it blank.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { category, message, email: email === "" ? null : email } };
}

/** The one-tap "Was this helpful?" question on the compare page. */
export type QuickAnswer = "yes" | "no";

/**
 * Turn a one-tap answer into the row text for the Sheet, or null if it is not
 * one of the two allowed answers. Only fixed text is ever saved.
 */
export function quickAnswerText(input: { answer?: unknown; testing?: unknown }): string | null {
  if (input.answer !== "yes" && input.answer !== "no") return null;
  const text = input.answer === "yes" ? "Helpful: yes" : "Helpful: not really";
  return input.testing === true ? `${text} (maintainer testing)` : text;
}
