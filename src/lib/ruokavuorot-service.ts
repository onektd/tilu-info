import { cacheLife, cacheTag } from "next/cache";
import type { RuokavuorotSchedule } from "./calendar-types";
import { extractGoogleDriveFileId } from "./google-drive";
import {
  parseRuokavuorotPdfBuffer,
  type ParsedRuokavuorotTable,
} from "./ruokavuorot-parser";

export { extractGoogleDriveFileId };

export type RuokavuorotAttachmentKind = "pdf" | "image" | "fallback";

export interface RuokavuorotResolvedData {
  kind: RuokavuorotAttachmentKind;
  parsedTable: ParsedRuokavuorotTable | null;
  imageUrl: string | null;
}

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;
const PDF_EXT_REGEX = /\.pdf$/i;

const INITIAL_BACKOFF_MS = 30_000;
const MAX_BACKOFF_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 10;
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 10_000;

export const MAX_RUOKAVUOROT_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_HOSTS = [
  "drive.google.com",
  "docs.google.com",
  "drive.usercontent.google.com",
  "usercontent.google.com",
  "googleusercontent.com",
  "tikkurilanlukio.vantaa.fi",
  "vantaa.fi",
] as const;

const inFlightByUrl = new Map<string, Promise<RuokavuorotResolvedData>>();
const fallbackByUrl = new Map<string, RuokavuorotResolvedData>();
const backoffByUrl = new Map<string, { until: number; delayMs: number }>();

function setBoundedMapEntry<K, V>(
  map: Map<K, V>,
  key: K,
  value: V,
  maxEntries = MAX_CACHE_ENTRIES
): void {
  if (map.has(key)) {
    map.delete(key);
  }
  while (map.size >= maxEntries) {
    const oldestKey = map.keys().next().value;
    if (oldestKey === undefined) break;
    map.delete(oldestKey);
  }
  map.set(key, value);
}

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host) return true;

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  // IPv6 loopback, unspecified, link-local, unique-local, IPv4-mapped
  if (host.includes(":")) {
    return (
      host === "::1" ||
      host === "::" ||
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:")
    );
  }

  // IPv4 literal check
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return true; // Reject all raw IPv4 literals
  }

  return false;
}

export function isAllowedRuokavuorotUrl(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== "443") return false;

  const hostname = parsed.hostname.toLowerCase();
  if (isPrivateOrLoopbackHost(hostname)) return false;

  return ALLOWED_HOSTS.some(
    (allowed) => hostname === allowed || hostname.endsWith(`.${allowed}`)
  );
}

export function getRuokavuorotCacheKey(
  schedule: Pick<RuokavuorotSchedule, "url">
): string {
  const driveId = extractGoogleDriveFileId(schedule.url);
  return driveId ? `gdrive:${driveId}` : `url:${schedule.url}`;
}

function toDirectDownloadUrl(url: string): string {
  const driveId = extractGoogleDriveFileId(url);
  if (driveId) {
    return `https://drive.google.com/uc?export=download&id=${driveId}`;
  }
  return url;
}

export function detectAttachmentTypeHint(
  schedule: Pick<RuokavuorotSchedule, "filename" | "mimeType" | "url">
): "image" | "pdf" | "unknown" {
  const mime = schedule.mimeType?.toLowerCase().trim() ?? "";
  if (mime.startsWith("image/")) return "image";
  if (mime === "application/pdf") return "pdf";

  const filename = schedule.filename?.trim() ?? "";
  if (IMAGE_EXT_REGEX.test(filename)) return "image";
  if (PDF_EXT_REGEX.test(filename)) return "pdf";

  if (IMAGE_EXT_REGEX.test(schedule.url)) return "image";
  if (PDF_EXT_REGEX.test(schedule.url)) return "pdf";

  return "unknown";
}

function recordFailureBackoff(key: string) {
  const prev = backoffByUrl.get(key);
  const nextDelay = prev
    ? Math.min(prev.delayMs * 2, MAX_BACKOFF_MS)
    : INITIAL_BACKOFF_MS;
  setBoundedMapEntry(backoffByUrl, key, {
    until: Date.now() + nextDelay,
    delayMs: nextDelay,
  });
}

export async function readResponseBytesWithLimit(
  res: Response,
  maxBytes = MAX_RUOKAVUOROT_BYTES
): Promise<Uint8Array | null> {
  const contentLengthHeader = res.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
  }

  if (!res.body) {
    const buffer = await res.arrayBuffer();
    if (buffer.byteLength > maxBytes) return null;
    return new Uint8Array(buffer);
  }

  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    await reader.cancel().catch(() => {});
    throw new Error("Failed while streaming response body");
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

async function fetchWithAllowlistedRedirects(
  initialUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<{ res: Response; finalUrl: string } | null> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!isAllowedRuokavuorotUrl(currentUrl)) {
      return null;
    }

    const res = await fetchImpl(currentUrl, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "TiluInfo-Kiosk/1.0",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      await res.body?.cancel().catch(() => {});
      if (!location) return null;

      try {
        currentUrl = new URL(location, currentUrl).toString();
      } catch {
        return null;
      }
      continue;
    }

    return { res, finalUrl: currentUrl };
  }

  return null;
}

export interface RuokavuorotFetchDeps {
  fetchImpl?: typeof fetch;
  parsePdfImpl?: (buffer: Uint8Array) => Promise<ParsedRuokavuorotTable | null>;
}

async function fetchAndParseRuokavuorot(
  directUrl: string,
  deps: RuokavuorotFetchDeps = {}
): Promise<RuokavuorotResolvedData> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const parsePdfImpl = deps.parsePdfImpl ?? parseRuokavuorotPdfBuffer;

  if (!isAllowedRuokavuorotUrl(directUrl)) {
    return { kind: "fallback", parsedTable: null, imageUrl: null };
  }

  const backoff = backoffByUrl.get(directUrl);
  if (backoff && Date.now() < backoff.until) {
    return (
      fallbackByUrl.get(directUrl) ?? {
        kind: "fallback",
        parsedTable: null,
        imageUrl: null,
      }
    );
  }

  try {
    const fetched = await fetchWithAllowlistedRedirects(directUrl, fetchImpl);
    if (!fetched) {
      return (
        fallbackByUrl.get(directUrl) ?? {
          kind: "fallback",
          parsedTable: null,
          imageUrl: null,
        }
      );
    }

    const { res, finalUrl } = fetched;

    if (res.status === 429 || !res.ok) {
      await res.body?.cancel().catch(() => {});
      recordFailureBackoff(directUrl);
      return (
        fallbackByUrl.get(directUrl) ?? {
          kind: "fallback",
          parsedTable: null,
          imageUrl: null,
        }
      );
    }

    const contentType = res.headers.get("content-type")?.toLowerCase() ?? "";
    if (contentType.startsWith("image/")) {
      await res.body?.cancel().catch(() => {});
      backoffByUrl.delete(directUrl);
      const imageResult: RuokavuorotResolvedData = {
        kind: "image",
        parsedTable: null,
        imageUrl: finalUrl,
      };
      setBoundedMapEntry(fallbackByUrl, directUrl, imageResult);
      return imageResult;
    }

    const bytes = await readResponseBytesWithLimit(res, MAX_RUOKAVUOROT_BYTES);
    if (!bytes) {
      return { kind: "fallback", parsedTable: null, imageUrl: null };
    }

    const isPdfMagic =
      bytes.length >= 4 &&
      bytes[0] === 0x25 && // %
      bytes[1] === 0x50 && // P
      bytes[2] === 0x44 && // D
      bytes[3] === 0x46; // F

    if (!isPdfMagic && !contentType.includes("application/pdf")) {
      return { kind: "fallback", parsedTable: null, imageUrl: null };
    }

    const parsedTable = await parsePdfImpl(bytes);
    if (parsedTable) {
      backoffByUrl.delete(directUrl);
      const pdfResult: RuokavuorotResolvedData = {
        kind: "pdf",
        parsedTable,
        imageUrl: null,
      };
      setBoundedMapEntry(fallbackByUrl, directUrl, pdfResult);
      return pdfResult;
    }
  } catch {
    recordFailureBackoff(directUrl);
    const cached = fallbackByUrl.get(directUrl);
    if (cached) return cached;
  }

  return { kind: "fallback", parsedTable: null, imageUrl: null };
}

export async function resolveRuokavuorotUncached(
  schedule: RuokavuorotSchedule | null,
  deps: RuokavuorotFetchDeps = {}
): Promise<RuokavuorotResolvedData> {
  if (!schedule) {
    return { kind: "fallback", parsedTable: null, imageUrl: null };
  }

  const hint = detectAttachmentTypeHint(schedule);
  const directUrl = toDirectDownloadUrl(schedule.url);

  if (!isAllowedRuokavuorotUrl(directUrl)) {
    return { kind: "fallback", parsedTable: null, imageUrl: null };
  }

  if (hint === "image") {
    return {
      kind: "image",
      parsedTable: null,
      imageUrl: directUrl,
    };
  }

  if (deps.fetchImpl || deps.parsePdfImpl) {
    return fetchAndParseRuokavuorot(directUrl, deps);
  }

  const existing = inFlightByUrl.get(directUrl);
  if (existing) {
    return existing;
  }

  const promise = fetchAndParseRuokavuorot(directUrl).finally(() => {
    inFlightByUrl.delete(directUrl);
  });
  inFlightByUrl.set(directUrl, promise);
  return promise;
}

export async function resolveRuokavuorotData(
  schedule: RuokavuorotSchedule | null
): Promise<RuokavuorotResolvedData> {
  "use cache";
  cacheTag("tilu-ruokavuorot");
  cacheLife({
    stale: 86400,
    revalidate: 86400,
    expire: 604800,
  });

  return resolveRuokavuorotUncached(schedule);
}
