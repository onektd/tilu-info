import type { Metadata } from "next";
import { RuokavuorotPage } from "@/components/RuokavuorotPage/RuokavuorotPage";
import { getCalendarPayload } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "Ruokavuorot — Tikkurilan lukio",
  description: "Tikkurilan lukion ajankohtaiset ruokavuorot.",
};

export default async function RuokavuorotRoute() {
  const payload = await getCalendarPayload();
  const schedule = payload.ruokavuorot ?? null;

  return <RuokavuorotPage schedule={schedule} />;
}
