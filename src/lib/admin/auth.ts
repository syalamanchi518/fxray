/**
 * Admin sign-in with one password (ADMIN_PASSWORD, server only).
 *
 * After signing in, the browser holds a cookie with an expiry time and a signature.
 * Only the server can make a valid signature, because the key comes from the password.
 * Changing the password therefore signs everyone out.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "fxray-admin";
export const SESSION_HOURS = 8;
export const MIN_PASSWORD_LENGTH = 16;
/** After this many wrong passwords in 15 minutes, sign-in stops for everyone until they are 15 minutes old. */
export const MAX_FAILED_LOGINS = 10;
export const FAILED_LOGIN_MINUTES = 15;

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Takes the same time however many characters match, so timing gives nothing away. */
export const sameSecret = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

/** A short or missing password means there is no admin page at all. */
export function adminPassword(env: Record<string, string | undefined> = process.env): string | null {
  const password = env.ADMIN_PASSWORD ?? "";
  return password.length >= MIN_PASSWORD_LENGTH ? password : null;
}

const sign = (expires: string, password: string) =>
  createHmac("sha256", `fxray-admin-session:${password}`).update(expires).digest("hex");

export function createSession(password: string, now = Date.now()): string {
  const expires = String(now + SESSION_HOURS * 3_600_000);
  return `${expires}.${sign(expires, password)}`;
}

export function isValidSession(token: string | undefined, password: string | null, now = Date.now()): boolean {
  if (!token || !password) return false;
  const [expires, signature, ...rest] = token.split(".");
  if (!expires || !signature || rest.length > 0 || !/^\d+$/.test(expires)) return false;
  return sameSecret(signature, sign(expires, password)) && Number(expires) > now;
}
