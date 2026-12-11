import type { Metadata } from "next";
import { MonthBoard } from "@/components/MonthBoard/MonthBoard";
import { getCalendarPayload } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "Kuukausinäkymä — Tikkurilan lukio",
  description: "Tikkurilan lukion kuukausikalenteri Kiosk-infonäytöille.",
};

export default async function MonthPage() {
  const payload = await getCalendarPayload();
  return <MonthBoard payload={payload} />;
}
