import { describe, expect, it } from "vitest";
import { MIN_THUMB, dragToScroll, thumbPosition } from "@/lib/scrollBar";

const sizes = { page: 4000, view: 800, track: 780 };

describe("the phone scroll bar", () => {
  it("goes from the top of the track to the bottom", () => {
    expect(thumbPosition(sizes, 0)).toEqual({ height: 156, top: 0 });
    expect(thumbPosition(sizes, 3200)).toEqual({ height: 156, top: 624 });
  });
  it("stays on the track when the page is pulled past its ends", () => {
    expect(thumbPosition(sizes, -90)?.top).toBe(0);
    expect(thumbPosition(sizes, 3300)?.top).toBe(624);
  });
  it("keeps the thumb big enough to touch on very long pages", () => {
    expect(thumbPosition({ ...sizes, page: 100000 }, 0)?.height).toBe(MIN_THUMB);
  });
  it("is not shown when the page fits on the screen", () => {
    expect(thumbPosition({ ...sizes, page: 800 }, 0)).toBeNull();
  });
  it("reaches the end of the page when the thumb is dragged to the end", () => {
    expect(dragToScroll(sizes, 156, 624)).toBe(3200);
  });
});
