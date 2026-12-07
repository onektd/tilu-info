import type { Metadata } from "next";
import { MonthBoard } from "@/components/MonthBoard";
import { getCalendarPayload } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "Kuukausinäkymä — Tikkurilan lukio",
  description: "Tikkurilan lukion kuukausikalenteri Anthias-infonäytöille.",
};

export default async function MonthPage() {
  const payload = await getCalendarPayload();
  return <MonthBoard payload={payload} />;
}
