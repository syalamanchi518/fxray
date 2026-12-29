import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { MainNav } from "./MainNav";

/**
 * A component is a function that returns a piece of the page (written in JSX,
 * which looks like HTML inside TypeScript). This one has no inputs, so it
 * renders the same header everywhere.
 *
 * <Link> is Next.js's version of <a>: it switches pages without a full reload.
 */
export function SiteHeader() {
  return (
    <header className="enter-down relative z-10 border-b border-navy-100 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2 text-lg font-semibold tracking-tight text-navy-900">
          <span aria-hidden="true" className="inline-block h-6 w-6 rounded-md bg-navy-900 transition-transform duration-300 ease-spring motion-safe:group-hover:rotate-12">
            <span className="m-1.5 block h-3 w-3 rounded-sm bg-linear-to-br from-brand-emerald to-brand-blue" />
          </span>
          {SITE_NAME}
        </Link>
        <MainNav />
      </div>
    </header>
  );
}
