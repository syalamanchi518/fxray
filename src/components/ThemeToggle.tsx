"use client";
import { THEME_KEY } from "@/lib/openingScript";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Switches between the dark and light look. A beam wipes the new theme down
 * the page in browsers that support it; elsewhere it changes at once.
 */
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    const apply = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // Private browsing can refuse storage. The switch still works for this page.
      }
    };
    if (!document.startViewTransition || prefersReducedMotion()) return apply();
    root.dataset.theming = "";
    document.startViewTransition(apply).finished.finally(() => delete root.dataset.theming);
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Switch between dark and light colors"
      className="theme-toggle grid h-9 w-9 cursor-pointer place-items-center rounded-lg text-ink-700 transition-colors hover:bg-ink-100 hover:text-ink-950"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path className="icon-sun" d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400" />
        <path className="icon-moon" d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />
      </svg>
    </button>
  );
}
