import { cacheLife, cacheTag } from "next/cache";
import {
  buildEmptyKansliaPayload,
  DEFAULT_KANSLIA_HOURS_HTML_URL,
  DEFAULT_KANSLIA_OPENING_HOURS,
  DEFAULT_SERVICEMAP_UNIT_URL,
  parseKansliaHoursFromHtml,
  parseServicemapUnitJson,
  PUBLIC_KANSLIA_DIRECTORY_URL,
} from "./kanslia-parser";
import type { KansliaOpeningHours, KansliaPayload } from "./kanslia-types";

export const TILU_KANSLIA_API_URL =
  process.env.TILU_KANSLIA_API_URL ?? DEFAULT_SERVICEMAP_UNIT_URL;

export const TILU_KANSLIA_HOURS_URL =
  process.env.TILU_KANSLIA_HOURS_URL ??
  process.env.TILU_KANSLIA_URL ??
  DEFAULT_KANSLIA_HOURS_HTML_URL;

const FETCH_TIMEOUT_MS = 8000;
const INITIAL_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 15 * 60 * 1000;
export const KANSLIA_FALLBACK_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface KansliaFallbackCacheEntry {
  payload: KansliaPayload;
  cachedAt: number;
}

let fallbackKansliaCache: KansliaFallbackCacheEntry | null = null;
let fallbackHoursCache: KansliaOpeningHours | null = null;
let inFlightKansliaPromise: Promise<KansliaPayload> | null = null;
let inFlightHoursPromise: Promise<KansliaOpeningHours> | null = null;
let kansliaBackoff: { until: number; delayMs: number } | null = null;

export function selectFreshFallbackKansliaPayload(
  entry: KansliaFallbackCacheEntry | null,
  nowMs: number = Date.now(),
  openingHours: KansliaOpeningHours = fallbackHoursCache ??
    DEFAULT_KANSLIA_OPENING_HOURS,
): KansliaPayload {
  if (entry && nowMs - entry.cachedAt < KANSLIA_FALLBACK_MAX_AGE_MS) {
    return {
      ...entry.payload,
      usedFallbackCache: true,
    };
  }
  return buildEmptyKansliaPayload(new Date(nowMs), openingHours);
}

function buildFallbackKansliaPayload(
  openingHours: KansliaOpeningHours,
): KansliaPayload {
  const resolved = selectFreshFallbackKansliaPayload(
    fallbackKansliaCache,
    Date.now(),
    openingHours,
  );
  if (resolved.staff.length === 0) {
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

async function fetchKansliaOpeningHoursUncached(): Promise<KansliaOpeningHours> {
  try {
    const response = await fetch(TILU_KANSLIA_HOURS_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/html,application/xhtml+xml;q=0.9",
        "User-Agent": "TiluInfo-Kiosk/1.0",
      },
    });

    if (!response.ok) {
      throw new Error(`Kanslia hours fetch failed with status ${response.status}`);
    }

    const html = await response.text();
    const hours = parseKansliaHoursFromHtml(html);
    fallbackHoursCache = hours;
    return hours;
  } catch (error) {
    if (!fallbackHoursCache) {
      console.error("Failed to fetch or parse Tilu kanslia hours:", error);
    }
    return fallbackHoursCache ?? DEFAULT_KANSLIA_OPENING_HOURS;
  }
}

/**
 * Fetches only the kanslia opening-hours paragraph, warmed at build time and
 * revalidated at most once every 30 days because opening hours change rarely.
 */
export async function getKansliaOpeningHours(): Promise<KansliaOpeningHours> {
  "use cache";
  cacheTag("tilu-kanslia-hours");
  cacheLife({
    stale: 86_400, // 1 day
    revalidate: 2_592_000, // 30 days
    expire: 7_776_000, // 90 days
  });

  if (inFlightHoursPromise) {
    return inFlightHoursPromise;
  }

  inFlightHoursPromise = fetchKansliaOpeningHoursUncached().finally(() => {
    inFlightHoursPromise = null;
  });
  return inFlightHoursPromise;
}

async function fetchServicemapStaffUncached(
  openingHours: KansliaOpeningHours,
): Promise<KansliaPayload> {
  if (kansliaBackoff && Date.now() < kansliaBackoff.until) {
    return buildFallbackKansliaPayload(openingHours);
  }

  try {
    const response = await fetch(TILU_KANSLIA_API_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "application/json",
        "User-Agent": "TiluInfo-Kiosk/1.0",
      },
    });

    if (response.status === 429 || !response.ok) {
      throw new Error(`Servicemap API fetch failed with status ${response.status}`);
    }

    const json: unknown = await response.json();
    const payload = parseServicemapUnitJson(json, new Date(), {
      sourceUrl: PUBLIC_KANSLIA_DIRECTORY_URL,
      openingHours,
    });

    if (payload.staff.length > 0) {
      kansliaBackoff = null;
      fallbackKansliaCache = {
        payload,
        cachedAt: Date.now(),
      };
      return payload;
    }

    return buildFallbackKansliaPayload(openingHours);
  } catch (error) {
    recordKansliaBackoff();
    if (!fallbackKansliaCache) {
      console.error("Failed to fetch or parse Tilu Servicemap API:", error);
    }
    return buildFallbackKansliaPayload(openingHours);
  }
}

export async function getKansliaPayload(): Promise<KansliaPayload> {
  "use cache";
  cacheTag("tilu-kanslia-v2");
  cacheLife({
    stale: 900,
    revalidate: 3600,
    expire: 86400,
  });

  if (inFlightKansliaPromise) {
    return inFlightKansliaPromise;
  }

  inFlightKansliaPromise = getKansliaOpeningHours()
    .then((openingHours) => fetchServicemapStaffUncached(openingHours))
    .finally(() => {
      inFlightKansliaPromise = null;
    });
  return inFlightKansliaPromise;
}
