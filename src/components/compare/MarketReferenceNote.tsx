import type { MarketReference } from "@/lib/types";
import { formatDate, formatRate } from "@/lib/format";
import { isReferenceNewer, marketMovePercent } from "@/lib/marketRate";

interface MarketReferenceNoteProps {
  reference: MarketReference | null;
  /** The reference rate the prices on the page were compared against. */
  snapshotMidRate: number;
  /** When the prices were checked (ISO date or timestamp). */
  snapshotAsOf: string;
}

/**
 * Shows today's market rate next to the rate used when prices were checked,
 * so visitors can see how stale the snapshot is. Hidden if the rate could not be fetched.
 */
export function MarketReferenceNote({ reference, snapshotMidRate, snapshotAsOf }: MarketReferenceNoteProps) {
  if (!reference) return null;
  const comparable = isReferenceNewer(reference.date, snapshotAsOf);
  const move = marketMovePercent(snapshotMidRate, reference.rate);
  const direction = move > 0 ? "up" : "down";
  return (
    <p className="rounded-lg border border-navy-100 bg-white px-4 py-3 text-sm text-navy-700">
      <span className="font-semibold text-navy-900">Market rate now:</span> 1 USD = {formatRate(reference.rate)} INR (
      <a href={reference.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
        {reference.sourceName}
      </a>
      , {formatDate(reference.date)}). Prices below were compared against {formatRate(snapshotMidRate)}.{" "}
      {!comparable
        ? "This reference is older than our prices (it is published on working days only), so it does not show how the market moved since."
        : move === 0
          ? "The market has not moved since then."
          : `The market is ${direction} ${Math.abs(move).toFixed(2)}% since then, so providers' current rates have likely moved too.`}{" "}
      This is a market reference, not a rate any provider offers.
    </p>
  );
}
