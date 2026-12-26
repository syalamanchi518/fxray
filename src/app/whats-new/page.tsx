import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { groupByDate } from "@/lib/changes";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "What's new",
  description: "Recent changes to FXray, newest first, including the ones visitors asked for.",
};

export default function WhatsNewPage() {
  return (
    <PageShell
      title="What's new"
      intro={
        <>
          Recent changes, newest first. &quot;You asked&quot; marks the ones that came from your feedback.
        </>
      }
    >
      {groupByDate().map((group) => (
        <section key={group.date}>
          <h2>{formatDate(group.date)}</h2>
          <ul>
            {group.changes.map((change) => (
              <li key={change.title}>
                <strong>{change.title}.</strong> {change.detail}
                {change.youAsked && (
                  <span className="ml-2 inline-block whitespace-nowrap rounded-full bg-emerald-50 px-2 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200">
                    You asked
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p>
        Want something changed? <Link href="/feedback">Tell us</Link>.
      </p>
    </PageShell>
  );
}
