"use client";
import type { CompareMode, SortKey } from "@/lib/types";

const OPTIONS: { value: SortKey; label: string }[] = [
  { value: "inr", label: "Most INR received" },
  { value: "fee", label: "Lowest upfront fee" },
  { value: "speed", label: "Fastest delivery" },
];

interface SortControlsProps {
  mode: CompareMode;
  value: SortKey;
  onChange: (value: SortKey) => void;
}

/** A group of toggle buttons. aria-pressed tells screen readers which one is active. */
export function SortControls({ mode, value, onChange }: SortControlsProps) {
  return (
    <div role="group" aria-labelledby="sort-label">
      <p id="sort-label" className="mb-2 text-sm font-medium text-navy-800">
        Sort by
      </p>
      <div className="inline-flex flex-wrap gap-1 rounded-lg border border-navy-100 bg-navy-50 p-1">
        {OPTIONS.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(option.value)}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                active ? "bg-white font-medium text-navy-900 shadow-sm" : "text-navy-600 hover:text-navy-900"
              }`}
            >
              {mode === "receive" && option.value === "inr" ? "Lowest total cost" : option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
