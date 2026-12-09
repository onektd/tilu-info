import type { Metadata } from "next";
import { RuokavuorotPage } from "@/components/RuokavuorotPage";
import { getCalendarPayload } from "@/lib/ics-service";
import { resolveRuokavuorotData } from "@/lib/ruokavuorot-service";

export const metadata: Metadata = {
  title: "Ruokavuorot — Tikkurilan lukio",
  description: "Tikkurilan lukion ajankohtaiset ruokavuorot.",
};

export default async function RuokavuorotRoute() {
  const payload = await getCalendarPayload();
  const schedule = payload.ruokavuorot ?? null;
  const resolved = await resolveRuokavuorotData(schedule);

  return (
    <RuokavuorotPage
      schedule={schedule}
      resolved={resolved}
    />
  );
}
