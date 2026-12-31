"use client";
import { useEffect, useRef } from "react";
import { dragToScroll, thumbPosition } from "@/lib/scrollBar";

/**
 * A scroll bar for phones, which hide their own. CSS shows it only on touch
 * screens; computers use the browser's bar (see globals.css).
 *
 * Screen readers and keyboards already scroll without it, so it is hidden from them.
 */
export function PageScrollBar() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const root = document.documentElement;
    let frame = 0;
    let drag: { startY: number; startScroll: number } | null = null;

    const sizes = () => ({ page: root.scrollHeight, view: window.innerHeight, track: track.clientHeight });

    function update() {
      frame = 0;
      if (!track || !thumb) return;
      track.dataset.ready = "";
      const position = thumbPosition(sizes(), window.scrollY);
      track.style.visibility = position ? "visible" : "hidden";
      if (!position) return;
      thumb.style.height = `${position.height}px`;
      thumb.style.transform = `translate3d(0, ${position.top}px, 0)`;
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };

    function onDown(event: PointerEvent) {
      drag = { startY: event.clientY, startScroll: window.scrollY };
      thumb?.setPointerCapture(event.pointerId);
    }
    function onDrag(event: PointerEvent) {
      if (!drag || !thumb) return;
      const moved = dragToScroll(sizes(), thumb.offsetHeight, event.clientY - drag.startY);
      window.scrollTo({ top: drag.startScroll + moved, behavior: "instant" });
    }
    const onUp = () => {
      drag = null;
    };

    // The page gets taller or shorter when results load or a section opens.
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    thumb.addEventListener("pointerdown", onDown);
    thumb.addEventListener("pointermove", onDrag);
    thumb.addEventListener("pointerup", onUp);
    thumb.addEventListener("pointercancel", onUp);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      thumb.removeEventListener("pointerdown", onDown);
      thumb.removeEventListener("pointermove", onDrag);
      thumb.removeEventListener("pointerup", onUp);
      thumb.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <div ref={trackRef} aria-hidden="true" className="page-scroll">
      <div ref={thumbRef} className="page-scroll-thumb" />
    </div>
  );
}
