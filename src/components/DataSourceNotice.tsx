import Link from "next/link";
import type { DataSourceKind } from "@/lib/types";
import { formatDate } from "@/lib/format";

/**
 * Props are a component's inputs, like a method's parameters in Java.
 * Whoever uses <DataSourceNotice source="demo" asOf="..." /> passes these values.
 */
interface DataSourceNoticeProps {
  source: DataSourceKind;
  asOf?: string;
}

const COPY: Record<DataSourceKind, { title: string; body: string }> = {
  demo: {
    title: "Demonstration data, not live prices",
    body: "These rates and fees were written by hand to show how the comparison works. They were not collected from any provider and will not match what you are quoted.",
  },
  "verified-snapshot": {
    title: "Manually verified snapshot",
    body: "These prices were checked by hand on the date shown. Prices change often; confirm on the provider's site.",
  },
  "live-api": {
    title: "Live quotes",
    body: "Quotes were retrieved from authorized sources at the time shown. Confirm the final amount before sending.",
  },
};

export function DataSourceNotice({ source, asOf }: DataSourceNoticeProps) {
  const copy = COPY[source];
  const isDemo = source === "demo";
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
            {isDemo ? "Dataset prepared" : "As of"} {formatDate(asOf)}.
          </>
        )}{" "}
        <Link href="/methodology#data" className="font-medium underline underline-offset-2">
          About our data
        </Link>
      </p>
    </div>
  );
}
