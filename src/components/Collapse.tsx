import type { ReactNode } from "react";

/**
 * Opens and closes a section smoothly. While closed, `inert` and
 * `visibility: hidden` keep its links out of reach of the keyboard and screen readers.
 */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className="collapse-section" data-open={open || undefined} inert={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
