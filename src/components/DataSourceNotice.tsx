import Link from "next/link";
import type { DataSourceKind } from "@/lib/types";
import { daysSince, formatDate, formatUsd } from "@/lib/format";

/**
 * Props are a component's inputs, like a method's parameters in Java.
 * Whoever uses <DataSourceNotice source="demo" asOf="..." /> passes these values.
 */
interface DataSourceNoticeProps {
  source: DataSourceKind;
  asOf?: string;
  /** For a snapshot: when in the day prices were read. */
  checkedTimeLabel?: string;
  /** For a snapshot: the amount prices were checked at. */
  checkedAmountUsd?: number;
  /** The amount the visitor is comparing. */
  sendAmountUsd?: number;
}

const COPY: Record<DataSourceKind, { title: string; body: string }> = {
  demo: {
    title: "Demonstration data, not live prices",
    body: "These rates and fees were written by hand to show how the comparison works. They were not collected from any provider and will not match what you are quoted.",
  },
  "verified-snapshot": {
    title: "Real prices, checked by hand (not live)",
    body: "We read these rates and fees on each provider's own website, for a transfer paid from a US bank account to a bank account in India. Prices change every day, so today's quote will differ. Always confirm on the provider's site.",
  },
  "live-api": {
    title: "Live quotes",
    body: "Quotes were retrieved from authorized sources at the time shown. Confirm the final amount before sending.",
  },
};

export function DataSourceNotice({
  source,
  asOf,
  checkedTimeLabel,
  checkedAmountUsd,
  sendAmountUsd,
}: DataSourceNoticeProps) {
  const copy = COPY[source];
  const isDemo = source === "demo";
  const differentAmount =
    checkedAmountUsd !== undefined && sendAmountUsd !== undefined && checkedAmountUsd !== sendAmountUsd;
  // Hand-checked prices older than 2 days get an explicit warning (see docs/DATA_SOURCING_PLAN.md).
  const ageDays = source === "verified-snapshot" && asOf ? daysSince(asOf) : 0;
  return (
    <div
      role="note"
      className={`rounded-lg border px-4 py-3 text-sm ${
        isDemo ? "border-amber-300 bg-amber-50 text-amber-950" : "border-navy-200 bg-navy-50 text-navy-800"
      }`}
    >
      <p className="font-semibold">{copy.title}</p>
      <p className="mt-1">
        {copy.body}
        {asOf && (
          <>
            {" "}
            {isDemo ? "Dataset prepared" : "Checked on"} {formatDate(asOf)}
            {checkedTimeLabel && !isDemo ? `, ${checkedTimeLabel}` : ""}.
          </>
        )}{" "}
        <Link href="/methodology#data" className="font-medium underline underline-offset-2">
          About our data
        </Link>
      </p>
      {ageDays > 2 && (
        <p className="mt-2">
          <strong>These prices are {ageDays} days old.</strong> Treat them as a guide to how providers compare, not as
          today&apos;s quote.
        </p>
      )}
      {differentAmount && (
        <p className="mt-2">
          <strong>Note:</strong> prices were checked for {formatUsd(checkedAmountUsd!)}. For {formatUsd(sendAmountUsd!)}{" "}
          we apply the same rates and fees, but providers often charge differently at other amounts.
        </p>
      )}
    </div>
  );
}
