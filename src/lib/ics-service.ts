import { cacheLife, cacheTag } from "next/cache";
import type { CalendarPayload } from "./calendar-types";
import { getHelsinkiParts } from "./date-utils";
import { parseIcsTextToPayload } from "./ics-parser";

export const TILU_ICS_URL =
  process.env.TILU_ICS_URL ??
  "https://calendar.google.com/calendar/ical/oppivantaa.fi_7f3lhu30ajgshfiss02pb6cqkk%40group.calendar.google.com/public/basic.ics";

const FETCH_TIMEOUT_MS = 8000;

let fallbackPayload: CalendarPayload | null = null;

export async function getCalendarPayload(): Promise<CalendarPayload> {
  "use cache";
  cacheTag("tilu-calendar");
  cacheLife({
    stale: 300,
    revalidate: 900,
    expire: 604800,
  });

  try {
    const response = await fetch(TILU_ICS_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/calendar, text/plain;q=0.9",
        "User-Agent": "TiluKalenteri-Anthias/1.0",
      },
    });

    if (!response.ok) {
      throw new Error(`ICS fetch failed with status ${response.status}`);
    }

    const icsText = await response.text();
    const payload = parseIcsTextToPayload(icsText, new Date());
    fallbackPayload = payload;
    return payload;
  } catch (error) {
    if (fallbackPayload) {
      return {
        ...fallbackPayload,
        usedFallbackCache: true,
      };
    }

    console.error("Failed to fetch or parse Tilu ICS feed:", error);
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
}
