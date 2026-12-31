/**
 * The root layout wraps EVERY page. Whatever page the URL points to is passed
 * in as `children` and rendered between the header and the footer.
 */
import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageScrollBar } from "@/components/PageScrollBar";
import { PointerEffects } from "@/components/PointerEffects";
import { VercelAnalytics } from "@/components/VercelAnalytics";
import { OPENING_SCRIPT } from "@/lib/openingScript";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

// Copied into our own site when it is built, so visitors never contact Google. "latin-ext" has the rupee sign.
const manrope = Manrope({ subsets: ["latin", "latin-ext"], variable: "--font-manrope" });

export const viewport: Viewport = { themeColor: "#07060d" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // "./" means "this page": each page tells search engines its fxray.org address is the main one.
  alternates: { canonical: "./" },
  title: { default: `${SITE_NAME}: Compare US to India Money Transfers`, template: `%s | ${SITE_NAME}` },
  description: `${SITE_TAGLINE} Compare exchange rates, fees, markups and delivery times. Prices are checked by hand on a known date, not live.`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The script may add a theme to <html> before React starts, so React is told to expect a difference.
  return (
    <html lang="en" className={manrope.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: OPENING_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:shadow"
        >
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" className="flex-1 overflow-x-clip">
          {children}
        </main>
        <SiteFooter />
        <PageScrollBar />
        <PointerEffects />
        <VercelAnalytics />
      </body>
    </html>
  );
}
