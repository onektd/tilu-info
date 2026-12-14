import { connection, type NextRequest } from "next/server";
import { isAllowedAromiPath } from "@/lib/lunch-parser";

const AROMI_API_BASE =
  "https://aromimenu.cgisaas.fi/VantaaAromieMenus/FI/Default/Vantti/TikkurilaKO/api";
const AROMI_REFERER =
  "https://aromimenu.cgisaas.fi/VantaaAromieMenus/FI/Default/Vantti/TikkurilaKO/Page/Restaurant";
const UPSTREAM_TIMEOUT_MS = 10_000;

async function handleProxy(req: NextRequest): Promise<Response> {
  await connection();

  const rawPath = req.nextUrl.searchParams.get("path") ?? "";
  const normalizedPath = rawPath.trim().replace(/^\/+/, "");

  if (!isAllowedAromiPath(normalizedPath)) {
    return new Response(JSON.stringify({ error: "Invalid Aromi path" }), {
      status: 400,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  const upstreamParams = new URLSearchParams();
  for (const [key, value] of req.nextUrl.searchParams.entries()) {
    if (key === "path") continue;
    upstreamParams.append(key, value);
  }

  const query = upstreamParams.toString();
  const upstreamUrl = query
    ? `${AROMI_API_BASE}/${normalizedPath}?${query}`
    : `${AROMI_API_BASE}/${normalizedPath}`;

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Language": "fi-FI,fi;q=0.9",
    Referer: AROMI_REFERER,
    "User-Agent": "TiluInfo-Kiosk/1.0",
  };

  let body: string | undefined;
  if (req.method === "POST") {
    headers["Content-Type"] = "application/json";
    body = await req.text();
  }

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method: req.method,
      headers,
      body,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    const responseText = await upstreamRes.text();
    return new Response(responseText, {
      status: upstreamRes.status,
      headers: {
        "Content-Type":
          upstreamRes.headers.get("content-type") ??
          "application/json; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": upstreamRes.ok
          ? "public, s-maxage=3600, stale-while-revalidate=86400"
          : "no-store",
      },
    });
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn("[api/aromi] upstream error:", reason);
    return new Response(JSON.stringify({ error: "Upstream Aromi error" }), {
      status: 502,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}

export async function GET(req: NextRequest): Promise<Response> {
  return handleProxy(req);
}

export async function POST(req: NextRequest): Promise<Response> {
  return handleProxy(req);
}
