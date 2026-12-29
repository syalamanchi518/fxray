"use client";
import { type MouseEvent, type ReactNode, useRef } from "react";
import { MOTION_EASE, prefersReducedMotion } from "@/lib/motion";

/**
 * A normal <details> element that opens and closes smoothly.
 * It stays a real <details>, so the keyboard, screen readers and the browser's
 * "find in page" keep working. With reduced motion it opens instantly.
 */
export function Disclosure({ summary, children, className = "" }: { summary: string; children: ReactNode; className?: string }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const running = useRef<{ animation: Animation; closing: boolean } | null>(null);

  function handleClick(event: MouseEvent) {
    const details = detailsRef.current;
    const body = bodyRef.current;
    if (!details || !body || prefersReducedMotion()) return; // The browser opens or closes it by itself.
    event.preventDefault();

    // Clicking again halfway through turns around from the current height.
    const opening = !details.open || running.current?.closing === true;
    const startHeight = details.open ? body.offsetHeight : 0;
    const startOpacity = details.open ? getComputedStyle(body).opacity : "0";
    running.current?.animation.cancel();

    details.open = true;
    const animation = body.animate(
      {
        height: [`${startHeight}px`, `${opening ? body.offsetHeight : 0}px`],
        opacity: [startOpacity, opening ? "1" : "0"],
      },
      { duration: 220, easing: MOTION_EASE, fill: "forwards" },
    );
    running.current = { animation, closing: !opening };
    animation.onfinish = () => {
      if (!opening) details.open = false;
      animation.cancel(); // Back to automatic height, so the text can reflow.
      running.current = null;
    };
  }

  return (
    <details ref={detailsRef} className={className}>
      <summary
        onClick={handleClick}
        className="w-fit cursor-pointer font-medium text-navy-700 underline underline-offset-2 transition-colors duration-200 hover:text-navy-900"
      >
        {summary}
      </summary>
      <div ref={bodyRef} className="overflow-hidden">
        {children}
      </div>
    </details>
  );
}
