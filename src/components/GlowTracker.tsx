"use client";
import { useEffect } from "react";

/**
 * Tells the card under the mouse where the pointer is, so its highlight can
 * follow (see .glow in globals.css). One listener serves every card on the site.
 */
export function GlowTracker() {
  useEffect(() => {
    let frame = 0;
    function handleMove(event: PointerEvent) {
      if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
      const card = event.target.closest<HTMLElement>(".glow");
      if (!card) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--glow-x", `${event.clientX - box.left}px`);
        card.style.setProperty("--glow-y", `${event.clientY - box.top}px`);
      });
    }
    document.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      document.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
