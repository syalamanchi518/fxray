"use client";
import { useEffect, useRef } from "react";
import { Icon } from "./Icons";

const FEATURES = [
  {
    icon: "arrives",
    accent: "accent-emerald",
    title: "What actually arrives",
    body: "The rupees your family gets, after fees and exchange rates.",
  },
  {
    icon: "ranking",
    accent: "accent-blue",
    title: "Regular prices first",
    body: "Ranked by regular prices, not first-time deals.",
  },
  {
    icon: "shield",
    accent: "accent-teal",
    title: "No ads, no commissions",
    body: "We earn nothing when you click a provider's link.",
  },
] as const;

/** When the first card may appear after the page opens, so it follows the headline. */
const ENTRANCE_START_MS = 600;

/** Three cards that rise into place, one after another, when they scroll into view. */
export function FeatureCards() {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const openedAt = performance.now();
    const observer = new IntersectionObserver(
      (entries) => {
        // On a laptop all three show up together; on a phone they arrive one at a time while scrolling.
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, order) => {
            const card = entry.target as HTMLElement;
            const wait = Math.max(0, ENTRANCE_START_MS - (performance.now() - openedAt));
            card.style.setProperty("--delay", `${Math.round(wait + order * 100)}ms`);
            card.dataset.shown = "";
            observer.unobserve(card);
          });
      },
      { threshold: 0.15 },
    );
    for (const card of list.children) observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <ul ref={listRef} className="grid gap-4 md:grid-cols-3 md:gap-6">
      {FEATURES.map((feature) => (
        <li key={feature.title} className="reveal">
          <div className={`feature-card glow ${feature.accent}`}>
            <span className="icon-tile h-12 w-12 rounded-xl">
              <Icon name={feature.icon} className="h-6 w-6" />
            </span>
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-navy-900">{feature.title}</h2>
              <p className="mt-1 leading-7 text-navy-600">{feature.body}</p>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
