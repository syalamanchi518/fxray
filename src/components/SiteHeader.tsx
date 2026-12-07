import Link from "next/link";
import { NAV_LINKS, SITE_NAME } from "@/lib/site";

/**
 * A component is a function that returns a piece of the page (written in JSX,
 * which looks like HTML inside TypeScript). This one has no inputs, so it
 * renders the same header everywhere.
 *
 * <Link> is Next.js's version of <a>: it switches pages without a full reload.
 */
export function SiteHeader() {
  return (
    <header className="border-b border-navy-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-navy-900">
          <span aria-hidden="true" className="inline-block h-6 w-6 rounded-md bg-navy-900">
            <span className="m-1.5 block h-3 w-3 rounded-sm bg-emerald-500" />
          </span>
          {SITE_NAME}
        </Link>
        <nav aria-label="Main">
          <ul className="flex flex-wrap items-center gap-1 text-sm">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded-md px-3 py-2 text-navy-700 transition-colors hover:bg-navy-50 hover:text-navy-900"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
