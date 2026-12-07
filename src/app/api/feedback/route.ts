/**
 * BACKEND: POST /api/feedback
 *
 * Validates feedback and records it. In this first version "records" means
 * writing one line to the server log (visible to the maintainer in the
 * terminal running `npm run dev`, or in Vercel's Logs tab). Vercel keeps logs
 * only for a limited time, so the next milestone replaces this with a small
 * database. The feedback page tells visitors exactly this.
 */
import { NextResponse } from "next/server";
import { validateFeedback, type FeedbackInput } from "@/lib/feedback";

export async function POST(request: Request) {
  let body: FeedbackInput;
  try {
    body = (await request.json()) as FeedbackInput;
  } catch {
    return NextResponse.json({ ok: false, errors: { form: "Invalid request." } }, { status: 400 });
  }

  const result = validateFeedback(body);
  if (!result.ok) {
    return NextResponse.json({ ok: false, errors: result.errors }, { status: 400 });
  }

  // No IP address, browser fingerprint or location is recorded here.
  console.info(
    "[feedback]",
    JSON.stringify({
      receivedAt: new Date().toISOString(),
      category: result.value.category,
      message: result.value.message,
      replyEmailProvided: result.value.email !== null,
      email: result.value.email,
    }),
  );

  return NextResponse.json({ ok: true });
}
