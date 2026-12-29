/**
 * The root layout wraps EVERY page. Whatever page the URL points to is passed
 * in as `children` and rendered between the header and the footer.
 */
import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { GlowTracker } from "@/components/GlowTracker";
import { VercelAnalytics } from "@/components/VercelAnalytics";

import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // "./" means "this page": each page tells search engines its fxray.org address is the main one.
  alternates: { canonical: "./" },
  title: { default: `${SITE_NAME}: Compare US to India Money Transfers`, template: `%s | ${SITE_NAME}` },
  description: `${SITE_TAGLINE} Compare exchange rates, fees, markups and delivery times. Prices are checked by hand on a known date, not live.`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:shadow"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1 overflow-x-clip">
          {children}
        </main>
        <SiteFooter />
        <GlowTracker />
        <VercelAnalytics />
      </body>
    </html>
  );
}
