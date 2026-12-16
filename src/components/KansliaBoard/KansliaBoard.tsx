"use client";

import type { CalendarPayload } from "@/lib/calendar-types";
import { getWeekStartDateKey } from "@/lib/date-utils";
import {
  filterStaffByRoles,
  getKansliaOpenStatus,
  isExamWeek,
} from "@/lib/kanslia-parser";
import type { KansliaPayload, StaffRoleFilter } from "@/lib/kanslia-types";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { AutoScrollList } from "@/components/AutoScrollList/AutoScrollList";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import { getStaffDensity } from "@/components/calendar-ui";
import {
  KansliaScheduleCard,
  KansliaStatusCard,
  StaffContactCard,
} from "@/components/KansliaCards/KansliaCards";
import { KioskFrame } from "@/components/KioskFrame/KioskFrame";
import styles from "./KansliaBoard.module.css";

export const VISIBLE_KANSLIA_ROLES: readonly StaffRoleFilter[] = [
  "Lukiosihteeri",
  // "Rehtori",
  // "Apulaisrehtori",
  // "Vararehtori",
];

interface KansliaBoardProps {
  kanslia: KansliaPayload;
  calendar: CalendarPayload;
  visibleRoles?: readonly StaffRoleFilter[];
}

export function KansliaBoard({
  kanslia,
  calendar,
  visibleRoles = VISIBLE_KANSLIA_ROLES,
}: KansliaBoardProps) {
  const { safeBorderPx, nowParts } = useKioskState(kanslia.fetchedAtIso);

  const mondayKey = getWeekStartDateKey(nowParts.dateKey, 0);

  const examWeek = isExamWeek(calendar.events, mondayKey);
  const status = getKansliaOpenStatus(
    kanslia,
    nowParts,
    examWeek,
    calendar.events
  );
  const visibleStaff = filterStaffByRoles(kanslia.staff, visibleRoles);
  const staffDensity = getStaffDensity(visibleStaff.length);

  const normalWindowsText = kanslia.normalHours.windows
    .map((w) => w.label)
    .join(", ");
  const examWindowsText = kanslia.examWeekHours.windows
    .map((w) => w.label)
    .join(" & ");

  return (
    <KioskFrame
      safeBorderPx={safeBorderPx}
      title={<BilingualText fi="Kanslia" en="School Office" />}
      nowParts={nowParts}
      usedFallbackCache={Boolean(
        kanslia.usedFallbackCache || calendar.usedFallbackCache
      )}
    >
      <div className={styles.layout}>
        <section className={styles.panel} aria-labelledby="staff-heading">
          <div className={styles.panelHeader}>
            <h2 id="staff-heading" className={styles.panelTitle}>
              <BilingualText fi="Henkilökunta" en="Staff" />
            </h2>
          </div>

          <AutoScrollList
            className={styles.secretaryScroll}
            resetKey={kanslia.fetchedAtIso}
          >
            {visibleStaff.length === 0 ? (
              <div className={styles.emptyNotice}>
                <BilingualText
                  fi="Yhteystietoja ei voitu hakea juuri nyt."
                  en="Could not load contact details right now."
                />
              </div>
            ) : (
              <div className={styles.secretaryList} data-density={staffDensity}>
                {visibleStaff.map((sec) => (
                  <StaffContactCard
                    key={`${sec.role}-${sec.name}-${sec.email ?? ""}`}
                    person={sec}
                    surface="kiosk"
                    bilingual
                    density={staffDensity}
                    showWilmaLink
                  />
                ))}
              </div>
            )}
          </AutoScrollList>
        </section>

        <section
          className={`${styles.panel} ${styles.hoursPanel}`}
          aria-labelledby="hours-heading"
        >
          <div className={styles.panelHeader}>
            <h2 id="hours-heading" className={styles.panelTitle}>
              <BilingualText fi="Aukioloajat" en="Opening Hours" />
            </h2>
          </div>

          <KansliaStatusCard status={status} surface="kiosk" bilingual />

          <div className={styles.scheduleSection}>
            <h3 className={styles.scheduleSectionTitle}>
              <BilingualText
                fi="Viikoittaiset aukioloajat"
                en="Weekly schedules"
              />
            </h3>

            <div className={styles.scheduleGrid}>
              <KansliaScheduleCard
                labelFi="Normaalit viikot"
                labelEn="Regular weeks"
                daysLabelFi={kanslia.normalHours.daysLabelFi}
                daysLabelEn={kanslia.normalHours.daysLabelEn}
                hoursText={normalWindowsText}
                isActive={!status.isExamWeek}
                surface="kiosk"
                bilingual
              />

              <KansliaScheduleCard
                labelFi="Päättöviikot"
                labelEn="Exam weeks"
                daysLabelFi={kanslia.examWeekHours.daysLabelFi}
                daysLabelEn={kanslia.examWeekHours.daysLabelEn}
                hoursText={examWindowsText}
                isActive={status.isExamWeek}
                surface="kiosk"
                bilingual
              />
            </div>
          </div>
        </section>
      </div>
    </KioskFrame>
  );
}
