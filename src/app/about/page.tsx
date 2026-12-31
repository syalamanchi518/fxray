import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = { title: "About" };

/*
 * EDIT ME: this page should be in your own words. Replace the "Who builds it"
 * section with a short, true description of yourself and why you built this.
 * Do not add user counts, savings totals or quotes unless they are real and
 * you can show where they came from.
 */
export default function AboutPage() {
  return (
    <PageShell
      title={`About ${SITE_NAME}`}
      intro="An independent tool for comparing the true cost of sending money from the United States to India."
    >
      <h2>The name</h2>
      <p>
        <em>FXray</em> combines FX, short for foreign exchange, with x-ray: the site looks through the markup hidden in
        each exchange rate so you can see what a transfer really costs.
      </p>

      <h2>Why this exists</h2>
      <p>
        Comparing money transfer services is harder than it should be. Advertised fees leave out the markup built into
        the exchange rate, promotions for first-time customers make regular prices hard to see, and every provider
        presents its numbers differently. {SITE_NAME} puts every provider on the same basis: for the same amount of
        dollars, how many rupees arrive.
      </p>

      <h2>How {SITE_NAME} is different</h2>
      <p>Other sites compare money transfers too, and some have live prices. {SITE_NAME} doesn&apos;t. Here is what it does instead:</p>
      <ul>
        <li>
          <strong>Ranks by the regular price.</strong> The biggest rates in ads are often for first-time customers only. We
          show those next to the regular price, but never rank by them.
        </li>
        <li>
          <strong>Counts everything you pay.</strong> The fee and the exchange-rate markup both go into the rupees your
          family gets.
        </li>
        <li>
          <strong>Earns nothing when you click.</strong> Several well-known comparison sites say they may earn a commission
          when you use their links to a provider. We don&apos;t. Our links are plain links, and there are no ads or paid
          spots.
        </li>
        <li>
          <strong>Shows its work.</strong> Every price has a date, the <Link href="/methodology">math is public</Link>, and
          you can see <Link href="/trends">every past check</Link>. When a provider hides a price, we say so instead of
          guessing.
        </li>
      </ul>
      <p>
        If you need today&apos;s exact rate, get a quote on the provider&apos;s own site. Use {SITE_NAME} to decide which ones
        are worth checking.
      </p>

      <h2>Where the project is today</h2>
      <p>
        This is an early version. The comparison logic, formulas and interface are complete and tested. The prices are a{" "}
        <strong>snapshot checked by hand</strong> on each provider&apos;s website on a known date, not live quotes. The
        next steps are checking prices regularly and asking providers for official data access. See the <Link href="/methodology#data">methodology page</Link> for details.
      </p>

      <h2>Who builds it</h2>
      <p>
        {SITE_NAME} is an independent project built and maintained by a student interested in statistics, machine
        learning and economics. It is not affiliated with any money transfer company and receives no payment from
        them.
      </p>

      <h2>Independence</h2>
      <ul>
        <li>Providers cannot pay to change their ranking.</li>
        <li>Links go to each provider&apos;s official homepage with no affiliate or tracking codes.</li>
        <li>If that ever changes, it will be disclosed clearly on this page and next to any affected link.</li>
      </ul>

      <h2>Contact</h2>
      <p>
        Corrections, questions and suggestions are welcome. Email{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> or use the <Link href="/feedback">feedback form</Link>.
      </p>
    </PageShell>
  );
}
