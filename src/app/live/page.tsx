import type { Metadata } from "next";
import { LiveWeekBoard } from "@/components/LiveWeekBoard";
import { getCalendarPayload } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "Live-näkymä — Tikkurilan lukio",
  description:
    "Tikkurilan lukion animoitu live-viikkokalenteri Anthias-infonäytöille.",
};

export default async function LivePage() {
  const payload = await getCalendarPayload();
  return <LiveWeekBoard payload={payload} />;
}
