"use client";
import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Every effect that follows the mouse, in one listener for the whole site.
 *
 *   .glow          a spotlight inside the card under the mouse
 *   [data-tilt]    the card leans toward the mouse
 *   [data-magnet]  the button is pulled a few pixels toward the mouse
 *   [data-pulse]   a ring of light leaves the button when it is pressed
 *
 * It only sets CSS variables, at most once per frame. On touch screens, and for
 * people who ask for less motion, nothing moves.
 */
export function PointerEffects() {
  const lightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    let frame = 0;
    let last: PointerEvent | null = null;
    let tilted: HTMLElement | null = null;
    let pulled: HTMLElement | null = null;

    const release = (element: HTMLElement | null, ...names: string[]) => names.forEach((n) => element?.style.removeProperty(n));

    function update() {
      frame = 0;
      if (!last) return;
      const { clientX: x, clientY: y } = last;
      const target = last.target instanceof Element ? last.target : null;

      if (lightRef.current) {
        lightRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        lightRef.current.style.opacity = "1";
      }
      const card = target?.closest<HTMLElement>(".glow");
      if (card) {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--glow-x", `${x - box.left}px`);
        card.style.setProperty("--glow-y", `${y - box.top}px`);
      }
      const tilt = target?.closest<HTMLElement>("[data-tilt]") ?? null;
      if (tilted !== tilt) release(tilted, "--tilt-x", "--tilt-y");
      tilted = tilt;
      if (tilt) {
        const box = tilt.getBoundingClientRect();
        const strength = Number(tilt.dataset.tilt) || 5;
        tilt.style.setProperty("--tilt-y", `${((x - box.left) / box.width - 0.5) * strength}deg`);
        tilt.style.setProperty("--tilt-x", `${(0.5 - (y - box.top) / box.height) * strength}deg`);
      }
      const magnet = target?.closest<HTMLElement>("[data-magnet]") ?? null;
      if (pulled !== magnet) release(pulled, "--pull-x", "--pull-y");
      pulled = magnet;
      if (magnet) {
        const box = magnet.getBoundingClientRect();
        magnet.style.setProperty("--pull-x", `${((x - box.left) / box.width - 0.5) * 10}px`);
        magnet.style.setProperty("--pull-y", `${((y - box.top) / box.height - 0.5) * 6}px`);
      }
    }

    function onMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      last = event;
      frame ||= requestAnimationFrame(update);
    }
    function onLeave() {
      release(tilted, "--tilt-x", "--tilt-y");
      release(pulled, "--pull-x", "--pull-y");
      tilted = pulled = null;
      if (lightRef.current) lightRef.current.style.opacity = "0";
    }
    function onClick(event: MouseEvent) {
      const button = event.target instanceof Element ? event.target.closest("[data-pulse]") : null;
      if (!button) return;
      const ring = document.createElement("span");
      ring.className = "pulse-ring";
      ring.setAttribute("aria-hidden", "true");
      ring.addEventListener("animationend", () => ring.remove());
      button.append(ring);
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("click", onClick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("click", onClick);
    };
  }, []);

  return <div ref={lightRef} aria-hidden="true" className="cursor-light" />;
}
