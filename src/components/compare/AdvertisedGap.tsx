"use client";
import { Disclosure } from "@/components/Disclosure";
import { Reveal } from "@/components/Reveal";
import { type AdvertisedGap as Gap, advertisedGaps } from "@/lib/advertised";
import { formatInr, formatShortUsd } from "@/lib/format";
import type { ComparisonResponse } from "@/lib/types";
import { ProviderBadge } from "./ProviderBadge";

/** Shown right away. The rest open on request, to keep the page short. */
const SHOWN = 3;

function GapList({ gaps }: { gaps: Gap[] }) {
  return (
    <ul className="divide-y divide-ink-100">
      {gaps.map((gap) => (
        <li key={gap.providerId} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 py-4 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex items-center gap-2.5">
            <ProviderBadge providerId={gap.providerId} />
            <div>
              <h3 className="font-semibold text-ink-900">{gap.providerName}</h3>
              <p className="text-xs text-ink-600">{gap.reason}</p>
            </div>
          </div>
          <p>
            <span className="block text-xs text-ink-600">Advertised</span>
            <span className="tabular-nums text-ink-700">{formatInr(gap.advertisedInr)}</span>
          </p>
          <p>
            <span className="block text-xs text-ink-600">Family gets</span>
            <strong className="tabular-nums text-ink-950">{formatInr(gap.familyInr)}</strong>
          </p>
          <p className="col-start-2 row-start-1 font-semibold tabular-nums text-amber-900 md:col-start-4 md:text-right">
            {formatInr(gap.gapInr)} less
          </p>
        </li>
      ))}
    </ul>
  );
}

export function AdvertisedGap({ data }: { data: ComparisonResponse }) {
  const gaps = advertisedGaps(data);
  if (gaps.length === 0) return null;
  const rest = gaps.slice(SHOWN);
  const firstDollarsOnly = data.standard
    .filter((quote) => data.partialOffers[quote.providerId])
    .map((quote) => `${quote.providerName}'s new-customer offer (${data.partialOffers[quote.providerId]}) isn't counted here.`);

  return (
    <Reveal className="card p-5 sm:p-8">
      <section aria-labelledby="advertised-heading">
        <h2 id="advertised-heading" className="text-2xl font-extrabold tracking-tight text-ink-950 sm:text-3xl">
          Advertised vs. what family gets
        </h2>
        <p className="mt-1 text-sm text-ink-700">
          The best amount each provider shows for {formatShortUsd(data.sendAmountUsd)}, next to what family gets on a
          regular transfer.
        </p>
        <div className="mt-2">
          <GapList gaps={gaps.slice(0, SHOWN)} />
        </div>
        {rest.length > 0 && (
          <Disclosure summary={`Show ${rest.length} more`} className="text-sm">
            <GapList gaps={rest} />
          </Disclosure>
        )}
        {firstDollarsOnly.length > 0 && <p className="mt-3 text-xs text-ink-600">{firstDollarsOnly.join(" ")}</p>}
      </section>
    </Reveal>
  );
}
