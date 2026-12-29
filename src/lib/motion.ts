/** Shared motion settings for the few animations CSS cannot do alone. The rest is in globals.css. */
import { type RefObject, useLayoutEffect, useRef } from "react";

/** Same curve as --ease-ui in globals.css: quick start, soft landing. */
export const MOTION_EASE = "cubic-bezier(0.2, 0, 0, 1)";

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The X-ray scan over new results: a beam crosses them, and the panels, rows
 * and figures it passes light up in order. All of it is over in about 0.9 s.
 *
 * It is only decoration. The numbers are already on the page and readable when
 * it starts, and it animates existing elements, so keyboard focus, open details
 * and screen reader announcements are left alone.
 */
export function useScanReveal(ref: RefObject<HTMLElement | null>, trigger: unknown): void {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !trigger || prefersReducedMotion()) return;
    const animations: Animation[] = [];
    const shown = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)].filter((e) => e.offsetParent);

    [...shown("[data-scan-in]"), ...shown("[data-row]:not([data-row$='-breakdown'])")].forEach((element, index) => {
      animations.push(
        element.animate(
          { opacity: [0.25, 1], transform: ["translateY(18px)", "none"] },
          { duration: 380, delay: Math.min(index * 45, 480), easing: MOTION_EASE, fill: "backwards" },
        ),
      );
    });
    shown("[data-lit]").forEach((element, index) => {
      animations.push(
        element.animate(
          { textShadow: ["0 0 0 transparent", "0 0 16px #a855f7", "0 0 0 transparent"] },
          { duration: 420, delay: 120 + Math.min(index * 18, 380), easing: "ease-out" },
        ),
      );
    });

    const scan = document.createElement("div");
    scan.className = "results-scan";
    scan.setAttribute("aria-hidden", "true");
    // Travel as far as the visitor can see, not down a page several screens tall.
    scan.style.setProperty("--scan-height", `${Math.min(root.offsetHeight, window.innerHeight * 1.2)}px`);
    scan.append(document.createElement("span"));
    root.append(scan);
    const timer = setTimeout(() => scan.remove(), 1000);

    return () => {
      clearTimeout(timer);
      scan.remove();
      animations.forEach((animation) => animation.cancel());
    };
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
