"use client";
import { useMemo } from "react";
import type { CompareMode, SortKey } from "@/lib/types";
import { SegmentedControl } from "@/components/SegmentedControl";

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

/** The sort choices. In the rupee search, "most received" becomes "lowest total cost". */
export function SortControls({ mode, value, onChange }: SortControlsProps) {
  const options = useMemo(
    () => OPTIONS.map((option) => (mode === "receive" && option.value === "inr" ? { ...option, label: "Lowest total cost" } : option)),
    [mode],
  );
  return (
    <div>
      <p id="sort-label" className="mb-2 text-sm font-medium text-navy-800">
        Sort by
      </p>
      <SegmentedControl
        labelledBy="sort-label"
        options={options}
        value={value}
        onChange={onChange}
        className="inline-flex flex-wrap gap-1"
        buttonClassName="px-3 py-1.5"
      />
    </div>
  );
}
