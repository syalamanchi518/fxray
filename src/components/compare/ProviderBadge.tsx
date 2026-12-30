import type { CSSProperties } from "react";
import type { ProviderId } from "@/lib/types";

/**
 * A small initials badge so each provider is easy to spot at a glance.
 *
 * Why not the providers' real logos? Logos are trademarks. Showing them can
 * suggest a partnership or endorsement we do not have, and most brand
 * guidelines require permission first. Initials in our own colors make rows
 * easy to scan without implying any of that.
 */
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
