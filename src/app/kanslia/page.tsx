import type { Metadata } from "next";
import { KansliaBoard } from "@/components/KansliaBoard/KansliaBoard";
import { getCalendarPayload } from "@/lib/ics-service";
import { getKansliaPayload } from "@/lib/kanslia-service";

export const metadata: Metadata = {
  title: "Kanslia — Tikkurilan lukio",
  description:
    "Tikkurilan lukion kanslian sihteerien yhteystiedot ja aukioloajat.",
};

export default async function KansliaPage() {
  const [kanslia, calendar] = await Promise.all([
    getKansliaPayload(),
    getCalendarPayload(),
  ]);

  return <KansliaBoard kanslia={kanslia} calendar={calendar} />;
}
