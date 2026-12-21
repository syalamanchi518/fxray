"use client";
import type { FormEvent } from "react";
import { MAX_SEND_USD, MIN_SEND_USD } from "@/lib/calc";

/**
 * A "controlled" input: the parent owns the value (in its state) and passes it
 * down as a prop; when the user types, we call `onChange` so the parent can
 * update its state. Data flows down through props, events flow up through
 * callback functions. That one-way flow is the core idea of React.
 */
interface AmountFormProps {
  value: string;
  error: string | null;
  loading: boolean;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export function AmountForm({ value, error, loading, onChange, onSubmit }: AmountFormProps) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault(); // Stop the browser's default full-page form submission.
    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-xl border border-navy-100 bg-white p-4 shadow-sm sm:p-5">
      <label htmlFor="amount" className="block text-sm font-medium text-navy-800">
        You send (USD, fee included)
      </label>
      <div className="mt-2 flex gap-2 sm:gap-3">
        <div className="relative flex-1">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-navy-500">$</span>
          <input
            id="amount"
            name="amount"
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
        Between ${MIN_SEND_USD} and ${MAX_SEND_USD.toLocaleString("en-US")}. Recipient receives Indian rupees (INR) by
        bank deposit.
      </p>
      {error && (
        <p id="amount-error" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}
