import type { CalendarPayload } from "./calendar-types";
import type { KansliaPayload } from "./kanslia-types";

const CALENDAR_STORAGE_KEY = "tilu:calendar:v1";
const LEGACY_KANSLIA_STORAGE_KEY = "tilu:kanslia:v1";
const KANSLIA_STORAGE_KEY = "tilu:kanslia:v2";
export const STUDENT_CLIENT_TTL_MS = 604_800 * 1000; // 7 days
export const KANSLIA_CLIENT_TTL_MS = 86_400 * 1000; // 24 hours (staff personal data minimization)

interface StoredEntry<T> {
  cachedAt: number;
  data: T;
}

function readStoredEntry<T>(
  key: string,
  ttlMs: number = STUDENT_CLIENT_TTL_MS,
): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredEntry<T>;
    if (
      !parsed ||
      typeof parsed.cachedAt !== "number" ||
      !parsed.data ||
      Date.now() - parsed.cachedAt >= ttlMs
    ) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeStoredEntry<T>(key: string, data: T): void {
  if (typeof window === "undefined") return;
  try {
    const entry: StoredEntry<T> = {
      cachedAt: Date.now(),
      data,
    };
    window.localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore quota or private browsing storage errors
  }
}

export function readCalendarClientCache(): CalendarPayload | null {
  const data = readStoredEntry<CalendarPayload>(
    CALENDAR_STORAGE_KEY,
    STUDENT_CLIENT_TTL_MS,
  );
  if (!data || !Array.isArray(data.events)) return null;
  return data;
}

export function writeCalendarClientCache(payload: CalendarPayload): void {
  if (payload.usedFallbackCache || payload.events.length === 0) return;
  writeStoredEntry(CALENDAR_STORAGE_KEY, payload);
}

function clearLegacyKansliaCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_KANSLIA_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

export function readKansliaClientCache(): KansliaPayload | null {
  clearLegacyKansliaCache();
  const data = readStoredEntry<KansliaPayload>(
    KANSLIA_STORAGE_KEY,
    KANSLIA_CLIENT_TTL_MS,
  );
  if (!data || !Array.isArray(data.staff) || data.staff.length === 0) {
    return null;
  }
  return data;
}

export function writeKansliaClientCache(payload: KansliaPayload): void {
  clearLegacyKansliaCache();
  if (payload.usedFallbackCache || payload.staff.length === 0) return;
  writeStoredEntry(KANSLIA_STORAGE_KEY, payload);
}
