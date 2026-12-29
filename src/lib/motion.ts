/** Shared motion settings for the few animations CSS cannot do alone. The rest is in globals.css. */
import { type RefObject, useLayoutEffect, useRef } from "react";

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

/**
 * When rows change order, slides each one from its old place to its new one,
 * so visitors can follow a provider instead of seeing the table jump.
 * Rows are matched by their data-row name. Numbers are never animated.
 */
export function useSlidingRows(ref: RefObject<HTMLElement | null>, trigger: unknown): void {
  const previous = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const places = new Map<string, number>();
    const reduceMotion = prefersReducedMotion();
    ref.current?.querySelectorAll<HTMLElement>("[data-row]").forEach((row) => {
      // The table (laptops) and the cards (phones) hold the same providers, so keep them apart.
      const name = `${row.tagName}-${row.dataset.row}`;
      const place = row.offsetTop - (row.parentElement?.offsetTop ?? 0);
      places.set(name, place);
      const moved = (previous.current.get(name) ?? place) - place;
      if (moved !== 0 && !reduceMotion) {
        row.animate(
          { transform: [`translateY(${moved}px)`, "none"] },
          { duration: 420, easing: MOTION_EASE },
        );
      }
    });
    previous.current = places;
  }, [ref, trigger]);
}
