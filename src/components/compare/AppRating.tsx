import { ratingText } from "@/lib/companyInfo";
import type { ProviderId } from "@/lib/types";

/** "★ 4.9 · 2.9M ratings". The count matters: 4.8 from 50 people says less than 4.3 from 50,000. */
export function AppRating({ providerId, prefix }: { providerId: ProviderId; prefix?: string }) {
  const { stars, count } = ratingText(providerId);
  return (
    <span className="mt-0.5 block whitespace-nowrap text-xs font-normal tabular-nums text-ink-600">
      {prefix && `${prefix} · `}
      <span aria-hidden="true" className="text-amber-900">★ </span>
      <span className="sr-only">App Store rating: </span>
      {stars}
      <span className="sr-only"> out of 5</span> · {count} ratings
    </span>
  );
}
