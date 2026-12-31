import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/refresh/route";
import { SESSION_HOURS, adminPassword, createSession, isValidSession, sameSecret } from "@/lib/admin/auth";
import { prepareAnalyticsEvent } from "@/lib/analyticsPrivacy";

const PASSWORD = "test-only-password-1234";
const NOW = 1_800_000_000_000;

describe("admin session", () => {
  const token = createSession(PASSWORD, NOW);

  it("accepts its own session until it runs out", () => {
    expect(isValidSession(token, PASSWORD, NOW + 1)).toBe(true);
    expect(isValidSession(token, PASSWORD, NOW + SESSION_HOURS * 3_600_000)).toBe(false);
  });

  it("refuses changed, made-up or missing sessions", () => {
    const [expires, signature] = token.split(".");
    for (const bad of [undefined, "", "x", `${Number(expires) + 1}.${signature}`, `${expires}.`, `${expires}.${"0".repeat(64)}`, `${token}.x`]) {
      expect(isValidSession(bad, PASSWORD, NOW)).toBe(false);
    }
  });

  it("a new password signs everyone out", () => {
    expect(isValidSession(token, "another-password-5678", NOW)).toBe(false);
    expect(isValidSession(token, null, NOW)).toBe(false);
  });

  it("needs a password of at least 16 characters", () => {
    expect(adminPassword({})).toBeNull();
    expect(adminPassword({ ADMIN_PASSWORD: "short" })).toBeNull();
    expect(adminPassword({ ADMIN_PASSWORD: PASSWORD })).toBe(PASSWORD);
  });

  it("compares secrets of different lengths safely", () => {
    expect(sameSecret("a", "a")).toBe(true);
    expect(sameSecret("a", "aa")).toBe(false);
  });
});

describe("POST /api/refresh", () => {
  afterEach(() => vi.unstubAllEnvs());
  const call = (authorization?: string) =>
    POST(new Request("https://example.test/api/refresh", { method: "POST", headers: authorization ? { authorization } : {} }));

  it("refuses everyone when no secret is set", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    expect((await call()).status).toBe(401);
  });

  it("refuses a wrong secret, and touches no database when nothing is switched on", async () => {
    vi.stubEnv("CRON_SECRET", "test-only-secret-1234");
    vi.stubEnv("DATABASE_URL", "");
    expect((await call("Bearer wrong")).status).toBe(401);
    const allowed = await call("Bearer test-only-secret-1234");
    expect([allowed.status, (await allowed.json()).ran]).toEqual([200, false]);
  });
});

it("leaves the admin page out of the visitor statistics", () => {
  expect(prepareAnalyticsEvent({ url: "https://fxray.org/admin?done=x" }, "organic")).toBeNull();
  expect(prepareAnalyticsEvent({ url: "https://fxray.org/compare" }, "organic")).not.toBeNull();
});
