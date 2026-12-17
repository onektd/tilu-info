import type { CalendarEvent, PeriodSpan } from "./calendar-types";

export const HELSINKI_TIMEZONE = "Europe/Helsinki";

const FINNISH_WEEKDAYS_FULL = [
  "Maanantai",
  "Tiistai",
  "Keskiviikko",
  "Torstai",
  "Perjantai",
  "Lauantai",
  "Sunnuntai",
] as const;

const FINNISH_WEEKDAYS_SHORT = [
  "Ma",
  "Ti",
  "Ke",
  "To",
  "Pe",
  "La",
  "Su",
] as const;

const FINNISH_MONTHS_NOMINATIVE = [
  "Tammikuu",
  "Helmikuu",
  "Maaliskuu",
  "Huhtikuu",
  "Toukokuu",
  "Kesäkuu",
  "Heinäkuu",
  "Elokuu",
  "Syyskuu",
  "Lokakuu",
  "Marraskuu",
  "Joulukuu",
] as const;

const ENGLISH_WEEKDAYS_FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

const ENGLISH_WEEKDAYS_SHORT = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

const ENGLISH_MONTHS_NOMINATIVE = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export interface HelsinkiParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
  dateKey: string; // YYYY-MM-DD
}

const helsinkiPartsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: HELSINKI_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export function getHelsinkiParts(date: Date = new Date()): HelsinkiParts {
  const parts = helsinkiPartsFormatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  const hour = Number(map.hour);
  const minute = Number(map.minute);
  const second = Number(map.second);
  const dateKey = `${map.year}-${map.month}-${map.day}`;

  return { year, month, day, hour, minute, second, dateKey };
}

export function formatDateKey(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateKey.split("-").map(Number);
  return { year: y, month: m, day: d };
}

/**
 * Adds `days` to a calendar dateKey using UTC date arithmetic (free of DST skips).
 */
export function addDaysToDateKey(dateKey: string, days: number): string {
  const { year, month, day } = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(year, month - 1, day + days));
  return formatDateKey(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * Returns 0 = Monday ... 6 = Sunday for a YYYY-MM-DD dateKey.
 */
export function getWeekdayIndexMondayFirst(dateKey: string): number {
  const { year, month, day } = parseDateKey(dateKey);
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0=Sun..6=Sat
  return (jsDay + 6) % 7;
}

/**
 * Returns ISO-8601 week number (1..53) and ISO week-year for a YYYY-MM-DD dateKey.
 */
export function getIsoWeekInfo(dateKey: string): { week: number; isoYear: number } {
  const { year, month, day } = parseDateKey(dateKey);
  const d = new Date(Date.UTC(year, month - 1, day));
  const dayNum = d.getUTCDay() || 7; // 1=Mon..7=Sun
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const isoYear = d.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return { week, isoYear };
}

/**
 * Parses URL hash like "", "#1", "#2" into a 0-based offset.
 * "" / "#0" / invalid -> 0 (current), "#1" -> 1 (next), "#2" -> 2, etc.
 * Caps at a sensible range [0, 52] to prevent bogus hashes.
 */
export function parseHashOffset(hash: string): number {
  const cleaned = hash.replace(/^#/, "").trim();
  if (!cleaned) return 0;
  const parsed = Number.parseInt(cleaned, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 0;
  return Math.min(parsed, 52);
}

/**
 * Parses URL search string like "?border=24" into extra safe-border pixels.
 * Clamps to [0, 240] so invalid or extreme values cannot break the layout.
 */
export function parseBorderQueryParam(search: string): number {
  if (!search) return 0;
  const params = new URLSearchParams(search);
  const raw = params.get("border");
  if (!raw) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(parsed, 240);
}

export const DEFAULT_LIVE_CYCLE_SECONDS = 30;
export const MIN_LIVE_CYCLE_SECONDS = 10;
export const MAX_LIVE_CYCLE_SECONDS = 300;

/**
 * Parses URL search string like "?cycle=45" into live cycle duration in seconds.
 * Clamps valid positive numbers to [10, 300]; returns 30 when missing or invalid.
 */
export function parseCycleQueryParam(search: string): number {
  if (!search) return DEFAULT_LIVE_CYCLE_SECONDS;
  const params = new URLSearchParams(search);
  const raw = params.get("cycle");
  if (!raw) return DEFAULT_LIVE_CYCLE_SECONDS;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_LIVE_CYCLE_SECONDS;
  }
  return Math.min(Math.max(parsed, MIN_LIVE_CYCLE_SECONDS), MAX_LIVE_CYCLE_SECONDS);
}

/**
 * Parses URL search string like "?fadein=true" or "?fadein=1" into a boolean.
 */
export function parseFadeInQueryParam(search: string): boolean {
  if (!search) return false;
  const params = new URLSearchParams(search);
  const raw = params.get("fadein");
  if (!raw) return false;
  const normalized = raw.trim().toLowerCase();
  return normalized === "true" || normalized === "1";
}

/**
 * Builds a /kiosk/live path with optional ?border=<px>&cycle=<s>&fadein=true query parameters,
 * omitting values that match their defaults (border=0, cycle=30, fadein=false).
 */
export function buildLiveUrl(
  borderPx: number,
  cycleSeconds: number,
  fadeIn = false
): string {
  const params = new URLSearchParams();
  const clampedBorder = Number.isFinite(borderPx)
    ? Math.min(Math.max(Math.round(borderPx), 0), 240)
    : 0;
  const clampedCycle = Number.isFinite(cycleSeconds)
    ? Math.min(
        Math.max(Math.round(cycleSeconds), MIN_LIVE_CYCLE_SECONDS),
        MAX_LIVE_CYCLE_SECONDS
      )
    : DEFAULT_LIVE_CYCLE_SECONDS;

  if (clampedBorder > 0) {
    params.set("border", String(clampedBorder));
  }
  if (clampedCycle !== DEFAULT_LIVE_CYCLE_SECONDS) {
    params.set("cycle", String(clampedCycle));
  }
  if (fadeIn) {
    params.set("fadein", "true");
  }

  const query = params.toString();
  return query ? `/kiosk/live?${query}` : "/kiosk/live";
}

/**
 * Builds a hash-offset kiosk path (e.g. /kiosk/viikko, /kiosk/viikko#1, or /kiosk/viikko?border=24&fadein=true#1).
 */
export function buildOffsetKioskUrl(
  basePath: "/kiosk/viikko" | "/kiosk/kuukausi",
  offset: number,
  borderPx: number,
  fadeIn = false
): string {
  const params = new URLSearchParams();
  const clampedBorder = Number.isFinite(borderPx)
    ? Math.min(Math.max(Math.round(borderPx), 0), 240)
    : 0;
  if (clampedBorder > 0) {
    params.set("border", String(clampedBorder));
  }
  if (fadeIn) {
    params.set("fadein", "true");
  }
  const query = params.toString();
  const normalizedOffset = Number.isFinite(offset)
    ? Math.min(Math.max(Math.round(offset), 0), 52)
    : 0;
  const hash = normalizedOffset > 0 ? `#${normalizedOffset}` : "";
  return query ? `${basePath}?${query}${hash}` : `${basePath}${hash}`;
}

/**
 * Builds a /kiosk/kanslia path with optional ?border=<px>&fadein=true query parameters.
 */
export function buildKansliaUrl(borderPx: number, fadeIn = false): string {
  const params = new URLSearchParams();
  const clampedBorder = Number.isFinite(borderPx)
    ? Math.min(Math.max(Math.round(borderPx), 0), 240)
    : 0;
  if (clampedBorder > 0) {
    params.set("border", String(clampedBorder));
  }
  if (fadeIn) {
    params.set("fadein", "true");
  }
  const query = params.toString();
  return query ? `/kiosk/kanslia?${query}` : "/kiosk/kanslia";
}

/**
 * Builds a /kiosk/misc path with optional ?border=<px>&fadein=true query parameters.
 */
export function buildKioskMiscUrl(borderPx: number, fadeIn = false): string {
  const params = new URLSearchParams();
  const clampedBorder = Number.isFinite(borderPx)
    ? Math.min(Math.max(Math.round(borderPx), 0), 240)
    : 0;
  if (clampedBorder > 0) {
    params.set("border", String(clampedBorder));
  }
  if (fadeIn) {
    params.set("fadein", "true");
  }
  const query = params.toString();
  return query ? `/kiosk/misc?${query}` : "/kiosk/misc";
}

export function getWeekStartDateKey(anchorDateKey: string, weekOffset: number): string {
  const weekdayIdx = getWeekdayIndexMondayFirst(anchorDateKey);
  const mondayKey = addDaysToDateKey(anchorDateKey, -weekdayIdx);
  return addDaysToDateKey(mondayKey, weekOffset * 7);
}

export function getWeekdayFullName(weekdayIdx: number): string {
  return FINNISH_WEEKDAYS_FULL[weekdayIdx] ?? "";
}

export function getWeekdayShortName(weekdayIdx: number): string {
  return FINNISH_WEEKDAYS_SHORT[weekdayIdx] ?? "";
}

export function getMonthNameNominative(month1to12: number): string {
  return FINNISH_MONTHS_NOMINATIVE[month1to12 - 1] ?? "";
}

export function getEnglishWeekdayFullName(weekdayIdx: number): string {
  return ENGLISH_WEEKDAYS_FULL[weekdayIdx] ?? "";
}

export function getEnglishWeekdayShortName(weekdayIdx: number): string {
  return ENGLISH_WEEKDAYS_SHORT[weekdayIdx] ?? "";
}

export function getEnglishMonthName(month1to12: number): string {
  return ENGLISH_MONTHS_NOMINATIVE[month1to12 - 1] ?? "";
}

export function formatPeriodLabelEn(fiPeriodLabel: string): string {
  return fiPeriodLabel.replace(/\bPeriodi\b/g, "Period");
}

export function formatFinnishShortDate(dateKey: string): string {
  const { month, day } = parseDateKey(dateKey);
  return `${day}.${month}.`;
}

export function formatFinnishFullDate(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  return `${day}.${month}.${year}`;
}

export function formatDateRangeLabel(
  startDateKey: string,
  endDateKey: string
): string {
  const start = parseDateKey(startDateKey);
  const end = parseDateKey(endDateKey);
  if (startDateKey === endDateKey) {
    return `${start.day}.${start.month}.${start.year}`;
  }
  if (start.year === end.year && start.month === end.month) {
    return `${start.day}.–${end.day}.${end.month}.${end.year}`;
  }
  if (start.year === end.year) {
    return `${start.day}.${start.month}.–${end.day}.${end.month}.${end.year}`;
  }
  return `${start.day}.${start.month}.${start.year}–${end.day}.${end.month}.${end.year}`;
}

export function formatWeekRangeLabel(
  mondayDateKey: string,
  includeWeekendOrMaxDayIndex: boolean | number
): string {
  const endOffset =
    typeof includeWeekendOrMaxDayIndex === "number"
      ? includeWeekendOrMaxDayIndex
      : includeWeekendOrMaxDayIndex
        ? 6
        : 4;
  const endKey = addDaysToDateKey(mondayDateKey, endOffset);
  return formatDateRangeLabel(mondayDateKey, endKey);
}

export function getTargetYearMonth(
  anchorDateKey: string,
  monthOffset: number
): { year: number; month: number } {
  const { year, month } = parseDateKey(anchorDateKey);
  const totalMonths = year * 12 + (month - 1) + monthOffset;
  return {
    year: Math.floor(totalMonths / 12),
    month: (totalMonths % 12) + 1,
  };
}

export interface MonthGridCell {
  dateKey: string;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  weekdayIdx: number; // 0=Mon..6=Sun
}

export interface MonthGridWeek {
  isoWeek: number;
  days: MonthGridCell[];
}

export function buildMonthGrid(year: number, month1to12: number): MonthGridWeek[] {
  const firstDayKey = formatDateKey(year, month1to12, 1);
  const daysInMonth = new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
  const lastDayKey = formatDateKey(year, month1to12, daysInMonth);

  const firstWeekdayIdx = getWeekdayIndexMondayFirst(firstDayKey);
  const gridStartKey = addDaysToDateKey(firstDayKey, -firstWeekdayIdx);

  const lastWeekdayIdx = getWeekdayIndexMondayFirst(lastDayKey);
  const gridEndKey = addDaysToDateKey(lastDayKey, 6 - lastWeekdayIdx);

  const weeks: MonthGridWeek[] = [];
  let cursor = gridStartKey;

  while (cursor <= gridEndKey) {
    const days: MonthGridCell[] = [];
    const { week } = getIsoWeekInfo(cursor);
    for (let i = 0; i < 7; i++) {
      const parts = parseDateKey(cursor);
      days.push({
        dateKey: cursor,
        dayOfMonth: parts.day,
        isCurrentMonth: parts.year === year && parts.month === month1to12,
        weekdayIdx: i,
      });
      cursor = addDaysToDateKey(cursor, 1);
    }
    weeks.push({ isoWeek: week, days });
  }

  return weeks;
}

/**
 * Filters events that overlap a specific YYYY-MM-DD day, sorted with all-day events first,
 * then chronologically by startIso, then alphabetically by title.
 */
export function getEventsForDateKey(events: CalendarEvent[], dateKey: string): CalendarEvent[] {
  return events
    .filter((ev) => ev.startDateKey <= dateKey && ev.endDateKey >= dateKey)
    .sort((a, b) => {
      if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
      if (a.startIso !== b.startIso) return a.startIso.localeCompare(b.startIso);
      return a.title.localeCompare(b.title, "fi");
    });
}

export interface WeekEventPartition {
  spanningEvents: CalendarEvent[];
  getDayEvents: (dateKey: string) => CalendarEvent[];
}

/**
 * Partitions events for a displayed week [mondayKey, mondayKey + dayCount - 1]:
 * all-day events overlapping at least `minSpanDays` (default 3) days in the
 * visible week are hoisted into `spanningEvents`, while remaining events stay
 * in their respective day columns via `getDayEvents`.
 */
export function partitionWeekEvents(
  events: CalendarEvent[],
  mondayKey: string,
  dayCount: number,
  minSpanDays = 3
): WeekEventPartition {
  const weekEndKey = addDaysToDateKey(mondayKey, dayCount - 1);
  const dayKeys = Array.from({ length: dayCount }, (_, idx) =>
    addDaysToDateKey(mondayKey, idx)
  );

  const spanningIds = new Set<string>();
  const spanningEvents: CalendarEvent[] = [];

  for (const ev of events) {
    if (!ev.allDay) continue;
    if (ev.startDateKey > weekEndKey || ev.endDateKey < mondayKey) continue;

    let overlapDays = 0;
    for (const dk of dayKeys) {
      if (ev.startDateKey <= dk && ev.endDateKey >= dk) {
        overlapDays += 1;
      }
    }

    if (overlapDays >= minSpanDays) {
      spanningIds.add(ev.id);
      spanningEvents.push(ev);
    }
  }

  spanningEvents.sort((a, b) => {
    if (a.startDateKey !== b.startDateKey) {
      return a.startDateKey.localeCompare(b.startDateKey);
    }
    return a.title.localeCompare(b.title, "fi");
  });

  return {
    spanningEvents,
    getDayEvents: (dateKey: string) =>
      getEventsForDateKey(events, dateKey).filter((ev) => !spanningIds.has(ev.id)),
  };
}

export interface WeekendDayFlags {
  includeSaturday: boolean;
  includeSunday: boolean;
  /** Highest weekday index (4 = Fri, 5 = Sat, 6 = Sun) needed for partitioning & range labels. */
  maxDayIndex: number;
}

/**
 * Determines independently whether Saturday (idx 5) and Sunday (idx 6) should be
 * shown for the week starting at `mondayKey` (true if that day has dedicated
 * non-spanning events, or matches `todayDateKey`).
 */
export function getWeekendDayFlags(
  events: CalendarEvent[],
  mondayKey: string,
  todayDateKey?: string
): WeekendDayFlags {
  const { spanningEvents } = partitionWeekEvents(events, mondayKey, 5);
  const spanningIds = new Set(spanningEvents.map((ev) => ev.id));
  const saturdayKey = addDaysToDateKey(mondayKey, 5);
  const sundayKey = addDaysToDateKey(mondayKey, 6);

  const includeSaturday =
    saturdayKey === todayDateKey ||
    getEventsForDateKey(events, saturdayKey).some((ev) => !spanningIds.has(ev.id));
  const includeSunday =
    sundayKey === todayDateKey ||
    getEventsForDateKey(events, sundayKey).some((ev) => !spanningIds.has(ev.id));

  const maxDayIndex = includeSunday ? 6 : includeSaturday ? 5 : 4;
  return { includeSaturday, includeSunday, maxDayIndex };
}

/**
 * Returns the 0-based weekday indices (Mon=0..Sun=6) to render for a week:
 * always Mon–Fri (0..4), plus Saturday (5) and/or Sunday (6) independently
 * when that day has dedicated events or matches `todayDateKey`.
 */
export function getVisibleWeekDayIndices(
  events: CalendarEvent[],
  mondayKey: string,
  todayDateKey?: string
): number[] {
  const { includeSaturday, includeSunday } = getWeekendDayFlags(
    events,
    mondayKey,
    todayDateKey
  );
  const indices = [0, 1, 2, 3, 4];
  if (includeSaturday) indices.push(5);
  if (includeSunday) indices.push(6);
  return indices;
}

/**
 * Returns true if Saturday or Sunday of the week starting at `mondayKey` has any
 * dedicated events (excluding week-spanning all-day banner events).
 */
export function hasWeekendEventsInWeek(
  events: CalendarEvent[],
  mondayKey: string
): boolean {
  const { includeSaturday, includeSunday } = getWeekendDayFlags(events, mondayKey);
  return includeSaturday || includeSunday;
}

/**
 * Computes day-aware time display info so multi-day timed events show start/end arrows
 * or all-day on intermediate days instead of inverted HH:MM ranges.
 */
export function getEventDayTimeInfo(
  ev: CalendarEvent,
  dayDateKey: string
): { isAllDayForDay: boolean; timeLabel: string } {
  if (ev.allDay) {
    return { isAllDayForDay: true, timeLabel: "" };
  }
  if (ev.startDateKey === ev.endDateKey) {
    if (ev.startTimeLabel && ev.endTimeLabel) {
      return {
        isAllDayForDay: false,
        timeLabel: `${ev.startTimeLabel}–${ev.endTimeLabel}`,
      };
    }
    return { isAllDayForDay: false, timeLabel: ev.startTimeLabel ?? "" };
  }
  if (dayDateKey === ev.startDateKey) {
    return {
      isAllDayForDay: false,
      timeLabel: ev.startTimeLabel ? `${ev.startTimeLabel}→` : "",
    };
  }
  if (dayDateKey === ev.endDateKey) {
    if (ev.endTimeLabel) {
      return { isAllDayForDay: false, timeLabel: `→${ev.endTimeLabel}` };
    }
    return { isAllDayForDay: true, timeLabel: "" };
  }
  return { isAllDayForDay: true, timeLabel: "" };
}

/**
 * Returns a concise label of Periodi 1-5 spans overlapping [fromDateKey, toDateKey],
 * e.g. "Periodi 3" or "Periodi 3 · Periodi 4".
 */
export function getPeriodLabelForRange(
  periods: PeriodSpan[],
  fromDateKey: string,
  toDateKey: string
): string | null {
  const overlapping = periods
    .filter((p) => p.startDateKey <= toDateKey && p.endDateKey >= fromDateKey)
    .sort((a, b) => a.startDateKey.localeCompare(b.startDateKey));

  const seen = new Set<string>();
  const labels: string[] = [];
  for (const p of overlapping) {
    if (!seen.has(p.label)) {
      seen.add(p.label);
      labels.push(p.label);
    }
  }
  return labels.length > 0 ? labels.join(" · ") : null;
}

/**
 * Returns the whole-month offset between `todayKey`'s month and `targetDateKey`'s month.
 */
export function getMonthOffsetForDateKey(
  todayKey: string,
  targetDateKey: string
): number {
  const today = parseDateKey(todayKey);
  const target = parseDateKey(targetDateKey);
  return (target.year - today.year) * 12 + (target.month - today.month);
}

/**
 * Returns the whole-week offset between `todayKey`'s Monday and `targetDateKey`'s Monday.
 */
export function getWeekOffsetForDateKey(
  todayKey: string,
  targetDateKey: string
): number {
  const baseMonday = parseDateKey(getWeekStartDateKey(todayKey, 0));
  const targetMonday = parseDateKey(getWeekStartDateKey(targetDateKey, 0));
  const baseMs = Date.UTC(baseMonday.year, baseMonday.month - 1, baseMonday.day);
  const targetMs = Date.UTC(
    targetMonday.year,
    targetMonday.month - 1,
    targetMonday.day
  );
  return Math.round((targetMs - baseMs) / (7 * 86_400_000));
}
