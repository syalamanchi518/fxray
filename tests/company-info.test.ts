import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { COMPANY_INFO, appStoreUrl, ratingText } from "@/lib/companyInfo";
import { PROVIDER_LIST } from "@/lib/providers";

describe("ratings and company background", () => {
  it("covers every provider with a possible rating and secure links", () => {
    for (const { id } of PROVIDER_LIST) {
      const info = COMPANY_INFO[id];
      expect(info.rating, id).toBeGreaterThanOrEqual(1);
      expect(info.rating, id).toBeLessThanOrEqual(5);
      expect(Number.isInteger(info.ratingCount) && info.ratingCount > 0, id).toBe(true);
      expect(info.sourceUrl, id).toMatch(/^https:\/\//);
      expect(appStoreUrl(id)).toBe(`https://apps.apple.com/us/app/id${info.appStoreId}`);
    }
    expect(new Set(PROVIDER_LIST.map(({ id }) => COMPANY_INFO[id].appStoreId)).size).toBe(PROVIDER_LIST.length);
  });

  it("shortens big counts and flags tiny ones", () => {
    expect(ratingText("remitly")).toEqual({ stars: "4.9", count: "2.9M" });
    expect(ratingText("crobo")).toEqual({ stars: "4.8", count: "3.1K" });
    expect(ratingText("icici-money2india")).toEqual({ stars: "1.8", count: "311" });
    expect(ratingText("unplex")).toEqual({ stars: "3.2", count: "only 29" });
  });

  it("has the MoneyGram icon file the badge points to", () => {
    expect(existsSync("public/providers/moneygram.svg")).toBe(true);
  });
});
