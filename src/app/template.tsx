/** Unlike layout.tsx, a template is rebuilt on every page change, so each new page fades in. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
