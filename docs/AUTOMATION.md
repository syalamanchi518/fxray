# Automatic prices

How FXray can collect prices by itself, what stands in the way for each provider, and how to switch things on.

**Today no provider's price is published automatically.** The system is built and tested, but a provider is only automated when its own documents or a written permission allow it AND the source gives the same price a visitor would see. No provider passes both yet.

## The 11 providers (researched December 30, 2026)

| Provider | Official access | What its terms say | Method now | What would change it |
|---|---|---|---|---|
| Wise | [Quote endpoint without a key](https://docs.wise.com/api-reference/quote/quotecreateunauthenticated). Works, but for bank payments it only prices a wire, not ACH. Its [comparison API](https://docs.wise.com/api-reference/comparison) gives estimates of other providers. | The docs call these quotes illustrations for partner interfaces. The [API terms](https://wise.com/public-resources/assets/documents/api/api_terms_and_conditions.pdf) limit other uses. | By hand. A monitor is built, off. | Written permission, plus a way to get the ACH fee |
| Remitly | [Business partnerships](https://www.remitly.com/us/en/business/partnerships) by inquiry | [Agreement](https://www.remitly.com/us/en/home/agreement) 9.7 bars robots, scrapers and "any manual process" to monitor or copy | By hand (see "Open question" below) | Permission |
| Western Union | No public rate API found. The developer site did not load, so this is not confirmed. | No scraping clause seen in the [terms](https://www.westernunion.com/us/en/legal/terms-conditions.html); not every linked page was read | By hand | Partnership |
| Xoom | None found | [Agreement](https://www.xoom.com/user-agreement) 11 bars automated devices, data mining and scraping | By hand | Permission |
| Ria | Partner program mentioned by search results | [Its site](https://www.riamoneytransfer.com/) refuses automated reading, so its terms were not read | By hand | Partnership |
| MoneyGram | [Developer API](https://developer.moneygram.com/moneygram-developer/docs/retrieve-a-rate): needs credentials MoneyGram issues to partners. The rate is "only estimation" and has no fee; quotes are a separate call. | [Its site](https://www.moneygram.com/) refuses automated reading, so its terms were not read | By hand | Partnership and credentials |
| Crobo | None found | [Terms](https://www.crobo.money/tnc) 14: personal, non-commercial use | By hand | Permission |
| LemFi | None found | [Its US terms](https://lemfi.com/) refused automated reading | By hand | Permission |
| Unplex | None found | [Terms](https://unplex.money/terms/) partly read, no ban seen | By hand | Permission |
| Xpat | None found | [Terms](https://xpat.money/service-terms) 14 bars automated access and scraping | By hand | Permission |
| ICICI Money2India | A corporate API portal; no Money2India rate API found | [Terms](https://www.icici.bank.in/nri-banking/money-transfer/money2india/terms-and-conditions-m2i) 2.1: personal banking only | By hand | Permission |

**Open question.** Remitly's wording covers copying prices by hand too. Ask it for permission. If it objects, remove its prices.

**Hidden quote addresses.** A provider's own calculator calls a web address that a program could call too. We don't use those. They aren't offered to the public, and Remitly, Xoom and Xpat forbid automated reading in their terms however it is done. Only a documented address or a written yes counts.

## How it works

```
Schedule (every 15 min) --> POST /api/refresh --> each integration --> checks --> database
You, on /admin ------------------------------------------------------> checks --> database
Visitor --> page --> cached prices (database on top of the snapshot in the code)
```

- **Collection never happens because someone opened a page.** Pages read a saved copy that is thrown away only when a price changes.
- **It slows down when the market is quiet** (`src/lib/rates/pace.ts`). The schedule still calls every 15 minutes, but outside market hours (9 am in India to 5 pm in New York, Monday to Friday) a provider is read only about every 3 hours. Those prices show as "Stale" in between, because they are. A failed read is tried again at the next run.
- **Each integration stands alone** (`src/lib/rates/adapters/`). One failing does not stop another. Passing errors are tried up to 3 times.
- **Every price is checked before it is shown** (`src/lib/rates/validate.ts`). Broken values are refused. A rate change over 2%, a big fee change, or a regular rate more than 3% below or 1% above the market waits for you on `/admin`. A price for another payment method is only monitored.
- **A failure keeps the last good price and its real time**, so it ages in public.
- **Nothing is deleted.** Every price stays in the history.
- **After 3 failures in a row** you get one row in the feedback Sheet with the topic `system-alert`.
- **If the database is down**, the site shows the snapshot in the code.

## Price age

The limits are in `src/lib/freshness.ts`: under 30 minutes "Recently updated", up to 60 "Update delayed", then "Stale". Over 24 hours a price is shown but not ranked. With fewer than two current prices there is no top pick.

## Switching it on

Do these in order. Each part is free.

1. **Database.** In Vercel open the project, then Storage, Create Database, Neon, Free plan. Connect it to the project. Vercel adds `DATABASE_URL` itself.
2. **Admin password.** In Vercel open Settings, Environment Variables. Add `ADMIN_PASSWORD` for Production, 16 characters or more, from a password manager. Mark it Sensitive.
3. **Redeploy**, then open `/admin`. Until both values exist, that page is a 404. Tables are created the first time you sign in.

Only when a provider has agreed:

4. Add `CRON_SECRET` the same way (16 characters or more), and the provider's switch, such as `WISE_MONITOR=true`.
5. Create `vercel.json` in the project folder and deploy:

   ```json
   {
     "$schema": "https://openapi.vercel.sh/vercel.json",
     "schedules": {
       "refresh-prices": { "schedule": "*/15 * * * *", "path": "/api/refresh", "requestMethod": "POST" }
     }
   }
   ```

   Vercel sends `CRON_SECRET` with each call. On the free plan a run can start up to 15 minutes late, so a price can be about 30 minutes old between runs. Vercel Schedules is in beta. If it doesn't work out, any scheduler that can send a POST with the header `Authorization: Bearer <CRON_SECRET>` does the same job.

| Variable | Needed for |
|---|---|
| `DATABASE_URL` | Storing prices |
| `ADMIN_PASSWORD` | `/admin` |
| `CRON_SECRET` | The schedule |
| `WISE_MONITOR` | The Wise monitor. Leave unset until Wise agrees. |

Never put these values in the code or in a message.

**On your own computer:** `DATABASE_URL=pglite:./.data` in `.env.local` runs a small database in that folder. No account needed.

## Cost and free limits (checked December 30, 2026)

15 minutes is 96 runs a day, about 2,976 a month. Quiet hours cut the requests to providers by roughly 40%, but not the runs.

| Part | Free limit | Expected use | Cost |
|---|---|---|---|
| [Vercel Schedules](https://vercel.com/docs/schedules/limits) | 5,000 runs a month | 2,976 | $0 |
| [Neon](https://neon.com/docs/introduction/plans) compute | 100 CU-hours a month | about 60, since each run keeps it awake about 5 minutes | $0 |
| Neon storage | 1 GB | roughly 40 MB a month even with all 11 providers at 3 amounts (98,208 prices at about 400 bytes) | $0 |
| Vercel functions | 1,000,000 calls a month | about 3,000 plus visits | $0 |

All 11 providers at 3 amounts would be up to 98,208 requests a month before the quiet-hours saving. Provider APIs could charge or limit those; ask first. Vercel's free plan is for "personal or non-commercial use" ([terms](https://vercel.com/legal/terms), section 4), so earning money from FXray would mean a paid plan.

## Adding a provider

1. Save the written permission or the document that allows it.
2. Copy `adapters/wise.ts`. Return only what the source says, with its real payment method and time. Throw on anything unexpected.
3. Add it to `adapters/index.ts` with its own switch, and add tests using a real reply.
4. Compare its price with the provider's page at $200, $1,000 and $5,000 before switching it on.
5. Update the table above and the methodology page.
