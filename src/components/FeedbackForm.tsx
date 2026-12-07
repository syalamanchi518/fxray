"use client";
/**
 * Feedback form. Sends a POST request with a JSON body to /api/feedback.
 * GET asks the server for data; POST sends data to the server.
 */
import { useState, type FormEvent } from "react";
import { FEEDBACK_MAX_LENGTH, validateFeedback } from "@/lib/feedback";
import { track } from "@/lib/analytics";

type Errors = Partial<Record<"category" | "message" | "email" | "form", string>>;

const TOPICS = [
  { value: "accuracy", label: "A number looks wrong" },
  { value: "missing-provider", label: "Add a provider or corridor" },
  { value: "usability", label: "Something is confusing or broken" },
  { value: "other", label: "Something else" },
];

const fieldClass =
  "mt-1 w-full rounded-lg border bg-white px-3 py-2 text-navy-900 outline-none transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20";

export function FeedbackForm() {
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input = { category, message, email, website };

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
      <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
        <p className="font-semibold">Thank you. Your feedback was sent.</p>
        <p className="mt-1 text-sm">
          {email ? "We may reply to the email address you gave." : "You did not leave an email, so we will not reply."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-xl border border-navy-100 p-6">
      <div>
        <label htmlFor="category" className="block text-sm font-medium text-navy-800">
          Topic
        </label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-invalid={errors.category ? true : undefined}
          aria-describedby={errors.category ? "category-error" : undefined}
          className={`${fieldClass} ${errors.category ? "border-red-400" : "border-navy-200"}`}
        >
          <option value="">Choose a topic</option>
          {TOPICS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
        {errors.category && <p id="category-error" className="mt-1 text-sm text-red-700">{errors.category}</p>}
      </div>

      <div>
        <label htmlFor="message" className="block text-sm font-medium text-navy-800">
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
          className={`${fieldClass} ${errors.message ? "border-red-400" : "border-navy-200"}`}
        />
        {errors.message && <p id="message-error" className="mt-1 text-sm text-red-700">{errors.message}</p>}
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-navy-800">
          Email <span className="font-normal text-navy-500">(optional, only if you want a reply)</span>
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={`${fieldClass} ${errors.email ? "border-red-400" : "border-navy-200"}`}
        />
        {errors.email && <p id="email-error" className="mt-1 text-sm text-red-700">{errors.email}</p>}
      </div>

      {/* Honeypot: hidden from people and screen readers; bots that fill every field get rejected. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>

      {errors.form && (
        <p role="alert" className="text-sm text-red-700">
          {errors.form}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="rounded-lg bg-navy-900 px-6 py-3 font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-70"
      >
        {status === "sending" ? "Sending..." : "Send feedback"}
      </button>
    </form>
  );
}
