/**
 * ROUTING: in Next.js the folder path IS the URL.
 *   src/app/page.tsx            ->  /
 *   src/app/compare/page.tsx    ->  /compare      (this file)
 *   src/app/api/quotes/route.ts ->  /api/quotes   (an API endpoint, not a page)
 *
 * This page component runs on the server. It reads ?amount= from the URL and
 * hands it to the interactive ComparisonTool (a client component) as a prop.
 */
import type { Metadata } from "next";
import { ComparisonTool } from "@/components/compare/ComparisonTool";

export const metadata: Metadata = {
  title: "Compare providers",
  description:
    "Compare Wise, Remitly, Western Union, Xoom, Ria and ICICI Money2India for sending US dollars to India (prices checked by hand on a known date, not live).",
};

const DEFAULT_AMOUNT = "1000";

interface ComparePageProps {
  // Next.js passes URL query values in as a Promise, so we `await` them.
  searchParams: Promise<{ amount?: string | string[] }>;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const params = await searchParams;
  const raw = Array.isArray(params.amount) ? params.amount[0] : params.amount;
  const initialAmount = raw && raw.trim() !== "" ? raw : DEFAULT_AMOUNT;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-navy-900">Compare US to India transfers</h1>
        <p className="mt-2 text-navy-600">
          Enter the total you want to spend. We show what the recipient would get with each provider after fees and
          exchange-rate markup, ranked by rupees received.
        </p>
      </header>
      <ComparisonTool initialAmount={initialAmount} />
    </div>
  );
}
