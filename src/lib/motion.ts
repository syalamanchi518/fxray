/** Shared motion settings for the few animations CSS cannot do alone. The rest is in globals.css. */
import { type RefObject, useLayoutEffect } from "react";

/** Same curve as --ease-ui in globals.css: quick start, soft landing. */
export const MOTION_EASE = "cubic-bezier(0.2, 0, 0, 1)";

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Fades an element in whenever `trigger` changes. It animates the existing
 * element instead of rebuilding it, so keyboard focus, open details and screen
 * reader announcements inside it are left alone.
 */
export function useFadeOnChange(ref: RefObject<HTMLElement | null>, trigger: unknown): void {
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const animation = ref.current?.animate({ opacity: [0.35, 1] }, { duration: 240, easing: "ease-out" });
    return () => animation?.cancel();
  }, [ref, trigger]);
}
