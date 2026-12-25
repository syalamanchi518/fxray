/** Site-wide settings. Rename the product here and it changes everywhere. */
// "FXray" = FX (foreign exchange) + x-ray: the site sees through hidden exchange-rate markups.
export const SITE_NAME = "FXray";
export const SITE_TAGLINE = "Compare US to India money transfers and see what your family actually receives.";

export const NAV_LINKS = [
  { href: "/compare", label: "Compare" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
  { href: "/feedback", label: "Feedback" },
] as const;
