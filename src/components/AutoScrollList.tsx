"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface AutoScrollListProps {
  className?: string;
  resetKey: string;
  children: ReactNode;
}

const TOP_HOLD_MS = 2000;
const SCROLL_DURATION_MS = 9500;
const BOTTOM_HOLD_MS = 3500;
const HALF_CYCLE_MS = TOP_HOLD_MS + SCROLL_DURATION_MS + BOTTOM_HOLD_MS; // 15,000 ms
const FULL_CYCLE_MS = HALF_CYCLE_MS * 2; // 30,000 ms ping-pong

function easeInOutSine(t: number): number {
  return -(Math.cos(Math.PI * t) - 1) / 2;
}

export function AutoScrollList({
  className,
  resetKey,
  children,
}: AutoScrollListProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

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
        const elapsed = (now - startTime) % FULL_CYCLE_MS;
        let progress = 0;

        if (elapsed < HALF_CYCLE_MS) {
          // First 15s: top hold -> smooth scroll down -> bottom hold
          if (elapsed <= TOP_HOLD_MS) {
            progress = 0;
          } else if (elapsed <= TOP_HOLD_MS + SCROLL_DURATION_MS) {
            const t = (elapsed - TOP_HOLD_MS) / SCROLL_DURATION_MS;
            progress = easeInOutSine(t);
          } else {
            progress = 1;
          }
        } else {
          // Next 15s (if page stays pinned): bottom hold -> smooth scroll up -> top hold
          const backElapsed = elapsed - HALF_CYCLE_MS;
          if (backElapsed <= TOP_HOLD_MS) {
            progress = 1;
          } else if (backElapsed <= TOP_HOLD_MS + SCROLL_DURATION_MS) {
            const t = (backElapsed - TOP_HOLD_MS) / SCROLL_DURATION_MS;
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
  }, [resetKey]);

  return (
    <div ref={containerRef} className={className} data-overflowing="false">
      {children}
    </div>
  );
}
