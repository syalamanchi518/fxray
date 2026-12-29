import type { CSSProperties, ReactNode } from "react";
import { Reveal } from "@/components/Reveal";

const step = (n: number) => ({ "--step": n }) as CSSProperties;

/** Line drawings that draw themselves when scrolled to. pathLength="1" makes that possible for any shape. */
const DRAWINGS: Record<"arrives" | "ranking" | "independent", ReactNode> = {
  // Dollars go in, some falls out on the way, rupees come out.
  arrives: (
    <>
      <circle cx="34" cy="60" r="22" pathLength="1" stroke="var(--color-accent)" />
      <path d="M58 60H92" pathLength="1" style={step(1)} stroke="var(--color-accent)" />
      <path d="M96 24V96M124 24V96" pathLength="1" style={step(2)} stroke="var(--color-ink-400)" />
      <path d="M103 60C110 60 110 78 110 104M117 104l-7 8-7-8" pathLength="1" style={step(3)} stroke="var(--cost-markup)" />
      <path d="M128 60H160" pathLength="1" style={step(4)} stroke="var(--color-emerald-600)" />
      <circle cx="186" cy="60" r="22" pathLength="1" style={step(5)} stroke="var(--color-emerald-600)" />
      <text x="34" y="68" textAnchor="middle" fill="var(--color-accent)">$</text>
      <text x="186" y="68" textAnchor="middle" fill="var(--color-emerald-600)">₹</text>
    </>
  ),
  // Solid bars are ranked. The dashed extra on top, a one-time offer, is set aside.
  ranking: (
    <>
      <path d="M20 104H200" pathLength="1" stroke="var(--color-ink-400)" />
      <rect x="34" y="40" width="36" height="64" rx="4" pathLength="1" style={step(1)} stroke="var(--color-emerald-600)" />
      <rect x="92" y="54" width="36" height="50" rx="4" pathLength="1" style={step(2)} stroke="var(--color-accent)" />
      <rect x="150" y="68" width="36" height="36" rx="4" pathLength="1" style={step(3)} stroke="var(--color-accent)" />
      <path d="M150 58V24h36v34" pathLength="1" style={step(4)} stroke="var(--color-ink-400)" />
      <path d="M158 32l20 20M178 32l-20 20" pathLength="1" style={step(5)} stroke="var(--color-ink-400)" />
    </>
  ),
  // Two separate circles: the site and the providers, with no money between them.
  independent: (
    <>
      <circle cx="58" cy="60" r="34" pathLength="1" stroke="var(--color-accent)" />
      <circle cx="162" cy="60" r="34" pathLength="1" style={step(1)} stroke="var(--color-ink-400)" />
      <path d="M110 14V106" pathLength="1" style={step(2)} stroke="var(--color-emerald-600)" />
      <path d="M46 60l9 9 17-19" pathLength="1" style={step(3)} stroke="var(--color-accent)" />
      <path d="M150 50h24M150 60h24M150 70h14" pathLength="1" style={step(4)} stroke="var(--color-ink-400)" />
    </>
  ),
};

const RULES = [
  { drawing: "arrives", title: "What actually arrives", text: "The rupees your family gets, after fees and exchange rates." },
  { drawing: "ranking", title: "Regular prices first", text: "Ranked by regular prices, not first-time deals." },
  { drawing: "independent", title: "No ads, no commissions", text: "We earn nothing when you click a provider's link." },
] as const;

/** The three rules, as a list beside a heading that stays in view on wide screens. */
export function Principles() {
  return (
    <div className="grid gap-8 md:grid-cols-[1fr_1.5fr] md:gap-16">
      <div className="md:sticky md:top-32 md:self-start">
        <Reveal>
          <h2 id="rules-heading" className="display text-4xl sm:text-6xl">
            Three rules. <span className="text-gradient">No exceptions.</span>
          </h2>
        </Reveal>
      </div>
      <ul>
        {RULES.map((rule) => (
          <li key={rule.title} className="border-t border-ink-200 py-8 last:border-b md:py-12">
            <Reveal className="grid items-center gap-5 sm:grid-cols-[12rem_1fr] sm:gap-10">
              <svg aria-hidden="true" viewBox="0 0 220 120" className="draw w-44 sm:w-full" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fontSize="24" fontWeight="800">
                {DRAWINGS[rule.drawing]}
              </svg>
              <div>
                <h3 className="text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">{rule.title}</h3>
                <p className="mt-2 text-lg text-ink-700">{rule.text}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </div>
  );
}
