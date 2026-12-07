/** Shared layout for text-heavy pages (methodology, about, privacy, feedback). */
interface PageShellProps {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}

export function PageShell({ title, intro, children }: PageShellProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-navy-950">{title}</h1>
      {intro && <div className="mt-3 text-lg leading-8 text-navy-600">{intro}</div>}
      <div className="prose-page mt-8">{children}</div>
    </div>
  );
}

/** A formula shown in a monospace box. */
export function Formula({ children }: { children: React.ReactNode }) {
  return (
    <pre className="my-4 overflow-x-auto rounded-lg border border-navy-100 bg-navy-50 px-4 py-3 font-mono text-sm leading-6 text-navy-900">
      {children}
    </pre>
  );
}
