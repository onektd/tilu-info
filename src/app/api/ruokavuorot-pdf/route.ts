import { connection } from "next/server";
import { getCalendarPayload } from "@/lib/ics-service";
import { fetchRuokavuorotPdfBytes } from "@/lib/ruokavuorot-service";

export async function GET(): Promise<Response> {
  await connection();
  const payload = await getCalendarPayload();
  const result = await fetchRuokavuorotPdfBytes(payload.ruokavuorot ?? null);

  if (!result.ok) {
    console.warn("[ruokavuorot-pdf] proxy error:", result.reason);
    return new Response(JSON.stringify({ error: "PDF unavailable" }), {
      status: result.status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  return new Response(Buffer.from(result.bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
