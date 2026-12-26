import { describe, expect, it } from "vitest";
import { CHANGES, MAX_TITLE_LENGTH, groupByDate, headlineText, type SiteChange } from "@/lib/changes";

const change = (date: string, title: string): SiteChange => ({ date, title, detail: "Something changed." });

describe("what's new", () => {
  it("shows the newest entry in the headline", () => {
    expect(headlineText()).toBe(`New: ${CHANGES[0].title}.`);
    expect(CHANGES.every((c) => c.date <= CHANGES[0].date)).toBe(true);
  });

  it("picks up a new entry automatically, wherever it is added", () => {
    const added = change("2027-01-05", "A newer change");
    expect(headlineText([added, ...CHANGES])).toBe("New: A newer change.");
    expect(headlineText([...CHANGES, added])).toBe("New: A newer change.");
  });

  it("uses the first entry when two share the newest day, and nothing when the list is empty", () => {
    expect(headlineText([change("2027-01-05", "First"), change("2027-01-05", "Second")])).toBe("New: First.");
    expect(headlineText([])).toBeNull();
  });

  it("groups by day, newest first, without losing entries", () => {
    const groups = groupByDate();
    const dates = groups.map((g) => g.date);
    expect(dates).toEqual([...new Set(dates)].sort().reverse());
    expect(groups.flatMap((g) => g.changes)).toHaveLength(CHANGES.length);
  });

  it("keeps titles short enough for one line on a phone, with real dates", () => {
    for (const { title, date } of CHANGES) {
      expect(title.length, title).toBeLessThanOrEqual(MAX_TITLE_LENGTH);
      expect(new Date(date).toISOString().slice(0, 10)).toBe(date);
    }
  });
});
