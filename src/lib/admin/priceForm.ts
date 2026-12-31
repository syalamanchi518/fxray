/** Turns the admin price form into a price, or explains what is wrong. Pure, so it can be tested. */
import { PROVIDER_LIST } from "../providers";
import type { CollectedPrice } from "../rates/types";

export type PriceFormResult = { ok: true; price: CollectedPrice } | { ok: false; error: string };

const number = (value: FormDataEntryValue | null) => {
  const text = String(value ?? "").trim().replace(/[$₹,]/g, "");
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : null;
};

export function readPriceForm(form: FormData, amounts: number[], now: Date): PriceFormResult {
  const provider = PROVIDER_LIST.find((p) => p.id === form.get("provider"));
  if (!provider) return { ok: false, error: "Choose a provider." };
  const amountUsd = number(form.get("amount"));
  if (amountUsd === null || !amounts.includes(amountUsd)) return { ok: false, error: "Choose one of the checked amounts." };
  const rateType = form.get("rateType");
  if (rateType !== "standard" && rateType !== "promo") return { ok: false, error: "Choose regular or new-customer." };
  const exchangeRate = number(form.get("rate"));
  if (exchangeRate === null) return { ok: false, error: "Enter the rate, for example 93.5633." };
  const feeUsd = number(form.get("fee"));
  if (feeUsd === null) return { ok: false, error: "Enter the fee. Type 0 if there is none." };
  const marketRate = number(form.get("market"));
  if (marketRate === null) return { ok: false, error: "Enter the market rate you read at the same time (from Xe)." };
  const minutesAgo = number(form.get("minutesAgo"));
  if (minutesAgo === null) return { ok: false, error: "Enter how many minutes ago you read it. Type 0 for just now." };
  const conditions = String(form.get("conditions") ?? "").trim().slice(0, 200);
  if (rateType === "promo" && !conditions) return { ok: false, error: "Say who gets the promotion." };
  if (form.get("confirmed") !== "on") return { ok: false, error: "Tick the box to confirm what you read." };
  return {
    ok: true,
    price: {
      providerId: provider.id,
      amountUsd,
      rateType,
      exchangeRate,
      feeUsd,
      marketRate,
      paymentMethod: "ach",
      checkedAt: new Date(now.getTime() - minutesAgo * 60_000).toISOString(),
      conditions: conditions || undefined,
    },
  };
}
