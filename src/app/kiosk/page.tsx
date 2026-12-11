import type { Metadata } from "next";
import { HomeLauncher } from "@/components/HomeLauncher/HomeLauncher";
import { getCalendarPayload } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "Kiosk-näkymät — Tikkurilan lukio",
  description:
    "Tikkurilan lukion infonäyttöjen hallinta- ja käynnistyssivu (/live, /viikko, /kuukausi, /kanslia).",
};

export default async function KioskLauncherPage() {
  const payload = await getCalendarPayload();
  return <HomeLauncher payload={payload} />;
}
