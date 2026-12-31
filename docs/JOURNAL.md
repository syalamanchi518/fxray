# FXray project journal

A dated record of what happened on FXray and why. Code changes are in the
git history, and tester feedback is in [FEEDBACK_LOG.md](FEEDBACK_LOG.md).
This file covers milestones and decisions.

This repository is public, so keep private details (testers' names, emails,
family information) out of this file.

FXray was built with AI coding help (Claude Code). The idea, the price
research, the decisions and the outreach are the founder's.

## Timeline

| Date | What happened |
|---|---|
| 2026-12-07 | Built the first version: price calculator, comparison page, About, Methodology, Feedback and Privacy pages, and 51 unit tests. Started with clearly labeled demo data, never shown as live prices. |
| 2026-12-07 | Added ICICI Money2India because family members use it. |
| 2026-12-07 | Picked a name. "RemitLens" and "Tarazu" were already used by existing businesses, so the project became **FXray**. |
| 2026-12-07 | Put the code on GitHub and launched the site at fxray.vercel.app. Added privacy-friendly Vercel Web Analytics (no cookies). |
| 2026-12-18 | First hand-checked price snapshot replaced the demo data. |
| 2026-12-20 | Second snapshot, adding Western Union and the time of day for each price. Feedback form now saves to a Google Sheet. Privacy page updated to match what the site really collects. |
| 2026-12-21 | First round of tester feedback from family friends. Cut scrolling on the compare page, added MoneyGram, and showed new vs. existing customer amounts. Added a one-tap "Was this helpful?" question. |
| 2026-12-22 | A tester pointed out that Crobo was missing and had the best rate. Added Crobo, clearer delivery times and top picks. |
| 2026-12-24 | Second round of feedback: explained the sort order, found official delivery times, and listed every provider. New price snapshot. |
| 2026-12-25 | Rates show 2 decimals. Clearer title: "FXray: Compare US to India Money Transfers". |
| 2026-12-26 | Emailed Crobo to ask about its delivery time. Crobo support confirmed that its homepage rate is for Crobo Max (3-5 business days). Updated the site with the confirmed time and the source. |
| 2026-12-26 | Built the reverse search on the compare page: enter the rupees a family needs and see the fewest dollars to send with each provider. A tester asked for it on Dec 24, and the founder had the same idea for rent and tuition. |
| 2026-12-26 | Added a "What's new" page that lists changes by date and marks the ones visitors asked for, with a one-line headline on the home and compare pages. |
| 2026-12-26 | Added a "How prices changed" page with two charts: rupees received for $1,000, and hidden cost vs. the market rate. It uses only the published snapshots. This is the start of the research on what providers really charge over time. |
| 2026-12-28 | Sixth snapshot, and the first at three amounts ($200, $1,000 and $5,000). The compare page now uses the checked amount closest to what a visitor types. Added LemFi, which a tester asked for. Finding: the order changes with the amount. Among existing-customer prices, Wise is 2nd of 7 at $200 and last at $1,000, because fees matter more on small transfers. |
| 2026-12-28 | Bought fxray.org and made it the main address before the public launch. fxray.vercel.app still works. |
| 2026-12-29 | Shortened the home page after a visitor said it had too much on it. It is now the headline, the amount box and three short lines. The longer explanations are on the Methodology and About pages. |
| 2026-12-29 | Added small, quick animations across the site: buttons, links, sort and direction toggles, the Details section and new results. They turn off for people who ask their device for less motion. No prices, math or rankings changed. |
| 2026-12-29 | Gave the whole site a new look: an opening animation, emerald, teal and blue colors, feature cards, summary cards with icons, a highlighted first place, and rows that slide when sorted. No prices, math, rankings or disclosures changed. Motion still turns off for people who ask their device for less of it. |
| 2026-12-29 | Redesigned the site around its name: black and violet, an X-ray beam that scans the home page once per visit and crosses new results, a dotted globe, a receipt you can X-ray, a cost chart, step-by-step cost breakdowns, a new logo and a light mode. No prices, math, rankings or disclosures changed. The privacy page now says what the browser remembers (color choice, and that the opening played). |
| 2026-12-29 | Shortened the home page again: the three rules are now one compact strip, the closing banner is gone, and the X-ray section is tighter on phones. |
| 2026-12-29 | Added Unplex and Xpat, and read every provider again the same evening (8:26 to 8:34 pm Eastern) so the ranking doesn't mix days. Unplex is ranked. Xpat is listed but not ranked. Also fixed dates for evening checks, which would have shown the next day. |
| 2026-12-30 | Compared FXray with CompareRemit and Monito for a $1,000 transfer, then added "Advertised vs. what family gets" to the compare page. CompareRemit listed ₹94,560 as Unplex's regular amount and ₹1,03,400 for first-time users. Unplex's own page the same day said 94.56 is for your own account (family: 93.40) and that ₹103 covers the first $100 only. |
| 2026-12-30 | Read all 11 providers again from 10:09 to 10:15 pm Eastern. Crobo is still first at every amount. Ria's regular rate went down while the market went up, so it is now last at $1,000. Added the age of every price, an admin page and the 15-minute refresh system (no provider uses it yet). |
| 2026-12-31 | Added App Store ratings with the number of ratings, and a section on who is behind each company, after a tester said a new user would be scared to use an unknown company even if it ranked first. MoneyGram became the first company to allow its logo. |

## Decisions and why

| Date | Decision | Why |
|---|---|---|
| 2026-12-07 | Never call prices "live". Every price shows the date and time it was checked. | Prices change during the day. Saying "live" without live data would mislead people about their money. |
| 2026-12-21 | Use initials badges instead of provider logos. | Logos are trademarks and could suggest a partnership FXray doesn't have. |
| 2026-12-31 | Show a real logo only when that company agrees in writing. | MoneyGram agreed and Crobo did not. Every badge is the same size, so a logo gives no advantage. |
| 2026-12-22 | Show three top picks instead of one overall winner. | Whether speed or price matters more depends on the person sending. |
| 2026-12-24 | Keep Xoom and ICICI "Not ranked". | Xoom hides its regular rate and ICICI hides its fee, so a rank would be a guess. |
| 2026-12-25 | Don't build email alerts or a monthly planner yet. | Both need automatic price data, which FXray doesn't have. Copying prices from provider websites automatically usually breaks their terms. A weekly price update is the honest alternative. |
| 2026-12-25 | Don't add LemFi until its price has been checked by hand. | Every provider on the site needs a real, dated price. |
| 2026-12-28 | Rank ICICI Money2India, using the fee shown in one existing customer's logged-in account. | Its fee was the only missing piece, and its rate matched the public one. Another account could be charged a different fee, so the row says where the price came from. Replaces the Dec 24 decision for ICICI. |
| 2026-12-28 | Don't compete on live prices. | A visitor pointed out that sites with real-time prices already exist. FXray's difference is ranking by regular prices, counting every cost, and earning nothing from what people choose. The About page now says so. On commissions it says "several well-known comparison sites", because three of the five checked on Dec 28 say they may earn them: CompareRemit (in an article), Monito (contact page) and MoneyTransfers.com (commercial policy). RemitRate's home and About pages don't mention it, and Exiap is owned by Wise. |
| 2026-12-28 | List LemFi but don't rank it. | Its calculator doesn't show a fee or say who gets its 93.50 rate, so a rank would be a guess. |
| 2026-12-28 | Use the closest checked amount instead of estimating prices in between. | Averaging two checks would show a price no provider offered. |
| 2026-12-28 | Keep ranking Crobo by its crossed-out "previously" rate, with a label on the row. | It is the closest thing to a regular rate on Crobo's page, and it matches earlier snapshots. It may not be what an existing customer gets. |
| 2026-12-28 | Use Western Union's send-money form, not its homepage. | The two showed different regular rates at the same minute (93.03 and 92.18 at $1,000). The form is where you see the price before paying. |
| 2026-12-29 | Rank Unplex by its rate for sending to family (93.17), not its higher rate for your own account (94.56). Don't rank Xpat. | The site is about money reaching family. Xpat's public page shows only its own-account rate, so ranking it would promise family more than we can confirm. |
| 2026-12-29 | Show "first $100 only" offers in words, without a total. | Unplex doesn't say what the rest of the transfer gets, and Xpat's applies to your own account. |
| 2026-12-30 | Show the advertised gap from each provider's own page, and don't name other comparison sites on the page. | Our own dated readings can be checked. Another site's numbers can change at any time, and we can't see how it gets them. |
| 2026-12-30 | Add a public email, contact@fxray.org, to the About and Privacy pages and the footer. | Some people would rather email than fill in a form. The privacy page now says what happens to emails. |
| 2026-12-30 | Keep a scroll bar visible on every page, on phones too. | Someone asked for it. Phones hide theirs, so it wasn't clear there was more below. |
| 2026-12-31 | Say on each cost breakdown which way of paying the price is for. | A rate can differ when you pay by card. Wise at $5,000 was a wire price, and MoneyGram and ICICI don't say, so those three get their own note instead of a blanket "ACH". |
| 2026-12-31 | Don't read providers' hidden quote addresses. | It was suggested as an easy way to automate. Those addresses aren't offered to the public and several providers' terms forbid automated reading, which would undo the trust the site is built on. The collection system did get the safe parts of that advice: fewer reads at night and weekends, and a tighter 3% check. |
| 2026-12-30 | Build the system for automatic prices, but publish none yet. | Checked all 11 providers. Most have no public rate access and several forbid automatic reading. Wise has an open quote address, but it charges the wire fee ($11.26 on $1,000) where its page showed $6.85 for ACH, so its number would have been wrong. |
| 2026-12-30 | Stop ranking prices over 24 hours old. | An old rate shouldn't be named today's best. On days without a new check, the page has no top pick and says who was first on the day we checked. |
| 2026-12-30 | Put the date beside every rate, instead of showing rates as current. | Someone interviewed said a different rate on the provider's site would surprise them. Until we have official live prices, the honest fix is to say how old each number is where people read it. |
| 2026-12-25 | No paid ads for now. | Community sharing fits this audience better, and real users who find it on their own say more about the project. |

## Numbers to track

Count real users only from the public launch date. Visits before then were
testing.

| Date | Price snapshots logged | Providers | Feedback messages | "Helpful: yes" answers | Visitors since launch |
|---|---|---|---|---|---|
| 2026-12-26 | 5 published on the site (Dec 18, 20, 21, 22, 24) | 8 | about 10 written | 5 | not launched yet |
| 2026-12-28 | 6 published on the site (added Dec 28) | 9 (7 ranked) | 12 written | 9 (and 1 "not really") | not launched yet |
| 2026-12-29 | 7 published on the site (added Dec 29) | 11 (8 ranked) | not counted again | not counted again | not launched yet |
| 2026-12-30 | 8 published on the site (added Dec 30) | 11 (8 ranked) | not counted again | not counted again | not launched yet |

## Next up

- Find out what an existing Crobo customer gets, and whether LemFi charges a fee and who gets its rate. Ask Xpat what rate family gets. Asking their support teams worked for Crobo's delivery time.
- Watch one person use the site on a phone without help.
- Public launch in early January, in waves. Write the launch date here.
- More snapshots, so the charts cover at least two weeks. Record the time and use the same market-rate source (Xe) every time.
