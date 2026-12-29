"use client";
import { useEffect, useRef } from "react";
import { isLand } from "@/lib/landShapes";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * A dotted globe with money crossing it from the US to India: each $ passes
 * through the scan line at the top of its path and comes out as ₹.
 *
 * It is an illustration, so it shows no prices and is hidden from screen
 * readers. Drawn on a <canvas> without a 3D library: every dot is a point on a
 * ball that we turn with a little trigonometry and then flatten to the screen.
 * It stops drawing when it is off screen or the tab is hidden, to save battery.
 */
type Vec = [number, number, number];
const RAD = Math.PI / 180;

function toVec(lon: number, lat: number): Vec {
  return [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
}

const US = { newYork: toVec(-74, 40.7), sanFrancisco: toVec(-122, 37.8), houston: toVec(-95, 29.8) };
const INDIA = { mumbai: toVec(72.9, 19.1), delhi: toVec(77.2, 28.6), chennai: toVec(80.3, 13.1), hyderabad: toVec(78.5, 17.4) };

/** Each path: from, to, how high it rises, and where in the loop its coin starts. */
const ROUTES: { from: Vec; to: Vec; lift: number; offset: number }[] = [
  { from: US.newYork, to: INDIA.mumbai, lift: 0.2, offset: 0 },
  { from: US.sanFrancisco, to: INDIA.hyderabad, lift: 0.31, offset: 0.36 },
  { from: US.houston, to: INDIA.chennai, lift: 0.26, offset: 0.7 },
  { from: US.newYork, to: INDIA.delhi, lift: 0.12, offset: 0.52 },
];
const STEPS = 60;

/** The curve between two cities: follows the ball, and rises in the middle. */
function buildRoute({ from, to, lift }: (typeof ROUTES)[number]): Vec[] {
  const angle = Math.acos(from[0] * to[0] + from[1] * to[1] + from[2] * to[2]);
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const a = Math.sin((1 - t) * angle) / Math.sin(angle);
    const b = Math.sin(t * angle) / Math.sin(angle);
    const height = 1 + lift * Math.sin(Math.PI * t);
    return [0, 1, 2].map((k) => (a * from[k] + b * to[k]) * height) as Vec;
  });
}

function buildDots(): Vec[] {
  const dots: Vec[] = [];
  for (let lat = -56; lat <= 82; lat += 2) {
    // Fewer dots near the poles, where the circles are smaller.
    const count = Math.round((360 / 2) * Math.cos(lat * RAD));
    for (let i = 0; i < count; i++) {
      const lon = (i / count) * 360 - 180;
      if (isLand(lon, lat)) dots.push(toVec(lon, lat));
    }
  }
  return dots;
}

const PALETTE = {
  dark: { dot: "196,181,253", lit: "255,255,255", edge: "139,92,246", ball: ["rgba(76,29,149,.62)", "rgba(30,16,66,.72)", "rgba(9,7,18,.9)"], usd: "#c4b5fd", inr: "#6ee7b7", coin: "#0f0c1a", halo: 0.42 },
  light: { dot: "91,33,182", lit: "76,29,149", edge: "124,58,237", ball: ["rgba(255,255,255,.95)", "rgba(237,231,255,.95)", "rgba(209,196,250,.9)"], usd: "#6d28d9", inr: "#047857", coin: "#ffffff", halo: 0.22 },
};

export function Globe({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const ctx = context;
    const still = prefersReducedMotion();
    const dots = buildDots();
    const routes = ROUTES.map((route) => ({ ...route, points: buildRoute(route) }));
    const fontFamily = getComputedStyle(document.body).fontFamily;

    let size = 0;
    let frame = 0;
    let visible = false;
    // The globe leans gently toward the mouse. `lean` chases `aim`, so it never jerks.
    const aim = { x: 0, y: 0 };
    const lean = { x: 0, y: 0 };

    function draw(now: number) {
      const colors = PALETTE[document.documentElement.dataset.theme === "light" ? "light" : "dark"];
      const time = still ? 5200 : now;
      lean.x += (aim.x - lean.x) * 0.05;
      lean.y += (aim.y - lean.y) * 0.05;
      const radius = size * 0.375;
      const center = size / 2;
      // Faces the Atlantic, so the US and India are both in view, and sways a little.
      const turnY = -(0 + Math.sin(time / 6000) * 7 + lean.x * 9) * RAD;
      const turnX = (13 + Math.sin(time / 7800) * 2.5 + lean.y * 6) * RAD;
      const [sinY, cosY, sinX, cosX] = [Math.sin(turnY), Math.cos(turnY), Math.sin(turnX), Math.cos(turnX)];
      const project = ([x, y, z]: Vec): Vec => {
        const x1 = x * cosY + z * sinY;
        const z1 = z * cosY - x * sinY;
        return [center + x1 * radius, center - (y * cosX - z1 * sinX) * radius, y * sinX + z1 * cosX];
      };

      ctx.clearRect(0, 0, size, size);

      const halo = ctx.createRadialGradient(center, center, radius * 0.85, center, center, radius * 1.32);
      halo.addColorStop(0, `rgba(${colors.edge},${colors.halo})`);
      halo.addColorStop(1, `rgba(${colors.edge},0)`);
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, size, size);

      const ball = ctx.createRadialGradient(center - radius * 0.35, center - radius * 0.45, 0, center, center, radius);
      colors.ball.forEach((color, i) => ball.addColorStop(i / 2, color));
      ctx.beginPath();
      ctx.arc(center, center, radius, 0, Math.PI * 2);
      ctx.fillStyle = ball;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = `rgba(${colors.edge},.75)`;
      ctx.stroke();

      // The scan: a band that travels down the globe and lights the dots it touches.
      const scan = still ? 0.62 : ((time / 5200) % 1) * 1.3 - 0.15;
      const scanY = center - radius + scan * radius * 2;
      for (const dot of dots) {
        const [x, y, z] = project(dot);
        if (z < 0.02) continue;
        const near = Math.max(0, 1 - Math.abs(y - scanY) / (radius * 0.16));
        const dotSize = (0.55 + z * 0.75 + near * 1) * (size / 620);
        ctx.fillStyle = `rgba(${near > 0.35 ? colors.lit : colors.dot},${(0.22 + z * 0.55 + near * 0.5).toFixed(2)})`;
        ctx.fillRect(x - dotSize, y - dotSize, dotSize * 2, dotSize * 2);
      }
      if (scan > 0 && scan < 1) {
        const half = Math.sqrt(Math.max(0, radius * radius - (scanY - center) ** 2));
        const beam = ctx.createLinearGradient(center - half, 0, center + half, 0);
        beam.addColorStop(0, `rgba(${colors.edge},0)`);
        beam.addColorStop(0.5, `rgba(${colors.lit},.9)`);
        beam.addColorStop(1, `rgba(${colors.edge},0)`);
        ctx.fillStyle = beam;
        ctx.fillRect(center - half, scanY - 1, half * 2, 2);
      }

      ctx.lineCap = "round";
      for (const route of routes) {
        const points = route.points.map(project);
        const [start, end] = [points[0], points[STEPS]];
        const line = ctx.createLinearGradient(start[0], start[1], end[0], end[1]);
        line.addColorStop(0, colors.usd);
        line.addColorStop(1, colors.inr);
        ctx.beginPath();
        points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.strokeStyle = line;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // The bright part of the path, trailing behind the coin.
        const progress = still ? 0.25 + route.offset * 0.7 : (time / 5600 + route.offset) % 1;
        const head = progress * STEPS;
        ctx.globalAlpha = 1;
        ctx.lineWidth = 3;
        ctx.beginPath();
        points.forEach(([x, y], i) => {
          if (i > head || i < head - 13) return;
          if (i - 1 < head - 13 || i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        const [x, y] = points[Math.round(head)];
        const arrived = progress > 0.5;
        const edgeFade = Math.min(1, progress / 0.06, (1 - progress) / 0.06);
        // The coin flips as it changes from dollars to rupees.
        const flip = Math.min(1, Math.abs(progress - 0.5) / 0.05);
        const coin = Math.max(11, size * 0.026);
        ctx.save();
        ctx.globalAlpha = edgeFade;
        ctx.translate(x, y);
        ctx.scale(Math.max(0.08, flip), 1);
        ctx.beginPath();
        ctx.arc(0, 0, coin, 0, Math.PI * 2);
        ctx.fillStyle = colors.coin;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = arrived ? colors.inr : colors.usd;
        ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.font = `800 ${coin * 1.15}px ${fontFamily}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(arrived ? "₹" : "$", 0, coin * 0.08);
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      const cities: [Vec, string][] = [
        ...Object.values(US).map((v): [Vec, string] => [v, colors.usd]),
        ...Object.values(INDIA).map((v): [Vec, string] => [v, colors.inr]),
      ];
      cities.forEach(([city, color], i) => {
        const [x, y] = project(city);
        const ring = still ? 0.4 : (time / 2200 + i * 0.31) % 1;
        ctx.fillStyle = ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1 - ring;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(x, y, 3 + ring * 13, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      });
      ctx.font = `700 ${Math.max(12, size * 0.02)}px ${fontFamily}`;
      ctx.textBaseline = "middle";
      const [usX, usY] = project(US.houston);
      const [inX, inY] = project(INDIA.chennai);
      ctx.fillStyle = colors.usd;
      ctx.textAlign = "left";
      ctx.fillText("US", usX + 16, usY + 14);
      ctx.fillStyle = colors.inr;
      ctx.textAlign = "right";
      ctx.fillText("India", inX - 16, inY + 14);
    }

    function loop(now: number) {
      frame = 0;
      draw(now);
      if (visible && !still) frame = requestAnimationFrame(loop);
    }
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(loop);
    };

    const resizer = new ResizeObserver(() => {
      size = canvas.clientWidth;
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.height = Math.round(size * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      wake();
    });
    resizer.observe(canvas);
    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    });
    watcher.observe(canvas);
    // Redraw when the theme changes, for people whose globe holds still.
    const theme = new MutationObserver(wake);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      aim.x = event.clientX / window.innerWidth - 0.5;
      aim.y = event.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      watcher.disconnect();
      theme.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`aspect-square ${className}`} />;
}
