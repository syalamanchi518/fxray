"use client";
import { useLayoutEffect, useRef, useState } from "react";

interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Layout of the row of buttons (grid or flex). */
  className: string;
  /** Padding of each button. */
  buttonClassName: string;
  /** Use one of these two to name the group for screen readers. */
  label?: string;
  labelledBy?: string;
}

/**
 * A row of toggle buttons with one white marker that slides to the chosen one.
 * The marker is decoration: aria-pressed is what tells screen readers the choice.
 *
 * We measure the chosen button instead of assuming equal sizes, because labels
 * differ in length and the buttons can wrap onto a second line on phones.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
  buttonClassName,
  label,
  labelledBy,
}: SegmentedControlProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const group = groupRef.current;
    if (!group) return;
    const measure = () => {
      const active = group.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!active) return;
      const next = {
        x: active.offsetLeft,
        y: active.offsetTop,
        width: active.offsetWidth,
        height: active.offsetHeight,
      };
      setBox((old) =>
        old && old.x === next.x && old.y === next.y && old.width === next.width && old.height === next.height ? old : next,
      );
    };
    measure();
    // Measure again if the window is resized, the phone is turned, or text gets bigger.
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    return () => observer.disconnect();
  }, [value, options]);

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label={label}
      aria-labelledby={labelledBy}
      className={`relative rounded-lg border border-navy-100 bg-navy-50 p-1 ${className}`}
    >
      {box && (
        <span
          aria-hidden="true"
          className="segment-marker"
          style={{ width: box.width, height: box.height, transform: `translate(${box.x}px, ${box.y}px)` }}
        />
      )}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`segment rounded-md text-sm ${buttonClassName} ${
              active ? "font-medium text-navy-900" : "text-navy-600 hover:text-navy-900 active:text-navy-950"
            } ${active && !box ? "bg-white shadow-sm" : ""}`}
          >
            <span>{option.label}</span>
            {/* An invisible bold copy keeps the width the same whether or not the button is chosen. */}
            <span aria-hidden="true" className="invisible font-medium">
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
