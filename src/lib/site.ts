/** Site-wide settings. Rename the product here and it changes everywhere. */
// "Tarazu" is Hindi/Urdu for a weighing scale: the site weighs providers against each other.
export const SITE_NAME = "Tarazu";
export const SITE_TAGLINE = "Compare what your family in India actually receives.";

export const NAV_LINKS = [
  { href: "/compare", label: "Compare" },
  { href: "/methodology", label: "Methodology" },
  { href: "/about", label: "About" },
  { href: "/feedback", label: "Feedback" },
] as const;
