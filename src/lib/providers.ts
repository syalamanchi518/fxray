import type { ProviderCategory, ProviderId, ProviderInfo } from "./types";

/**
 * Static facts about each provider. Prices do NOT live here; they come from a
 * pricing source (see src/lib/pricing). Keeping them apart means swapping demo
 * prices for real ones never touches names or links.
 *
 * We are not affiliated with any provider and these are plain links to each
 * provider's own site (no affiliate or tracking codes).
 */
export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  wise: { id: "wise", name: "Wise", category: "money-transfer-service", officialUrl: "https://wise.com/" },
  remitly: {
    id: "remitly",
    name: "Remitly",
    category: "money-transfer-service",
    officialUrl: "https://www.remitly.com/",
  },
  "western-union": {
    id: "western-union",
    name: "Western Union",
    category: "money-transfer-service",
    officialUrl: "https://www.westernunion.com/",
  },
  xoom: { id: "xoom", name: "Xoom", category: "money-transfer-service", officialUrl: "https://www.xoom.com/" },
  ria: {
    id: "ria",
    name: "Ria",
    category: "money-transfer-service",
    officialUrl: "https://www.riamoneytransfer.com/",
  },
  moneygram: {
    id: "moneygram",
    name: "MoneyGram",
    category: "money-transfer-service",
    officialUrl: "https://www.moneygram.com/",
  },
  // Crobo is an app run by GetBit Technologies; its terms say regulated partners move the money.
  crobo: { id: "crobo", name: "Crobo", category: "money-transfer-service", officialUrl: "https://www.crobo.money/" },
  lemfi: { id: "lemfi", name: "LemFi", category: "money-transfer-service", officialUrl: "https://lemfi.com/" },
  unplex: { id: "unplex", name: "Unplex", category: "money-transfer-service", officialUrl: "https://unplex.money/" },
  // Called Remit2Any until it was renamed.
  xpat: { id: "xpat", name: "Xpat", category: "money-transfer-service", officialUrl: "https://xpat.money/" },
  // ICICI Bank's remittance service. money2india.icicibank.com redirects to this
  // address (Indian banks moved to the ".bank.in" domain); checked December 2026.
  "icici-money2india": {
    id: "icici-money2india",
    name: "ICICI Money2India",
    category: "bank",
    officialUrl: "https://money2india.icici.bank.in/",
  },
};

export const PROVIDER_LIST: ProviderInfo[] = Object.values(PROVIDERS);

export const CATEGORY_LABELS: Record<ProviderCategory, string> = {
  bank: "Bank",
  "money-transfer-service": "Money transfer service",
};
