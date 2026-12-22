import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/feedback/route";
import { quickAnswerText, validateFeedback } from "@/lib/feedback";
import { amountBucket } from "@/lib/analytics";
import { deliverFeedback, sheetSafe, toFeedbackRecord } from "@/lib/feedbackDelivery";
import { prepareAnalyticsEvent, scrubAnalyticsUrl } from "@/lib/analyticsPrivacy";

describe("validateFeedback", () => {
  const valid = { category: "accuracy", message: "The fee for Ria looks out of date.", email: "", website: "" };

  it("accepts a valid message with no email", () => {
    const result = validateFeedback(valid);
    expect(result).toEqual({ ok: true, value: { category: "accuracy", message: valid.message, email: null } });
  });

  it("accepts an optional email and trims whitespace", () => {
    const result = validateFeedback({ ...valid, email: "  someone@example.com " });
    expect(result.ok && result.value.email).toBe("someone@example.com");
  });

  it("rejects short messages, unknown topics and malformed emails", () => {
    const result = validateFeedback({ category: "bogus", message: "short", email: "not-an-email" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual(["category", "email", "message"]);
    }
  });

  it("rejects submissions where the hidden honeypot field is filled in", () => {
    expect(validateFeedback({ ...valid, website: "http://spam.example" }).ok).toBe(false);
  });
});

describe("one-tap answer", () => {
  it("saves only fixed text for the two allowed answers", () => {
    expect(quickAnswerText({ answer: "yes" })).toBe("Helpful: yes");
    expect(quickAnswerText({ answer: "no", testing: false })).toBe("Helpful: not really");
  });

  it("labels the maintainer's own taps", () => {
    expect(quickAnswerText({ answer: "yes", testing: true })).toBe("Helpful: yes (maintainer testing)");
  });

  it("rejects anything else", () => {
    for (const answer of ["maybe", "=IMPORTXML(1)", "", null, true, undefined]) {
      expect(quickAnswerText({ answer })).toBeNull();
    }
  });
});

describe("POST /api/feedback", () => {
  const post = (body: unknown) =>
    POST(new Request("http://localhost/api/feedback", { method: "POST", body: JSON.stringify(body) }));

  beforeEach(() => {
    vi.stubEnv("FEEDBACK_WEBHOOK_URL", "https://script.example/exec");
    vi.stubEnv("FEEDBACK_WEBHOOK_SECRET", "test-only");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("saves a one-tap answer without the amount or an email", async () => {
    const f = vi.fn(async (_url: string, _init: RequestInit) => new Response(JSON.stringify({ ok: true })));
    vi.stubGlobal("fetch", f);
    expect((await post({ answer: "no", amount: 1000 })).status).toBe(200);
    const row = JSON.parse(String(f.mock.calls[0][1].body));
    expect(row).toMatchObject({ category: "quick-answer", message: "Helpful: not really", email: "" });
    expect(Object.keys(row).sort()).toEqual(["category", "email", "message", "receivedAt", "secret"]);
  });

  it("never says saved when the sheet refused it", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: false }))));
    expect((await post({ answer: "yes" })).status).toBe(503);
  });

  it("rejects bad answers and still checks written messages", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect((await post({ answer: "maybe" })).status).toBe(400);
    expect((await post(null)).status).toBe(400);
    expect((await post({ category: "accuracy", message: "short" })).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });
});

describe("amountBucket", () => {
  it("groups amounts into coarse ranges so exact amounts are never sent", () => {
    expect(amountBucket(50)).toBe("0-99");
    expect(amountBucket(100)).toBe("100-249");
    expect(amountBucket(1200)).toBe("1000-2499");
    expect(amountBucket(50_000)).toBe("25000+");
  });

  it("labels invalid amounts", () => {
    expect(amountBucket(0)).toBe("invalid");
    expect(amountBucket(-5)).toBe("invalid");
    expect(amountBucket(Number.NaN)).toBe("invalid");
  });
});


describe("saving feedback to the Google Sheet", () => {
  const record = toFeedbackRecord(
    { category: "accuracy", message: "Ria's fee looks off", email: null },
    new Date("2026-12-20T15:00:00Z"),
  );

  /** A stand-in for fetch, so tests never touch the network. */
  function fakeFetch(status: number, body: unknown) {
    return vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  }

  it("builds a row with a timestamp and no email when none was given", () => {
    expect(record).toEqual({
      receivedAt: "2026-12-20T15:00:00.000Z",
      category: "accuracy",
      message: "Ria's fee looks off",
      email: "",
    });
  });

  it("stops text that starts like a formula from running in the Sheet", () => {
    expect(sheetSafe("=IMPORTXML(1)")).toBe("'=IMPORTXML(1)");
    expect(sheetSafe("+1")).toBe("'+1");
    expect(sheetSafe("-x")).toBe("'-x");
    expect(sheetSafe("@me")).toBe("'@me");
    expect(sheetSafe("Looks great")).toBe("Looks great");
  });

  it("reports not-configured when the address or secret is missing", async () => {
    const f = fakeFetch(200, { ok: true });
    expect(await deliverFeedback(record, { url: "", secret: "s" }, f)).toBe("not-configured");
    expect(await deliverFeedback(record, { url: "https://x", secret: undefined }, f)).toBe("not-configured");
    expect(f).not.toHaveBeenCalled();
  });

  it("sends the row with the secret and reports saved when the script says ok", async () => {
    const f = fakeFetch(200, { ok: true });
    expect(await deliverFeedback(record, { url: "https://script.example/exec", secret: "s3cret" }, f)).toBe("saved");
    const [, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(JSON.parse(init.body)).toMatchObject({ message: "Ria's fee looks off", secret: "s3cret" });
  });

  it("reports failed for a wrong secret, an HTTP error or a network error", async () => {
    const cfg = { url: "https://script.example/exec", secret: "s" };
    expect(await deliverFeedback(record, cfg, fakeFetch(200, { ok: false }))).toBe("failed");
    expect(await deliverFeedback(record, cfg, fakeFetch(500, {}))).toBe("failed");
    const broken = vi.fn(async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect(await deliverFeedback(record, cfg, broken)).toBe("failed");
  });
});

describe("Vercel Analytics privacy rules", () => {
  it("removes the amount and anything else after ? or # from addresses", () => {
    expect(scrubAnalyticsUrl("https://fxray.example/compare?amount=1000")).toBe("https://fxray.example/compare");
    expect(scrubAnalyticsUrl("https://fxray.example/methodology#data")).toBe("https://fxray.example/methodology");
    expect(scrubAnalyticsUrl("https://fxray.example/")).toBe("https://fxray.example/");
  });

  it("sends scrubbed page views for real visitors and nothing for the maintainer's tests", () => {
    const event = { type: "pageview" as const, url: "https://fxray.example/compare?amount=2500" };
    expect(prepareAnalyticsEvent(event, "organic")).toEqual({ type: "pageview", url: "https://fxray.example/compare" });
    expect(prepareAnalyticsEvent(event, "internal-testing")).toBeNull();
  });
});
