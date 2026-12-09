import type { RuokavuorotSchedule } from "./calendar-types";
import type { RuokavuorotResolvedData } from "./ruokavuorot-service";

const STORAGE_PREFIX = "tilu:ruokavuorot:v1:";
export const RUOKAVUOROT_CLIENT_TTL_MS = 604_800 * 1000; // 7 days

interface StoredRuokavuorotEntry {
  cachedAt: number;
  data: RuokavuorotResolvedData;
}

const memoryCache = new Map<string, StoredRuokavuorotEntry>();

function extractDriveId(url: string): string | null {
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (fileMatch?.[1]) return fileMatch[1];

  const openMatch = url.match(/drive\.google\.com\/open\?id=([^&#]+)/i);
  if (openMatch?.[1]) return openMatch[1];

  const ucMatch = url.match(/drive\.google\.com\/uc\?(?:.*&)?id=([^&#]+)/i);
  if (ucMatch?.[1]) return ucMatch[1];

  return null;
}

export function buildRuokavuorotStorageKey(
  schedule: Pick<RuokavuorotSchedule, "url">
): string {
  const driveId = extractDriveId(schedule.url);
  return `${STORAGE_PREFIX}${driveId ?? schedule.url}`;
}

export function readRuokavuorotClientCache(
  schedule: Pick<RuokavuorotSchedule, "url"> | null
): RuokavuorotResolvedData | null {
  if (!schedule) return null;
  const key = buildRuokavuorotStorageKey(schedule);
  const now = Date.now();

  const mem = memoryCache.get(key);
  if (mem) {
    if (now - mem.cachedAt < RUOKAVUOROT_CLIENT_TTL_MS) {
      return mem.data;
    }
    memoryCache.delete(key);
  }

  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRuokavuorotEntry;
    if (
      !parsed ||
      typeof parsed.cachedAt !== "number" ||
      !parsed.data ||
      now - parsed.cachedAt >= RUOKAVUOROT_CLIENT_TTL_MS
    ) {
      window.localStorage.removeItem(key);
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeRuokavuorotClientCache(
  schedule: Pick<RuokavuorotSchedule, "url"> | null,
  data: RuokavuorotResolvedData
): void {
  if (!schedule) return;
  if (data.kind === "fallback") return;
  if (data.kind === "pdf" && !data.parsedTable) return;

  const key = buildRuokavuorotStorageKey(schedule);
  const entry: StoredRuokavuorotEntry = {
    cachedAt: Date.now(),
    data,
  };

  memoryCache.set(key, entry);

  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore quota or private browsing storage errors
  }
}
