/**
 * BACKEND: GET /api/quotes?amount=1000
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
import { getPricingSource } from "@/lib/pricing";
import { fetchMarketReference } from "@/lib/marketRate";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = parseAmount(url.searchParams.get("amount"));

  // 400 = "Bad Request": the caller sent something invalid.
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    // Load the prices and today's market rate at the same time.
    const [snapshot, marketReference] = await Promise.all([
      getPricingSource().getSnapshot("USD-INR"),
      fetchMarketReference(),
    ]);
    const comparison = { ...buildComparison(parsed.amountUsd, snapshot), marketReference };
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
