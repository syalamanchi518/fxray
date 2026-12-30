import type { Metadata } from "next";
import Link from "next/link";
import { Formula, PageShell } from "@/components/PageShell";
import { TrendChart } from "@/components/trends/TrendChart";
import { formatInr, formatPercent, formatRate, formatUsd } from "@/lib/format";
import { PUBLISHED_SNAPSHOTS } from "@/lib/pricing/snapshots";
import { TREND_AMOUNT_USD, buildTrends } from "@/lib/trends";

export const metadata: Metadata = {
  title: "How prices changed",
  description: "Rupees received and hidden cost for each provider at every hand-checked price snapshot.",
};

export default function TrendsPage() {
  const { points, series, daysCovered, tooEarlyForTrends } = buildTrends(PUBLISHED_SNAPSHOTS);
  const first = points[0];
  const latest = points[points.length - 1];
  const amount = formatUsd(TREND_AMOUNT_USD).replace(".00", "");
  const cell = "px-1 py-1.5 text-right tabular-nums sm:px-3";

  return (
    <PageShell title="How prices changed" intro={`What sending ${amount} to India looked like each time we checked prices.`}>
      <div role="note" className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-800">
        Based on {points.length} hand-checked price {points.length === 1 ? "snapshot" : "snapshots"} so far (first:{" "}
        {first.longDate}, latest: {latest.longDate}). Lines connect the checks; prices between checks aren&apos;t known.
        {tooEarlyForTrends && (
          <strong className="mt-1 block">
            {points.length} {points.length === 1 ? "check" : "checks"} over {daysCovered} days is too few to call anything
            a trend yet.
          </strong>
        )}
      </div>

      <h2>Rupees received for {amount}</h2>
      <p>
        What an existing customer&apos;s family would get, after the fee. Higher is better. The dashed line is the market
        rate with no fee. The scale doesn&apos;t start at zero, so small gaps look bigger than they are.
      </p>
      <TrendChart
        metric="inr"
        points={points}
        series={series}
        label={`Line chart of rupees received for ${amount} with each provider at each price check. The table below has every number.`}
      />

      <h2>Hidden cost vs. the market rate</h2>
      <p>
        How much of your {amount} goes to the provider: how far its rate is below the market rate, plus its fee. Lower is
        better. 0% means you got the full market rate and paid no fee. Slightly below 0% means the rate was a little better
        than the market rate we compared it with.
      </p>
      <TrendChart
        metric="cost"
        points={points}
        series={series}
        label={`Line chart of each provider's cost as a percentage of ${amount} at each price check. The table below has every number.`}
      />
      <Formula>{`cost % = rate markup % + fee %
rate markup % = (market rate - provider rate) / market rate x 100
fee %         = fee / amount sent x 100`}</Formula>

      <h2>Every number</h2>
      <table className="w-full text-xs text-ink-800 sm:text-sm">
        <caption className="sr-only">
          Rupees received for {amount} and cost compared with the market rate, for each provider at each price check, newest
          first.
        </caption>
        <thead className="border-b border-ink-200 text-ink-600">
          <tr>
            <th scope="col" className="py-1.5 pr-1 text-left font-medium">Provider</th>
            <th scope="col" className={`${cell} font-medium`}>Rupees</th>
            <th scope="col" className={`${cell} font-medium`}>Rate markup</th>
            <th scope="col" className={`${cell} font-medium`}>Fee</th>
            <th scope="col" className={`${cell} font-medium`}>Total cost</th>
          </tr>
        </thead>
        {points
          .map((point, index) => ({ point, index }))
          .reverse()
          .map(({ point, index }) => (
            <tbody key={point.time}>
              <tr>
                <th scope="rowgroup" colSpan={5} className="pb-1 pt-5 text-left font-semibold text-ink-900">
                  {point.longDate}
                  <span className="block font-normal text-ink-600">
                    Checked: {point.checkedLabel}. Market rate {formatRate(point.marketRate)} ({point.marketSource}) ={" "}
                    {formatInr(point.marketInr)}.
                  </span>
                </th>
              </tr>
              {series.map((s) => {
                const value = s.values[index];
                return (
                  <tr key={s.providerId} className="border-t border-ink-100 transition-colors duration-200 hover:bg-raised">
                    <th scope="row" className="py-1.5 pr-1 text-left font-normal">{s.name}</th>
                    {value ? (
                      <>
                        <td className={cell}>{formatInr(value.inrReceived)}</td>
                        <td className={cell}>{formatPercent(value.rateMarkupPercent)}</td>
                        <td className={cell}>{formatPercent(value.feePercent)}</td>
                        <td className={`${cell} font-medium`}>{formatPercent(value.costPercent)}</td>
                      </>
                    ) : (
                      <td colSpan={4} className={`${cell} text-ink-500`}>No price that day</td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          ))}
      </table>

      <h2>Before you read too much into it</h2>
      <ul>
        <li>Each check is a few minutes on one day. Prices move all day, and we don&apos;t know what happened in between.</li>
        <li>
          The market rate for December 18, 2026 is the European Central Bank&apos;s daily rate, and we didn&apos;t write down
          the time of day. Later checks use Xe&apos;s rate from the same few minutes as the prices. So December 18
          percentages are less exact, and its dots are placed at midday.
        </li>
        <li>Lines start when we first checked a provider&apos;s regular price. A gap means we didn&apos;t have it that day.</li>
        <li>
          Xoom, LemFi and Xpat aren&apos;t here because their pages don&apos;t show a regular rate or a fee we can use. ICICI Money2India starts
          on December 28, 2026, the first time we had its fee.
          New-customer offers aren&apos;t included.
        </li>
        <li>
          Everything here is for {amount}. Since December 28, 2026 we also check $200 and $5,000, and the order of
          providers can be different at those amounts. The compare page uses those prices.
        </li>
      </ul>
      <p>
        See the <Link href="/methodology">methodology page</Link> for how prices are checked, or{" "}
        <Link href="/compare">compare the latest prices</Link>.
      </p>
    </PageShell>
  );
}
