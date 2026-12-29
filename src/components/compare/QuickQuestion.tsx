"use client";
/**
 * One-tap question under the results: "Was this helpful?"
 *
 * The answer goes to the same private Google Sheet as the feedback form, as
 * "yes" or "no" and nothing else: not the amount, not who answered.
 * We only say thanks once the answer was really saved.
 */
import { useState } from "react";
import Link from "next/link";
import { detectTrafficType, track } from "@/lib/analytics";
import type { QuickAnswer } from "@/lib/feedback";

const CHOICES: { value: QuickAnswer; label: string }[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "Not really" },
];

export function QuickQuestion() {
  const [status, setStatus] = useState<"idle" | "sending" | "failed" | "saved">("idle");
  const [answer, setAnswer] = useState<QuickAnswer | null>(null);

  async function send(value: QuickAnswer) {
    setAnswer(value);
    setStatus("sending");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Label the maintainer's own taps, so they are never counted as a visitor's opinion.
        body: JSON.stringify({ answer: value, testing: detectTrafficType() === "internal-testing" }),
      });
      if (!response.ok) throw new Error("not saved");
      track({ name: "feedback_submitted", category: "quick-answer" });
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <section
      aria-label="Quick question"
      className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-navy-100 px-4 py-2 text-sm text-navy-700"
    >
      {status !== "saved" && (
        <>
          <p className="font-medium text-navy-900">Was this helpful?</p>
          <div className="flex gap-2">
            {CHOICES.map((choice) => (
              <button
                key={choice.value}
                type="button"
                disabled={status === "sending"}
                onClick={() => send(choice.value)}
                className="btn-quiet min-h-10 rounded-lg px-4 text-navy-900 hover:bg-navy-50 active:bg-navy-100 disabled:opacity-60"
              >
                {status === "sending" && answer === choice.value ? "Saving..." : choice.label}
              </button>
            ))}
          </div>
        </>
      )}
      {/* Always present, so screen readers announce the message when it appears. */}
      <div role="status" className={status === "saved" || status === "failed" ? "w-full" : "sr-only"}>
        {status === "failed" && <p className="fade-in text-red-700">That did not save. Please try again.</p>}
        {status === "saved" && (
          <p className="fade-in">
            Thanks, your answer was saved.{" "}
            <Link href="/feedback" className="font-medium text-emerald-700 underline transition-colors hover:text-emerald-800">
              {answer === "yes" ? "Anything we should add?" : "Tell us what was missing"}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
