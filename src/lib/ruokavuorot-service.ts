import type { RuokavuorotSchedule } from "./calendar-types";
import { extractGoogleDriveFileId } from "./google-drive";
import type { ParsedRuokavuorotTable } from "./ruokavuorot-parser";

export { extractGoogleDriveFileId };

export type RuokavuorotAttachmentKind = "pdf" | "image" | "fallback";

export interface RuokavuorotResolvedData {
  kind: RuokavuorotAttachmentKind;
  parsedTable: ParsedRuokavuorotTable | null;
  imageUrl: string | null;
}

export type RuokavuorotPdfBytesResult =
  | { ok: true; bytes: Uint8Array; finalUrl: string }
  | { ok: false; status: number; reason: string };

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;
const PDF_EXT_REGEX = /\.pdf$/i;

const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 15_000;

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

export function toDirectDownloadUrl(url: string): string {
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

export function extractDriveConfirmUrl(
  html: string,
  baseUrl: string
): string | null {
  const hrefMatch = html.match(
    /href="([^"]*?(?:export=download[^"]*?confirm=|confirm=[^"]*?export=download)[^"]*)"/i
  );
  if (hrefMatch?.[1]) {
    const decoded = hrefMatch[1].replace(/&amp;/g, "&");
    try {
      return new URL(decoded, baseUrl).toString();
    } catch {
      return null;
    }
  }

  const formMatch = html.match(
    /<form[^>]*id=["']download-form["'][^>]*action=["']([^"']+)["'][^>]*>([\s\S]*?)<\/form>/i
  );
  if (formMatch?.[1]) {
    try {
      const target = new URL(formMatch[1].replace(/&amp;/g, "&"), baseUrl);
      const inputs = formMatch[2].matchAll(
        /<input[^>]*name=["']([^"']+)["'][^>]*value=["']([^"']*)["'][^>]*>/gi
      );
      for (const input of inputs) {
        target.searchParams.set(input[1], input[2]);
      }
      if (target.searchParams.has("confirm") || target.searchParams.has("id")) {
        return target.toString();
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function isPdfMagicBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  );
}

export interface RuokavuorotPdfFetchDeps {
  fetchImpl?: typeof fetch;
}

/**
 * Fetches validated `%PDF-` bytes for an active Ruokavuorot schedule from
 * allowlisted hosts without invoking `pdfjs-dist` on the server.
 */
export async function fetchRuokavuorotPdfBytes(
  schedule: Pick<RuokavuorotSchedule, "url" | "filename" | "mimeType"> | null,
  deps: RuokavuorotPdfFetchDeps = {}
): Promise<RuokavuorotPdfBytesResult> {
  if (!schedule) {
    return { ok: false, status: 404, reason: "schedule is null" };
  }

  const directUrl = toDirectDownloadUrl(schedule.url);
  if (!isAllowedRuokavuorotUrl(directUrl)) {
    return {
      ok: false,
      status: 404,
      reason: `URL rejected by allowlist (${directUrl})`,
    };
  }

  const fetchImpl = deps.fetchImpl ?? fetch;

  try {
    const fetched = await fetchWithAllowlistedRedirects(directUrl, fetchImpl);
    if (!fetched) {
      return {
        ok: false,
        status: 502,
        reason: `redirect chain failed or blocked (${directUrl})`,
      };
    }

    let { res, finalUrl } = fetched;
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      return {
        ok: false,
        status: 502,
        reason: `HTTP ${res.status} from ${finalUrl}`,
      };
    }

    let contentType = res.headers.get("content-type")?.toLowerCase() ?? "";
    let bytes = await readResponseBytesWithLimit(res, MAX_RUOKAVUOROT_BYTES);
    if (!bytes) {
      return {
        ok: false,
        status: 502,
        reason: `response exceeded 5 MB limit (${finalUrl})`,
      };
    }

    if (contentType.includes("text/html")) {
      const html = new TextDecoder().decode(bytes.subarray(0, 64 * 1024));
      const confirmUrl = extractDriveConfirmUrl(html, finalUrl);
      if (confirmUrl && isAllowedRuokavuorotUrl(confirmUrl)) {
        const confirmed = await fetchWithAllowlistedRedirects(
          confirmUrl,
          fetchImpl
        );
        if (confirmed && confirmed.res.ok) {
          res = confirmed.res;
          finalUrl = confirmed.finalUrl;
          contentType = res.headers.get("content-type")?.toLowerCase() ?? "";
          const confirmedBytes = await readResponseBytesWithLimit(
            res,
            MAX_RUOKAVUOROT_BYTES
          );
          if (!confirmedBytes) {
            return {
              ok: false,
              status: 502,
              reason: `confirmed response exceeded 5 MB limit (${finalUrl})`,
            };
          }
          bytes = confirmedBytes;
        } else {
          await confirmed?.res.body?.cancel().catch(() => {});
        }
      }
    }

    if (!isPdfMagicBytes(bytes)) {
      return {
        ok: false,
        status: 502,
        reason: `non-PDF response (content-type: ${contentType || "none"}) from ${finalUrl}`,
      };
    }

    return { ok: true, bytes, finalUrl };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 502,
      reason: `fetch failed (${message})`,
    };
  }
}
