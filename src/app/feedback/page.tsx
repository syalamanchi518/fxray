import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { FeedbackForm } from "@/components/FeedbackForm";

export const metadata: Metadata = { title: "Feedback" };

export default function FeedbackPage() {
  return (
    <PageShell
      title="Send feedback"
      intro="Spotted a wrong number, a missing provider or something confusing? Tell us. Every message is read."
    >
      <FeedbackForm />
      <p className="mt-8 text-sm">
        Please do not include bank details, ID numbers or other sensitive information. In this early version, feedback
        is stored in our server logs only. Details are on the <Link href="/privacy">privacy page</Link>.
      </p>
    </PageShell>
  );
}
