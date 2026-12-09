import type { RuokavuorotSchedule } from "./calendar-types";
import { extractGoogleDriveFileId } from "./google-drive";
import type { RuokavuorotResolvedData } from "./ruokavuorot-service";

const STORAGE_PREFIX = "tilu:ruokavuorot:v1:";
export const RUOKAVUOROT_CLIENT_TTL_MS = 604_800 * 1000; // 7 days
const MAX_MEMORY_CACHE_ENTRIES = 10;

interface StoredRuokavuorotEntry {
  cachedAt: number;
  data: RuokavuorotResolvedData;
}

const memoryCache = new Map<string, StoredRuokavuorotEntry>();

function setMemoryCacheEntry(key: string, entry: StoredRuokavuorotEntry): void {
  if (memoryCache.has(key)) {
    memoryCache.delete(key);
  }
  while (memoryCache.size >= MAX_MEMORY_CACHE_ENTRIES) {
    const oldest = memoryCache.keys().next().value;
    if (oldest === undefined) break;
    memoryCache.delete(oldest);
  }
  memoryCache.set(key, entry);
}

export function buildRuokavuorotStorageKey(
  schedule: Pick<RuokavuorotSchedule, "url">
): string {
  const driveId = extractGoogleDriveFileId(schedule.url);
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
    setMemoryCacheEntry(key, parsed);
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

  setMemoryCacheEntry(key, entry);

  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore quota or private browsing storage errors
  }
}
