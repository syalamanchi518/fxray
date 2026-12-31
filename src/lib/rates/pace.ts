/**
 * How often to ask a provider for its price. The dollar-rupee market is quiet at night
 * and closed at weekends, so asking every 15 minutes then only adds load.
 * Pure functions: same time in, same answer out (tests/rates-pace.test.ts). Holidays are not known here.
 */

/** Market hours: every scheduled run (15 minutes apart) counts. This only stops double runs. */
export const BUSY_GAP_MINUTES = 4;
/** Nights and weekends: about every 3 hours. Slightly less, so a run at the 3-hour mark isn't skipped. */
export const QUIET_GAP_MINUTES = 170;

function localTime(at: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(at);
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return { weekend: ["Sat", "Sun"].includes(get("weekday")), hour: Number(get("hour")) + Number(get("minute")) / 60 };
}

/**
 * True from the start of India's business day (9 am) until the end of New York's (5 pm), Monday to Friday.
 * The two barely overlap, so we cover both. New York starts at 6 am here to include London in between.
 */
export function isMarketBusy(at: Date): boolean {
  const india = localTime(at, "Asia/Kolkata");
  const newYork = localTime(at, "America/New_York");
  return (!india.weekend && india.hour >= 9 && india.hour < 17) || (!newYork.weekend && newYork.hour >= 6 && newYork.hour < 17);
}

export const minGapMinutes = (at: Date) => (isMarketBusy(at) ? BUSY_GAP_MINUTES : QUIET_GAP_MINUTES);
