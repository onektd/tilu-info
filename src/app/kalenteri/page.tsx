import type { Metadata } from "next";
import { StudentCalendarPage } from "@/components/StudentCalendarPage/StudentCalendarPage";
import { getCalendarPayload, TILU_ICS_URL } from "@/lib/ics-service";

export const metadata: Metadata = {
  title: "Kalenteri — Tikkurilan lukio",
  description:
    "Tikkurilan lukion opiskelijakalenteri: viikon tapahtumat, jaksot ja tilauslinkki.",
};

export default async function KalenteriPage() {
  const payload = await getCalendarPayload();
  return <StudentCalendarPage payload={payload} icsUrl={TILU_ICS_URL} />;
}
