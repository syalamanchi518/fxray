/**
 * The list behind the "What's new" page and the one-line headline.
 *
 * TO ADD A CHANGE: add one entry to the top of CHANGES. The page and the
 * headline update themselves.
 *
 * Sources: docs/FEEDBACK_LOG.md and docs/JOURNAL.md. Write for people sending
 * money, not developers. Never name a tester. Routine price updates don't get an entry.
 */
export interface SiteChange {
  /** The day visitors got the change, as YYYY-MM-DD. */
  date: string;
  /** A few words, no full stop. The headline shows this, so it must fit one line on a phone. */
  title: string;
  /** One plain sentence. */
  detail: string;
  /** True only if docs/FEEDBACK_LOG.md shows that a visitor or tester asked for it. */
  youAsked?: boolean;
}

/** Longest title that keeps the headline on one line on a phone. Checked by a test. */
export const MAX_TITLE_LENGTH = 34;

export const CHANGES: SiteChange[] = [
  {
    date: "2026-12-31",
    title: "Ratings and company background",
    detail:
      "Every provider shows its App Store rating and how many people rated it. The compare page also says how long each company has been around and who moves your money.",
    youAsked: true,
  },
  {
    date: "2026-12-30",
    title: "See how old each price is",
    detail:
      "Every provider shows when its price was checked. Prices over 24 hours old are no longer ranked, and you can report a rate that looks different.",
    youAsked: true,
  },
  {
    date: "2026-12-30",
    title: "Sort by any column",
    detail: "Sort providers by rate, fee, markup, delivery time and more, low to high or high to low. Each rate also shows the day we checked it.",
    youAsked: true,
  },
  {
    date: "2026-12-30",
    title: "Advertised vs. what family gets",
    detail:
      "The compare page now shows how far each provider's best advertised rate is from what family gets on a regular transfer, and why.",
  },
  {
    date: "2026-12-29",
    title: "Unplex and Xpat added",
    detail:
      "New prices from the evening of December 29. Unplex is ranked by its rate for sending to family. Xpat is listed but not ranked, because its page doesn't show that rate.",
  },
  {
    date: "2026-12-28",
    title: "ICICI Money2India is now ranked",
    detail: "We now have its fee at $200, $1,000 and $5,000, so you can compare it with the others.",
    youAsked: true,
  },
  {
    date: "2026-12-28",
    title: "LemFi, plus $200 and $5,000 prices",
    detail:
      "New prices from December 28, checked at $200, $1,000 and $5,000. LemFi is listed too, but not ranked because its page doesn't show a fee.",
    youAsked: true,
  },
  {
    date: "2026-12-26",
    title: "Charts of past prices",
    detail: "See what each provider gave, and what it really cost, every time we checked prices.",
    youAsked: true,
  },
  {
    date: "2026-12-26",
    title: "Search by rupees needed",
    detail: "Enter the rupees your family needs and see the fewest dollars to send with each provider.",
    youAsked: true,
  },
  {
    date: "2026-12-26",
    title: "Crobo's delivery time confirmed",
    detail: "Crobo support told us the rate we show takes 3-5 business days.",
  },
  {
    date: "2026-12-25",
    title: "Easier-to-read exchange rates",
    detail: "Rates now show 2 decimals. Totals still use the full rate.",
    youAsked: true,
  },
  {
    date: "2026-12-25",
    title: "A clearer title",
    detail: "The site's title and tagline now say what it does: compare US to India money transfers.",
    youAsked: true,
  },
  {
    date: "2026-12-24",
    title: "Sort order explained",
    detail: "The page now says how results are ordered and which providers tie.",
    youAsked: true,
  },
  {
    date: "2026-12-24",
    title: "More official delivery times",
    detail: "Added the times Remitly and MoneyGram publish on their own sites.",
    youAsked: true,
  },
  {
    date: "2026-12-24",
    title: "Every provider in one table",
    detail: "Xoom and ICICI Money2India are now listed too, with the reason we can't rank them.",
    youAsked: true,
  },
  {
    date: "2026-12-22",
    title: "Crobo added",
    detail: "You can now compare Crobo with the other providers.",
    youAsked: true,
  },
  {
    date: "2026-12-22",
    title: "Top picks",
    detail: "See who gives the most to existing customers, the most to new customers, and the fastest stated delivery.",
    youAsked: true,
  },
  {
    date: "2026-12-21",
    title: "MoneyGram added",
    detail: "You can now compare MoneyGram with the other providers.",
    youAsked: true,
  },
  {
    date: "2026-12-21",
    title: "New and existing customer amounts",
    detail: "Each provider shows what a new customer gets next to what an existing customer gets.",
    youAsked: true,
  },
  {
    date: "2026-12-21",
    title: "Less scrolling",
    detail: "Results start much higher on the page, especially on phones.",
    youAsked: true,
  },
  {
    date: "2026-12-21",
    title: "\"Was this helpful?\"",
    detail: "Tell us with one tap whether a comparison helped.",
  },
  {
    date: "2026-12-20",
    title: "Western Union added",
    detail: "You can now compare Western Union with the other providers.",
  },
  {
    date: "2026-12-20",
    title: "Time of day for prices",
    detail: "See what time prices were checked, not just the date.",
  },
  {
    date: "2026-12-18",
    title: "First real prices",
    detail: "Prices checked by hand on providers' own websites replaced the demonstration numbers.",
  },
];

/** Newest date first. Entries from the same day keep the order they have in the list. */
export function newestFirst(changes: SiteChange[]): SiteChange[] {
  return [...changes].sort((a, b) => b.date.localeCompare(a.date));
}

/** The words before "See what's new" in the headline, or null if the list is empty. */
export function headlineText(changes: SiteChange[] = CHANGES): string | null {
  const latest = newestFirst(changes)[0];
  return latest ? `New: ${latest.title}.` : null;
}

/** One group per day, newest day first, for the What's new page. */
export function groupByDate(changes: SiteChange[] = CHANGES): { date: string; changes: SiteChange[] }[] {
  const groups: { date: string; changes: SiteChange[] }[] = [];
  for (const change of newestFirst(changes)) {
    const current = groups[groups.length - 1];
    if (current?.date === change.date) current.changes.push(change);
    else groups.push({ date: change.date, changes: [change] });
  }
  return groups;
}
