import type { CalendarEvent } from "./calendar-types";
import {
  addDaysToDateKey,
  getEventsForDateKey,
  getWeekdayIndexMondayFirst,
  type HelsinkiParts,
} from "./date-utils";
import type {
  KansliaHoursSchedule,
  KansliaOpeningHours,
  KansliaOpenStatus,
  KansliaPayload,
  StaffContact,
  StaffRoleFilter,
  TimeWindow,
} from "./kanslia-types";

export const DEFAULT_SERVICEMAP_UNIT_URL =
  "https://api.hel.fi/servicemap/v2/unit/19274/";

export const DEFAULT_KANSLIA_HOURS_HTML_URL =
  "https://tikkurilanlukio.vantaa.fi/fi/tikkurilan-lukion-yhteystiedot";

export const PUBLIC_KANSLIA_DIRECTORY_URL =
  "https://palvelukartta.vantaa.fi/fi/unit/19274";

/**
 * Henkilöt tai rooli + nimi -yhdistelmät, jotka piilotetaan listalta.
 * Esimerkki: "Apulaisrehtori Marianne" tai "Marianne Heikkilä".
 * Voidaan täydentää myös ympäristömuuttujalla TILU_KANSLIA_EXCLUDED (pilkulla eroteltu).
 */
export const EXCLUDED_PEOPLE: string[] = [];

export function getConfiguredExcludedPeople(
  envValue: string | undefined = process.env.TILU_KANSLIA_EXCLUDED,
): string[] {
  const fromEnv = (envValue ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (fromEnv.length === 0) return EXCLUDED_PEOPLE;
  return [...EXCLUDED_PEOPLE, ...fromEnv];
}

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

export const DEFAULT_KANSLIA_OPENING_HOURS: KansliaOpeningHours = {
  normalHours: DEFAULT_NORMAL_HOURS,
  examWeekHours: DEFAULT_EXAM_HOURS,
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

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

export interface ServicemapLocalizedText {
  fi?: string | null;
  sv?: string | null;
  en?: string | null;
}

export interface ServicemapConnection {
  section_type?: string | null;
  name?: ServicemapLocalizedText | null;
  contact_person?: string | null;
  email?: string | null;
  phone?: string | null;
}

export interface ServicemapUnitResponse {
  id?: number;
  connections?: ServicemapConnection[] | null;
  street_address?: ServicemapLocalizedText | null;
  address_zip?: string | null;
  address_city?: ServicemapLocalizedText | null;
}

export interface KansliaParseOptions {
  sourceUrl?: string;
  excludedPeople?: string[];
  openingHours?: KansliaOpeningHours;
}

function decodeOpeningHoursEntities(input: string): string {
  return input
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&auml;/g, "ä")
    .replace(/&Auml;/g, "Ä")
    .replace(/&ouml;/g, "ö")
    .replace(/&Ouml;/g, "Ö")
    .replace(/&aring;/g, "å")
    .replace(/&Aring;/g, "Å")
    .replace(/&ndash;|&#8211;/gi, "–");
}

function stripOpeningHoursLines(htmlFragment: string): string[] {
  const withBreaks = htmlFragment.replace(/<br\s*\/?>/gi, "\n");
  const withoutTags = withBreaks.replace(/<[^>]+>/g, " ");
  return decodeOpeningHoursEntities(withoutTags)
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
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

/**
 * Extracts only the kanslia opening-hours paragraph from the school contact HTML.
 * Used infrequently (on build / 30-day cache refresh) because Vantaa does not
 * publish kanslia opening hours in Palvelukartta, Hauki, or Suomi.fi PTV APIs.
 */
export function parseKansliaHoursFromHtml(html: string): KansliaOpeningHours {
  let normalHours = DEFAULT_NORMAL_HOURS;
  let examWeekHours = DEFAULT_EXAM_HOURS;

  const hoursParaMatch = html.match(
    /<p[^>]*>[\s\S]*?Kanslian asiakaspalvelun aukioloajat[\s\S]*?<\/p>/i,
  );
  if (hoursParaMatch) {
    const lines = stripOpeningHoursLines(hoursParaMatch[0]);
    for (const line of lines) {
      if (/aukioloajat/i.test(line)) continue;
      if (/päättöviik/i.test(line)) {
        examWeekHours = parseScheduleLine(line, DEFAULT_EXAM_HOURS);
      } else if (/\d{1,2}[.:]\d{2}/.test(line)) {
        normalHours = parseScheduleLine(line, DEFAULT_NORMAL_HOURS);
      }
    }
  }

  return { normalHours, examWeekHours };
}

/**
 * Normalizes a Palvelukartta role title by collapsing whitespace and stripping
 * trailing inline schedule notes (e.g. "Tekninen kouluisäntä ma-pe 07-15:30").
 */
export function normalizeStaffRole(rawTitle: string): string {
  const collapsed = rawTitle.replace(/\s+/g, " ").trim();
  const stripped = collapsed
    .replace(/\s+(?:ma|ti|ke|to|pe|la|su|arkisin)\b[\s\S]*$/i, "")
    .trim();
  return stripped || collapsed;
}

/**
 * Formats Finnish international phone numbers (+358 40 ...) into national
 * display form (040 ...) while preserving readability.
 */
export function formatFinnishPhone(
  rawPhone: string | null | undefined,
): string | null {
  if (typeof rawPhone !== "string") return null;
  const collapsed = rawPhone.replace(/\s+/g, " ").trim();
  if (!collapsed) return null;
  if (/^\+358\s*/.test(collapsed)) {
    return collapsed.replace(/^\+358\s*/, "0");
  }
  return collapsed;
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

function parseOpeningHoursConnections(
  connections: ServicemapConnection[],
): Partial<KansliaOpeningHours> {
  const result: Partial<KansliaOpeningHours> = {};

  for (const conn of connections) {
    if (conn.section_type !== "OPENING_HOURS") continue;
    const raw = conn.name?.fi?.trim();
    if (!raw) continue;

    const lines = raw
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    for (const line of lines) {
      if (/päättöviik/i.test(line)) {
        result.examWeekHours = parseScheduleLine(line, DEFAULT_EXAM_HOURS);
      } else if (/\d{1,2}[.:]\d{2}/.test(line)) {
        result.normalHours = parseScheduleLine(line, DEFAULT_NORMAL_HOURS);
      }
    }
  }

  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseServicemapUnitJson(
  data: unknown,
  fetchedAt: Date = new Date(),
  options: KansliaParseOptions = {},
): KansliaPayload {
  const unit: ServicemapUnitResponse = isRecord(data)
    ? (data as ServicemapUnitResponse)
    : {};
  const connections = Array.isArray(unit.connections) ? unit.connections : [];
  const excludedPeople =
    options.excludedPeople ?? getConfiguredExcludedPeople();

  const staff: StaffContact[] = [];
  const seen = new Set<string>();

  for (const conn of connections) {
    if (!isRecord(conn) || conn.section_type !== "PHONE_OR_EMAIL") continue;

    const name =
      typeof conn.contact_person === "string"
        ? conn.contact_person.replace(/\s+/g, " ").trim()
        : "";
    if (!name) continue;

    const rawRole =
      isRecord(conn.name) && typeof conn.name.fi === "string"
        ? conn.name.fi
        : "";
    const role = normalizeStaffRole(rawRole);
    if (!role) continue;

    const rawEmail = typeof conn.email === "string" ? conn.email.trim() : "";
    const email = EMAIL_PATTERN.test(rawEmail) ? rawEmail : null;
    const phone = formatFinnishPhone(
      typeof conn.phone === "string" ? conn.phone : null,
    );

    if (isPersonExcluded(role, name, email, excludedPeople)) continue;

    const dedupeKey = `${role.toLowerCase()}|${name.toLowerCase()}|${(email ?? "").toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    staff.push({
      role,
      name,
      email,
      phone,
    });
  }

  const apiHours = parseOpeningHoursConnections(connections);
  const normalHours =
    options.openingHours?.normalHours ??
    apiHours.normalHours ??
    DEFAULT_NORMAL_HOURS;
  const examWeekHours =
    options.openingHours?.examWeekHours ??
    apiHours.examWeekHours ??
    DEFAULT_EXAM_HOURS;

  const street =
    isRecord(unit.street_address) && typeof unit.street_address.fi === "string"
      ? unit.street_address.fi.trim()
      : "";
  const zip = typeof unit.address_zip === "string" ? unit.address_zip.trim() : "";
  const city =
    isRecord(unit.address_city) && typeof unit.address_city.fi === "string"
      ? unit.address_city.fi.trim()
      : "";

  const visitingAddress = street
    ? [street, `${zip || "01370"} ${city || "Vantaa"}`.trim()]
    : ["Valkoisenlähteentie 53", "01370 Vantaa"];

  return {
    sourceUrl: options.sourceUrl ?? PUBLIC_KANSLIA_DIRECTORY_URL,
    fetchedAtIso: fetchedAt.toISOString(),
    staff,
    normalHours,
    examWeekHours,
    generalEmail: "tikkurilanlukio@vantaa.fi",
    visitingAddress,
    postalAddress: ["PL 4515", "01030 Vantaan kaupunki"],
  };
}

/**
 * Filters staff contacts by exact normalized role titles (case-insensitive)
 * and orders results by the order of `allowedRoles`.
 * Example: ["Rehtori"] matches only "Rehtori", never "Apulaisrehtori" or "Vararehtori".
 */
export function filterStaffByRoles(
  staff: readonly StaffContact[],
  allowedRoles: readonly StaffRoleFilter[],
): StaffContact[] {
  if (allowedRoles.length === 0) return [];

  const orderByRole = new Map<string, number>();
  allowedRoles.forEach((role, index) => {
    const key = role.trim().toLowerCase();
    if (key && !orderByRole.has(key)) {
      orderByRole.set(key, index);
    }
  });

  return staff
    .filter((person) => orderByRole.has(person.role.trim().toLowerCase()))
    .sort((a, b) => {
      const idxA = orderByRole.get(a.role.trim().toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
      const idxB = orderByRole.get(b.role.trim().toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
      return idxA - idxB;
    });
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

export function buildEmptyKansliaPayload(
  fetchedAt: Date = new Date(),
  openingHours: KansliaOpeningHours = DEFAULT_KANSLIA_OPENING_HOURS,
): KansliaPayload {
  return {
    sourceUrl: PUBLIC_KANSLIA_DIRECTORY_URL,
    fetchedAtIso: fetchedAt.toISOString(),
    staff: [],
    normalHours: openingHours.normalHours,
    examWeekHours: openingHours.examWeekHours,
    generalEmail: "tikkurilanlukio@vantaa.fi",
    visitingAddress: ["Valkoisenlähteentie 53", "01370 Vantaa"],
    postalAddress: ["PL 4515", "01030 Vantaan kaupunki"],
    usedFallbackCache: true,
  };
}
