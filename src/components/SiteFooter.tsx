import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-navy-100 bg-navy-50">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm text-navy-600 sm:px-6 md:grid-cols-[2fr_1fr]">
        <div className="space-y-2">
          <p className="font-semibold text-navy-900">{SITE_NAME}</p>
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
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-navy-900 hover:decoration-emerald-600" href="/trends">
                How prices changed
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-navy-900 hover:decoration-emerald-600" href="/whats-new">
                What&apos;s new
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-navy-900 hover:decoration-emerald-600" href="/methodology">
                Methodology
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-navy-900 hover:decoration-emerald-600" href="/privacy">
                Privacy
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-navy-900 hover:decoration-emerald-600" href="/about">
                About
              </Link>
            </li>
            <li>
              <Link className="underline decoration-transparent underline-offset-4 transition-colors hover:text-navy-900 hover:decoration-emerald-600" href="/feedback">
                Send feedback
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
