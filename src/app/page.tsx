import { StudentCalendarPage } from "@/components/StudentCalendarPage";
import { getCalendarPayload, TILU_ICS_URL } from "@/lib/ics-service";

export default async function HomePage() {
  const payload = await getCalendarPayload();
  return <StudentCalendarPage payload={payload} icsUrl={TILU_ICS_URL} />;
}
