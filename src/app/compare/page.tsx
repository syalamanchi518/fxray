/**
 * ROUTING: in Next.js the folder path IS the URL.
 *   src/app/page.tsx            ->  /
 *   src/app/compare/page.tsx    ->  /compare      (this file)
 *   src/app/api/quotes/route.ts ->  /api/quotes   (an API endpoint, not a page)
 *
 * This page component runs on the server. It reads ?amount= (dollars to send)
 * or ?receive= (rupees needed) from the URL and
 * hands it to the interactive ComparisonTool (a client component) as a prop.
 */
import type { Metadata } from "next";
import { getPricingSource } from "@/lib/pricing";
import { inrLimits } from "@/lib/reverse";
import { WhatsNewHeadline } from "@/components/WhatsNewHeadline";
import { ComparisonTool } from "@/components/compare/ComparisonTool";

export const metadata: Metadata = {
  title: "Compare US to India Money Transfers",
  description:
    "Compare Wise, Remitly, Western Union, Xoom, Ria, MoneyGram, Crobo, LemFi and ICICI Money2India for sending US dollars to India (prices checked by hand on a known date, not live).",
};

const DEFAULTS = { send: "1000", receive: "50000" };

interface ComparePageProps {
  // Next.js passes URL query values in as a Promise, so we `await` them.
  searchParams: Promise<{ amount?: string | string[]; receive?: string | string[] }>;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const params = await searchParams;
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)?.trim() || undefined;
  const amount = first(params.amount);
  const receive = first(params.receive);
  // The rupee limits come from the exchange rate, so they always match the $1 to $50,000 limits.
  const { midMarketRate } = await getPricingSource().getSnapshot("USD-INR");

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-5 max-w-3xl sm:mb-8">
        <WhatsNewHeadline />
        <h1 className="text-xl font-semibold tracking-tight text-navy-900 sm:text-3xl">Compare US to India Money Transfers</h1>
        <p className="mt-2 text-sm text-navy-600 sm:text-base">
          Compare providers after fees and exchange-rate markup, by dollars sent or rupees needed.
        </p>
      </header>
      <ComparisonTool
        initialMode={receive ? "receive" : "send"}
        initialAmounts={{ send: amount ?? DEFAULTS.send, receive: receive ?? DEFAULTS.receive }}
        inrLimits={inrLimits(midMarketRate)}
      />
    </div>
  );
}
