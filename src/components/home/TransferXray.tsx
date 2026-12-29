"use client";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { ProviderBadge } from "@/components/compare/ProviderBadge";
import { formatInr, formatRate, formatUsd } from "@/lib/format";
import { MOTION_EASE, prefersReducedMotion } from "@/lib/motion";
import type { ProviderId } from "@/lib/types";

export interface XrayTransfer {
  providerId: ProviderId;
  name: string;
  sendUsd: number;
  feeUsd: number;
  rateUsd: number;
  totalUsd: number;
  exchangeRate: number;
  inrReceived: number;
}

/**
 * One real transfer shown twice in the same place: as an ordinary receipt, and
 * as FXray sees it. The beam uncovers the second one from the top down.
 * The X-ray version holds every number, and it is what screen readers hear.
 */
export function TransferXray({ transfers, marketRate }: { transfers: XrayTransfer[]; marketRate: number }) {
  const [chosen, setChosen] = useState(0);
  const [depth, setDepth] = useState(100);
  const panelRef = useRef<HTMLDivElement>(null);
  const sweep = useRef(0);
  const transfer = transfers[chosen];

  /** Runs the beam from top to bottom once. */
  function scan() {
    cancelAnimationFrame(sweep.current);
    if (prefersReducedMotion()) return setDepth(100);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1100));
      setDepth(100 * (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2));
      if (t < 1) sweep.current = requestAnimationFrame(step);
    };
    sweep.current = requestAnimationFrame(step);
  }

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || prefersReducedMotion()) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        scan();
      },
      { threshold: 0.6 },
    );
    observer.observe(panel);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(sweep.current);
    };
  }, []);

  function choose(index: number) {
    setChosen(index);
    scan();
    if (!prefersReducedMotion()) {
      panelRef.current?.animate({ opacity: [0.5, 1] }, { duration: 260, easing: MOTION_EASE });
    }
  }

  const better = transfer.rateUsd < 0;
  const rows: { label: string; plain: string; seen: string; tone?: "fee" | "rate" | "good" }[] = [
    { label: "You pay", plain: formatUsd(transfer.sendUsd), seen: formatUsd(transfer.sendUsd) },
    { label: "Fee", plain: formatUsd(transfer.feeUsd), seen: formatUsd(transfer.feeUsd), tone: "fee" },
    {
      label: "Exchange rate",
      plain: formatRate(transfer.exchangeRate),
      seen: `${formatRate(transfer.exchangeRate)} vs. ${formatRate(marketRate)} market`,
    },
    {
      label: "Cost inside the rate",
      plain: "Not listed as a fee",
      seen: better ? `${formatUsd(-transfer.rateUsd)} better than market` : formatUsd(transfer.rateUsd),
      tone: better ? "good" : "rate",
    },
    {
      label: "Real cost",
      plain: "?",
      seen: transfer.totalUsd < 0 ? "None" : formatUsd(transfer.totalUsd),
      tone: transfer.totalUsd <= 0 ? "good" : undefined,
    },
  ];
  const tones = { fee: "text-violet-300", rate: "text-[#fcd34d]", good: "text-emerald-300" };

  return (
    <div>
      <div role="group" aria-label="Choose a provider to X-ray" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {transfers.map((t, index) => (
          <button
            key={t.providerId}
            type="button"
            aria-pressed={index === chosen}
            onClick={() => choose(index)}
            className="chip flex shrink-0 items-center gap-2 rounded-xl py-1.5 pl-1.5 pr-3 text-sm font-semibold"
          >
            <ProviderBadge providerId={t.providerId} />
            {t.name}
          </button>
        ))}
      </div>

      <div className="viewfinder mx-2.5 mt-5 sm:mx-0 sm:mt-6">
        <span aria-hidden="true" className="corners" />
        <div
          ref={panelRef}
          className="relative overflow-hidden rounded-2xl shadow-2xl"
          style={{ "--depth": `${depth}%` } as CSSProperties}
          onPointerMove={(event) => {
            if (event.pointerType !== "mouse" || prefersReducedMotion()) return;
            cancelAnimationFrame(sweep.current);
            const box = event.currentTarget.getBoundingClientRect();
            setDepth(Math.min(100, Math.max(0, ((event.clientY - box.top) / box.height) * 100)));
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") scan();
          }}
        >
          <div aria-hidden="true" className="receipt px-5 py-5 sm:px-8 sm:py-7">
            <Sheet title="The receipt" name={transfer.name} rows={rows.map((r) => ({ label: r.label, value: r.plain, faint: r.plain.startsWith("Not") }))} total={formatInr(transfer.inrReceived)} />
          </div>
          <div className="xray absolute inset-0 px-5 py-5 sm:px-8 sm:py-7">
            <Sheet title="Under X-ray" name={transfer.name} rows={rows.map((r) => ({ label: r.label, value: r.seen, className: r.tone && tones[r.tone] }))} total={formatInr(transfer.inrReceived)} />
          </div>
          <span aria-hidden="true" className="xray-beam" />
        </div>
      </div>
      <label className="mt-5 flex items-center gap-4 text-sm font-semibold text-ink-700">
        <span className="whitespace-nowrap">Scan depth</span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(depth)}
          onChange={(event) => {
            cancelAnimationFrame(sweep.current);
            setDepth(Number(event.target.value));
          }}
          className="slider w-full"
        />
      </label>
    </div>
  );
}

interface SheetProps {
  title: string;
  name: string;
  rows: { label: string; value: string; faint?: boolean; className?: string }[];
  total: string;
}

/** Both versions use this, so every line sits in exactly the same place. */
function Sheet({ title, name, rows, total }: SheetProps) {
  return (
    <>
      <p className="flex items-baseline justify-between gap-4 text-sm font-semibold">
        <span>{title}</span>
        <span className="opacity-75">{name}</span>
      </p>
      <dl className="mt-3 text-[0.95rem]">
        {rows.map((row) => (
          <div key={row.label} className="flex h-9 items-center justify-between gap-3 border-t border-current/15 sm:h-12">
            <dt className="opacity-80">{row.label}</dt>
            <dd className={`text-right font-semibold tabular-nums ${row.faint ? "opacity-65" : ""} ${row.className ?? ""}`}>{row.value}</dd>
          </div>
        ))}
        <div className="flex h-16 items-center sm:h-20 justify-between gap-3 border-t-2 border-current/40">
          <dt className="font-semibold">Arrives in India</dt>
          <dd className="text-2xl font-extrabold tabular-nums tracking-tight sm:text-4xl">{total}</dd>
        </div>
      </dl>
    </>
  );
}
