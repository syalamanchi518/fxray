import type { CSSProperties } from "react";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";
import { LogoMark } from "./Logo";
import { MainNav } from "./MainNav";
import { ThemeToggle } from "./ThemeToggle";

/**
 * A component is a function that returns a piece of the page (written in JSX,
 * which looks like HTML inside TypeScript). This one has no inputs, so it
 * renders the same header everywhere.
 *
 * <Link> is Next.js's version of <a>: it switches pages without a full reload.
 */
export function SiteHeader() {
  return (
    <header
      className="enter-up relative z-30 border-b border-ink-100 bg-canvas/80 backdrop-blur-xl md:sticky md:top-0"
      style={{ "--delay": "200ms" } as CSSProperties}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 sm:px-6">
        <Link href="/" className="logo flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-ink-950">
          <LogoMark />
          {SITE_NAME}
        </Link>
        <div className="order-3 -mx-2.5 w-[calc(100%+1.25rem)] sm:order-none sm:mx-0 sm:ml-auto sm:w-auto">
          <MainNav />
        </div>
        <div className="ml-auto sm:ml-0">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
