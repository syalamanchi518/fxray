import Link from "next/link";
import { costParts } from "@/lib/costBreakdown";
import { formatInr, formatPercent, formatRate, formatUsd } from "@/lib/format";
import type { PaymentException, QuoteResult } from "@/lib/types";

const PAYMENT_NOTES: Record<PaymentException, string> = {
  wire: "This price is for paying by wire transfer, not an ordinary bank (ACH) payment. Your bank may charge its own wire fee.",
  "not-shown": "The provider didn't show which payment method this price is for, so check the fee for the way you pay.",
};

/** Follows the money for one provider, step by step. Every number comes straight from the quote. */
export function CostBreakdown({ quote }: { quote: QuoteResult }) {
  // The market rate from the same time as this price, which can differ between providers.
  const { midMarketRate } = quote;
  const { feeUsd, rateUsd, totalUsd } = costParts(quote);
  const steps = [
    { label: "You pay", value: formatUsd(quote.sendAmountUsd), note: "Everything, fee included" },
    { label: "Fee", value: feeUsd > 0 ? `−${formatUsd(feeUsd)}` : formatUsd(0), note: feeUsd > 0 ? "Taken out first" : "No fee" },
    { label: "Exchanged", value: formatUsd(quote.amountConvertedUsd), note: `at ${formatRate(quote.exchangeRate)} INR per USD` },
    { label: "Arrives", value: formatInr(quote.inrReceived), note: "In a bank account in India" },
  ];
  return (
    <div className="px-4 pb-5 pt-4 text-left md:px-6">
      <ol className="grid grid-cols-2 gap-x-4 gap-y-4 md:grid-cols-4">
        {steps.map((step, index) => (
          <li key={step.label} className={`border-l-2 pl-3 ${index === 3 ? "border-emerald-600" : "border-accent-strong"}`}>
            <span className="block text-xs text-ink-600">{step.label}</span>
            <span className={`block text-lg font-bold tabular-nums ${index === 3 ? "text-emerald-700" : "text-ink-950"}`}>{step.value}</span>
            <span className="block text-xs text-ink-600">{step.note}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-ink-700">
        {rateUsd > 0 ? (
          <>
            The exchange rate is {formatPercent(quote.markupPercent)} below the {formatRate(midMarketRate)} market rate we compared
            with, which costs you another {formatUsd(rateUsd)}. Real cost: <strong className="text-ink-950">{formatUsd(totalUsd)}</strong>.
          </>
        ) : (
          <>The exchange rate was as good as the {formatRate(midMarketRate)} market rate we compared with, so it added no cost.</>
        )}
      </p>
      <p className="mt-2 text-sm text-ink-700">
        <strong className="text-ink-950">How you pay:</strong>{" "}
        {quote.paymentException
          ? PAYMENT_NOTES[quote.paymentException]
          : "This price is for paying from a US bank account. Paying by card can cost more."}
      </p>
      <p className="mt-2 text-sm">
        <Link href={`/feedback?report=${quote.providerId}`} className="link">
          Report a different rate for {quote.providerName}
        </Link>
      </p>
    </div>
  );
}
