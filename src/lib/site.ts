/** Site-wide settings. Rename the product here and it changes everywhere. */
// "FXray" = FX (foreign exchange) + x-ray: the site sees through hidden exchange-rate markups.
export const SITE_NAME = "FXray";
/** The main address. fxray.vercel.app shows the same site, so pages name this one as the original. */
export const SITE_URL = "https://fxray.org";
export const SITE_TAGLINE = "Compare US to India money transfers and see what your family actually receives.";

/** Public address for questions and corrections. Shown on the About and Privacy pages and in the footer. */
export const CONTACT_EMAIL = "contact@fxray.org";

export const NAV_LINKS = [
  { href: "/compare", label: "Compare" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
  { href: "/feedback", label: "Feedback" },
] as const;
