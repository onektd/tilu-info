import { HomeLauncher } from "@/components/HomeLauncher";
import { getCalendarPayload } from "@/lib/ics-service";

export default async function KioskLauncherPage() {
  const payload = await getCalendarPayload();
  return <HomeLauncher payload={payload} />;
}
