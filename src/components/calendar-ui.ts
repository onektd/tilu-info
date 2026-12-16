import type { CalendarEvent, EventCategory } from "@/lib/calendar-types";
import { getEventDayTimeInfo, type HelsinkiParts } from "@/lib/date-utils";

export const CATEGORY_LABELS: Record<EventCategory, { fi: string; en: string }> = {
  yo: { fi: "YO-koe", en: "YO-koe" },
  exam: { fi: "Koe / Arviointi", en: "Koe / Arviointi" },
  abi: { fi: "Abi", en: "Abi" },
  holiday: { fi: "Loma", en: "Loma" },
  event: { fi: "Tapahtuma", en: "Tapahtuma" },
  opo: { fi: "OPO", en: "OPO" },
  paja: { fi: "Pajat", en: "Pajat" },
  schedule: { fi: "Aikataulu", en: "Aikataulu" },
  ib: { fi: "IB", en: "IB" },
  general: { fi: "Yleinen", en: "Yleinen" },
};

export const CATEGORY_LABELS_FI: Record<EventCategory, string> = {
  yo: CATEGORY_LABELS.yo.fi,
  exam: CATEGORY_LABELS.exam.fi,
  abi: CATEGORY_LABELS.abi.fi,
  holiday: CATEGORY_LABELS.holiday.fi,
  event: CATEGORY_LABELS.event.fi,
  opo: CATEGORY_LABELS.opo.fi,
  paja: CATEGORY_LABELS.paja.fi,
  schedule: CATEGORY_LABELS.schedule.fi,
  ib: CATEGORY_LABELS.ib.fi,
  general: CATEGORY_LABELS.general.fi,
};

export function formatOffsetBadgeLabel(
  unit: "week" | "month",
  offset: number
): { fi: string; en: string } | null {
  if (offset <= 0) return null;
  if (unit === "week") {
    if (offset === 1) {
      return { fi: "Seuraava viikko (#1)", en: "Next week (#1)" };
    }
    return {
      fi: `+${offset} viikkoa (#${offset})`,
      en: `+${offset} weeks (#${offset})`,
    };
  }
  if (offset === 1) {
    return { fi: "Seuraava kuukausi (#1)", en: "Next month (#1)" };
  }
  return {
    fi: `+${offset} kuukautta (#${offset})`,
    en: `+${offset} months (#${offset})`,
  };
}

export function translateRoleToEn(role: string): string {
  const lower = role.trim().toLowerCase();
  if (lower.includes("lukiosihteeri")) return "School Secretary";
  if (lower.includes("koulusihteeri")) return "School Secretary";
  if (lower.includes("toimistosihteeri")) return "Office Secretary";
  if (lower.includes("apulaisrehtori")) return "Vice Principal";
  if (lower.includes("vararehtori")) return "Deputy Principal";
  if (lower.includes("rehtori")) return "Principal";
  if (lower.includes("ib-koordinaattori")) return "IB Coordinator";
  if (lower.includes("tekninen kouluisäntä")) return "Facility Manager";
  if (lower.includes("vartija")) return "Security Guard";
  if (lower.includes("sihteeri")) return "Secretary";
  return "Staff";
}

export type StaffDensity = "single" | "pair" | "quad" | "six" | "dense";

export function getStaffDensity(count: number): StaffDensity {
  if (count <= 1) return "single";
  if (count === 2) return "pair";
  if (count <= 4) return "quad";
  if (count <= 6) return "six";
  return "dense";
}

export type EventLiveStatus = "ongoing" | "upcoming" | "ended" | null;

function parseMinutes(hhmm: string | null): number | null {
  if (!hhmm) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function getEventStatuses(
  events: CalendarEvent[],
  isToday: boolean,
  nowParts: HelsinkiParts
): Map<string, EventLiveStatus> {
  const result = new Map<string, EventLiveStatus>();
  if (!isToday) return result;

  const todayKey = nowParts.dateKey;
  const nowMinutes = nowParts.hour * 60 + nowParts.minute;
  let foundNextUpcoming = false;

  for (const ev of events) {
    if (ev.allDay) {
      result.set(ev.id, null);
      continue;
    }

    const startMin =
      ev.startDateKey < todayKey ? 0 : parseMinutes(ev.startTimeLabel);
    const rawEndMin =
      ev.endDateKey > todayKey ? 24 * 60 : parseMinutes(ev.endTimeLabel);
    const endMin =
      rawEndMin ?? (startMin !== null ? Math.min(24 * 60, startMin + 60) : null);

    if (startMin === null) {
      result.set(ev.id, null);
      continue;
    }

    if (endMin !== null && nowMinutes >= startMin && nowMinutes < endMin) {
      result.set(ev.id, "ongoing");
    } else if (nowMinutes < startMin) {
      if (!foundNextUpcoming) {
        result.set(ev.id, "upcoming");
        foundNextUpcoming = true;
      } else {
        result.set(ev.id, null);
      }
    } else {
      result.set(ev.id, "ended");
    }
  }

  return result;
}

export function formatTimeLabel(
  event: CalendarEvent,
  dateKey: string
): { isAllDay: boolean; fi: string; en: string } {
  const timeInfo = getEventDayTimeInfo(event, dateKey);
  if (timeInfo.isAllDayForDay || !timeInfo.timeLabel) {
    return { isAllDay: true, fi: "Koko päivä", en: "All day" };
  }
  return {
    isAllDay: false,
    fi: timeInfo.timeLabel,
    en: timeInfo.timeLabel,
  };
}

export type StudentNavTab = "calendar" | "ruokavuorot" | "ruokalistat" | "staff";

const CALENDAR_ROUTES = new Set(["/"]);

/**
 * Normalizes a pathname by stripping `/index.html` and trailing slashes,
 * defaulting empty or nullish values to `"/"`.
 */
export function normalizeStudentPathname(
  pathname: string | null | undefined
): string {
  if (!pathname) return "/";
  let normalized = pathname.trim().replace(/\/index\.html$/i, "");
  while (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  return normalized || "/";
}

/**
 * Resolves which top-level student navigation tab should be active for a route.
 */
export function getActiveStudentNavTab(
  pathname: string | null | undefined
): StudentNavTab | null {
  const normalized = normalizeStudentPathname(pathname);
  if (CALENDAR_ROUTES.has(normalized)) {
    return "calendar";
  }
  if (normalized === "/ruokavuorot") {
    return "ruokavuorot";
  }
  if (normalized === "/ruokalistat") {
    return "ruokalistat";
  }
  if (normalized === "/henkilokunta") {
    return "staff";
  }
  return null;
}
