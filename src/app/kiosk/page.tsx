import type { Metadata } from "next";
import { HomeLauncher } from "@/components/HomeLauncher/HomeLauncher";
import { getCalendarPayload } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "GRID — General Realtime Info Display — Tikkurilan lukio",
  description:
    "Tikkurilan lukion GRID-infonäyttöjen (General Realtime Info Display) hallinta- ja käynnistyssivu (/kiosk/live, /kiosk/viikko, /kiosk/kuukausi, /kiosk/kanslia, /kiosk/misc).",
};

export default async function KioskLauncherPage() {
  const payload = await getCalendarPayload();
  return <HomeLauncher payload={payload} />;
}
