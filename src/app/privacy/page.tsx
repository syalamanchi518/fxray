import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <PageShell
      title="Privacy"
      intro={`${SITE_NAME} is designed to work without knowing who you are. This page explains exactly what is and is not collected.`}
    >
      <p className="text-sm">Last updated: December 30, 2026</p>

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
        in your browser&apos;s address bar (for example <code>/compare?amount=1000</code> or <code>/compare?receive=50000</code>) so you can bookmark or
        share a result.
      </p>

      <h2>Feedback</h2>
      <p>
        If you send feedback, we receive your message, the topic you chose, and an email address only if you choose to
        give one, plus the time it arrived. It is saved to a private Google Sheet that only the maintainer can open,
        and is used only to improve the site and, if you asked, to reply to you. We do not record your IP address or
        browser with it. A report about a different rate is saved the same way. Ask through the form and we will delete your message. Please do not include financial or
        personal details in your message.
      </p>
      <p>
        If you tap an answer to &quot;Was this helpful?&quot; on the compare page, we save only your answer and the
        time to the same private sheet. We do not save the amount you compared or anything about who answered.
      </p>

      <h2>Email</h2>
      <p>
        If you email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>, we receive your email address, the name on
        your account and whatever you write. It goes to a mailbox run by Google Workspace and is used only to reply to
        you and improve the site. Ask, and we will delete it. Please do not email financial or personal details.
      </p>

      <h2>Analytics</h2>
      <p>
        We use <strong>Vercel Web Analytics</strong> to count visits, so we know whether the site is useful. For each
        page view it records the page address, the site you came from, an approximate location, and your browser,
        operating system and device type. According to Vercel, it uses no third-party cookies, does not link you
        across other websites, and counts visitors with a hash of the request that is discarded after 24 hours. See{" "}
        <a href="https://vercel.com/docs/analytics/privacy-policy" target="_blank" rel="noopener noreferrer">
          Vercel&apos;s analytics privacy page
        </a>{" "}
        for details.
      </p>
      <p>Our own rules on top of that:</p>
      <ul>
        <li>
          No amounts. We remove the part of the address after &quot;?&quot; before it is sent, so the amount you
          compared (for example <code>?amount=1000</code>) is never recorded.
        </li>
        <li>No advertising, no selling of data, and no cross-site tracking cookies.</li>
        <li>We look only at totals, such as how many people visited, never at individual visitors.</li>
        <li>Visits by the maintainer while testing are not sent, so they are never counted as real usage.</li>
      </ul>

      <h2>What your browser remembers</h2>
      <p>
        If you switch between dark and light colors, your browser remembers your choice. It also remembers that the
        opening animation has played, until you close the tab. Both stay on your device and are never sent to us.
      </p>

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
        Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or use the{" "}
        <Link href="/feedback">feedback form</Link> for privacy questions or requests.
      </p>
    </PageShell>
  );
}
