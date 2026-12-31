import type { CSSProperties } from "react";
import type { ProviderId } from "@/lib/types";

/**
 * A small initials badge so each provider is easy to spot at a glance.
 *
 * Logos are trademarks, so a real one appears only after the company says yes in
 * writing. Everyone else gets initials in our own colors. Both are the same size,
 * so a logo never makes a provider stand out more in the ranking.
 */
const LOGOS: Partial<Record<ProviderId, string>> = {
  // MoneyGram's media team agreed on December 31, 2026. Their unchanged icon, on a light background.
  moneygram: "/providers/moneygram.svg",
};

const BADGES: Record<ProviderId, { initials: string; color: string }> = {
  wise: { initials: "W", color: "#a3e635" },
  remitly: { initials: "R", color: "#38bdf8" },
  "western-union": { initials: "WU", color: "#facc15" },
  xoom: { initials: "X", color: "#818cf8" },
  ria: { initials: "Ri", color: "#fb923c" },
  moneygram: { initials: "MG", color: "#2dd4bf" },
  crobo: { initials: "C", color: "#c084fc" },
  lemfi: { initials: "L", color: "#fde047" },
  unplex: { initials: "U", color: "#e879f9" },
  xpat: { initials: "Xp", color: "#94a3b8" },
  "icici-money2india": { initials: "IC", color: "#fb7185" },
};

export function ProviderBadge({ providerId }: { providerId: ProviderId }) {
  const badge = BADGES[providerId];
  const logo = LOGOS[providerId];
  if (logo) {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-black/10">
        {/* The name is always written next to it, so the picture needs no text of its own. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" width={22} height={22} className="h-5.5 w-5.5" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="provider-badge inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
      style={{ "--badge": badge.color } as CSSProperties}
    >
      {badge.initials}
    </span>
  );
}
