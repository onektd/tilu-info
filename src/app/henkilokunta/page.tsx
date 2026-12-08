import { StaffDirectoryPage } from "@/components/StaffDirectoryPage";
import { getCalendarPayload } from "@/lib/ics-service";
import { getKansliaPayload } from "@/lib/kanslia-service";

export default async function HenkilokuntaPage() {
  const [kanslia, calendar] = await Promise.all([
    getKansliaPayload(),
    getCalendarPayload(),
  ]);

  return <StaffDirectoryPage kanslia={kanslia} calendar={calendar} />;
}
