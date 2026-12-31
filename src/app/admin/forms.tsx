"use client";
import { useActionState, useState } from "react";
import { type ActionState, addPrice, signIn } from "./actions";

const START: ActionState = { ok: true, message: "" };
const fieldClass = "field mt-1 w-full rounded-lg px-3 py-2";
const labelClass = "block text-sm font-medium text-ink-800";

function Result({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-700!"}`}>
      {state.message}
    </p>
  );
}

export function SignInForm() {
  const [state, action, busy] = useActionState(signIn, START);
  return (
    <form action={action} className="card mt-6 space-y-4 p-6">
      <label className={labelClass}>
        Password
        <input name="password" type="password" autoComplete="current-password" required className={fieldClass} />
      </label>
      <Result state={state} />
      <button disabled={busy} className="btn-primary px-6 py-3">{busy ? "Checking..." : "Sign in"}</button>
    </form>
  );
}

interface PriceFormProps {
  amounts: number[];
  providers: { id: string; name: string }[];
}

export function PriceForm({ amounts, providers }: PriceFormProps) {
  const [state, action, busy] = useActionState(addPrice, START);
  // React clears a form after sending it. Keeping these here means a typing mistake doesn't lose the rest.
  const [values, setValues] = useState<Record<string, string>>({
    provider: "", amount: String(amounts[0] ?? ""), rateType: "standard", rate: "", fee: "", market: "", minutesAgo: "0", conditions: "",
  });
  const bind = (name: string) => ({
    name,
    value: values[name],
    onChange: (event: { target: { value: string } }) => setValues((all) => ({ ...all, [name]: event.target.value })),
    className: fieldClass,
  });
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className={labelClass}>
          Provider
          <select {...bind("provider")} required>
            <option value="">Choose</option>
            {providers.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className={labelClass}>
          Amount
          <select {...bind("amount")}>{amounts.map((a) => <option key={a} value={a}>${a.toLocaleString("en-US")}</option>)}</select>
        </label>
        <label className={labelClass}>
          Who gets it
          <select {...bind("rateType")}>
            <option value="standard">Everyone (regular)</option>
            <option value="promo">New customers (promotion)</option>
          </select>
        </label>
        <label className={labelClass}>
          Read how many minutes ago
          <input {...bind("minutesAgo")} inputMode="numeric" required />
        </label>
        <label className={labelClass}>
          Rate (INR for $1)
          <input {...bind("rate")} inputMode="decimal" placeholder="93.5633" autoComplete="off" required />
        </label>
        <label className={labelClass}>
          Fee in dollars
          <input {...bind("fee")} inputMode="decimal" placeholder="6.85" autoComplete="off" required />
        </label>
        <label className={labelClass}>
          Market rate now (Xe)
          <input {...bind("market")} inputMode="decimal" placeholder="93.5780" autoComplete="off" required />
        </label>
        <label className={labelClass}>
          Promotion rules
          <input {...bind("conditions")} placeholder="First transfer only" maxLength={200} disabled={values.rateType !== "promo"} />
        </label>
      </div>
      <label className="flex items-start gap-2 text-sm text-ink-800">
        <input type="checkbox" name="confirmed" required className="mt-1" />
        I read this on the provider&apos;s own page or app, for a bank payment to a bank account in India.
      </label>
      <Result state={state} />
      <button disabled={busy} className="btn-primary px-6 py-3">{busy ? "Saving..." : "Save price"}</button>
    </form>
  );
}
