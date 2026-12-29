import type { CSSProperties } from "react";
import { SITE_NAME } from "@/lib/site";
import { LogoMark } from "./Logo";

/** Where each spark starts along the beam (%), where it flies (px), and when (ms). */
const SPARKS = [
  [8, -40, -70, 260], [17, 30, 90, 520], [24, -20, -110, 380], [33, 50, 60, 700], [41, -30, -80, 300],
  [52, 20, -120, 600], [60, 60, 80, 420], [67, -50, -60, 760], [75, 30, -100, 340], [83, -20, 90, 640], [92, 40, -70, 480],
];

/**
 * The opening scan: a violet beam travels down the window and uncovers the
 * page. It is hidden unless openingScript.ts asks for it, it never catches
 * clicks, and the real page is already there underneath.
 */
export function Opening() {
  return (
    <div aria-hidden="true" className="opening">
      <div className="opening-sheet">
        <div className="opening-grid" />
        <div className="opening-trail" />
        <div className="opening-beam" />
        {SPARKS.map(([left, x, y, delay]) => (
          <span
            key={left}
            className="opening-spark"
            style={{ left: `${left}%`, "--spark-x": `${x}px`, "--spark-y": `${y}px`, "--delay": `${delay}ms` } as CSSProperties}
          />
        ))}
      </div>
      <div className="opening-logo">
        <LogoMark className="h-16 w-16" />
        <span className="text-5xl font-extrabold tracking-tighter">{SITE_NAME}</span>
      </div>
    </div>
  );
}
