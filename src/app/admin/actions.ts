"use server";
/**
 * Everything the admin page can change. Next.js can call these from the browser, so
 * EVERY action except sign-in checks the session first. Next.js also refuses calls
 * that come from another website.
 */
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  FAILED_LOGIN_MINUTES, MAX_FAILED_LOGINS, SESSION_COOKIE, SESSION_HOURS, adminPassword, createSession, isValidSession, sameSecret,
} from "@/lib/admin/auth";
import { readPriceForm } from "@/lib/admin/priceForm";
import { PRICES_TAG } from "@/lib/pricing/storedPricingSource";
import { LATEST_SNAPSHOT } from "@/lib/pricing/verifiedSnapshotSource";
import { ADAPTERS } from "@/lib/rates/adapters";
import { sendAlert } from "@/lib/rates/alert";
import { getDb } from "@/lib/rates/db";
import { overlayPrices, shownPrice } from "@/lib/rates/overlay";
import { runRefresh } from "@/lib/rates/refresh";
import {
  decideReview, ensureSchema, latestPublished, recentFailedLogins, recordLogin, savePrice, setIntegrationDisabled, withdrawPrice,
} from "@/lib/rates/store";
import { checkPrice } from "@/lib/rates/validate";

export interface ActionState {
  ok: boolean;
  message: string;
}

const COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "strict", path: "/admin" } as const;

async function openAsAdmin() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isValidSession(token, adminPassword())) redirect("/admin");
  return getDb();
}

/** Sends the visitor back to the dashboard with a short message. */
function done(message: string): never {
  redirect(`/admin?done=${encodeURIComponent(message)}`);
}

const recordId = (form: FormData) => {
  const id = Number(form.get("id"));
  return Number.isInteger(id) && id > 0 ? id : 0;
};

export async function signIn(_state: ActionState, form: FormData): Promise<ActionState> {
  const password = adminPassword();
  if (!password) return { ok: false, message: "The admin page is not set up." };
  const db = await getDb();
  await ensureSchema(db);
  if ((await recentFailedLogins(db, FAILED_LOGIN_MINUTES)) >= MAX_FAILED_LOGINS) {
    return { ok: false, message: `Too many wrong passwords. Try again in ${FAILED_LOGIN_MINUTES} minutes.` };
  }
  const correct = sameSecret(String(form.get("password") ?? ""), password);
  await recordLogin(db, correct);
  if (!correct) return { ok: false, message: "Wrong password." };
  (await cookies()).set(SESSION_COOKIE, createSession(password), { ...COOKIE_OPTIONS, maxAge: SESSION_HOURS * 3600 });
  redirect("/admin");
}

export async function signOut(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, "", { ...COOKIE_OPTIONS, maxAge: 0 });
  redirect("/admin");
}

export async function addPrice(_state: ActionState, form: FormData): Promise<ActionState> {
  const db = await openAsAdmin();
  const now = new Date();
  const amounts = LATEST_SNAPSHOT.amountChecks?.map((check) => check.amountUsd) ?? [];
  const input = readPriceForm(form, amounts, now);
  if (!input.ok) return { ok: false, message: input.error };

  const shown = overlayPrices(LATEST_SNAPSHOT, await latestPublished(db));
  const verdict = checkPrice(input.price, { previous: shownPrice(shown, input.price), origin: "hand", now });
  if (verdict.status === "invalid") return { ok: false, message: verdict.reason };
  const reason = "reason" in verdict ? verdict.reason : null;
  const saved = await savePrice(db, input.price, { origin: "hand", status: verdict.status, reason });
  if (!saved) return { ok: false, message: "That exact price is already saved." };
  if (saved.status !== "published") {
    return { ok: true, message: `Saved, but not on the site yet: ${reason} Reload the page to approve or reject it under "To review".` };
  }
  revalidateTag(PRICES_TAG);
  return { ok: true, message: `Published: ${saved.providerId}, $${saved.amountUsd}, ${saved.exchangeRate} with a $${saved.feeUsd.toFixed(2)} fee.` };
}

export async function approvePrice(form: FormData): Promise<void> {
  const db = await openAsAdmin();
  const changed = await decideReview(db, recordId(form), "published");
  if (changed) revalidateTag(PRICES_TAG);
  done(changed ? "Price approved." : "That price was already decided.");
}

export async function rejectPrice(form: FormData): Promise<void> {
  const db = await openAsAdmin();
  done((await decideReview(db, recordId(form), "rejected")) ? "Price rejected." : "That price was already decided.");
}

export async function takeDownPrice(form: FormData): Promise<void> {
  const db = await openAsAdmin();
  const changed = await withdrawPrice(db, recordId(form));
  if (changed) revalidateTag(PRICES_TAG);
  done(changed ? "Price taken off the site. The one before it shows again." : "That price was not on the site.");
}

export async function toggleIntegration(form: FormData): Promise<void> {
  const db = await openAsAdmin();
  const adapter = ADAPTERS.find((a) => a.providerId === form.get("provider"));
  if (!adapter) done("Unknown integration.");
  const disable = form.get("turn") === "off";
  await setIntegrationDisabled(db, adapter.providerId, disable);
  done(`${adapter.providerId} is ${disable ? "turned off" : "turned on"}.`);
}

export async function refreshNow(): Promise<void> {
  const db = await openAsAdmin();
  const report = await runRefresh({ db, trigger: "manual", alert: sendAlert });
  if (report.outcomes.some((outcome) => outcome.published > 0)) revalidateTag(PRICES_TAG);
  if (!report.ran) done("Another refresh is already running.");
  done(report.outcomes.map((o) => `${o.providerId}: ${o.result}, ${o.message}`).join(". ") || "No integration is switched on.");
}
