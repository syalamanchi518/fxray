import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="relative bg-navy-900">
      <div aria-hidden="true" className="h-1 bg-linear-to-r from-brand-emerald via-brand-teal to-brand-blue" />
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-navy-200 sm:px-6 md:grid-cols-[2fr_1fr]">
        <div className="space-y-2">
          <p className="font-semibold text-white">{SITE_NAME}</p>
          <p>
            An independent comparison project. Not affiliated with, endorsed by, or paid by any provider listed.
            Provider names are used only to identify them.
          </p>
          <p>
            Prices shown were checked by hand on the date stated with each comparison. They are not live. Always
            confirm the final amount on the provider&apos;s own website before sending money.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="space-y-2">
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-brand-emerald" href="/trends">
                How prices changed
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-brand-emerald" href="/whats-new">
                What&apos;s new
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-brand-emerald" href="/methodology">
                Methodology
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-brand-emerald" href="/privacy">
                Privacy
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-brand-emerald" href="/about">
                About
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-brand-emerald" href="/feedback">
                Send feedback
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
