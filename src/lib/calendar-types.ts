export type EventCategory =
  | "yo"
  | "exam"
  | "abi"
  | "holiday"
  | "event"
  | "opo"
  | "paja"
  | "schedule"
  | "ib"
  | "general";

export interface EventAttachment {
  url: string;
  filename: string;
  mimeType?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  /** Helsinki local date YYYY-MM-DD of the event start */
  startDateKey: string;
  /**
   * Helsinki local inclusive end date YYYY-MM-DD.
   * For all-day ICS events where DTEND is exclusive (e.g. 2026-12-20 for 19.12.),
   * this is normalized to the inclusive last day (2026-12-19).
   */
  endDateKey: string;
  /** Start instant in ISO-8601 UTC */
  startIso: string;
  /** End instant in ISO-8601 UTC */
  endIso: string;
  /** Last modified / DTSTAMP instant in ISO-8601 UTC, used for tie-breaking */
  lastModifiedIso?: string;
  /** Formatted HH:MM in Europe/Helsinki, or null for all-day events */
  startTimeLabel: string | null;
  /** Formatted HH:MM in Europe/Helsinki, or null when same/missing/all-day */
  endTimeLabel: string | null;
  allDay: boolean;
  location: string | null;
  locations?: string[];
  descriptionSnippet: string | null;
  descriptionFull: string | null;
  attachments?: EventAttachment[];
  category: EventCategory;
}

export interface RuokavuorotSchedule {
  eventId: string;
  title: string;
  startDateKey: string;
  filename: string;
  url: string;
  previewUrl: string;
  mimeType?: string;
}

export interface PeriodSpan {
  id: string;
  label: string;
  startDateKey: string;
  endDateKey: string;
}

export interface CalendarPayload {
  calendarName: string;
  calendarDescription: string;
  generatedAtIso: string;
  fromDateKey: string;
  toDateKey: string;
  periods: PeriodSpan[];
  events: CalendarEvent[];
  ruokavuorot?: RuokavuorotSchedule | null;
  usedFallbackCache: boolean;
}
