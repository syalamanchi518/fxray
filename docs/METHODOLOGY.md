# Financial calculation methodology

This matches the public `/methodology` page and the code in `src/lib/calc.ts`. If you change a formula, change all three and update the tests.

## Providers

Eleven providers, each with a `category`: Wise, Remitly, Western Union, Xoom, Ria, MoneyGram, Crobo, Unplex, Xpat and LemFi (money transfer services) and ICICI Money2India (bank). The list lives in `src/lib/providers.ts`. Every provider, bank or not, goes through the same formulas below. Their figures come from the latest hand-checked snapshot (December 29, 2026, at $200, $1,000 and $5,000; ICICI's fee is from December 28). Providers that hide part of their pricing until sign-up or login are listed as "not ranked" with the reason, never guessed. When a provider pays more for sending to your own account in India (Unplex and Xpat do), we rank only the rate for sending to family.

## Inputs

| Symbol | Meaning | Source |
| --- | --- | --- |
| `A` | Send amount in USD, **fee included** (what leaves the sender's account) | User |
| `R` | Provider exchange rate, INR per USD | Pricing source |
| `M` | Mid-market reference rate, INR per USD | Pricing source |
| fee rules | List of `{ upToUsd, flatFeeUsd, percentFee }` | Pricing source |
| limits | `minSendUsd`, `maxSendUsd` | Pricing source |

## Which checked amount is used

`snapshotForAmount` in `src/lib/compare.ts` picks the checked amount closest to `A` in dollars. Exactly halfway, it picks the smaller one ($600 uses the $200 prices, $3,000 uses the $1,000 prices). The rate and fee are used as they were read; we never average two checks. The reverse search picks once for all providers, from `rupees / M`. The page always says which amount was used.

Because of this, results can jump at $600 and $3,000. Fees that grow with the amount (Wise's) are too low above the checked amount and too high below it, so results far from a checked amount are less certain.

## Fees added on top

Some providers add the fee on top of the amount you type; Wise takes it out. `A` is always everything the sender pays, so `C = A - fee` treats both the same way. Example: Remitly at $200 converts $196.01, not $200. Provider pages can therefore show slightly more rupees than we do.

## Formulas

1. **Fee.** Sort the fee rules by `upToUsd`, take the first rule with `A <= upToUsd` (or the last rule if none match).

   `fee = flatFeeUsd + (percentFee / 100) * A`, each part rounded to the cent.

2. **Amount converted.** `C = A - fee`. If `C <= 0`, the offer is not available.

3. **INR received.** `INR = C * R`, computed as `round(C_in_cents * R)` paise, then divided by 100.
   (One cent times `R` INR per USD is exactly `R` paise, so cents times rate gives paise directly.)

4. **Markup.** `markup% = (M - R) / M * 100`. Positive means fewer rupees than mid-market. Negative means more (possible with promos).

5. **Total cost in USD.** `cost = A - INR / M`, rounded to the cent. This is fee plus markup as one dollar figure. `cost% = cost / A * 100`.

6. **Gap to best.** `behind = INR_best - INR_this` (in paise, then back to INR).

7. **Estimated spread.** `spreadINR = INR_best - INR_worst` over available standard offers; `spreadUSD = spreadINR / M`, rounded to the cent.

### Worked example (demo values)

`A = 1000`, `R = 87.40`, `M = 88.00`, flat fee $3.99:

```
fee  = 3.99
C    = 996.01               = 99,601 cents
INR  = 99,601 x 87.40       = 8,705,127.4 paise -> 8,705,127 paise = 87,051.27 INR
mark = (88 - 87.4) / 88     = 0.6818%
cost = 1000 - 87,051.27/88  = 1000 - 989.219 = 10.78 USD
```

## Validation

- Accepts digits with optional commas, a leading `$` and a decimal part ("1,000.50").
- Rejects blank, text, scientific notation (`1e5`), hex, negatives and zero.
- Rounds to the nearest cent, then requires `1 <= A <= 50,000`.
- An offer outside its own `minSendUsd` / `maxSendUsd` is marked unavailable with a reason.

## Rounding

- Money is handled as integers (cents for USD, paise for INR) to avoid floating-point drift.
- Rounding is "half away from zero" (2.5 becomes 3, -2.5 becomes -3).
- Before rounding, values are trimmed to 15 significant digits so that, for example, `1.005 * 100` (stored internally as `100.49999999999999`) correctly becomes 101 cents.
- Percentages are kept unrounded in data and rounded to 2 decimals only for display.

## Ranking and sorting

- **Default ranking:** most INR received among available standard offers. For a fixed `A`, this is identical to ranking by lowest total cost.
- **Top picks:** three separate winners (`selectTopPicks`): most INR at regular prices, most INR from a new-customer offer with stated eligibility, and fastest stated delivery time. No combined "best overall" score, because the value of speed depends on the sender.
- **Ties:** equal INR to the paisa share a rank with the next rank skipped (1, 1, 3), shown as "T1". Order within a tie: lower fee, then faster delivery, then name A to Z.
- **Sort by fee:** lowest upfront fee, then most INR, then speed, then name.
- **Sort by speed:** smallest `maxHours`, then smallest `minHours`, then most INR, then name.
- **Unavailable** offers always sort last and have rank 0.

## Promotions vs standard rates

- Offers have `rateType: "standard" | "promo"`.
- Only standard offers are ranked and used for the savings summary.
- Each promo is shown next to the same provider's standard quote with `extraInrVsStandard = INR_promo - INR_standard`.
- A promo outside its limit (often "first transfer up to $500") is shown as not available, with the reason.

## Advertised vs. what family gets

`advertisedGaps` (src/lib/advertised.ts) compares two amounts from the same provider, the same check and the same total paid:

- **Advertised:** the most rupees its page showed, from a new-customer offer with stated eligibility or a rate for the sender's own account in India (`ownAccountRates`).
- **Family gets:** its regular price for sending to family, the one used for the ranking.

A row is left out when there is no difference, when the regular family price isn't public, or when the offer doesn't cover the whole amount (`offerLimitsUsd`). First-$100 offers are never turned into a total. It is shown only when searching by dollars.

## Estimated vs confirmed savings

- Everything calculated here is an **estimate** from quoted prices.
- A **confirmed** saving would require a user to report what was actually delivered after a real transfer. This is not built. If it is added (see `ANALYTICS_PLAN.md`), confirmed and estimated figures must be stored and displayed separately and never added together.

## Known limitations

Payment method, payout method, customer-specific pricing, intermediary bank fees, and intraday price changes are not modelled. Delivery times are typical ranges, not guarantees.
