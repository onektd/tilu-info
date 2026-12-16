import { cacheLife, cacheTag } from "next/cache";
import type { CalendarPayload } from "./calendar-types";
import { getHelsinkiParts } from "./date-utils";
import { parseIcsTextToPayload } from "./ics-parser";

export const TILU_ICS_URL =
  process.env.TILU_ICS_URL ??
  "https://calendar.google.com/calendar/ical/oppivantaa.fi_7f3lhu30ajgshfiss02pb6cqkk%40group.calendar.google.com/public/basic.ics";

const FETCH_TIMEOUT_MS = 8000;
const INITIAL_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 15 * 60 * 1000;
const ICS_FALLBACK_MAX_AGE_MS = 24 * 60 * 60 * 1000;

let fallbackCache: { payload: CalendarPayload; cachedAt: number } | null = null;
let inFlightIcsPromise: Promise<CalendarPayload> | null = null;
let icsBackoff: { until: number; delayMs: number } | null = null;

function buildFallbackCalendarPayload(): CalendarPayload {
  if (
    fallbackCache &&
    Date.now() - fallbackCache.cachedAt < ICS_FALLBACK_MAX_AGE_MS
  ) {
    return {
      ...fallbackCache.payload,
      usedFallbackCache: true,
    };
  }
  fallbackCache = null;

  const today = getHelsinkiParts(new Date());
  return {
    calendarName: "Tilu Lukuvuosi",
    calendarDescription: "Tikkurilan lukion opiskelijakalenteri",
    generatedAtIso: new Date().toISOString(),
    fromDateKey: today.dateKey,
    toDateKey: today.dateKey,
    periods: [],
    events: [],
    usedFallbackCache: true,
  };
}

function recordIcsBackoff() {
  const nextDelay = icsBackoff
    ? Math.min(icsBackoff.delayMs * 2, MAX_BACKOFF_MS)
    : INITIAL_BACKOFF_MS;
  icsBackoff = {
    until: Date.now() + nextDelay,
    delayMs: nextDelay,
  };
}

async function fetchCalendarPayloadUncached(): Promise<CalendarPayload> {
  if (icsBackoff && Date.now() < icsBackoff.until) {
    return buildFallbackCalendarPayload();
  }

  try {
    const response = await fetch(TILU_ICS_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/calendar, text/plain;q=0.9",
        "User-Agent": "TiluInfo-Kiosk/1.0",
      },
    });

    if (response.status === 429 || !response.ok) {
      throw new Error(`ICS fetch failed with status ${response.status}`);
    }

    const icsText = await response.text();
    const payload = parseIcsTextToPayload(icsText, new Date());
    icsBackoff = null;
    fallbackCache = { payload, cachedAt: Date.now() };
    return payload;
  } catch (error) {
    recordIcsBackoff();
    if (!fallbackCache) {
      console.error("Failed to fetch or parse Tilu ICS feed:", error);
    }
    return buildFallbackCalendarPayload();
  }
}

export async function getCalendarPayload(): Promise<CalendarPayload> {
  "use cache";
  cacheTag("tilu-calendar");
  cacheLife({
    stale: 300,
    revalidate: 600,
    expire: 604800,
  });

  if (inFlightIcsPromise) {
    return inFlightIcsPromise;
  }

  inFlightIcsPromise = fetchCalendarPayloadUncached().finally(() => {
    inFlightIcsPromise = null;
  });
  return inFlightIcsPromise;
}
