"use client";
/**
 * Feedback form. Sends a POST request with a JSON body to /api/feedback.
 * GET asks the server for data; POST sends data to the server.
 */
import { useState, type FormEvent } from "react";
import { FEEDBACK_MAX_LENGTH, validateFeedback } from "@/lib/feedback";
import { track } from "@/lib/analytics";
import { BusyLabel } from "./BusyLabel";

type Errors = Partial<Record<"category" | "message" | "email" | "form", string>>;

const TOPICS = [
  { value: "accuracy", label: "A number looks wrong" },
  { value: "missing-provider", label: "Add a provider or corridor" },
  { value: "usability", label: "Something is confusing or broken" },
  { value: "other", label: "Something else" },
];

const fieldClass =
  "field mt-1 w-full rounded-lg px-3 py-2";

/** `rateReport` is the starting text when someone came from "Report a different rate". */
export function FeedbackForm({ rateReport = "" }: { rateReport?: string }) {
  const [category, setCategory] = useState(rateReport ? "accuracy" : "");
  const [message, setMessage] = useState(rateReport);
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input = { category, message, email, website };

    if (rateReport && message.trim() === rateReport.trim()) {
      setErrors({ message: "Please fill in what you saw." });
      return;
    }
    const check = validateFeedback(input);
    if (!check.ok) {
      setErrors(check.errors);
      return;
    }

    setErrors({});
    setStatus("sending");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const json = await response.json();
      if (!response.ok) {
        setErrors(json.errors ?? { form: "Could not send. Please try again." });
        setStatus("idle");
        return;
      }
      track({ name: "feedback_submitted", category });
      setStatus("sent");
    } catch {
      setErrors({ form: "Could not send. Check your connection and try again." });
      setStatus("idle");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="fade-in rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <p className="font-semibold">Thank you. Your feedback was sent.</p>
        <p className="mt-1 text-sm">
          {email ? "We may reply to the email address you gave." : "You did not leave an email, so we will not reply."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="beam-panel glow space-y-5 p-5 sm:p-8">
      <div>
        <label htmlFor="category" className="block text-sm font-medium text-ink-800">
          Topic
        </label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={errors.category ? "category-error" : undefined}
          className={fieldClass}
        >
          <option value="">Choose a topic</option>
          {TOPICS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {errors.category && <p id="category-error" className="fade-in mt-1 text-sm text-red-700!">{errors.category}</p>}
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium text-ink-800">
          Message
        </label>
        <textarea
          id="message"
          rows={6}
          maxLength={FEEDBACK_MAX_LENGTH}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={errors.message ? "message-error" : undefined}
          className={fieldClass}
        />
        {errors.message && <p id="message-error" className="fade-in mt-1 text-sm text-red-700!">{errors.message}</p>}
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-ink-800">
          Email <span className="font-normal text-ink-500">(optional, only if you want a reply)</span>
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={fieldClass}
        />
        {errors.email && <p id="email-error" className="fade-in mt-1 text-sm text-red-700!">{errors.email}</p>}
      </div>

      {/* Honeypot: hidden from people and screen readers; bots that fill every field get rejected. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {errors.form && (
        <p role="alert" className="fade-in text-sm text-red-700!">
          {errors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        data-magnet
        data-pulse
        className="btn-primary px-6 py-3"
      >
        <BusyLabel busy={status === "sending"} idleText="Send feedback" busyText="Sending..." />
      </button>
    </form>
  );
}
