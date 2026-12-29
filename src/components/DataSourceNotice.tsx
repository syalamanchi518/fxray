import Link from "next/link";
import { Disclosure } from "./Disclosure";
import type { ReactNode } from "react";
import type { DataSourceKind } from "@/lib/types";
import { daysSince, formatAmountList, formatDate, formatShortUsd } from "@/lib/format";

/**
 * Props are a component's inputs, like a method's parameters in Java.
 * Whoever uses <DataSourceNotice source="demo" asOf="..." /> passes these values.
 */
interface DataSourceNoticeProps {
  source: DataSourceKind;
  asOf?: string;
  /** For a snapshot: when in the day prices were read. */
  checkedTimeLabel?: string;
  /** For a snapshot: the checked amount these results use. */
  checkedAmountUsd?: number;
  /** Every amount prices were checked at. */
  allCheckedAmountsUsd?: number[];
  /** The amount the visitor is comparing. */
  sendAmountUsd?: number;
  /** In the reverse search every provider needs a different amount, so the warning is worded for all of them. */
  amountsVary?: boolean;
  /** Extra detail shown when the visitor opens "Details" (for example the market rate note). */
  children?: ReactNode;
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

/**
 * Says where the prices come from. The essentials (hand-checked, not live, the
 * date, and any warning) are always visible; the longer explanation folds into
 * "Details" so the results start higher on the page. Demo data is never folded:
 * it must be impossible to miss.
 */
export function DataSourceNotice({
  source,
  asOf,
  checkedTimeLabel,
  checkedAmountUsd,
  allCheckedAmountsUsd = [],
  sendAmountUsd,
  amountsVary = false,
  children,
}: DataSourceNoticeProps) {
  const copy = COPY[source];
  const isDemo = source === "demo";
  const differentAmount =
    checkedAmountUsd !== undefined && sendAmountUsd !== undefined && checkedAmountUsd !== sendAmountUsd;
  const severalChecked = allCheckedAmountsUsd.length > 1;
  // Hand-checked prices older than 2 days get an explicit warning (see docs/DATA_SOURCING_PLAN.md).
  const ageDays = source === "verified-snapshot" && asOf ? daysSince(asOf) : 0;

  const warnings = (
    <>
      {ageDays > 2 && (
        <p className="mt-2">
          <strong>These prices are {ageDays} days old.</strong> Treat them as a guide to how providers compare, not as
          today&apos;s quote.
        </p>
      )}
      {amountsVary && checkedAmountUsd !== undefined && (
        <p className="mt-2">
          <strong>Note:</strong>{" "}
          {severalChecked
            ? `we checked prices for ${formatAmountList(allCheckedAmountsUsd)}, and used the ones for ${formatShortUsd(checkedAmountUsd)} because it's closest. Providers often charge differently at other amounts.`
            : `prices were checked for ${formatShortUsd(checkedAmountUsd)}. We apply the same rates and fees to other amounts, but providers often charge differently.`}
        </p>
      )}
      {differentAmount && (
        <p className="mt-2">
          <strong>Note:</strong>{" "}
          {severalChecked
            ? `we checked prices for ${formatAmountList(allCheckedAmountsUsd)}. For ${formatShortUsd(sendAmountUsd!)} we used the ones for ${formatShortUsd(checkedAmountUsd!)} because it's closest, but providers often charge differently at other amounts.`
            : `prices were checked for ${formatShortUsd(checkedAmountUsd!)}. For ${formatShortUsd(sendAmountUsd!)} we apply the same rates and fees, but providers often charge differently at other amounts.`}
        </p>
      )}
    </>
  );

  if (isDemo) {
    return (
      <div role="note" className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        <p className="font-semibold">{copy.title}</p>
        <p className="mt-1">
          {copy.body}
          {asOf && <> Dataset prepared {formatDate(asOf)}.</>}{" "}
          <Link href="/methodology#data" className="font-medium underline underline-offset-2 transition-colors hover:text-navy-950">
            About our data
          </Link>
        </p>
        {warnings}
      </div>
    );
  }

  return (
    <div role="note" className="rounded-xl border border-blue-200 bg-brand-ice px-4 py-3 text-sm text-navy-800">
      <p>
        <span className="font-semibold">{copy.title}.</span>
        {asOf && (
          <>
            {" "}
            Checked {formatDate(asOf)}
            {checkedTimeLabel ? `, ${checkedTimeLabel}` : ""}
            {checkedAmountUsd !== undefined ? `, for ${formatShortUsd(checkedAmountUsd)}` : ""}.
          </>
        )}
      </p>
      {warnings}
      <Disclosure summary="Details" className="mt-1">
        <div className="space-y-2 pt-2">
          <p>
            {copy.body}{" "}
            <Link href="/methodology#data" className="font-medium underline underline-offset-2 transition-colors hover:text-navy-950">
              About our data
            </Link>
          </p>
          {children}
        </div>
      </Disclosure>
    </div>
  );
}
