import type { Metadata } from "next";
import Link from "next/link";
import { Formula, PageShell } from "@/components/PageShell";
import { MAX_SEND_USD, MIN_SEND_USD } from "@/lib/calc";
import { DEMO_MID_MARKET_RATE } from "@/lib/pricing/demoData";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import { formatAmountList, formatDate } from "@/lib/format";
import { RATINGS_CHECKED_AT } from "@/lib/companyInfo";
import { FRESHNESS } from "@/lib/freshness";
import { CATEGORY_LABELS, PROVIDER_LIST } from "@/lib/providers";

export const metadata: Metadata = {
  title: "Methodology",
  description: "How the comparison calculates fees, exchange-rate markups, rupees received and estimated differences.",
};

const CHECKED_AMOUNTS = LATEST_SNAPSHOT.amountChecks?.map((check) => check.amountUsd) ?? [LATEST_SNAPSHOT.checkedAmountUsd ?? 1000];

export default function MethodologyPage() {
  return (
    <PageShell
      title="Methodology"
      intro="Exactly how every number on the comparison page is calculated, what it assumes, and where it falls short."
    >
      <h2 id="data">Where the data comes from</h2>
      <p>
        <strong>
          Prices on this site are a snapshot checked by hand on {formatDate(LATEST_SNAPSHOT.asOf)}. They are not live.
        </strong>{" "}
        We opened each provider&apos;s own public website, entered{" "}
        {formatAmountList(CHECKED_AMOUNTS)}, chose payment from a US bank account and delivery to a
        bank account in India, and wrote down the rate, fee and delivery time shown. We do not scrape provider
        websites.
      </p>
      <h3 id="age">How old a price can be</h3>
      <p>
        Every price shows when it was checked. Under {FRESHNESS.recentMinutes} minutes counts as recently updated, up
        to {FRESHNESS.delayedMinutes} minutes as delayed, and anything older as stale. A price more
        than {FRESHNESS.rankingHours} hours old stays on the page, but we don&apos;t rank it or name it as the best. If
        fewer than two providers have a current price, there is no top pick at all.
      </p>
      <p>
        No provider&apos;s price is collected automatically today. Most don&apos;t offer public access to their rates,
        and several forbid programs that read their pages. If one gives us official access, its price will say
        &quot;Updated&quot; in place of &quot;Checked by hand&quot;. An unusual jump is held back until a person has checked it.
      </p>
      <p>
        The final rate can change before you pay. If you see a different one,{" "}
        <Link href="/feedback?report=rate">report it</Link>.
      </p>
      <p>Known limits of the current snapshot:</p>
      <ul>
        <li>
          {CHECKED_AMOUNTS.length > 1
            ? `Prices were checked at ${formatAmountList(CHECKED_AMOUNTS)}. For any other amount we use the rate and fee from the closest one (exactly halfway, the smaller one) and the comparison page says which. When you search by rupees, we convert them to dollars at the market rate to find the closest one. We don't estimate prices in between, so amounts far from these, especially above $5,000, are less certain.`
            : "Prices were checked at one amount. At other amounts we reuse the same rate and fee, and the comparison page says so, because providers often price differently at other amounts."}
        </li>
        <li>
          Prices were read one provider at a time, a few minutes apart
          {LATEST_SNAPSHOT.checkedTimeLabel ? ` (${LATEST_SNAPSHOT.checkedTimeLabel})` : ""}. Rates can change within a
          day.
        </li>
        <li>
          Providers that hide part of their pricing until you sign up or log in are listed as not ranked, with the
          reason, rather than guessed.
        </li>
        {(LATEST_SNAPSHOT.notes ?? []).map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <p>
        <strong>Reference rate.</strong> Markups are measured against an independent mid-market rate read at the
        same time as the prices: {LATEST_SNAPSHOT.midMarketSource} ({LATEST_SNAPSHOT.midMarketRate} INR
        per USD). We use an independent source on purpose: using one provider&apos;s own &quot;mid-market&quot; rate
        would give that provider zero markup by definition.
      </p>
      <p>
        <strong>Market rate now.</strong> The comparison page also shows today&apos;s ECB reference rate, fetched
        automatically from the free Frankfurter service (no visitor data is sent). It shows how far the market has
        moved since prices were checked. It is not mixed into the markup math, since comparing older prices with
        today&apos;s market would make every markup wrong.
      </p>
      <p>
        The site can also run on made-up demonstration data for testing (reference rate{" "}
        {DEMO_MID_MARKET_RATE.toFixed(2)}); when it does, every result is labeled as demonstration data.
      </p>

      <h2>Providers covered</h2>
      <p>
        The comparison includes money transfer services and a bank. All are compared with the same formulas and the
        same assumptions (bank-funded transfer, bank deposit in India).
      </p>
      <ul>
        {PROVIDER_LIST.map((provider) => (
          <li key={provider.id}>
            <strong>{provider.name}</strong> ({CATEGORY_LABELS[provider.category].toLowerCase()})
          </li>
        ))}
      </ul>

      <h3>Ratings and company background</h3>
      <p>
        Star ratings come from the US App Store, read for every provider on {formatDate(RATINGS_CHECKED_AT)}. They rate
        the app, not its prices or safety, and never affect the ranking. Always look at the number of ratings too.
        Company background comes from each company&apos;s own pages. If we couldn&apos;t confirm a founding year, we give
        the date its iPhone app came out.
      </p>

      <h2>Definitions</h2>
      <ul>
        <li>
          <strong>Send amount</strong>: the total you pay in US dollars, <em>fee included</em>. Using one fixed budget
          for every provider is what makes the results comparable.
        </li>
        <li>
          <strong>Exchange rate</strong>: Indian rupees (INR) the provider gives per US dollar converted.
        </li>
        <li>
          <strong>Mid-market rate</strong>: the midpoint between the buy and sell prices of USD/INR on wholesale
          currency markets. It is the reference point, not a rate consumers can usually get.
        </li>
        <li>
          <strong>Upfront fee</strong>: the fee the provider charges, which can be a flat amount, a percentage, or
          both, and can depend on the amount sent.
        </li>
      </ul>

      <h2>Formulas</h2>
      <h3>1. Fee</h3>
      <p>Each provider has a fee schedule. We use the first rule whose upper limit covers the send amount.</p>
      <Formula>fee = flat fee + (percentage fee / 100) x send amount</Formula>

      <h3>2. Amount converted</h3>
      <Formula>amount converted (USD) = send amount - fee</Formula>
      <p>If the fee is equal to or larger than the send amount, that provider is shown as not available.</p>

      <h3>3. Rupees received</h3>
      <Formula>INR received = amount converted x provider exchange rate</Formula>
      <p>
        Calculated in whole cents and rounded to the nearest paisa (0.01 INR), with exact halves rounded up.
      </p>

      <h3>4. Exchange-rate markup</h3>
      <Formula>markup % = (mid-market rate - provider rate) / mid-market rate x 100</Formula>
      <p>
        A positive markup means the provider gives fewer rupees per dollar than the mid-market rate. A negative
        markup, which sometimes appears with promotions, means it gives more.
      </p>

      <h3>5. Total cost</h3>
      <Formula>total cost (USD) = send amount - (INR received / mid-market rate)</Formula>
      <p>
        This combines the visible fee and the hidden markup into one dollar figure: how much less your recipient gets
        than if every dollar had been converted at the mid-market rate with no fee.
      </p>

      <h3>6. Estimated difference between providers</h3>
      <Formula>{`difference (INR) = INR received (best) - INR received (other)
difference (USD) ~ difference (INR) / mid-market rate`}</Formula>
      <p>
        We call this an <strong>estimated</strong> difference because it comes from the prices shown, not from a
        completed transfer. If we ever report confirmed savings, they will be based on what users report actually
        receiving, and will be shown separately from estimates.
      </p>

      <h2>Worked example (December 20, 2026 snapshot)</h2>
      <p>Sending $1,000 with Ria&apos;s standard offer that day: rate 92.04, fee $0.99, reference rate 92.3479.</p>
      <Formula>{`fee              = $0.99
amount converted = $1,000.00 - $0.99           = $999.01
INR received     = 999.01 x 92.04              = 91,948.88 INR
markup           = (92.3479 - 92.04) / 92.3479 = 0.33%
total cost       = 1,000 - 91,948.88 / 92.3479 = $4.32`}</Formula>
      <p>
        Most of that $4.32 is the rate markup, not the fee. That is why we rank by rupees received rather than by fee.
      </p>

      <h2>Ranking and sorting</h2>
      <ul>
        <li>
          <strong>Default: most INR received.</strong> For a fixed send amount, ranking by rupees received is the same
          as ranking by total cost, so we show one ranking.
        </li>
        <li>
          <strong>Lowest upfront fee</strong> sorts by the visible fee only. This can put a provider with a large
          markup near the top, which is why it is not the default.
        </li>
        <li>
          <strong>Fastest delivery</strong> sorts by the slowest end of each estimate, then the fastest end.
        </li>
        <li>
          <strong>Every other column</strong> can be sorted too, in either direction. Rank numbers never change with the
          order, and a provider with nothing to show in that column stays last.
        </li>
        <li>
          <strong>Ties.</strong> Providers delivering the same amount to the paisa share a rank (shown as T1, T2...),
          and the next rank is skipped. Ties are ordered by lower fee, then faster delivery, then name.
        </li>
        <li>
          Exchange rates on the compare page are rounded to 2 decimals so they are easier to read. The math uses the full
          rate, so multiplying the rounded rate yourself can differ from our total by a few rupees.
        </li>
        <li>
          <strong>Top picks</strong> name a winner for three separate questions: most money for an existing customer, most
          money for a new customer, and the fastest delivery time a provider states. We do not combine them into one
          &quot;best overall&quot; score, because how much speed is worth depends on you. A provider that gives no delivery
          time cannot be the fastest pick, and a discount that does not say who qualifies cannot be the new-customer pick.
        </li>
        <li>Providers that cannot send the amount (outside their limits, or fee too large) are listed last.</li>
      </ul>

      <h2 id="reverse">When you know the rupees they need</h2>
      <p>
        Choose &quot;They need to receive&quot; and we work backwards: dollars needed = rupees / exchange rate + fee, using
        the full rate and rounding <strong>up</strong> to the next cent, so the family gets at least the amount entered.
        If a fee depends on the amount sent, we use the fee for the dollar total we worked out, and move to the next fee
        level if the total crosses into it. A promotion counts only if that total is within its limits. Providers are
        ranked by the fewest dollars an existing customer pays.
      </p>

      <h2>Promotions</h2>
      <p>
        Introductory offers, such as better rates for a first transfer, are kept out of the ranking. The
        results show what a new customer would get next to what an existing customer gets, and the conditions are listed
        under &quot;Show promotion details&quot;. If a provider does not say who qualifies for a discount, we say so. Most people qualify for a promotion once, so
        ranking by it would overstate how good a provider is for regular transfers. A promotion is shown as not
        available when the amount is outside its limit.
      </p>

      <h2>Limitations</h2>
      <ul>
        <li>Real prices change throughout the day and differ by payment method (bank, debit, credit card).</li>
        <li>Payout method (bank deposit, cash pickup, UPI) can change both price and speed. We assume bank deposit.</li>
        <li>Some providers vary prices by customer, state or transfer history.</li>
        <li>Your bank, or the recipient&apos;s bank, may charge additional fees we cannot see.</li>
        <li>
          Delivery times are each provider&apos;s own estimates and can be delayed by compliance checks and bank holidays.
        </li>
        <li>
          Amounts from ${MIN_SEND_USD} to ${MAX_SEND_USD.toLocaleString("en-US")} are supported in this version.
        </li>
      </ul>
      <p>
        Always confirm the exact amount on the provider&apos;s site before you send. Found a problem with these
        formulas? <Link href="/feedback">Tell us</Link>.
      </p>
    </PageShell>
  );
}
