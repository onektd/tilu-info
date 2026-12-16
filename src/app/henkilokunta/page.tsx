import type { Metadata } from "next";
import { StaffDirectoryPage } from "@/components/StaffDirectoryPage/StaffDirectoryPage";
import { getCalendarPayload } from "@/lib/ics-service";
import { getKansliaPayload } from "@/lib/kanslia-service";
import type { StaffRoleFilter } from "@/lib/kanslia-types";

/**
 * Palvelukartta JSON API -roolit, jotka näytetään /henkilokunta-sivulla.
 * Täsmähaku nimikkeellä: "Rehtori" näyttää vain Rehtorin (ei Apulaisrehtoria).
 * Lisää tai poista kommentti riviltä näyttääksesi muita rooleja:
 */
const VISIBLE_STAFF_ROLES: readonly StaffRoleFilter[] = [
  "Lukiosihteeri",
  // "Rehtori",
  // "Apulaisrehtori",
  // "Vararehtori",
  // "IB-koordinaattori",
  // "Tekninen kouluisäntä",
  // "Vartija",
];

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

  return (
    <StaffDirectoryPage
      kanslia={kanslia}
      calendar={calendar}
      visibleRoles={VISIBLE_STAFF_ROLES}
    />
  );
}
