"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { parseFadeInQueryParam } from "@/lib/date-utils";
import styles from "./KioskFadeInOverlay.module.css";

interface KioskFadeInOverlayProps {
  /** Playback speed multiplier. 1.0 = authored speed (~0.61s draw + ~0.48s site reveal). */
  speed?: number;
}

type PieceDef =
  | { type: "polygon"; points: string }
  | { type: "rect"; x: number; y: number; width: number; height: number }
  | { type: "path"; d: string };

const PIECES: PieceDef[] = [
  { type: "polygon", points: "74.35 0 0 0 0 90.65" },
  { type: "polygon", points: "0 91.68 0 281.1 144.31 281.1" },
  {
    type: "polygon",
    points: "147.75 281.1 169.57 281.1 169.57 0 147.65 0 147.75 281.1",
  },
  { type: "polygon", points: "241.05 0 241.05 103.96 317.22 0" },
  {
    type: "polygon",
    points: "243.45 180.64 241.05 183.85 241.05 281.1 315.29 281.1",
  },
  {
    type: "polygon",
    points: "350.77 67.32 294.71 135.79 405.49 281.1 405.62 67.32 350.77 67.32",
  },
  { type: "rect", x: 477.5, y: 67.32, width: 74.48, height: 213.78 },
  {
    type: "path",
    d: "M694.93,183.85v-87.69c0-18.32-11.51-29.83-35.34-29.83h-36.14v148.16h36.14c24.23,0,35.34-12.31,35.34-30.63Z",
  },
  {
    type: "path",
    d: "M766,82.58V0h-101.93c50.33,2.11,96.2,27.63,101.93,82.58Z",
  },
  {
    type: "path",
    d: "M662.63,281.1h103.37v-80.85c-5.8,54.58-52.47,79.57-103.37,80.85Z",
  },
];

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (t: number) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t: number) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;

  return (u: number) => {
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    let t = u;
    for (let i = 0; i < 6; i++) {
      const dx = sampleDX(t);
      if (Math.abs(dx) < 1e-6) break;
      const next = t - (sampleX(t) - u) / dx;
      t = Math.min(1, Math.max(0, next));
    }
    return sampleY(t);
  };
}

function renderPiece(piece: PieceDef, key: number, className?: string) {
  if (piece.type === "polygon") {
    return <polygon key={key} className={className} points={piece.points} />;
  }
  if (piece.type === "rect") {
    return (
      <rect
        key={key}
        className={className}
        x={piece.x}
        y={piece.y}
        width={piece.width}
        height={piece.height}
      />
    );
  }
  return <path key={key} className={className} d={piece.d} />;
}

/**
 * Full-screen pure-white kiosk entrance curtain activated by `?fadein=true`.
 * Draws the KTD gradient stroke outlines left-to-right, then fades out the
 * white curtain + strokes directly to reveal the rendered site underneath.
 */
export function KioskFadeInOverlay({ speed = 1.0 }: KioskFadeInOverlayProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchStr = searchParams.toString();
  const navKey = `${pathname}?${searchStr}`;
  const shouldPlay = parseFadeInQueryParam(searchStr);

  const [completedNavKey, setCompletedNavKey] = useState<string | null>(null);
  if (completedNavKey !== null && completedNavKey !== navKey) {
    setCompletedNavKey(null);
  }
  const isActive = shouldPlay && completedNavKey !== navKey;

  const overlayRef = useRef<HTMLDivElement>(null);
  const strokeGRef = useRef<SVGGElement>(null);
  const rawId = useId();
  const gradId = `ktdDrawGrad-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  // Hand off seamlessly from the pre-hydration <head> CSS curtain once mounted
  useLayoutEffect(() => {
    document.documentElement.removeAttribute("data-fadein");
  }, [navKey]);

  useEffect(() => {
    if (!isActive) return;

    const overlayEl = overlayRef.current;
    const strokeG = strokeGRef.current;
    if (!overlayEl || !strokeG) return;

    let finished = false;
    let rafId = 0;
    const complete = () => {
      if (finished) return;
      finished = true;
      overlayEl.style.opacity = "0";
      setCompletedNavKey(navKey);
    };

    const f = 1 / (speed || 1.0);

    // Respect reduced motion preference with a brief, non-strobing curtain fade
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      strokeG.style.opacity = "0";
      const reducedDur = 220 * f;
      let startTime: number | null = null;
      const tickReduced = (now: number) => {
        if (startTime === null) startTime = now;
        const t = Math.min(1, (now - startTime) / reducedDur);
        overlayEl.style.opacity = (1 - t).toFixed(3);
        if (t < 1) {
          rafId = window.requestAnimationFrame(tickReduced);
        } else {
          complete();
        }
      };
      rafId = window.requestAnimationFrame(tickReduced);
      const fallbackId = window.setTimeout(complete, Math.ceil(reducedDur + 400));
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        window.clearTimeout(fallbackId);
      };
    }

    const pieces = Array.from(
      strokeG.querySelectorAll<SVGGeometryElement>(".piece")
    )
      .map((el) => {
        let len = 500;
        let x = 0;
        try {
          len = el.getTotalLength();
        } catch {
          len = 500;
        }
        try {
          x = el.getBBox().x;
        } catch {
          x = 0;
        }
        return { el, len, x };
      })
      .sort((a, b) => a.x - b.x);

    const easeDraw = cubicBezier(0.37, 0, 0.63, 1);
    const easeReveal = cubicBezier(0.78, 0, 0.35, 1);
    const maxLen = Math.max(...pieces.map((p) => p.len), 1);
    const stagger = 6 * f;
    const revealDur = 480 * f;
    const strokeFadeInDur = 50 * f;

    const plan = pieces.map(({ el, len }, i) => {
      const delay = i * stagger;
      const dDur = (420 + 140 * (len / maxLen)) * f;
      return { el, len, delay, dDur, drawEnd: delay + dDur };
    });

    const allDrawEnd = Math.max(...plan.map((item) => item.drawEnd));
    const revealStart = allDrawEnd;
    const totalEnd = revealStart + revealDur;

    // Prepare stroke geometry before revealing stroke group
    overlayEl.style.opacity = "1";
    plan.forEach(({ el, len }) => {
      el.style.strokeWidth = "2.2";
      el.style.strokeLinecap = "round";
      el.style.strokeLinejoin = "round";
      el.style.strokeOpacity = "0";
      el.style.strokeDasharray = `${len} ${len + 4}`;
      el.style.strokeDashoffset = String(len + 2);
    });
    strokeG.style.opacity = "1";

    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;

      plan.forEach(({ el, len, delay, dDur }) => {
        const drawT = Math.min(1, Math.max(0, (elapsed - delay) / dDur));
        const dashOffset = (len + 2) * (1 - easeDraw(drawT));
        el.style.strokeDashoffset = dashOffset.toFixed(2);

        if (elapsed <= delay) {
          el.style.strokeOpacity = "0";
        } else if (elapsed < delay + strokeFadeInDur) {
          const inT = (elapsed - delay) / strokeFadeInDur;
          el.style.strokeOpacity = (1 - (1 - inT) * (1 - inT)).toFixed(3);
        } else {
          el.style.strokeOpacity = "1";
        }
      });

      if (elapsed > revealStart) {
        const revealT = Math.min(1, (elapsed - revealStart) / revealDur);
        overlayEl.style.opacity = (1 - easeReveal(revealT)).toFixed(4);
      }

      if (elapsed < totalEnd) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        complete();
      }
    };

    rafId = window.requestAnimationFrame(tick);
    // Fail-safe so a throttled kiosk WebView can never remain covered
    const fallbackId = window.setTimeout(complete, Math.ceil(totalEnd + 800));

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(fallbackId);
    };
  }, [isActive, navKey, speed]);

  if (!isActive) return null;

  return (
    <div ref={overlayRef} className={styles.overlay} aria-hidden="true">
      <svg
        viewBox="0 0 766 281.1"
        className={styles.logoSvg}
        focusable="false"
      >
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="36"
            x2="766"
            y2="262"
          >
            <stop offset="0" stopColor="var(--ktd-grad-1)" />
            <stop offset="0.18" stopColor="var(--ktd-grad-2)" />
            <stop offset="0.44" stopColor="var(--ktd-grad-3)" />
            <stop offset="0.70" stopColor="var(--ktd-grad-4)" />
            <stop offset="1" stopColor="var(--ktd-grad-5)" />
          </linearGradient>
        </defs>

        <g
          ref={strokeGRef}
          fill="none"
          stroke={`url(#${gradId})`}
          style={{ opacity: 0 }}
        >
          {PIECES.map((piece, i) => renderPiece(piece, i, "piece"))}
        </g>
      </svg>
    </div>
  );
}
