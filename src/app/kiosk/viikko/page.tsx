import type { Metadata } from "next";
import { WeekBoard } from "@/components/WeekBoard/WeekBoard";
import { getCalendarPayload } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "Viikkonäkymä — Tikkurilan lukio",
  description: "Tikkurilan lukion viikkokalenteri Kiosk-infonäytöille.",
};

export default async function WeekPage() {
  const payload = await getCalendarPayload();
  return <WeekBoard payload={payload} />;
}
