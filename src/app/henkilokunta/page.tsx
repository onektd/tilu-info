import type { Metadata } from "next";
import { StaffDirectoryPage } from "@/components/StaffDirectoryPage/StaffDirectoryPage";
import { getCalendarPayload } from "@/lib/ics-service";
import { getKansliaPayload } from "@/lib/kanslia-service";

export const metadata: Metadata = {
  title: "Henkilökunta ja kanslia — Tikkurilan lukio",
  description:
    "Tikkurilan lukion kanslian aukioloajat, sihteerien yhteystiedot ja haku.",
};

export default async function HenkilokuntaPage() {
  const [kanslia, calendar] = await Promise.all([
    getKansliaPayload(),
    getCalendarPayload(),
  ]);

  return <StaffDirectoryPage kanslia={kanslia} calendar={calendar} />;
}
