import { describe, expect, it } from "vitest";
import { BUSY_GAP_MINUTES, QUIET_GAP_MINUTES, isMarketBusy, minGapMinutes } from "@/lib/rates/pace";

describe("how often prices are collected", () => {
  it.each([
    ["Monday 9 am in India (Sunday night in New York)", "2027-01-04T03:30:00Z", true],
    ["a minute before that", "2027-01-04T03:29:00Z", false],
    ["Tuesday midday in New York", "2027-01-05T17:00:00Z", true],
    ["the change from India to New York", "2027-01-05T11:30:00Z", true],
    ["Friday 5 pm in New York", "2027-01-08T22:00:00Z", false],
    ["Tuesday 7 pm in New York", "2027-01-06T00:00:00Z", false],
    ["Saturday", "2027-01-09T15:00:00Z", false],
    ["summer time, 4:30 pm in New York", "2027-07-06T20:30:00Z", true],
    ["summer time, 5:30 pm in New York", "2027-07-06T21:30:00Z", false],
  ])("%s", (_name, at, busy) => {
    expect(isMarketBusy(new Date(at))).toBe(busy);
    expect(minGapMinutes(new Date(at))).toBe(busy ? BUSY_GAP_MINUTES : QUIET_GAP_MINUTES);
  });
});
