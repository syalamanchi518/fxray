/**
 * BACKEND: POST /api/feedback
 *
 * Validates feedback and saves it to the maintainer's private Google Sheet
 * (see src/lib/feedbackDelivery.ts and docs/FEEDBACK_SETUP.md).
 *
 * It also takes the one-tap "Was this helpful?" answer from the compare page,
 * which arrives as { answer: "yes" | "no" } instead of a written message.
 *
 * If saving fails, the visitor is told so and can try again. We never answer
 * "thanks, received" for a message that was not actually saved.
 * On your own computer, with the sheet not set up, messages are printed in the
 * terminal running `npm run dev` instead.
 */
import { NextResponse } from "next/server";
import { quickAnswerText, validateFeedback, type FeedbackInput } from "@/lib/feedback";
import { deliverFeedback, toFeedbackRecord } from "@/lib/feedbackDelivery";

export async function POST(request: Request) {
  let body: FeedbackInput & { answer?: unknown; testing?: unknown };
  try {
    body = (await request.json()) as typeof body;
    if (typeof body !== "object" || body === null) throw new Error("not an object");
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  let feedback: Parameters<typeof toFeedbackRecord>[0];
  if ("answer" in body) {
    const message = quickAnswerText(body);
    if (!message) {
      return NextResponse.json({ ok: false, errors: { form: "Invalid answer." } }, { status: 400 });
    }
    feedback = { category: "quick-answer", message, email: null };
  } else {
    const result = validateFeedback(body);
    if (!result.ok) {
      return NextResponse.json({ ok: false, errors: result.errors }, { status: 400 });
    }
    feedback = result.value;
  }

  // No IP address, browser fingerprint or location is recorded.
  const record = toFeedbackRecord(feedback);
  const delivery = await deliverFeedback(record, {
    url: process.env.FEEDBACK_WEBHOOK_URL,
    secret: process.env.FEEDBACK_WEBHOOK_SECRET,
  });

  if (delivery === "saved") return NextResponse.json({ ok: true });

  if (delivery === "not-configured" && process.env.NODE_ENV !== "production") {
    console.info("[feedback] (sheet not set up, printed here instead)", JSON.stringify(record));
    return NextResponse.json({ ok: true });
  }

  // 503 = "Service Unavailable". Log the reason for the maintainer, not the message itself.
  console.error(`[feedback] could not save: ${delivery}`);
  return NextResponse.json(
    { ok: false, errors: { form: "Sorry, we could not save your feedback right now. Please try again later." } },
    { status: 503 },
  );
}
