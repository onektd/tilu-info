"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import {
  DEFAULT_LIVE_CYCLE_SECONDS,
  getHelsinkiParts,
  parseBorderQueryParam,
  parseCycleQueryParam,
  parseHashOffset,
  type HelsinkiParts,
} from "./date-utils";

const SOFT_RELOAD_INTERVAL_MS = 15 * 60 * 1000;
const CLOCK_TICK_INTERVAL_MS = 10 * 1000;

let clockSnapshot = new Date().toISOString();
const clockListeners = new Set<() => void>();
let clockTimer: number | null = null;

function subscribeHash(callback: () => void): () => void {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function getHashSnapshot(): number {
  return parseHashOffset(window.location.hash);
}

function getHashServerSnapshot(): number {
  return 0;
}

const LOCATION_CHANGE_EVENT = "tilu:locationchange";
let historyPatched = false;

function patchHistoryOnce() {
  if (historyPatched || typeof window === "undefined") return;
  historyPatched = true;
  for (const method of ["pushState", "replaceState"] as const) {
    const original = window.history[method];
    window.history[method] = function (
      this: History,
      ...args: Parameters<History["pushState"]>
    ) {
      const result = original.apply(this, args);
      queueMicrotask(() =>
        window.dispatchEvent(new Event(LOCATION_CHANGE_EVENT))
      );
      return result;
    };
  }
}

function subscribeSearch(callback: () => void): () => void {
  patchHistoryOnce();
  window.addEventListener("popstate", callback);
  window.addEventListener(LOCATION_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(LOCATION_CHANGE_EVENT, callback);
  };
}

function getBorderSnapshot(): number {
  return parseBorderQueryParam(window.location.search);
}

function getBorderServerSnapshot(): number {
  return 0;
}

function getCycleSnapshot(): number {
  return parseCycleQueryParam(window.location.search);
}

function getCycleServerSnapshot(): number {
  return DEFAULT_LIVE_CYCLE_SECONDS;
}

function startClockTicker() {
  if (clockTimer !== null || typeof window === "undefined") return;
  clockSnapshot = new Date().toISOString();
  // Sync shortly after mount in case SSR payload timestamp is older than current time
  window.setTimeout(() => {
    clockSnapshot = new Date().toISOString();
    clockListeners.forEach((cb) => cb());
  }, 0);

  clockTimer = window.setInterval(() => {
    if (document.visibilityState === "hidden") return;
    clockSnapshot = new Date().toISOString();
    clockListeners.forEach((cb) => cb());
  }, CLOCK_TICK_INTERVAL_MS);
}

function subscribeClock(callback: () => void): () => void {
  clockListeners.add(callback);
  startClockTicker();
  return () => {
    clockListeners.delete(callback);
    if (clockListeners.size === 0 && clockTimer !== null) {
      window.clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClockSnapshot(): string {
  return clockSnapshot;
}

export function useKioskState(initialIso: string): {
  offset: number;
  safeBorderPx: number;
  cycleSeconds: number;
  nowParts: HelsinkiParts;
} {
  const offset = useSyncExternalStore(
    subscribeHash,
    getHashSnapshot,
    getHashServerSnapshot
  );

  const safeBorderPx = useSyncExternalStore(
    subscribeSearch,
    getBorderSnapshot,
    getBorderServerSnapshot
  );

  const cycleSeconds = useSyncExternalStore(
    subscribeSearch,
    getCycleSnapshot,
    getCycleServerSnapshot
  );

  const nowIso = useSyncExternalStore(
    subscribeClock,
    getClockSnapshot,
    () => initialIso
  );

  useEffect(() => {
    let pendingReload = false;

    const reloadTimer = window.setInterval(() => {
      if (document.visibilityState === "hidden") {
        pendingReload = true;
        return;
      }
      window.location.reload();
    }, SOFT_RELOAD_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") return;
      clockSnapshot = new Date().toISOString();
      clockListeners.forEach((cb) => cb());
      if (pendingReload) {
        pendingReload = false;
        window.location.reload();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(reloadTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const nowParts = useMemo(() => getHelsinkiParts(new Date(nowIso)), [nowIso]);

  return { offset, safeBorderPx, cycleSeconds, nowParts };
}
