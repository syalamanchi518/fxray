/**
 * BACKEND: GET /api/quotes?amount=1000   (I want to send $1,000)
 *          GET /api/quotes?receive=50000 (they need to receive ₹50,000)
 *
 * This file runs only on the server (on Vercel, or your computer during
 * `npm run dev`), never in the visitor's browser. The browser asks for a URL,
 * this function answers with JSON, the browser displays it.
 *
 * Why a server endpoint at all, when the prices could live in the browser?
 * Because real pricing will need secret API keys and rate limits, which must
 * never be sent to browsers. Building the endpoint now means the frontend will
 * not change when real data arrives.
 *
 * Try it: run `npm run dev`, then open http://localhost:3000/api/quotes?amount=1000
 */
import { NextResponse } from "next/server";
import { parseAmount } from "@/lib/calc";
import { buildComparison } from "@/lib/compare";
import { buildReverseComparison, inrLimits, parseInrTarget } from "@/lib/reverse";
import { getPricingSource } from "@/lib/pricing";
import { fetchMarketReference } from "@/lib/marketRate";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const receive = url.searchParams.get("receive");
  // 400 = "Bad Request": the caller sent something invalid.
  const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

  const parsed = receive === null ? parseAmount(url.searchParams.get("amount")) : null;
  if (parsed && !parsed.ok) return badRequest(parsed.error);

  try {
    // Load the prices and today's market rate at the same time.
    const [snapshot, marketReference] = await Promise.all([
      getPricingSource().getSnapshot("USD-INR"),
      fetchMarketReference(),
    ]);
    // Too-old prices are left out of the ranking. Demonstration data has no real age.
    const now = snapshot.source === "demo" ? undefined : new Date();
    let comparison;
    if (parsed) {
      comparison = { ...buildComparison(parsed.amountUsd, snapshot, now), marketReference };
    } else {
      // The rupee limits depend on the exchange rate, so they are checked after loading prices.
      const target = parseInrTarget(receive, inrLimits(snapshot.midMarketRate));
      if (!target.ok) return badRequest(target.error);
      comparison = { ...buildReverseComparison(target.targetInr, snapshot, now), marketReference };
    }
    return NextResponse.json(comparison, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    // 500 = "Internal Server Error": something broke on our side. Log details for us,
    // show a plain message to the visitor.
    console.error("[api/quotes] failed", error);
    return NextResponse.json({ error: "Could not load prices right now. Please try again." }, { status: 500 });
  }
}
