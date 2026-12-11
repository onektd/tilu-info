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

    const downEndMs = topHoldMs + scrollDurationMs;
    const bottomEndMs = downEndMs + bottomHoldMs;
    const fullCycleMs = bottomEndMs + scrollDurationMs;

    el.scrollTop = 0;

    let rafId = 0;
    let startTime = performance.now();
    const reducedMotionMq = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      el.scrollTop = 0;
    };

    const tick = (now: number) => {
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      const overflowing = maxScroll > 2;
      if (el.dataset.overflowing !== (overflowing ? "true" : "false")) {
        el.dataset.overflowing = overflowing ? "true" : "false";
      }

      if (!overflowing || reducedMotionMq.matches) {
        rafId = 0;
        el.scrollTop = 0;
        return;
      }

      const elapsed = (now - startTime) % fullCycleMs;
      let progress = 0;

      if (elapsed <= topHoldMs) {
        progress = 0;
      } else if (elapsed <= downEndMs) {
        const t = (elapsed - topHoldMs) / scrollDurationMs;
        progress = easeInOutSine(t);
      } else if (elapsed <= bottomEndMs) {
        progress = 1;
      } else {
        const t = (elapsed - bottomEndMs) / scrollDurationMs;
        progress = 1 - easeInOutSine(t);
      }

      el.scrollTop = progress * maxScroll;
      rafId = window.requestAnimationFrame(tick);
    };

    const syncOverflow = () => {
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      const overflowing = maxScroll > 2;
      el.dataset.overflowing = overflowing ? "true" : "false";

      if (overflowing && !reducedMotionMq.matches) {
        if (rafId === 0) {
          startTime = performance.now();
          rafId = window.requestAnimationFrame(tick);
        }
      } else {
        stopLoop();
      }
    };

    const resizeObserver = new ResizeObserver(syncOverflow);
    const observeChildren = () => {
      resizeObserver.disconnect();
      resizeObserver.observe(el);
      for (const child of Array.from(el.children)) {
        resizeObserver.observe(child);
      }
      syncOverflow();
    };

    const mutationObserver = new MutationObserver(observeChildren);
    mutationObserver.observe(el, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    reducedMotionMq.addEventListener("change", syncOverflow);
    observeChildren();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      reducedMotionMq.removeEventListener("change", syncOverflow);
    };
  }, [resetKey, topHoldMs, scrollDurationMs, bottomHoldMs]);

  return (
    <div ref={containerRef} className={className} data-overflowing="false">
      {children}
    </div>
  );
}
