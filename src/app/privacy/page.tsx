import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PageShell
      title="Privacy"
      intro={`${SITE_NAME} is designed to work without knowing who you are. This page explains exactly what is and is not collected.`}
    >
      <p className="text-sm">Last updated: December 7, 2026</p>

      <h2>What we never ask for</h2>
      <ul>
        <li>Your name, address, phone number or date of birth</li>
        <li>Bank account, card, routing or UPI details</li>
        <li>Social Security number, passport or any government ID</li>
        <li>Login credentials for any provider</li>
      </ul>
      <p>
        {SITE_NAME} never sends money and never handles payments. Transfers happen only on the provider&apos;s own
        website after you choose to leave this site.
      </p>

      <h2>Comparisons</h2>
      <p>
        The amount you type is sent to our server only to calculate the comparison and is not stored. It also appears
        in your browser&apos;s address bar (for example <code>/compare?amount=1000</code>) so you can bookmark or
        share a result.
      </p>

      <h2>Feedback</h2>
      <p>
        If you send feedback, we receive your message, the topic you chose, and an email address only if you choose to
        give one. In this early version, feedback is kept in our hosting provider&apos;s server logs, which only the
        maintainer can access and which are deleted automatically after a limited period. Please do not include
        financial or personal details in your message.
      </p>

      <h2>Analytics</h2>
      <p>
        <strong>Usage analytics are not currently turned on.</strong> When they are, they will follow these rules,
        and this page will be updated before they start:
      </p>
      <ul>
        <li>No advertising or cross-site tracking cookies.</li>
        <li>No exact amounts. Amounts are grouped into ranges such as $1,000 to $2,499.</li>
        <li>
          Only aggregate counts: visits, comparisons run, outbound clicks to providers and feedback submissions.
        </li>
        <li>Testing by the maintainer is labeled separately and never counted as real usage.</li>
      </ul>

      <h2>Hosting</h2>
      <p>
        The site is hosted on Vercel. Like most web hosts, Vercel processes standard request information such as IP
        addresses to deliver pages and protect against abuse, under its own privacy policy. We do not use that
        information to identify visitors.
      </p>

      <h2>Links to providers</h2>
      <p>
        When you follow a link to a provider, its own privacy policy applies. We do not add tracking codes to those
        links.
      </p>

      <h2>Questions</h2>
      <p>
        Use the <Link href="/feedback">feedback form</Link> for privacy questions or requests.
      </p>
    </PageShell>
  );
}
