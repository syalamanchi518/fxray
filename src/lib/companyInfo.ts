import type { ProviderId } from "./types";

/**
 * App ratings and company background, so nobody has to send money through a name they don't know.
 * None of this affects the ranking.
 *
 * Ratings: Apple's public lookup service (itunes.apple.com/lookup?country=us&id=...), so every
 * provider is measured the same way on the same day. Read them again with each price check.
 * Background: each company's own pages. Where no reliable founding year was found, we give the
 * iPhone app's release date instead of guessing.
 */
export const RATINGS_CHECKED_AT = "2026-12-31T19:18:00Z";

/** Below this many ratings, the average says little, so the number is shown with "only". */
export const FEW_RATINGS = 100;

export interface CompanyInfo {
  appStoreId: number;
  rating: number;
  ratingCount: number;
  since: string;
  /** Who legally moves the money, in the company's own account of it. */
  whoMovesMoney: string;
  sourceUrl: string;
}

export const COMPANY_INFO: Record<ProviderId, CompanyInfo> = {
  wise: {
    appStoreId: 612261027,
    rating: 4.63492,
    ratingCount: 117211,
    since: "Started in 2011",
    whoMovesMoney: "Wise US Inc., a registered money service business. In some states it works through Community Federal Savings Bank.",
    sourceUrl: "https://wise.com/us/",
  },
  remitly: {
    appStoreId: 674258465,
    rating: 4.86447,
    ratingCount: 2913250,
    since: "Started in 2011",
    whoMovesMoney: "Remitly, Inc., a licensed money transmitter (NMLS 1028236).",
    sourceUrl: "https://www.remitly.com/us/en/home/licenses",
  },
  "western-union": {
    appStoreId: 424716908,
    rating: 4.84039,
    ratingCount: 1393415,
    since: "Started in 1851",
    whoMovesMoney: "Western Union's own licensed companies (NMLS 906983 and 906985).",
    sourceUrl: "https://www.westernunion.com/us/en/home.html",
  },
  xoom: {
    appStoreId: 529615515,
    rating: 4.81607,
    ratingCount: 1219092,
    since: "Started in 2001",
    whoMovesMoney: "PayPal, Inc., a licensed money transmitter (NMLS 910457).",
    sourceUrl: "https://www.xoom.com/about",
  },
  ria: {
    appStoreId: 1065921908,
    rating: 4.843,
    ratingCount: 319736,
    since: "Started in 1987",
    whoMovesMoney: "Dandelion Payments, Inc., a licensed money transmitter (NMLS 920968).",
    sourceUrl: "https://www.riamoneytransfer.com/en-us/file-complaint/",
  },
  moneygram: {
    appStoreId: 867619606,
    rating: 4.85606,
    ratingCount: 723837,
    since: "Started in 1940",
    whoMovesMoney: "MoneyGram Payment Systems, Inc., a licensed money transmitter (NMLS 898432).",
    sourceUrl: "https://corporate.moneygram.com/about",
  },
  crobo: {
    appStoreId: 6474628320,
    rating: 4.84974,
    ratingCount: 3128,
    since: "iPhone app since January 2024",
    whoMovesMoney: "Partner companies, including Cybrid. Crobo says it does not hold or move the money itself.",
    sourceUrl: "https://www.crobo.money/tnc",
  },
  lemfi: {
    appStoreId: 1533066809,
    rating: 4.81647,
    ratingCount: 82490,
    since: "iPhone app since October 2020",
    whoMovesMoney: "A licensed US partner institution. LemFi says it is not a bank.",
    sourceUrl: "https://lemfi.com/en-us",
  },
  unplex: {
    appStoreId: 6757145407,
    rating: 3.2069,
    ratingCount: 29,
    since: "iPhone app since March 2026",
    whoMovesMoney: "Partner companies, including Cybrid and Bivo (NMLS 2572288).",
    sourceUrl: "https://unplex.money/",
  },
  xpat: {
    appStoreId: 6738339464,
    rating: 4.62887,
    ratingCount: 582,
    since: "iPhone app since February 2025",
    whoMovesMoney: "Partner companies, including Cross River Bank, Bivo and Cybrid. Xpat says it is not a bank.",
    sourceUrl: "https://xpat.money/licenses",
  },
  "icici-money2india": {
    appStoreId: 1524595805,
    rating: 1.76527,
    ratingCount: 311,
    since: "ICICI Bank started in 1994",
    whoMovesMoney: "ICICI Bank's New York branch, a federally licensed branch supervised by the Office of the Comptroller of the Currency.",
    sourceUrl: "https://www.money2india.com/us/terms-and-conditions",
  },
};

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** "4.9" and "2.9M", or "only 29" when there are too few to trust. */
export function ratingText(providerId: ProviderId): { stars: string; count: string } {
  const { rating, ratingCount } = COMPANY_INFO[providerId];
  const count = compact.format(ratingCount);
  return { stars: rating.toFixed(1), count: ratingCount < FEW_RATINGS ? `only ${count}` : count };
}

export const appStoreUrl = (providerId: ProviderId) => `https://apps.apple.com/us/app/id${COMPANY_INFO[providerId].appStoreId}`;
