"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface AutoScrollListProps {
  className?: string;
  resetKey: string;
  topHoldMs?: number;
  scrollDurationMs?: number;
  bottomHoldMs?: number;
  children: ReactNode;
}

const DEFAULT_TOP_HOLD_MS = 2000;
const DEFAULT_SCROLL_DURATION_MS = 9500;
const DEFAULT_BOTTOM_HOLD_MS = 3500;

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export function AutoScrollList({
  className,
  resetKey,
  topHoldMs = DEFAULT_TOP_HOLD_MS,
  scrollDurationMs = DEFAULT_SCROLL_DURATION_MS,
  bottomHoldMs = DEFAULT_BOTTOM_HOLD_MS,
  children,
}: AutoScrollListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const halfCycleMs = topHoldMs + scrollDurationMs + bottomHoldMs;
    const fullCycleMs = halfCycleMs * 2;

    el.scrollTop = 0;

    let rafId = 0;
    let startTime = performance.now();

    const updateOverflowAttr = () => {
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      el.dataset.overflowing = maxScroll > 2 ? "true" : "false";
      return maxScroll;
    };

    const tick = (now: number) => {
      const maxScroll = updateOverflowAttr();
      if (maxScroll > 2) {
        const elapsed = (now - startTime) % fullCycleMs;
        let progress = 0;

        if (elapsed < halfCycleMs) {
          // First half: top hold -> smooth scroll down -> bottom hold
          if (elapsed <= topHoldMs) {
            progress = 0;
          } else if (elapsed <= topHoldMs + scrollDurationMs) {
            const t = (elapsed - topHoldMs) / scrollDurationMs;
            progress = easeInOutSine(t);
          } else {
            progress = 1;
          }
        } else {
          // Second half: bottom hold -> smooth scroll up -> top hold
          const backElapsed = elapsed - halfCycleMs;
          if (backElapsed <= topHoldMs) {
            progress = 1;
          } else if (backElapsed <= topHoldMs + scrollDurationMs) {
            const t = (backElapsed - topHoldMs) / scrollDurationMs;
            progress = 1 - easeInOutSine(t);
          } else {
            progress = 0;
          }
        }

        el.scrollTop = progress * maxScroll;
      } else {
        el.scrollTop = 0;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const resizeObserver = new ResizeObserver(() => {
      const maxScroll = updateOverflowAttr();
      if (maxScroll <= 2) {
        el.scrollTop = 0;
        startTime = performance.now();
      }
    });
    resizeObserver.observe(el);

    updateOverflowAttr();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [resetKey, topHoldMs, scrollDurationMs, bottomHoldMs]);

  return (
    <div ref={containerRef} className={className} data-overflowing="false">
      {children}
    </div>
  );
}
