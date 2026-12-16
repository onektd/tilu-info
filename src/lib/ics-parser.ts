import ical, {
  type DateWithTimeZone,
  type ParameterValue,
  type VEvent,
} from "node-ical";
import type {
  CalendarEvent,
  CalendarPayload,
  EventAttachment,
  EventCategory,
  PeriodSpan,
  RuokavuorotSchedule,
} from "./calendar-types";
import {
  addDaysToDateKey,
  formatDateKey,
  getHelsinkiParts,
} from "./date-utils";
import { extractClassroomLocations } from "./classroom-parser";

const LOOKBACK_DAYS = 110;
const LOOKAHEAD_DAYS = 365;

function extractParamText(value: ParameterValue | undefined): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "val" in value && typeof value.val === "string") {
    return value.val;
  }
  return "";
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;/gi, "'");
}

export function cleanDescriptionToSnippet(
  raw: string | undefined,
  maxLength = 120
): string | null {
  if (!raw) return null;
  let text = raw
    .replace(/<br\s*\/?>/gi, " · ")
    .replace(/<\/(p|div|li|tr)>/gi, " · ")
    .replace(/<[^>]+>/g, " ");
  text = decodeHtmlEntities(text);
  // Drop raw long URLs so hallway cards stay clean and readable
  text = text.replace(/https?:\/\/\S+/gi, "");
  text = text
    .replace(/\\n/g, " · ")
    .replace(/[\r\n]+/g, " · ")
    .replace(/\s*·\s*(?:·\s*)+/g, " · ")
    .replace(/\s{2,}/g, " ")
    .replace(/^[\s·,-]+|[\s·,-]+$/g, "")
    .trim();

  if (!text) return null;
  if (text.length <= maxLength) return text;
  const sliced = text.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}…`;
}

export function cleanDescriptionFull(raw: string | undefined): string | null {
  if (!raw) return null;
  let text = raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  text = decodeHtmlEntities(text);
  text = text.replace(/\\n/g, "\n").replace(/\r\n?/g, "\n");
  const lines = text
    .split("\n")
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trim());
  const normalized = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return normalized || null;
}

const YO_EXAM_PATTERN =
  /\byo\b|ylioppilasko(?:e|ke)|ylioppilastutkin|ylioppilaskirjoituk/i;

const YO_NON_EXAM_PATTERN =
  /\b(?:yo-?juhla|yo-?päivystys|yo-?ilmoittautuminen|yo-?info|yo-?kenraali)\b/i;

export function isYoExamTitle(title: string): boolean {
  return YO_EXAM_PATTERN.test(title) && !YO_NON_EXAM_PATTERN.test(title);
}

function matchCategoryText(rawText: string): EventCategory | null {
  const cleaned = rawText.toLowerCase().replace(/vapaa\s+pääsy/g, "");

  if (
    !/(gaala|juhla|konsertti|turnaus|tanssit)/.test(cleaned) &&
    /(joululoma|syysloma|talviloma|hiihtoloma|kesäloma|lomapäivä|vapaapäivä|itsenäisyyspäivä|loppiainen|pitkäperjantai|pääsiäis|\bvappu\b|helatorstai|pyhäinpäivä|\bloma\b|\bvapaa\b)/.test(
      cleaned
    )
  ) {
    return "holiday";
  }

  if (
    /(yo-?juhla|lakkiais|ylioppilasjuhla|penkkar|wanhat|wanhojen|vanhojen|potkiais)/.test(
      cleaned
    )
  ) {
    return "abi";
  }

  if (isYoExamTitle(cleaned)) {
    return "yo";
  }

  if (
    /(uusint|koeviikko|\bkoe\b|kokeet|kirjoituk|preli|palkki\s*[1-8]|arvioinnit|arviointi|ib\s+(?:final|november)\s+exams?|ib-?finals?|lukiodiplomi|kielitesti)/.test(
      cleaned
    )
  ) {
    return "exam";
  }

  if (/(study\s*cafe|matikkapaja|z-?paja|opiskelupaja|(?<![a-zäöå])paja\b)/.test(cleaned)) {
    return "paja";
  }

  if (
    /(opopäivystys|opojen|\bopo\b|yhteishaku|hakupäivystys|kurssivalin|wilma-?valin|valintamuutok|valintojen\s+muuttaminen|periodi\s+kiinni\s+wilmassa|jatko-opinto|yo-?päivystys|yo-?ilmoittautuminen|yo-?info|korkeakoulujen|amk-?kampus|uratarina)/.test(
      cleaned
    )
  ) {
    return "opo";
  }

  if (
    /(juhla|turnaus|joululaulut|huoltajailta|huoltajien\s+ilta|vanhempainilta|guardians?'?\s*(?:meeting|evening)|konsertti|gaala|retki|teemapäivä|messut|vierailu|bändi-?ilta|tanssit|exhibition|fieldtrip|graduation|kulttuurien\s+päivä|earth\s+week|avoimet\s+ovet|tulevaisuuspäivä)/.test(
      cleaned
    )
  ) {
    return "event";
  }

  if (/(\babi\b|abien|\babit\b|abi-?info|abialoitus|abikurss|pidentäj)/.test(cleaned)) {
    return "abi";
  }

  if (
    /(etäpäivä|poikkeusaikataulu|palkit\s*\d|[1-8]-palkk?in\s+tunti|ei\s+ro-?tuokiota|pidennetty\s+ro|lukuviikko|lukutunti|turvallisuusharjoitus|sisällesuojautuminen|ruokail?uvuoro|koulukuvauk|päätöspäivä|lukukausi\s+alkaa|periodi\s+\d+\s+alkaa)/.test(
      cleaned
    )
  ) {
    return "schedule";
  }

  if (/(\bib\d{2}\b|\bib\b|tok\s+essay|\bcas\b)/.test(cleaned)) {
    return "ib";
  }

  return null;
}

export function categorizeEvent(title: string, description: string | null): EventCategory {
  const fromTitle = matchCategoryText(title);
  if (fromTitle) return fromTitle;
  if (description) {
    const fromDescription = matchCategoryText(description);
    if (fromDescription) return fromDescription;
  }
  return "general";
}

function getDateOnlyKeyFromLocalDate(d: Date): string {
  return formatDateKey(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

function formatTimeHHMM(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function extractAttachments(vevent: VEvent): EventAttachment[] {
  const rawAttach = (vevent as unknown as Record<string, unknown>).attach;
  if (!rawAttach) return [];

  const items = Array.isArray(rawAttach) ? rawAttach : [rawAttach];
  const attachments: EventAttachment[] = [];

  for (const item of items) {
    let url = "";
    let params: Record<string, unknown> = {};

    if (typeof item === "string") {
      url = item.trim();
    } else if (
      item &&
      typeof item === "object" &&
      "val" in item &&
      typeof item.val === "string"
    ) {
      url = item.val.trim();
      if ("params" in item && item.params && typeof item.params === "object") {
        params = item.params as Record<string, unknown>;
      }
    }

    if (String(params.VALUE ?? "").toUpperCase() === "BINARY") {
      continue;
    }
    if (!/^https?:\/\//i.test(url)) {
      continue;
    }

    let filename =
      typeof params.FILENAME === "string" ? params.FILENAME.trim() : "";
    filename = filename.replace(/^["']+|["']+$/g, "").trim();
    if (filename) {
      try {
        filename = decodeURIComponent(filename);
      } catch {
        // Keep original filename if percent-encoding is malformed
      }
    }
    if (!filename) {
      filename = "Liite";
    }

    const rawMime =
      typeof params.FMTTYPE === "string" ? params.FMTTYPE.trim() : "";

    attachments.push({
      url,
      filename,
      ...(rawMime ? { mimeType: rawMime } : {}),
    });
  }

  return attachments;
}

function extractLastModifiedIso(vevent: VEvent): string | undefined {
  const raw = vevent.lastmodified ?? vevent.dtstamp;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    return raw.toISOString();
  }
  return undefined;
}

function normalizeInstance(
  id: string,
  summary: string,
  start: DateWithTimeZone,
  end: DateWithTimeZone | undefined,
  isFullDay: boolean,
  locationRaw: string,
  descriptionRaw: string,
  attachments: EventAttachment[] = [],
  lastModifiedIso?: string
): CalendarEvent | null {
  const title = summary.trim() || "(Nimetön tapahtuma)";
  const effectiveEnd = end && end.getTime() >= start.getTime() ? end : start;

  let startDateKey: string;
  let endDateKey: string;
  let startTimeLabel: string | null = null;
  let endTimeLabel: string | null = null;

  if (isFullDay) {
    startDateKey = getDateOnlyKeyFromLocalDate(start);
    const rawEndKey = getDateOnlyKeyFromLocalDate(effectiveEnd);
    // RFC 5545 DTEND on DATE values is exclusive; normalize to inclusive end date.
    endDateKey =
      rawEndKey > startDateKey ? addDaysToDateKey(rawEndKey, -1) : startDateKey;
  } else {
    const startParts = getHelsinkiParts(start);
    const endParts = getHelsinkiParts(effectiveEnd);
    startDateKey = startParts.dateKey;
    startTimeLabel = formatTimeHHMM(startParts.hour, startParts.minute);

    // If a timed event ends exactly at 00:00 of the next day, treat previous day as inclusive end
    if (
      endParts.dateKey > startDateKey &&
      endParts.hour === 0 &&
      endParts.minute === 0 &&
      endParts.second === 0
    ) {
      endDateKey = addDaysToDateKey(endParts.dateKey, -1);
      endTimeLabel = "24:00";
    } else {
      endDateKey = endParts.dateKey;
      const formattedEnd = formatTimeHHMM(endParts.hour, endParts.minute);
      if (endDateKey !== startDateKey || formattedEnd !== startTimeLabel) {
        endTimeLabel = formattedEnd;
      }
    }
  }

  const descriptionSnippet = cleanDescriptionToSnippet(descriptionRaw);
  const descriptionFull = cleanDescriptionFull(descriptionRaw);
  const extractedLocations = extractClassroomLocations(
    descriptionFull ?? descriptionRaw
  );
  const location =
    extractedLocations.length > 1
      ? `${extractedLocations[0]} (+${extractedLocations.length - 1} muuta)`
      : extractedLocations[0] || locationRaw.trim() || null;
  const category = categorizeEvent(title, descriptionSnippet);

  return {
    id,
    title,
    startDateKey,
    endDateKey,
    startIso: isFullDay ? `${startDateKey}T00:00:00.000Z` : start.toISOString(),
    endIso: isFullDay
      ? `${endDateKey}T23:59:59.999Z`
      : effectiveEnd.toISOString(),
    ...(lastModifiedIso ? { lastModifiedIso } : {}),
    startTimeLabel,
    endTimeLabel,
    allDay: isFullDay,
    location,
    ...(extractedLocations.length > 0 ? { locations: extractedLocations } : {}),
    descriptionSnippet,
    descriptionFull,
    ...(attachments.length > 0 ? { attachments } : {}),
    category,
  };
}

function isPeriodBannerEvent(ev: CalendarEvent): boolean {
  return ev.allDay && /^periodi\s+[1-5]$/i.test(ev.title.trim());
}

export function toGoogleDrivePreviewUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname === "drive.google.com" ||
      parsed.hostname.endsWith(".drive.google.com")
    ) {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (fileMatch?.[1]) {
        return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
      }
      const idParam = parsed.searchParams.get("id");
      if (idParam) {
        return `https://drive.google.com/file/d/${encodeURIComponent(idParam)}/preview`;
      }
    }
  } catch {
    // Keep rawUrl if URL parsing fails
  }
  return rawUrl;
}

function pickPrimaryAttachment(attachments: EventAttachment[]): EventAttachment | null {
  if (attachments.length === 0) return null;
  const pdfAttachment = attachments.find(
    (att) =>
      att.mimeType?.toLowerCase() === "application/pdf" ||
      /\.pdf$/i.test(att.filename) ||
      /\.pdf(?:$|\?)/i.test(att.url)
  );
  return pdfAttachment ?? attachments[0];
}

export function selectActiveRuokavuorotEvent(
  events: CalendarEvent[],
  now: Date = new Date()
): RuokavuorotSchedule | null {
  const todayDateKey = getHelsinkiParts(now).dateKey;

  const matching = events.filter(
    (ev) =>
      /ruokavuoro/i.test(ev.title) &&
      Array.isArray(ev.attachments) &&
      ev.attachments.length > 0
  );

  if (matching.length === 0) return null;

  const started = matching
    .filter((ev) => ev.startDateKey <= todayDateKey)
    .sort((a, b) => {
      const startCmp = b.startIso.localeCompare(a.startIso);
      if (startCmp !== 0) return startCmp;
      return (b.lastModifiedIso ?? "").localeCompare(a.lastModifiedIso ?? "");
    });

  const upcoming = matching
    .filter((ev) => ev.startDateKey > todayDateKey)
    .sort((a, b) => {
      const startCmp = a.startIso.localeCompare(b.startIso);
      if (startCmp !== 0) return startCmp;
      return (b.lastModifiedIso ?? "").localeCompare(a.lastModifiedIso ?? "");
    });

  const chosen = started[0] ?? upcoming[0];
  if (!chosen || !chosen.attachments) return null;

  const attachment = pickPrimaryAttachment(chosen.attachments);
  if (!attachment) return null;

  return {
    eventId: chosen.id,
    title: chosen.title,
    startDateKey: chosen.startDateKey,
    filename: attachment.filename,
    url: attachment.url,
    previewUrl: toGoogleDrivePreviewUrl(attachment.url),
    ...(attachment.mimeType ? { mimeType: attachment.mimeType } : {}),
  };
}

export function parseIcsTextToPayload(
  icsText: string,
  now: Date = new Date()
): CalendarPayload {
  const parsed = ical.sync.parseICS(icsText);

  const vcalendar = parsed.vcalendar as Record<string, unknown> | undefined;
  const calendarName =
    (typeof vcalendar?.["WR-CALNAME"] === "string" && vcalendar["WR-CALNAME"]) ||
    "Tilu Lukuvuosi";
  const calendarDescription =
    (typeof vcalendar?.["WR-CALDESC"] === "string" && vcalendar["WR-CALDESC"]) ||
    "Tikkurilan lukion opiskelijakalenteri";

  const todayParts = getHelsinkiParts(now);
  const fromDateKey = addDaysToDateKey(todayParts.dateKey, -LOOKBACK_DAYS);
  const toDateKey = addDaysToDateKey(todayParts.dateKey, LOOKAHEAD_DAYS);

  const windowStart = new Date(now.getTime() - (LOOKBACK_DAYS + 2) * 86400000);
  const windowEnd = new Date(now.getTime() + (LOOKAHEAD_DAYS + 2) * 86400000);

  const periods: PeriodSpan[] = [];
  const events: CalendarEvent[] = [];
  const ruokavuorotCandidates: CalendarEvent[] = [];

  const pushNormalized = (ev: CalendarEvent | null) => {
    if (!ev) return;
    if (/ruokavuoro/i.test(ev.title) && ev.attachments && ev.attachments.length > 0) {
      ruokavuorotCandidates.push(ev);
    }
    if (ev.endDateKey < fromDateKey || ev.startDateKey > toDateKey) {
      return;
    }
    if (isPeriodBannerEvent(ev)) {
      periods.push({
        id: ev.id,
        label: ev.title.trim(),
        startDateKey: ev.startDateKey,
        endDateKey: ev.endDateKey,
      });
      return;
    }
    events.push(ev);
  };

  for (const item of Object.values(parsed)) {
    if (!item || item.type !== "VEVENT") continue;
    const vevent = item as VEvent;
    if (vevent.status?.toUpperCase() === "CANCELLED") continue;
    if (!vevent.start) continue;

    if (vevent.recurrenceid && !vevent.rrule) {
      const hasBase = Boolean(
        vevent.uid && parsed[vevent.uid] && (parsed[vevent.uid] as VEvent).rrule
      );
      if (hasBase) continue;
    }

    if (vevent.rrule) {
      try {
        const instances = ical.expandRecurringEvent(vevent, {
          from: windowStart,
          to: windowEnd,
          includeOverrides: true,
          excludeExdates: true,
          expandOngoing: true,
        });

        for (let idx = 0; idx < instances.length; idx++) {
          const inst = instances[idx];
          const srcEvent = inst.event;
          const ev = normalizeInstance(
            `${vevent.uid || "rec"}-${inst.start.toISOString()}-${idx}`,
            extractParamText(inst.summary),
            inst.start,
            inst.end,
            inst.isFullDay,
            extractParamText(srcEvent.location),
            extractParamText(srcEvent.description),
            extractAttachments(srcEvent),
            extractLastModifiedIso(srcEvent)
          );
          pushNormalized(ev);
        }
      } catch {
        const isFullDay =
          vevent.datetype === "date" || Boolean(vevent.start.dateOnly);
        const ev = normalizeInstance(
          vevent.uid || `${vevent.start.toISOString()}`,
          extractParamText(vevent.summary),
          vevent.start,
          vevent.end,
          isFullDay,
          extractParamText(vevent.location),
          extractParamText(vevent.description),
          extractAttachments(vevent),
          extractLastModifiedIso(vevent)
        );
        pushNormalized(ev);
      }
      continue;
    }

    const isFullDay =
      vevent.datetype === "date" || Boolean(vevent.start.dateOnly);
    const ev = normalizeInstance(
      vevent.uid || `${vevent.start.toISOString()}-${extractParamText(vevent.summary)}`,
      extractParamText(vevent.summary),
      vevent.start,
      vevent.end,
      isFullDay,
      extractParamText(vevent.location),
      extractParamText(vevent.description),
      extractAttachments(vevent),
      extractLastModifiedIso(vevent)
    );

    pushNormalized(ev);
  }

  periods.sort((a, b) => a.startDateKey.localeCompare(b.startDateKey));

  events.sort((a, b) => {
    if (a.startDateKey !== b.startDateKey) {
      return a.startDateKey.localeCompare(b.startDateKey);
    }
    if (a.allDay !== b.allDay) return a.allDay ? -1 : 1;
    if (a.startIso !== b.startIso) return a.startIso.localeCompare(b.startIso);
    return a.title.localeCompare(b.title, "fi");
  });

  return {
    calendarName,
    calendarDescription,
    generatedAtIso: now.toISOString(),
    fromDateKey,
    toDateKey,
    periods,
    events,
    ruokavuorot: selectActiveRuokavuorotEvent(ruokavuorotCandidates, now),
    usedFallbackCache: false,
  };
}
