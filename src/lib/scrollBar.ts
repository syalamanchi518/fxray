/** Smallest thumb that is still easy to drag with a finger. */
export const MIN_THUMB = 48;

export interface ScrollSizes {
  /** Full height of the page. */
  page: number;
  /** Height of the part on screen. */
  view: number;
  /** Height of the bar the thumb moves along. */
  track: number;
}

/** Where the thumb goes, in pixels from the top of its track. Null when the page fits on the screen. */
export function thumbPosition({ page, view, track }: ScrollSizes, scrolled: number) {
  const hidden = page - view;
  if (hidden <= 1 || track <= MIN_THUMB) return null;
  const height = Math.max(MIN_THUMB, (track * view) / page);
  // Phones let you pull past the ends of a page, so keep the thumb on its track.
  const progress = Math.min(1, Math.max(0, scrolled / hidden));
  return { height, top: progress * (track - height) };
}

/** How far the page moves when the thumb is dragged by `drag` pixels. */
export function dragToScroll({ page, view, track }: ScrollSizes, thumbHeight: number, drag: number) {
  return (drag * (page - view)) / (track - thumbHeight);
}
