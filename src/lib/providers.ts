import type { ProviderId, ProviderInfo } from "./types";

/**
 * Static facts about each provider. Prices do NOT live here; they come from a
 * pricing source (see src/lib/pricing). Keeping them apart means swapping demo
 * prices for real ones never touches names or links.
 *
 * We are not affiliated with any provider and these are plain homepage links
 * (no affiliate or tracking codes).
 */
export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  wise: { id: "wise", name: "Wise", officialUrl: "https://wise.com/" },
  remitly: { id: "remitly", name: "Remitly", officialUrl: "https://www.remitly.com/" },
  "western-union": {
    id: "western-union",
    name: "Western Union",
    officialUrl: "https://www.westernunion.com/",
  },
  xoom: { id: "xoom", name: "Xoom", officialUrl: "https://www.xoom.com/" },
  ria: { id: "ria", name: "Ria", officialUrl: "https://www.riamoneytransfer.com/" },
};

export const PROVIDER_LIST: ProviderInfo[] = Object.values(PROVIDERS);
