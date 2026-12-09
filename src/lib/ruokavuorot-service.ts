import { cacheLife } from "next/cache";
import type { RuokavuorotSchedule } from "./calendar-types";
import {
  parseRuokavuorotPdfBuffer,
  type ParsedRuokavuorotTable,
} from "./ruokavuorot-parser";

export type RuokavuorotAttachmentKind = "pdf" | "image" | "fallback";

export interface RuokavuorotResolvedData {
  kind: RuokavuorotAttachmentKind;
  parsedTable: ParsedRuokavuorotTable | null;
  imageUrl: string | null;
}

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|bmp|svg)$/i;
const PDF_EXT_REGEX = /\.pdf$/i;

function extractGoogleDriveFileId(url: string): string | null {
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (fileMatch?.[1]) return fileMatch[1];

  const openMatch = url.match(/drive\.google\.com\/open\?id=([^&#]+)/i);
  if (openMatch?.[1]) return openMatch[1];

  const ucMatch = url.match(/drive\.google\.com\/uc\?(?:.*&)?id=([^&#]+)/i);
  if (ucMatch?.[1]) return ucMatch[1];

  return null;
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

export async function resolveRuokavuorotData(
  schedule: RuokavuorotSchedule | null
): Promise<RuokavuorotResolvedData> {
  "use cache";
  cacheLife("hours");

  if (!schedule) {
    return { kind: "fallback", parsedTable: null, imageUrl: null };
  }

  const hint = detectAttachmentTypeHint(schedule);
  const directUrl = toDirectDownloadUrl(schedule.url);

  if (hint === "image") {
    return {
      kind: "image",
      parsedTable: null,
      imageUrl: directUrl,
    };
  }

  try {
    const res = await fetch(directUrl, {
      redirect: "follow",
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      return { kind: "fallback", parsedTable: null, imageUrl: null };
    }

    const contentType = res.headers.get("content-type")?.toLowerCase() ?? "";
    if (contentType.startsWith("image/")) {
      return {
        kind: "image",
        parsedTable: null,
        imageUrl: directUrl,
      };
    }

    const buffer = await res.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const isPdfMagic =
      bytes.length >= 4 &&
      bytes[0] === 0x25 && // %
      bytes[1] === 0x50 && // P
      bytes[2] === 0x44 && // D
      bytes[3] === 0x46; // F

    if (!isPdfMagic && !contentType.includes("application/pdf")) {
      return { kind: "fallback", parsedTable: null, imageUrl: null };
    }

    const parsedTable = await parseRuokavuorotPdfBuffer(bytes);
    if (parsedTable) {
      return {
        kind: "pdf",
        parsedTable,
        imageUrl: null,
      };
    }
  } catch {
    // Fall back safely to preview iframe
  }

  return { kind: "fallback", parsedTable: null, imageUrl: null };
}
