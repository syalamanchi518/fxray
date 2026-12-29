"use client";
import { track } from "@/lib/analytics";
import type { ProviderId, RateType } from "@/lib/types";

interface ProviderLinkProps {
  href: string;
  providerId: ProviderId;
  providerName: string;
  rateType: RateType;
  rank: number;
}

/**
 * Link to a provider's official homepage. Opens in a new tab.
 * rel="noopener noreferrer" stops the new tab from controlling ours and
 * stops us from passing along which page the visitor came from.
 * The first-ranked provider gets the emerald button, like the rest of its row.
 */
export function ProviderLink({ href, providerId, providerName, rateType, rank }: ProviderLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track({ name: "outbound_click", providerId, rateType, rank })}
      className={`btn-quiet group inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold ${
        rank === 1 ? "btn-featured" : ""
      }`}
    >
      Visit
      <span className="sr-only">{providerName} (official website, opens in a new tab)</span>
      <svg aria-hidden="true" viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform duration-300 ease-spring motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M6 3h7v7M13 3 4 12" />
      </svg>
    </a>
  );
}
