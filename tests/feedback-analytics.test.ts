import { describe, expect, it } from "vitest";
import { validateFeedback } from "@/lib/feedback";
import { amountBucket } from "@/lib/analytics";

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
