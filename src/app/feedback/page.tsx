import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { FeedbackForm } from "@/components/FeedbackForm";
import { rateReportTemplate } from "@/lib/feedback";
import { PROVIDER_LIST } from "@/lib/providers";

export const metadata: Metadata = { title: "Feedback" };

interface FeedbackPageProps {
  /** ?report=wise (or ?report=rate for any provider) starts a rate report. */
  searchParams: Promise<{ report?: string | string[] }>;
}

export default async function FeedbackPage({ searchParams }: FeedbackPageProps) {
  const { report } = await searchParams;
  const provider = PROVIDER_LIST.find((p) => p.id === report);
  const isReport = provider !== undefined || report === "rate";
  return (
    <PageShell
      title={isReport ? "Report a different rate" : "Send feedback"}
      intro={
        isReport
          ? "Tell us what the provider showed you. We check it by hand before changing anything on the site."
          : "Spotted a wrong number, a missing provider or something confusing? Tell us. Every message is read."
      }
    >
      <FeedbackForm key={String(report)} rateReport={isReport ? rateReportTemplate(provider?.name ?? null) : ""} />
      <p className="mt-8 text-sm">
        Please do not include bank details, ID numbers or other sensitive information. Feedback is saved to a private
        spreadsheet that only the maintainer can open. Details are on the <Link href="/privacy">privacy page</Link>.
      </p>
    </PageShell>
  );
}
