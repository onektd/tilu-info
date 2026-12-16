import type { CalendarEvent } from "./calendar-types";
import {
  addDaysToDateKey,
  getEventsForDateKey,
  getWeekdayIndexMondayFirst,
} from "./date-utils";
import { findSchoolHolidayForDate } from "./kanslia-parser";

export interface TargetSchoolDay {
  dateKey: string;
  isTodaySchoolDay: boolean;
  holidayTitle: string | null;
}

/**
 * Resolves the target school day for dashboard previews: returns `todayKey`
 * if it is a weekday (Mon–Fri) without an all-day holiday event; otherwise
 * scans forward up to `maxLookaheadDays` for the next school weekday.
 */
export function findNextSchoolDay(
  todayKey: string,
  events: CalendarEvent[],
  maxLookaheadDays = 21
): TargetSchoolDay {
  const todayWeekday = getWeekdayIndexMondayFirst(todayKey);
  const todayHoliday = findSchoolHolidayForDate(events, todayKey);
  const isTodaySchoolDay = todayWeekday < 5 && todayHoliday === null;

  if (isTodaySchoolDay) {
    return {
      dateKey: todayKey,
      isTodaySchoolDay: true,
      holidayTitle: null,
    };
  }

  for (let offset = 1; offset <= maxLookaheadDays; offset += 1) {
    const candidateKey = addDaysToDateKey(todayKey, offset);
    const weekday = getWeekdayIndexMondayFirst(candidateKey);
    if (weekday >= 5) continue;
    const holiday = findSchoolHolidayForDate(events, candidateKey);
    if (holiday !== null) continue;
    return {
      dateKey: candidateKey,
      isTodaySchoolDay: false,
      holidayTitle: todayHoliday,
    };
  }

  return {
    dateKey: todayKey,
    isTodaySchoolDay: false,
    holidayTitle: todayHoliday,
  };
}

export interface UpcomingEventItem {
  dateKey: string;
  event: CalendarEvent;
}

/**
 * Collects up to `limit` upcoming event occurrences on days strictly after
 * `afterDateKey`, ordered chronologically by day and event order.
 */
export function getUpcomingEventsAfterDate(
  events: CalendarEvent[],
  afterDateKey: string,
  limit = 3,
  maxLookaheadDays = 45
): UpcomingEventItem[] {
  if (limit <= 0) return [];
  const results: UpcomingEventItem[] = [];
  const seenEventIds = new Set<string>();

  for (let offset = 1; offset <= maxLookaheadDays; offset += 1) {
    const dateKey = addDaysToDateKey(afterDateKey, offset);
    const dayEvents = getEventsForDateKey(events, dateKey);
    for (const event of dayEvents) {
      if (seenEventIds.has(event.id)) continue;
      seenEventIds.add(event.id);
      results.push({ dateKey, event });
      if (results.length >= limit) {
        return results;
      }
    }
  }

  return results;
}
