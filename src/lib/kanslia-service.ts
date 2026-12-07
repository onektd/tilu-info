import { cacheLife, cacheTag } from "next/cache";
import {
  buildEmptyKansliaPayload,
  DEFAULT_KANSLIA_SOURCE_URL,
  parseKansliaHtml,
} from "./kanslia-parser";
import type { KansliaPayload } from "./kanslia-types";

export const TILU_KANSLIA_URL =
  process.env.TILU_KANSLIA_URL ?? DEFAULT_KANSLIA_SOURCE_URL;

const FETCH_TIMEOUT_MS = 8000;

let fallbackKansliaPayload: KansliaPayload | null = null;

export async function getKansliaPayload(): Promise<KansliaPayload> {
  "use cache";
  cacheTag("tilu-kanslia");
  cacheLife({
    stale: 900,
    revalidate: 3600,
    expire: 604800,
  });

  try {
    const response = await fetch(TILU_KANSLIA_URL, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        Accept: "text/html,application/xhtml+xml;q=0.9",
        "User-Agent": "TiluInfo-Kiosk/1.0",
      },
    });

    if (!response.ok) {
      throw new Error(`Kanslia HTML fetch failed with status ${response.status}`);
    }

    const html = await response.text();
    const payload = parseKansliaHtml(html, new Date(), TILU_KANSLIA_URL);

    if (payload.secretaries.length > 0) {
      fallbackKansliaPayload = payload;
      return payload;
    }

    if (fallbackKansliaPayload) {
      return {
        ...fallbackKansliaPayload,
        usedFallbackCache: true,
      };
    }

    return payload;
  } catch (error) {
    if (fallbackKansliaPayload) {
      return {
        ...fallbackKansliaPayload,
        usedFallbackCache: true,
      };
    }

    console.error("Failed to fetch or parse Tilu kanslia page:", error);
    return buildEmptyKansliaPayload(new Date());
  }
}
