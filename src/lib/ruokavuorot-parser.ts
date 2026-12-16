import { getWeekdayIndexMondayFirst } from "./date-utils";

export type WeekdayKey =
  | "maanantai"
  | "tiistai"
  | "keskiviikko"
  | "torstai"
  | "perjantai";

export interface PdfTextItem {
  text: string;
  x: number;
  y: number;
}

export interface RuokavuoroColumn {
  key: WeekdayKey;
  label: string;
  palkki: string | null;
}

export interface RuokavuoroRow {
  shiftNumber: number;
  label: string;
  ruokailuTime: string | null;
  oppituntiTimes: string[];
  cells: Record<WeekdayKey, string[]>;
}

export interface ParsedRuokavuorotTable {
  periodTitle: string | null;
  columns: RuokavuoroColumn[];
  rows: RuokavuoroRow[];
}

const WEEKDAY_DEFS: Array<{ key: WeekdayKey; label: string; pattern: RegExp }> = [
  { key: "maanantai", label: "Maanantai", pattern: /^MAANANTAI$/i },
  { key: "tiistai", label: "Tiistai", pattern: /^TIISTAI$/i },
  { key: "keskiviikko", label: "Keskiviikko", pattern: /^KESKIVIIKKO$/i },
  { key: "torstai", label: "Torstai", pattern: /^TORSTAI$/i },
  { key: "perjantai", label: "Perjantai", pattern: /^PERJANTAI$/i },
];

const VUORO_REGEX = /^(\d+)\.\s*VUORO$/i;
const PALKKI_REGEX = /(\d+\.\s*PALKKI)/i;
const PERIOD_REGEX = /^Periodi\s+\d+/i;
const TIME_RANGE_REGEX = /\d{1,2}[:.]\d{2}\s*[-–]\s*\d{1,2}[:.]\d{2}/;

function groupItemsByLine(items: PdfTextItem[], yTolerance = 2.5): string[] {
  if (items.length === 0) return [];
  const sorted = [...items].sort((a, b) => {
    if (Math.abs(b.y - a.y) > yTolerance) return b.y - a.y;
    return a.x - b.x;
  });

  const lines: PdfTextItem[][] = [];
  for (const item of sorted) {
    const lastLine = lines[lines.length - 1];
    if (lastLine && Math.abs(lastLine[0].y - item.y) <= yTolerance) {
      lastLine.push(item);
    } else {
      lines.push([item]);
    }
  }

  return lines
    .map((line) =>
      line
        .sort((a, b) => a.x - b.x)
        .map((i) => i.text)
        .join(" ")
        .replace(/\s+/g, " ")
        .trim()
    )
    .filter(Boolean);
}

/**
 * Deterministically parses a Ruokavuorot schedule table from PDF text items
 * using their exact (x, y) coordinates. Returns null if the layout does not
 * match the expected 5-weekday + multi-vuoro table structure.
 */
export function parseRuokavuorotFromTextItems(
  rawItems: PdfTextItem[]
): ParsedRuokavuorotTable | null {
  const items = rawItems
    .map((item) => ({
      text: item.text.trim(),
      x: item.x,
      y: item.y,
    }))
    .filter((item) => item.text.length > 0);

  if (items.length === 0) return null;

  // 1. Detect period title (e.g. "Periodi 3")
  const periodItem = items.find((item) => PERIOD_REGEX.test(item.text));
  const periodTitle = periodItem ? periodItem.text : null;

  // 2. Locate the 5 weekday headers
  const foundWeekdays: Array<{
    key: WeekdayKey;
    label: string;
    x: number;
    y: number;
  }> = [];

  for (const def of WEEKDAY_DEFS) {
    const match = items.find((item) => def.pattern.test(item.text));
    if (!match) return null;
    foundWeekdays.push({
      key: def.key,
      label: def.label,
      x: match.x,
      y: match.y,
    });
  }

  foundWeekdays.sort((a, b) => a.x - b.x);
  const headerY =
    foundWeekdays.reduce((sum, col) => sum + col.y, 0) / foundWeekdays.length;

  // Compute X-coordinate boundaries for the 5 weekday columns
  const avgColStep = (foundWeekdays[4].x - foundWeekdays[0].x) / 4;
  if (avgColStep <= 0) return null;

  const colBounds = foundWeekdays.map((col, idx) => {
    const minX =
      idx === 0
        ? col.x - avgColStep * 0.45
        : (foundWeekdays[idx - 1].x + col.x) / 2;
    const maxX =
      idx === foundWeekdays.length - 1
        ? col.x + avgColStep * 0.65
        : (col.x + foundWeekdays[idx + 1].x) / 2;
    return { ...col, minX, maxX };
  });

  const leftColBoundary = colBounds[0].minX;

  // 3. Detect "<N>. VUORO" rows on the left side
  const vuoroMatches = items
    .map((item) => {
      const m = item.text.match(VUORO_REGEX);
      if (!m || item.x >= leftColBoundary) return null;
      return {
        shiftNumber: Number(m[1]),
        label: item.text.toUpperCase(),
        x: item.x,
        y: item.y,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null)
    .sort((a, b) => b.y - a.y);

  // Validation guardrail: require multiple VUORO rows
  if (vuoroMatches.length < 2) return null;

  // 4. Capture "X. PALKKI" subheaders beneath each weekday header
  const columns: RuokavuoroColumn[] = colBounds.map((col) => {
    const palkkiItem = items.find(
      (item) =>
        item.x >= col.minX &&
        item.x < col.maxX &&
        item.y < headerY &&
        item.y > vuoroMatches[0].y &&
        PALKKI_REGEX.test(item.text)
    );
    const palkkiMatch = palkkiItem?.text.match(PALKKI_REGEX);
    return {
      key: col.key,
      label: col.label,
      palkki: palkkiMatch ? palkkiMatch[1] : null,
    };
  });

  // 5. Establish strict horizontal Y-bands for each vuoro and assign items
  const rows: RuokavuoroRow[] = [];
  let nonEmptyCellCount = 0;

  for (let i = 0; i < vuoroMatches.length; i++) {
    const current = vuoroMatches[i];
    const next = i < vuoroMatches.length - 1 ? vuoroMatches[i + 1] : null;

    // Each N. VUORO label sits at the top of its row; the row spans from just
    // above its own label down to just above the (N+1). VUORO label.
    const topY = current.y + 8;
    const bottomY = next ? next.y + 8 : -Infinity;

    const rowItems = items.filter(
      (item) => item.y <= topY && item.y > bottomY
    );

    // Left-side time ranges & labels
    const leftItems = rowItems.filter(
      (item) =>
        item.x < leftColBoundary && !VUORO_REGEX.test(item.text)
    );
    const leftLines = groupItemsByLine(leftItems);

    let ruokailuTime: string | null = null;
    const oppituntiTimes: string[] = [];

    for (let li = 0; li < leftLines.length; li++) {
      const line = leftLines[li];
      if (/ruokailu/i.test(line)) {
        const timeMatch = line.match(TIME_RANGE_REGEX);
        if (timeMatch) {
          ruokailuTime = timeMatch[0].replace(/\s+/g, "");
        } else if (li + 1 < leftLines.length && TIME_RANGE_REGEX.test(leftLines[li + 1])) {
          ruokailuTime = leftLines[li + 1].match(TIME_RANGE_REGEX)![0].replace(/\s+/g, "");
          li++;
        } else {
          ruokailuTime = line.replace(/ruokailu\s*:?\s*/i, "").trim() || null;
        }
      } else {
        oppituntiTimes.push(line);
      }
    }

    // Course codes per weekday column
    const cells: Record<WeekdayKey, string[]> = {
      maanantai: [],
      tiistai: [],
      keskiviikko: [],
      torstai: [],
      perjantai: [],
    };

    for (const col of colBounds) {
      const cellItems = rowItems.filter(
        (item) =>
          item.x >= col.minX &&
          item.x < col.maxX &&
          !PALKKI_REGEX.test(item.text)
      );
      const cellLines = groupItemsByLine(cellItems);
      cells[col.key] = cellLines;
      if (cellLines.length > 0) {
        nonEmptyCellCount++;
      }
    }

    rows.push({
      shiftNumber: current.shiftNumber,
      label: current.label,
      ruokailuTime,
      oppituntiTimes,
      cells,
    });
  }

  // Validation guardrail: ensure non-empty course data was actually extracted
  if (nonEmptyCellCount < 5) return null;

  return {
    periodTitle,
    columns,
    rows,
  };
}

/**
 * Extracts text items with exact (x, y) coordinates from page 1 of a PDF buffer.
 */
export async function extractTextItemsFromPdfBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<PdfTextItem[]> {
  const pdfjs = await import("pdfjs-dist");
  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  }
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  if (pdf.numPages < 1) return [];

  const page = await pdf.getPage(1);
  const textContent = await page.getTextContent();

  const items: PdfTextItem[] = [];
  for (const item of textContent.items) {
    if ("str" in item && typeof item.str === "string" && item.str.trim()) {
      const transform = item.transform as number[];
      items.push({
        text: item.str.trim(),
        x: transform[4] ?? 0,
        y: transform[5] ?? 0,
      });
    }
  }
  return items;
}

export async function parseRuokavuorotPdfBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<ParsedRuokavuorotTable | null> {
  try {
    const items = await extractTextItemsFromPdfBuffer(buffer);
    return parseRuokavuorotFromTextItems(items);
  } catch {
    return null;
  }
}

const WEEKDAY_KEYS_BY_INDEX: readonly WeekdayKey[] = [
  "maanantai",
  "tiistai",
  "keskiviikko",
  "torstai",
  "perjantai",
];

/**
 * Maps a YYYY-MM-DD dateKey to its Finnish WeekdayKey, or null on weekends.
 */
export function getWeekdayKeyForDateKey(dateKey: string): WeekdayKey | null {
  const idx = getWeekdayIndexMondayFirst(dateKey);
  return WEEKDAY_KEYS_BY_INDEX[idx] ?? null;
}

/**
 * Parses a lunch shift time string (e.g. "10:45–11:15" or "10.45 - 11.15")
 * into minutes since midnight.
 */
export function parseRuokailuTimeRange(
  ruokailuTime: string | null
): { startMinute: number; endMinute: number } | null {
  if (!ruokailuTime) return null;
  const match = ruokailuTime.match(
    /(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/
  );
  if (!match) return null;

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
    return null;
  }

  const startMinute = sh * 60 + sm;
  const endMinute = eh * 60 + em;
  if (endMinute <= startMinute) return null;
  return { startMinute, endMinute };
}

export type RuokavuoroPhase = "before" | "active" | "between" | "ended";

export interface LiveRuokavuoroShift {
  row: RuokavuoroRow;
  courses: string[];
  timeRange: { startMinute: number; endMinute: number } | null;
}

export interface LiveRuokavuoroStatus {
  weekdayKey: WeekdayKey;
  palkki: string | null;
  phase: RuokavuoroPhase;
  currentShift: LiveRuokavuoroShift | null;
  nextShift: LiveRuokavuoroShift | null;
  minutesUntilNext: number | null;
  shifts: LiveRuokavuoroShift[];
}

/**
 * Computes the live lunch shift status for a given weekday and time of day (in minutes).
 */
export function getLiveRuokavuoroStatus(
  table: ParsedRuokavuorotTable,
  weekdayKey: WeekdayKey,
  nowMinutes: number
): LiveRuokavuoroStatus {
  const col = table.columns.find((c) => c.key === weekdayKey);
  const shifts: LiveRuokavuoroShift[] = table.rows
    .map((row) => ({
      row,
      courses: row.cells[weekdayKey] ?? [],
      timeRange: parseRuokailuTimeRange(row.ruokailuTime),
    }))
    .filter((shift) => shift.courses.length > 0 || shift.timeRange !== null);

  let currentShift: LiveRuokavuoroShift | null = null;
  let nextShift: LiveRuokavuoroShift | null = null;
  let firstStart: number | null = null;
  let lastEnd: number | null = null;

  for (const shift of shifts) {
    if (!shift.timeRange) continue;
    const { startMinute, endMinute } = shift.timeRange;
    if (firstStart === null || startMinute < firstStart) {
      firstStart = startMinute;
    }
    if (lastEnd === null || endMinute > lastEnd) {
      lastEnd = endMinute;
    }

    if (nowMinutes >= startMinute && nowMinutes < endMinute) {
      currentShift = shift;
    } else if (nowMinutes < startMinute && !nextShift) {
      nextShift = shift;
    }
  }

  let phase: RuokavuoroPhase = "before";
  if (currentShift) {
    phase = "active";
  } else if (lastEnd !== null && nowMinutes >= lastEnd) {
    phase = "ended";
  } else if (firstStart !== null && nowMinutes < firstStart) {
    phase = "before";
  } else if (nextShift) {
    phase = "between";
  }

  const minutesUntilNext =
    nextShift?.timeRange !== null && nextShift?.timeRange !== undefined
      ? Math.max(0, nextShift.timeRange.startMinute - nowMinutes)
      : null;

  return {
    weekdayKey,
    palkki: col?.palkki ?? null,
    phase,
    currentShift,
    nextShift,
    minutesUntilNext,
    shifts,
  };
}
