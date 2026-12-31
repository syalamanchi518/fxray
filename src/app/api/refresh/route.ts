/**
 * BACKEND: POST /api/refresh
 *
 * The scheduler calls this every 15 minutes to collect automatic prices. It needs
 * the header "Authorization: Bearer <CRON_SECRET>", so nobody else can start a refresh.
 * If no integration is switched on it stops at once, without waking the database.
 */
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { sameSecret } from "@/lib/admin/auth";
import { PRICES_TAG } from "@/lib/pricing/storedPricingSource";
import { ADAPTERS, isSwitchedOn } from "@/lib/rates/adapters";
import { sendAlert } from "@/lib/rates/alert";
import { getDb } from "@/lib/rates/db";
import { runRefresh } from "@/lib/rates/refresh";
import { ensureSchema } from "@/lib/rates/store";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization") ?? "";
  if (!secret || secret.length < 16 || !sameSecret(header, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }
  if (!ADAPTERS.some((adapter) => isSwitchedOn(adapter))) {
    return NextResponse.json({ ran: false, reason: "No integration is switched on." });
  }
  try {
    const db = await getDb();
    await ensureSchema(db);
    const report = await runRefresh({ db, trigger: "schedule", alert: sendAlert });
    if (report.outcomes.some((outcome) => outcome.published > 0)) revalidateTag(PRICES_TAG);
    // An error status makes the failure visible in the scheduler's own history too.
    const failed = report.outcomes.some((outcome) => outcome.result === "failed");
    return NextResponse.json(report, { status: failed ? 500 : 200 });
  } catch (error) {
    console.error("[refresh] could not run:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "The refresh could not run." }, { status: 500 });
  }
}
