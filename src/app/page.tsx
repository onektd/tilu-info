import type { Metadata } from "next";
import { TodayDashboardPage } from "@/components/TodayDashboardPage/TodayDashboardPage";
import { getCalendarPayload } from "@/lib/ics-service";
import { getKansliaPayload } from "@/lib/kanslia-service";

export const metadata: Metadata = {
  title: "Tänään — Tikkurilan lukio",
  description:
    "Tikkurilan lukion päivän kooste: tapahtumat, päivän lounas, live-ruokavuorot ja kanslian aukiolo.",
};

export default async function HomePage() {
  const [calendar, kanslia] = await Promise.all([
    getCalendarPayload(),
    getKansliaPayload(),
  ]);

  return <TodayDashboardPage calendar={calendar} kanslia={kanslia} />;
}
