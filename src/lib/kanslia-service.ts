import { cacheLife, cacheTag } from "next/cache";
import {
  buildEmptyKansliaPayload,
  DEFAULT_KANSLIA_SOURCE_URL,
  parseKansliaHtml,
} from "./kanslia-parser";
import type { KansliaPayload } from "./kanslia-types";

export const TILU_KANSLIA_URL =
  process.env.TILU_KANSLIA_URL ?? DEFAULT_KANSLIA_SOURCE_URL;

const FETCH_TIMEOUT_MS = 8000;
const INITIAL_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 15 * 60 * 1000;
export const KANSLIA_FALLBACK_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface KansliaFallbackCacheEntry {
  payload: KansliaPayload;
  cachedAt: number;
}

let fallbackKansliaCache: KansliaFallbackCacheEntry | null = null;
let inFlightKansliaPromise: Promise<KansliaPayload> | null = null;
let kansliaBackoff: { until: number; delayMs: number } | null = null;

export function selectFreshFallbackKansliaPayload(
  entry: KansliaFallbackCacheEntry | null,
  nowMs: number = Date.now(),
): KansliaPayload {
  if (entry && nowMs - entry.cachedAt < KANSLIA_FALLBACK_MAX_AGE_MS) {
    return {
      ...entry.payload,
      usedFallbackCache: true,
    };
  }
  return buildEmptyKansliaPayload(new Date(nowMs));
}

function buildFallbackKansliaPayload(): KansliaPayload {
  const resolved = selectFreshFallbackKansliaPayload(fallbackKansliaCache);
  if (resolved.secretaries.length === 0) {
    fallbackKansliaCache = null;
  }
  return resolved;
}

function recordKansliaBackoff() {
  const nextDelay = kansliaBackoff
    ? Math.min(kansliaBackoff.delayMs * 2, MAX_BACKOFF_MS)
    : INITIAL_BACKOFF_MS;
  kansliaBackoff = {
    until: Date.now() + nextDelay,
    delayMs: nextDelay,
  };
}

async function fetchKansliaPayloadUncached(): Promise<KansliaPayload> {
  if (kansliaBackoff && Date.now() < kansliaBackoff.until) {
    return buildFallbackKansliaPayload();
  }

  try {
    const response = await fetch(TILU_KANSLIA_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/html,application/xhtml+xml;q=0.9",
        "User-Agent": "TiluInfo-Kiosk/1.0",
      },
    });

    if (response.status === 429 || !response.ok) {
      throw new Error(`Kanslia HTML fetch failed with status ${response.status}`);
    }

    const html = await response.text();
    const payload = parseKansliaHtml(html, new Date(), TILU_KANSLIA_URL);

    if (payload.secretaries.length > 0) {
      kansliaBackoff = null;
      fallbackKansliaCache = {
        payload,
        cachedAt: Date.now(),
      };
      return payload;
    }

    return buildFallbackKansliaPayload();
  } catch (error) {
    recordKansliaBackoff();
    if (!fallbackKansliaCache) {
      console.error("Failed to fetch or parse Tilu kanslia page:", error);
    }
    return buildFallbackKansliaPayload();
  }
}

export async function getKansliaPayload(): Promise<KansliaPayload> {
  "use cache";
  cacheTag("tilu-kanslia");
  cacheLife({
    stale: 900,
    revalidate: 3600,
    expire: 86400,
  });

  if (inFlightKansliaPromise) {
    return inFlightKansliaPromise;
  }

  inFlightKansliaPromise = fetchKansliaPayloadUncached().finally(() => {
    inFlightKansliaPromise = null;
  });
  return inFlightKansliaPromise;
}
