"use client";
import type { FormEvent } from "react";
import { MAX_SEND_USD, MIN_SEND_USD } from "@/lib/calc";
import type { InrLimits } from "@/lib/reverse";
import type { CompareMode } from "@/lib/types";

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
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border border-navy-100 bg-white p-4 shadow-sm sm:p-5">
      {/* The chosen button says what the number means, so it also replaces a separate label above the box. */}
      <div
        role="group"
        aria-label="What do you know?"
        className="grid grid-cols-[2fr_3fr] gap-1 rounded-lg border border-navy-100 bg-navy-50 p-1 sm:inline-grid"
      >
        {MODES.map((option) => {
          const active = option.value === mode;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onModeChange(option.value)}
              className={`whitespace-nowrap rounded-md px-1 py-1 text-sm transition-colors sm:px-4 ${
                active ? "bg-white font-medium text-navy-900 shadow-sm" : "text-navy-600 hover:text-navy-900"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <label htmlFor="amount" className="sr-only">
        {receiving ? "Rupees they need to receive" : "US dollars you send, fee included"}
      </label>
      <div className="mt-2 flex gap-2 sm:gap-3">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-navy-500">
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
            className={`w-full rounded-lg border bg-white py-2.5 pl-7 pr-3 text-lg tabular-nums text-navy-900 outline-none transition-colors focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 ${
              error ? "border-red-400" : "border-navy-200"
            }`}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-navy-900 px-4 py-2.5 font-medium sm:px-6 text-white transition-colors hover:bg-navy-800 disabled:cursor-wait disabled:opacity-70"
        >
          {loading ? "Comparing..." : "Compare"}
        </button>
      </div>
      <p id="amount-hint" className="mt-2 text-xs text-navy-500">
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
        <p id="amount-error" role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
