"use client";
import type { FormEvent } from "react";
import { MAX_SEND_USD, MIN_SEND_USD } from "@/lib/calc";
import type { InrLimits } from "@/lib/reverse";
import type { CompareMode } from "@/lib/types";
import { BusyLabel } from "@/components/BusyLabel";
import { SegmentedControl } from "@/components/SegmentedControl";

/**
 * A "controlled" input: the parent owns the value (in its state) and passes it
 * down as a prop; when the user types, we call `onChange` so the parent can
 * update its state. Data flows down through props, events flow up through
 * callback functions. That one-way flow is the core idea of React.
 */
interface AmountFormProps {
  mode: CompareMode;
  value: string;
  error: string | null;
  loading: boolean;
  inrLimits: InrLimits;
  onModeChange: (mode: CompareMode) => void;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

const MODES: { value: CompareMode; label: string }[] = [
  { value: "send", label: "I want to send $" },
  { value: "receive", label: "They need to receive ₹" },
];

export function AmountForm({ mode, value, error, loading, inrLimits, onModeChange, onChange, onSubmit }: AmountFormProps) {
  const receiving = mode === "receive";

  function handleSubmit(event: FormEvent) {
    event.preventDefault(); // Stop the browser's default full-page form submission.
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="beam-panel glow p-4 sm:p-7">
      {/* The chosen button says what the number means, so it also replaces a separate label above the box. */}
      <SegmentedControl
        label="What do you know?"
        options={MODES}
        value={mode}
        onChange={onModeChange}
        className="grid grid-cols-[2fr_3fr] gap-1 sm:inline-grid"
        buttonClassName="whitespace-nowrap px-1 py-1 sm:px-4"
      />
      <label htmlFor="amount" className="sr-only">
        {receiving ? "Rupees they need to receive" : "US dollars you send, fee included"}
      </label>
      <div className="mt-3 flex gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 z-10 sm:left-4 flex items-center text-2xl font-bold text-accent sm:text-3xl">
            {receiving ? "₹" : "$"}
          </span>
          <input
            id="amount"
            name={receiving ? "receive" : "amount"}
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "amount-error amount-hint" : "amount-hint"}
            className="field w-full rounded-xl py-2.5 pl-9 pr-3 text-2xl font-extrabold tabular-nums tracking-tight sm:rounded-2xl sm:py-3.5 sm:pl-12 sm:text-4xl"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          data-magnet
          data-pulse
          className="btn-primary px-4 py-2.5 sm:rounded-2xl sm:px-10 sm:text-lg"
        >
          <BusyLabel busy={loading} idleText="Compare" busyText="Comparing..." />
        </button>
      </div>
      <p id="amount-hint" className="mt-2 text-xs text-ink-600">
        {receiving ? (
          <>
            Between ₹{inrLimits.min} and ₹{inrLimits.max.toLocaleString("en-IN")}, by bank deposit. We find the fewest
            dollars that cover it, fee included.
          </>
        ) : (
          <>
            Fee included. Between ${MIN_SEND_USD} and ${MAX_SEND_USD.toLocaleString("en-US")}. Recipient receives Indian
            rupees (INR) by bank deposit.
          </>
        )}
      </p>
      {error && (
        <p id="amount-error" role="alert" className="fade-in mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
