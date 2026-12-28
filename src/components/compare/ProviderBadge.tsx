import type { ProviderId } from "@/lib/types";

/**
 * A small initials badge so each provider is easy to spot at a glance.
 *
 * Why not the providers' real logos? Logos are trademarks. Showing them can
 * suggest a partnership or endorsement we do not have, and most brand
 * guidelines require permission first. Initials in our own colors make rows
 * easy to scan without implying any of that.
 */
const BADGES: Record<ProviderId, { initials: string; className: string }> = {
  wise: { initials: "W", className: "bg-lime-100 text-lime-900" },
  remitly: { initials: "R", className: "bg-sky-100 text-sky-900" },
  "western-union": { initials: "WU", className: "bg-amber-100 text-amber-900" },
  xoom: { initials: "X", className: "bg-indigo-100 text-indigo-900" },
  ria: { initials: "Ri", className: "bg-orange-100 text-orange-900" },
  moneygram: { initials: "MG", className: "bg-teal-100 text-teal-900" },
  crobo: { initials: "C", className: "bg-violet-100 text-violet-900" },
  lemfi: { initials: "L", className: "bg-yellow-100 text-yellow-900" },
  "icici-money2india": { initials: "IC", className: "bg-rose-100 text-rose-900" },
};

export function ProviderBadge({ providerId }: { providerId: ProviderId }) {
  const badge = BADGES[providerId];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${badge.className}`}
    >
      {badge.initials}
    </span>
  );
}
