# Plan for reliable provider pricing data

The site is only as trustworthy as its data. This plan moves from demo data to real data without ever scraping, guessing, or mislabeling.

## Ground rules

1. **No unauthorized scraping.** Do not write programs that pull prices from provider websites or apps. Most providers' terms of service forbid automated access, it can get your IP blocked, and it undermines the trust the project depends on.
2. **Every price has a source, a timestamp and the exact conditions**: amount, payment method, payout method, and whether it is a promotion.
3. **The label comes from the data.** Each `PricingSnapshot` has a `source` field (`demo`, `verified-snapshot`, `live-api`) and the UI label is generated from it.
4. **Stale data is shown as stale.** Prices over 24 hours old are shown with their age but not ranked (limits in `src/lib/freshness.ts`).
5. **Keep records.** Store every snapshot you publish (Git history works well) so you can show what was displayed and when.

## Option 1: Official APIs and partnerships (best, slowest)

- **Who to ask:** each provider's partnerships, affiliate or developer team. Some providers have offered public or partner quote APIs in the past; availability and terms change, so ask directly and get the terms in writing.
- **What to ask for:** read-only quote access for USD to INR at a few standard amounts, permission to display the results with attribution, and the required refresh rate.
- **How to ask:** a short, professional email explaining that this is an independent, non-commercial comparison project, linking to the live site and methodology page, and asking what access is possible. Expect slow replies or no reply; keep a log.
- **Watch for:** affiliate programs that pay per referral. If you join one, disclose it on the About page and next to affected links, and never let it affect ranking.
- **In code:** an integration in `src/lib/rates/adapters/`, calling the API from the server only (API keys live in Vercel environment variables, never in browser code), with caching so you stay within rate limits.

## Option 2: Licensed FX reference feed (for the mid-market rate)

The mid-market rate is the yardstick for markups, so it needs its own trustworthy source.

- Use a provider whose terms allow display on a public website (several commercial FX data services have free or low-cost tiers; read the licence carefully).
- Official reference rates, such as those published by central banks, are another option. Note they are usually published once per day, which is fine as a labeled daily reference.
- Store the rate with its timestamp and source name and show both on the methodology page.

## Option 3: Manually verified snapshots (realistic first step)

This is how to get real numbers on the site within weeks rather than months.

**Procedure** (write it on the methodology page so it is transparent):

1. At a set time (for example weekdays at 9:00 a.m. Eastern), visit each provider's official website or app as an ordinary user would.
2. Request a quote for fixed amounts, for example $200, $500, $1,000 and $2,500, with the same payment method (bank account) and payout method (bank deposit).
3. Record the rate, fee, promised delivery time, and whether the quote is a promotion. Take a screenshot for your own records.
4. Record the mid-market rate from your reference source at the same time.
5. Save it as a JSON file, for example `data/snapshots/2027-01-15T14-00Z.json`:

   ```json
   {
     "source": "verified-snapshot",
     "asOf": "2027-01-15T14:00:00Z",
     "checkedBy": "your initials",
     "midMarketRate": { "value": 0, "source": "name of reference feed" },
     "conditions": { "paymentMethod": "bank account", "payoutMethod": "bank deposit", "senderState": "NY" },
     "quotes": [
       { "providerId": "wise", "amountUsd": 1000, "rate": 0, "feeUsd": 0, "delivery": "...", "promo": false }
     ]
   }
   ```

6. A `verifiedSnapshotSource` reads the newest file. Because quotes are at fixed amounts, the site should either show only those amounts or clearly say that other amounts are estimated by applying the observed rate and fee structure.

**Honest limitations to state on the site:** prices can change within minutes, quotes may differ by customer and state, and a hand-checked snapshot is a sample, not a live price.

**Checking terms:** manual checking as a normal visitor is generally how journalists and researchers compare prices, but read each provider's terms of use; if a provider objects, stop and remove its data.

## Option 4: Existing public research data

Organizations such as the World Bank publish remittance price surveys (for example its Remittance Prices Worldwide database) with their own methodology. These are useful for background, sanity checks and later statistics work, but are typically updated quarterly, so they cannot replace current quotes. Cite them by name and date if used.

## Recommended sequence

1. **Demo data, clearly labeled** (done).
2. **First verified snapshot** (done, December 18, 2026): `src/lib/pricing/snapshots/2026-12-18.ts`, raw readings in `data/snapshots/`. Reference rate: ECB daily reference rate via the free Frankfurter service, which is also fetched automatically to show today's market rate.
3. **Next:** a new snapshot every week at a fixed day and time, recording the time of day as well as the date, at $200, $1,000 and $5,000 (three amounts since December 28, 2026).
4. **In parallel:** contact providers about APIs or partnerships.
5. **When access is granted:** add an integration for those providers (see [AUTOMATION.md](AUTOMATION.md)); keep verified snapshots for the rest, and label each provider's data source individually.
