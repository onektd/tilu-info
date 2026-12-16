import type { CalendarEvent } from "./calendar-types";
import {
  addDaysToDateKey,
  getEventsForDateKey,
  getWeekdayIndexMondayFirst,
  type HelsinkiParts,
} from "./date-utils";
import type {
  KansliaHoursSchedule,
  KansliaOpenStatus,
  KansliaPayload,
  SecretaryContact,
  TimeWindow,
} from "./kanslia-types";

export const DEFAULT_KANSLIA_SOURCE_URL =
  "https://tikkurilanlukio.vantaa.fi/fi/tikkurilan-lukion-yhteystiedot";

/**
 * Tehtävänimikkeet (case-insensitive), jotka poimitaan /kanslia-sivulle.
 * Lisää listaan esim. /apulaisrehtori/i tai /rehtori/i näyttääksesi muita rooleja.
 */
export const INCLUDED_ROLE_PATTERNS: RegExp[] = [/sihteeri/i];

/**
 * Henkilöt tai rooli + nimi -yhdistelmät, jotka piilotetaan listalta.
 * Esimerkki: "Apulaisrehtori Marianne" tai "Marianne Heikkilä".
 */
export const EXCLUDED_PEOPLE: string[] = [];

const DEFAULT_NORMAL_HOURS: KansliaHoursSchedule = {
  rawText: "ma - to 8.15 - 12.30",
  daysLabelFi: "Ma–to",
  daysLabelEn: "Mon–Thu",
  weekdays: [0, 1, 2, 3],
  windows: [
    { startMinute: 8 * 60 + 15, endMinute: 12 * 60 + 30, label: "08:15–12:30" },
  ],
};

const DEFAULT_EXAM_HOURS: KansliaHoursSchedule = {
  rawText: "päättöviikon aikana ma - to 8.15 - 9.15 ja 12.00 - 14.00",
  daysLabelFi: "Ma–to",
  daysLabelEn: "Mon–Thu",
  weekdays: [0, 1, 2, 3],
  windows: [
    { startMinute: 8 * 60 + 15, endMinute: 9 * 60 + 15, label: "08:15–09:15" },
    { startMinute: 12 * 60, endMinute: 14 * 60, label: "12:00–14:00" },
  ],
};

const FINNISH_DAY_INDEX: Record<string, number> = {
  ma: 0,
  ti: 1,
  ke: 2,
  to: 3,
  pe: 4,
  la: 5,
  su: 6,
};

const FINNISH_DAY_SHORT = ["Ma", "Ti", "Ke", "To", "Pe", "La", "Su"] as const;
const ENGLISH_DAY_SHORT = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&auml;/g, "ä")
    .replace(/&Auml;/g, "Ä")
    .replace(/&ouml;/g, "ö")
    .replace(/&Ouml;/g, "Ö")
    .replace(/&aring;/g, "å")
    .replace(/&Aring;/g, "Å")
    .replace(/&ndash;|&#8211;/gi, "–")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number.parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    });
}

function stripTagsToLines(htmlFragment: string): string[] {
  const withBreaks = htmlFragment.replace(/<br\s*\/?>/gi, "\n");
  const withoutTags = withBreaks.replace(/<[^>]+>/g, " ");
  return decodeHtmlEntities(withoutTags)
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function stripTagsInline(htmlFragment: string): string {
  return stripTagsToLines(htmlFragment).join(" ").trim();
}

function formatClock(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function parseTimeWindows(text: string): TimeWindow[] {
  const windows: TimeWindow[] = [];
  const regex = /(\d{1,2})[.:](\d{2})\s*[-–—]\s*(\d{1,2})[.:](\d{2})/g;

  for (const match of text.matchAll(regex)) {
    const sh = Number.parseInt(match[1], 10);
    const sm = Number.parseInt(match[2], 10);
    const eh = Number.parseInt(match[3], 10);
    const em = Number.parseInt(match[4], 10);

    if (
      sh < 0 ||
      sh > 23 ||
      eh < 0 ||
      eh > 23 ||
      sm < 0 ||
      sm > 59 ||
      em < 0 ||
      em > 59
    ) {
      continue;
    }

    const startMinute = sh * 60 + sm;
    const endMinute = eh * 60 + em;
    if (endMinute <= startMinute) continue;

    windows.push({
      startMinute,
      endMinute,
      label: `${formatClock(startMinute)}–${formatClock(endMinute)}`,
    });
  }

  return windows;
}

function parseWeekdayRange(text: string): {
  weekdays: number[];
  daysLabelFi: string;
  daysLabelEn: string;
} {
  const rangeMatch = text.match(
    /\b(ma|ti|ke|to|pe|la|su)\s*[-–—]\s*(ma|ti|ke|to|pe|la|su)\b/i,
  );
  if (rangeMatch) {
    const start = FINNISH_DAY_INDEX[rangeMatch[1].toLowerCase()];
    const end = FINNISH_DAY_INDEX[rangeMatch[2].toLowerCase()];
    if (start !== undefined && end !== undefined && end >= start) {
      const weekdays: number[] = [];
      for (let d = start; d <= end; d += 1) {
        weekdays.push(d);
      }
      return {
        weekdays,
        daysLabelFi: `${FINNISH_DAY_SHORT[start]}–${FINNISH_DAY_SHORT[end].toLowerCase()}`,
        daysLabelEn: `${ENGLISH_DAY_SHORT[start]}–${ENGLISH_DAY_SHORT[end]}`,
      };
    }
  }

  return {
    weekdays: [0, 1, 2, 3],
    daysLabelFi: "Ma–to",
    daysLabelEn: "Mon–Thu",
  };
}

function parseScheduleLine(
  line: string,
  fallback: KansliaHoursSchedule,
): KansliaHoursSchedule {
  const windows = parseTimeWindows(line);
  if (windows.length === 0) return fallback;

  const { weekdays, daysLabelFi, daysLabelEn } = parseWeekdayRange(line);
  return {
    rawText: line,
    daysLabelFi,
    daysLabelEn,
    weekdays,
    windows,
  };
}

export interface KansliaParseOptions {
  includedRolePatterns?: RegExp[];
  excludedPeople?: string[];
}

function isPersonExcluded(
  role: string,
  name: string,
  email: string | null,
  excludedPeople: string[],
): boolean {
  if (excludedPeople.length === 0) return false;
  const roleAndName = `${role} ${name}`.toLowerCase();
  const nameLower = name.toLowerCase();
  const emailLower = (email ?? "").toLowerCase();

  return excludedPeople.some((raw) => {
    const query = raw.trim().toLowerCase();
    if (!query) return false;
    return (
      roleAndName.includes(query) ||
      nameLower.includes(query) ||
      (emailLower.length > 0 && emailLower.includes(query))
    );
  });
}

function extractSecretariesFromHtml(
  html: string,
  options: KansliaParseOptions = {},
): SecretaryContact[] {
  const includedRolePatterns =
    options.includedRolePatterns ?? INCLUDED_ROLE_PATTERNS;
  const excludedPeople = options.excludedPeople ?? EXCLUDED_PEOPLE;
  const secretaries: SecretaryContact[] = [];
  const seen = new Set<string>();

  const rowRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRegex = /<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi;
  const emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

  for (const rowMatch of html.matchAll(rowRegex)) {
    const rowHtml = rowMatch[1];
    const cells: string[] = [];
    for (const cellMatch of rowHtml.matchAll(cellRegex)) {
      cells.push(cellMatch[1]);
    }
    if (cells.length < 2) continue;

    const role = stripTagsInline(cells[0]);
    if (!includedRolePatterns.some((pattern) => pattern.test(role))) continue;

    const personLines = stripTagsToLines(cells[1]);
    if (personLines.length === 0) continue;

    let email: string | null = null;
    const nameParts: string[] = [];
    for (const line of personLines) {
      const emailMatch = line.match(emailRegex);
      if (emailMatch) {
        email = emailMatch[0];
        const remainder = line.replace(emailRegex, "").trim();
        if (remainder) nameParts.push(remainder);
      } else {
        nameParts.push(line);
      }
    }

    const name = nameParts.join(" ").trim();
    if (!name) continue;
    if (isPersonExcluded(role, name, email, excludedPeople)) continue;

    const phoneRaw = cells[2] ? stripTagsInline(cells[2]) : "";
    const phone = phoneRaw.length > 0 ? phoneRaw : null;

    const dedupeKey = `${role.toLowerCase()}|${name.toLowerCase()}|${(email ?? "").toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    secretaries.push({
      role,
      name,
      email,
      phone,
    });
  }

  return secretaries;
}

function extractSectionLinesAfterHeading(
  html: string,
  headingText: string,
): string[] {
  const regex = new RegExp(
    `<h[23][^>]*>\\s*${headingText}\\s*<\\/h[23]>\\s*<p[^>]*>([\\s\\S]*?)<\\/p>`,
    "i",
  );
  const match = html.match(regex);
  if (!match) return [];
  return stripTagsToLines(match[1]);
}

export function parseKansliaHtml(
  html: string,
  fetchedAt: Date = new Date(),
  sourceUrl: string = DEFAULT_KANSLIA_SOURCE_URL,
  options: KansliaParseOptions = {},
): KansliaPayload {
  const secretaries = extractSecretariesFromHtml(html, options);

  // Extract Kanslia opening hours paragraph
  let normalHours = DEFAULT_NORMAL_HOURS;
  let examWeekHours = DEFAULT_EXAM_HOURS;

  const hoursParaMatch = html.match(
    /<p[^>]*>[\s\S]*?Kanslian asiakaspalvelun aukioloajat[\s\S]*?<\/p>/i,
  );
  if (hoursParaMatch) {
    const lines = stripTagsToLines(hoursParaMatch[0]);
    for (const line of lines) {
      if (/aukioloajat/i.test(line)) continue;
      if (/päättöviik/i.test(line)) {
        examWeekHours = parseScheduleLine(line, DEFAULT_EXAM_HOURS);
      } else if (/\d{1,2}[.:]\d{2}/.test(line)) {
        normalHours = parseScheduleLine(line, DEFAULT_NORMAL_HOURS);
      }
    }
  }

  const visitingAddress = extractSectionLinesAfterHeading(html, "Käyntiosoite");
  const postalAddress = extractSectionLinesAfterHeading(html, "Postiosoite");

  let generalEmail: string | null = null;
  const emailParaMatch = html.match(
    /Sähköposti\s*:\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i,
  );
  if (emailParaMatch) {
    generalEmail = emailParaMatch[1];
  }

  return {
    sourceUrl,
    fetchedAtIso: fetchedAt.toISOString(),
    secretaries,
    normalHours,
    examWeekHours,
    generalEmail,
    visitingAddress:
      visitingAddress.length > 0
        ? visitingAddress
        : ["Valkoisenlähteentie 53", "01370 Vantaa"],
    postalAddress:
      postalAddress.length > 0
        ? postalAddress
        : ["PL 4515", "01030 Vantaan kaupunki"],
  };
}

/**
 * Returns true if any event in the Mon–Fri week starting at `mondayKey`
 * indicates an exam week ("Palkki 1" .. "Palkki 7").
 */
export function isExamWeek(
  events: CalendarEvent[],
  mondayKey: string,
): boolean {
  for (let offset = 0; offset < 5; offset += 1) {
    const dateKey = addDaysToDateKey(mondayKey, offset);
    const dayEvents = getEventsForDateKey(events, dateKey);
    for (const ev of dayEvents) {
      if (/\bpalkki\s*[1-7]\b/i.test(ev.title)) {
        return true;
      }
      if (
        (ev.descriptionSnippet &&
          /\bpalkki\s*[1-7]\b/i.test(ev.descriptionSnippet)) ||
        (ev.descriptionFull && /\bpalkki\s*[1-7]\b/i.test(ev.descriptionFull))
      ) {
        return true;
      }
    }
  }
  return false;
}

export function findSchoolHolidayForDate(
  events: CalendarEvent[],
  dateKey: string,
): string | null {
  const dayEvents = getEventsForDateKey(events, dateKey);
  const holiday = dayEvents.find(
    (ev) => ev.allDay && ev.category === "holiday",
  );
  return holiday ? holiday.title : null;
}

export function getKansliaOpenStatus(
  payload: KansliaPayload,
  nowParts: HelsinkiParts,
  examWeek: boolean,
  events: CalendarEvent[] = [],
): KansliaOpenStatus {
  const activeSchedule = examWeek ? payload.examWeekHours : payload.normalHours;
  const holidayTitle = findSchoolHolidayForDate(events, nowParts.dateKey);

  if (holidayTitle) {
    return {
      isOpen: false,
      isExamWeek: examWeek,
      activeSchedule,
      currentWindowLabel: null,
      nextWindowLabel: null,
      holidayTitle,
    };
  }

  const weekdayIdx = getWeekdayIndexMondayFirst(nowParts.dateKey);
  const nowMinutes = nowParts.hour * 60 + nowParts.minute;

  const isServiceDay = activeSchedule.weekdays.includes(weekdayIdx);
  let currentWindowLabel: string | null = null;
  let nextWindowLabel: string | null = null;

  if (isServiceDay) {
    for (const win of activeSchedule.windows) {
      if (nowMinutes >= win.startMinute && nowMinutes < win.endMinute) {
        currentWindowLabel = win.label;
        break;
      }
      if (nowMinutes < win.startMinute && !nextWindowLabel) {
        nextWindowLabel = win.label;
      }
    }
  }

  return {
    isOpen: currentWindowLabel !== null,
    isExamWeek: examWeek,
    activeSchedule,
    currentWindowLabel,
    nextWindowLabel,
    holidayTitle: null,
  };
}

/**
 * Formats a concise single-line Finnish summary of the current Kanslia open/closed status.
 */
export function formatKansliaStatusSummary(status: KansliaOpenStatus): string {
  if (status.isOpen && status.currentWindowLabel) {
    return `Avoinna klo ${status.currentWindowLabel}`;
  }
  if (status.holidayTitle) {
    return "Suljettu · Loma-aika";
  }
  if (status.nextWindowLabel) {
    return `Suljettu · Seuraava ${status.nextWindowLabel}`;
  }
  return "Suljettu";
}

export function buildEmptyKansliaPayload(
  fetchedAt: Date = new Date(),
): KansliaPayload {
  return {
    sourceUrl: DEFAULT_KANSLIA_SOURCE_URL,
    fetchedAtIso: fetchedAt.toISOString(),
    secretaries: [],
    normalHours: DEFAULT_NORMAL_HOURS,
    examWeekHours: DEFAULT_EXAM_HOURS,
    generalEmail: "tikkurilanlukio@vantaa.fi",
    visitingAddress: ["Valkoisenlähteentie 53", "01370 Vantaa"],
    postalAddress: ["PL 4515", "01030 Vantaan kaupunki"],
    usedFallbackCache: true,
  };
}
