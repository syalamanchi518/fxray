import type { RateAdapter } from "./types";
import { wiseAdapter } from "./wise";

/** Every integration that exists. Providers not listed here are checked by hand. */
export const ADAPTERS: RateAdapter[] = [wiseAdapter];

/** Off unless its own switch is exactly "true", so nothing starts by accident. */
export const isSwitchedOn = (adapter: RateAdapter, env: Record<string, string | undefined> = process.env) =>
  env[adapter.switchName] === "true";
