import Link from "next/link";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";
import { LogoMark } from "./Logo";

const LINKS = [
  { href: "/trends", label: "How prices changed" },
  { href: "/whats-new", label: "What's new" },
  { href: "/methodology", label: "Methodology" },
  { href: "/privacy", label: "Privacy" },
  { href: "/about", label: "About" },
  { href: "/feedback", label: "Send feedback" },
];

/** Dark in both themes. */
export function SiteFooter() {
  return (
    <footer className="night relative overflow-hidden">
      <div aria-hidden="true" className="h-px bg-linear-to-r from-transparent via-violet-400 to-transparent shadow-[0_0_30px_4px_rgb(139_92_246/0.6)]" />
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 text-sm text-violet-200/80 sm:px-6 md:grid-cols-[2fr_1fr] md:gap-16">
        <div className="space-y-3">
          <p className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white">
            <LogoMark className="h-7 w-7" />
            {SITE_NAME}
          </p>
          <p>
            An independent comparison project. Not affiliated with, endorsed by, or paid by any provider listed.
            Provider names are used only to identify them. MoneyGram and the Arrow are marks of MoneyGram, shown with permission.
          </p>
          <p>
            Prices shown were checked by hand on the date stated with each comparison. They are not live. Always
            confirm the final amount on the provider&apos;s own website before sending money.
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  className="underline decoration-transparent underline-offset-4 transition-colors hover:text-white hover:decoration-violet-400"
                  href={link.href}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6">
            Questions?{" "}
            <a
              className="font-semibold text-white underline decoration-violet-400 underline-offset-4 transition-colors hover:text-violet-200"
              href={`mailto:${CONTACT_EMAIL}`}
            >
              {CONTACT_EMAIL}
            </a>
          </p>
        </nav>
      </div>
    </footer>
  );
}
