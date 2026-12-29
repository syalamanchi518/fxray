import { Backdrop } from "./Backdrop";

/** Shared layout for text-heavy pages (methodology, about, privacy, feedback). */
interface PageShellProps {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}

export function PageShell({ title, intro, children }: PageShellProps) {
  return (
    <div className="relative isolate mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Wider than this narrow column on purpose: it spans the whole window. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 mx-[calc(50%-50vw)] h-[34rem] overflow-hidden">
        <Backdrop />
      </div>
      <h1 className="enter-up display text-4xl sm:text-6xl">{title}</h1>
      {intro && (
        <div className="enter-up mt-4 text-lg leading-8 text-ink-700" style={{ "--delay": "90ms" } as React.CSSProperties}>
          {intro}
        </div>
      )}
      <div className="prose-page mt-8">{children}</div>
    </div>
  );
}

/** A formula shown in a monospace box. */
export function Formula({ children }: { children: React.ReactNode }) {
  return (
    <pre className="my-4 overflow-x-auto rounded-xl border border-ink-200 bg-ink-50 px-4 py-3 font-mono text-sm leading-6 text-ink-900">
      {children}
    </pre>
  );
}
