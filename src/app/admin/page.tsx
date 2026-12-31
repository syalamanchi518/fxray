/**
 * The maintainer's private page: add hand-checked prices, review unusual ones and
 * watch the integrations. It doesn't exist (404) until ADMIN_PASSWORD and
 * DATABASE_URL are set. Everything it changes is in actions.ts.
 */
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SESSION_COOKIE, adminPassword, isValidSession } from "@/lib/admin/auth";
import { formatUsd } from "@/lib/format";
import { FRESHNESS_LABELS, freshnessOf, timeAgo } from "@/lib/freshness";
import { calculateFee } from "@/lib/calc";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import { PROVIDERS, PROVIDER_LIST } from "@/lib/providers";
import { ADAPTERS, isSwitchedOn } from "@/lib/rates/adapters";
import { getDb, hasDatabase } from "@/lib/rates/db";
import { overlayPrices } from "@/lib/rates/overlay";
import {
  disabledIntegrations, ensureSchema, integrationHealth, latestMonitored, latestPublished, priceHistory, recentAttempts, waitingForReview,
} from "@/lib/rates/store";
import { minGapMinutes } from "@/lib/rates/pace";
import type { ProviderId } from "@/lib/types";
import { approvePrice, refreshNow, rejectPrice, signOut, takeDownPrice, toggleIntegration } from "./actions";
import { PriceForm, SignInForm } from "./forms";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** This much longer than the planned gap (see pace.ts) means the schedule stopped. */
const OVERDUE_MINUTES = 45;

interface AdminPageProps {
  searchParams: Promise<{ done?: string | string[]; provider?: string | string[] }>;
}

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/New_York" });

function Section({ title, children, note }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-7">
      <h2 className="text-xl font-extrabold tracking-tight text-ink-950">{title}</h2>
      {note && <p className="mt-1 text-sm text-ink-700">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-ink-600">
          <tr>{head.map((text) => <th key={text} scope="col" className="whitespace-nowrap px-2 py-2 font-semibold">{text}</th>)}</tr>
        </thead>
        <tbody className="tabular-nums">{children}</tbody>
      </table>
    </div>
  );
}

const cell = "whitespace-nowrap border-t border-ink-100 px-2 py-2 text-ink-800";
const smallButton =
  "cursor-pointer rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-semibold text-ink-900 transition-colors hover:bg-raised";

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const password = adminPassword();
  if (!password || !hasDatabase()) notFound();

  if (!isValidSession((await cookies()).get(SESSION_COOKIE)?.value, password)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <h1 className="display text-4xl">Admin</h1>
        <SignInForm />
      </div>
    );
  }

  const params = await searchParams;
  const done = typeof params.done === "string" ? params.done.slice(0, 500) : null;
  const historyOf = PROVIDER_LIST.find((p) => p.id === params.provider)?.id ?? null;
  const now = new Date();

  const db = await getDb();
  await ensureSchema(db);
  const [published, review, monitored, history, attempts, disabled, health] = await Promise.all([
    latestPublished(db),
    waitingForReview(db),
    latestMonitored(db),
    priceHistory(db, historyOf),
    recentAttempts(db),
    disabledIntegrations(db),
    Promise.all(ADAPTERS.map((adapter) => integrationHealth(db, adapter.providerId))),
  ]);
  const shown = overlayPrices(LATEST_SNAPSHOT, published);
  const checks = shown.amountChecks ?? [];
  const amounts = checks.map((check) => check.amountUsd);
  const findOffer = (providerId: ProviderId, amount: number) =>
    checks.find((c) => c.amountUsd === amount)?.offers.find((o) => o.providerId === providerId && o.rateType === "standard");
  const onSite = new Set(published.map((record) => record.id));

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="display text-4xl">Admin</h1>
        <form action={signOut}><button className={smallButton}>Sign out</button></form>
      </div>
      {done && <p role="status" className="rounded-xl border border-ink-200 bg-ink-50 px-4 py-3 text-sm text-ink-900">{done}</p>}

      <Section title={`To review (${review.length})`} note="These looked unusual, so visitors can't see them. Check the provider's own page before you approve one.">
        {review.length === 0 ? (
          <p className="text-sm text-ink-600">Nothing is waiting.</p>
        ) : (
          <ul className="space-y-3">
            {review.map((record) => (
              <li key={record.id} className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
                <p className="font-semibold">
                  {PROVIDERS[record.providerId].name}, {formatUsd(record.amountUsd)}, {record.rateType}: {record.exchangeRate} with a {formatUsd(record.feeUsd)} fee
                </p>
                <p className="mt-1">{record.reason} Read {time(record.checkedAt)}.</p>
                <div className="mt-3 flex gap-2">
                  <form action={approvePrice}><input type="hidden" name="id" value={record.id} /><button className={smallButton}>Approve</button></form>
                  <form action={rejectPrice}><input type="hidden" name="id" value={record.id} /><button className={smallButton}>Reject</button></form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Add a price" note="Type exactly what the provider's page shows for a bank payment to a bank account. It goes live right away unless it looks unusual.">
        <PriceForm amounts={amounts} providers={PROVIDER_LIST.map(({ id, name }) => ({ id, name }))} />
      </Section>

      <Section title="On the site now" note="Regular prices. Times are Eastern.">
        <Table head={["Provider", ...amounts.map(formatUsd)]}>
          {PROVIDER_LIST.map((provider) => (
            <tr key={provider.id}>
              <th scope="row" className={`${cell} text-left font-semibold`}>{provider.name}</th>
              {amounts.map((amount) => {
                const offer = findOffer(provider.id, amount);
                if (!offer) return <td key={amount} className={`${cell} text-ink-500`}>No regular price</td>;
                const checkedAt = offer.checkedAt ?? shown.asOf;
                return (
                  <td key={amount} className={cell}>
                    {offer.exchangeRate}, {formatUsd(calculateFee(offer.feeRules, amount))} fee
                    <span className="block text-xs text-ink-600" title={time(checkedAt)}>
                      {timeAgo(checkedAt, now)}, {FRESHNESS_LABELS[freshnessOf(checkedAt, now)].toLowerCase()}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </Table>
      </Section>

      <Section title="Automatic integrations" note="Every other provider is checked by hand. docs/AUTOMATION.md lists why.">
        <ul className="space-y-4">
          {ADAPTERS.map((adapter, index) => {
            const { lastAttemptAt, lastSuccessAt, failuresInARow } = health[index];
            const switchedOn = isSwitchedOn(adapter);
            const off = disabled.has(adapter.providerId);
            const allowedMinutes = OVERDUE_MINUTES + Math.max(minGapMinutes(now), lastAttemptAt ? minGapMinutes(new Date(lastAttemptAt)) : 0);
            const overdue =
              switchedOn && !off && (!lastAttemptAt || now.getTime() - Date.parse(lastAttemptAt) > allowedMinutes * 60_000);
            return (
              <li key={adapter.providerId} className="rounded-xl border border-ink-100 bg-raised p-4 text-sm text-ink-800">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-ink-950">{PROVIDERS[adapter.providerId].name}: {!switchedOn ? "not set up" : off ? "off" : "on"}</p>
                    <p className="mt-1">{adapter.description}</p>
                  </div>
                  {switchedOn && (
                    <form action={toggleIntegration}>
                      <input type="hidden" name="provider" value={adapter.providerId} />
                      <input type="hidden" name="turn" value={off ? "on" : "off"} />
                      <button className={smallButton}>Turn {off ? "on" : "off"}</button>
                    </form>
                  )}
                </div>
                {!switchedOn && <p className="mt-2">Set {adapter.switchName}=true in Vercel to start it, once the provider has agreed.</p>}
                <p className="mt-2">
                  Last success: {lastSuccessAt ? `${time(lastSuccessAt)} (${timeAgo(lastSuccessAt, now)})` : "never"}. Failures in a row: {failuresInARow}.
                </p>
                {overdue && <p className="mt-2 font-semibold text-ink-950">No refresh when one was due. Check the schedule in Vercel.</p>}
                {monitored.filter((record) => record.providerId === adapter.providerId).map((record) => {
                  const offer = findOffer(record.providerId, record.amountUsd);
                  const change = offer ? (record.exchangeRate / offer.exchangeRate - 1) * 100 : null;
                  return (
                    <p key={record.id} className="mt-1 tabular-nums">
                      {formatUsd(record.amountUsd)}: {record.exchangeRate} {timeAgo(record.checkedAt, now)}
                      {change !== null && `, ${change >= 0 ? "+" : ""}${change.toFixed(2)}% from the rate on the site`}
                    </p>
                  );
                })}
              </li>
            );
          })}
        </ul>
        <form action={refreshNow} className="mt-4"><button className={smallButton}>Refresh now</button></form>
        {attempts.length > 0 && (
          <div className="mt-5">
            <Table head={["Time", "Provider", "Result", "Tries", "Details"]}>
              {attempts.map((attempt) => (
                <tr key={`${attempt.providerId}-${attempt.startedAt}`}>
                  <td className={cell}>{time(attempt.startedAt)}</td>
                  <td className={cell}>{PROVIDERS[attempt.providerId].name}</td>
                  <td className={cell}>{attempt.ok ? "Worked" : "Failed"} ({attempt.trigger})</td>
                  <td className={cell}>{attempt.tries}</td>
                  <td className={`${cell} whitespace-normal!`}>{attempt.message}</td>
                </tr>
              ))}
            </Table>
          </div>
        )}
      </Section>

      <Section title="History" note="The newest 100 prices saved in the database.">
        <form method="get" className="mb-3 flex flex-wrap items-end gap-2">
          <label className="text-sm font-medium text-ink-800">
            Provider
            <select name="provider" defaultValue={historyOf ?? ""} className="field mt-1 block rounded-lg px-3 py-2">
              <option value="">All</option>
              {PROVIDER_LIST.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <button className={smallButton}>Show</button>
        </form>
        {history.length === 0 ? (
          <p className="text-sm text-ink-600">No prices saved yet.</p>
        ) : (
          <Table head={["Read", "Provider", "Amount", "Type", "Rate", "Fee", "Market", "Source", "Status", ""]}>
            {history.map((record) => (
              <tr key={record.id}>
                <td className={cell}>{time(record.checkedAt)}</td>
                <td className={cell}>{PROVIDERS[record.providerId].name}</td>
                <td className={cell}>{formatUsd(record.amountUsd)}</td>
                <td className={cell}>{record.rateType}</td>
                <td className={cell}>{record.exchangeRate}</td>
                <td className={cell}>{formatUsd(record.feeUsd)}</td>
                <td className={cell}>{record.marketRate ?? "none"}</td>
                <td className={cell}>{record.origin === "api" ? "automatic" : "by hand"}</td>
                <td className={cell} title={record.reason ?? undefined}>{record.status}</td>
                <td className={cell}>
                  {onSite.has(record.id) && (
                    <form action={takeDownPrice}><input type="hidden" name="id" value={record.id} /><button className={smallButton}>Take down</button></form>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
    </div>
  );
}
