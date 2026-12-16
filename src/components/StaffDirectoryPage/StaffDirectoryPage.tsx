"use client";

import { useEffect, useState } from "react";
import type { CalendarPayload } from "@/lib/calendar-types";
import { getHelsinkiParts, getWeekStartDateKey } from "@/lib/date-utils";
import {
  filterStaffByRoles,
  getKansliaOpenStatus,
  isExamWeek,
} from "@/lib/kanslia-parser";
import {
  readCalendarClientCache,
  readKansliaClientCache,
  writeCalendarClientCache,
  writeKansliaClientCache,
} from "@/lib/student-client-cache";
import type { KansliaPayload, StaffRoleFilter } from "@/lib/kanslia-types";
import { Badge } from "@/components/Badge/Badge";
import { getStaffDensity } from "@/components/calendar-ui";
import {
  KansliaScheduleCard,
  KansliaStatusCard,
  StaffContactCard,
} from "@/components/KansliaCards/KansliaCards";
import { StudentShell } from "@/components/StudentShell/StudentShell";
import styles from "./StaffDirectoryPage.module.css";

export const DEFAULT_VISIBLE_STAFF_ROLES: readonly StaffRoleFilter[] = [
  "Lukiosihteeri",
];

interface StaffDirectoryPageProps {
  kanslia: KansliaPayload;
  calendar: CalendarPayload;
  visibleRoles?: readonly StaffRoleFilter[];
}

export function StaffDirectoryPage({
  kanslia,
  calendar,
  visibleRoles = DEFAULT_VISIBLE_STAFF_ROLES,
}: StaffDirectoryPageProps) {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [cachedKanslia, setCachedKanslia] = useState<KansliaPayload | null>(null);
  const [cachedCalendar, setCachedCalendar] = useState<CalendarPayload | null>(null);
  const [nowParts, setNowParts] = useState(() =>
    getHelsinkiParts(new Date(calendar.generatedAtIso))
  );

  useEffect(() => {
    if (!kanslia.usedFallbackCache && kanslia.staff.length > 0) {
      writeKansliaClientCache(kanslia);
    } else {
      const cached = readKansliaClientCache();
      if (cached) {
        const t = window.setTimeout(() => {
          setCachedKanslia({ ...cached, usedFallbackCache: true });
        }, 0);
        return () => window.clearTimeout(t);
      }
    }
  }, [kanslia]);

  useEffect(() => {
    if (!calendar.usedFallbackCache && calendar.events.length > 0) {
      writeCalendarClientCache(calendar);
    } else {
      const cached = readCalendarClientCache();
      if (cached) {
        const t = window.setTimeout(() => {
          setCachedCalendar({ ...cached, usedFallbackCache: true });
        }, 0);
        return () => window.clearTimeout(t);
      }
    }
  }, [calendar]);

  const effectiveKanslia =
    !kanslia.usedFallbackCache && kanslia.staff.length > 0
      ? kanslia
      : (cachedKanslia ?? kanslia);
  const effectiveCalendar =
    !calendar.usedFallbackCache && calendar.events.length > 0
      ? calendar
      : (cachedCalendar ?? calendar);

  useEffect(() => {
    const sync = () => setNowParts(getHelsinkiParts(new Date()));
    const timeoutId = window.setTimeout(sync, 0);
    const intervalId = window.setInterval(sync, 60_000);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  const mondayKey = getWeekStartDateKey(nowParts.dateKey, 0);
  const examWeek = isExamWeek(effectiveCalendar.events, mondayKey);
  const openStatus = getKansliaOpenStatus(
    effectiveKanslia,
    nowParts,
    examWeek,
    effectiveCalendar.events
  );

  const normalWindowsText = effectiveKanslia.normalHours.windows
    .map((w) => w.label)
    .join(", ");
  const examWindowsText = effectiveKanslia.examWeekHours.windows
    .map((w) => w.label)
    .join(" & ");

  const roleFilteredStaff = filterStaffByRoles(
    effectiveKanslia.staff,
    visibleRoles
  );
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredStaff = normalizedQuery
    ? roleFilteredStaff.filter((person) => {
        const haystack = [person.name, person.role, person.email, person.phone]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : roleFilteredStaff;

  const staffDensity = getStaffDensity(filteredStaff.length);

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(email);
      window.setTimeout(() => {
        setCopiedEmail((current) => (current === email ? null : current));
      }, 2000);
    } catch {
      setCopiedEmail(null);
    }
  };

  return (
    <StudentShell activeTab="staff">
      <section className={styles.hoursSection} aria-label="Kanslian aukioloajat">
        <div className={styles.hoursHeader}>
          <h1 className={styles.sectionTitle}>Kanslian aukioloajat</h1>
          {openStatus.isExamWeek ? (
            <Badge variant="warn" size="xs" radiusLevel="xs">
              Koeviikon aukioloajat voimassa
            </Badge>
          ) : null}
        </div>

        <KansliaStatusCard status={openStatus} surface="student" />

        <div className={styles.hoursGrid}>
          <KansliaScheduleCard
            labelFi="Normaali aukiolo"
            daysLabelFi={effectiveKanslia.normalHours.daysLabelFi}
            hoursText={normalWindowsText || effectiveKanslia.normalHours.rawText}
            isActive={!openStatus.isExamWeek}
            surface="student"
          />
          <KansliaScheduleCard
            labelFi="Koeviikko"
            daysLabelFi={effectiveKanslia.examWeekHours.daysLabelFi}
            hoursText={examWindowsText || effectiveKanslia.examWeekHours.rawText}
            isActive={openStatus.isExamWeek}
            surface="student"
          />
        </div>
      </section>

      <section className={styles.staffSection} aria-label="Henkilökunta ja yhteystiedot">
        <div className={styles.staffHeader}>
          <div className={styles.staffTitleRow}>
            <h2 className={styles.sectionTitle}>Henkilökunta</h2>
            <Badge variant="neutral" size="xs" radiusLevel="xs">
              <span className="tabular-nums">{filteredStaff.length}</span>
            </Badge>
          </div>

          <div className={styles.searchWrap}>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Hae nimellä tai tehtävällä..."
              aria-label="Hae henkilökuntaa"
              className={styles.searchInput}
            />
          </div>
        </div>

        {filteredStaff.length === 0 ? (
          <p className={styles.emptyState}>
            {normalizedQuery
              ? "Hakuehdoilla ei löytynyt henkilöitä."
              : "Yhteystietoja ei voitu hakea juuri nyt."}
          </p>
        ) : (
          <div className={styles.staffGrid}>
            {filteredStaff.map((person) => (
              <StaffContactCard
                key={`${person.name}-${person.role}-${person.email ?? ""}`}
                person={person}
                density={staffDensity}
                surface="student"
                showCopyEmail
                copiedEmail={copiedEmail}
                onCopyEmail={handleCopyEmail}
              />
            ))}
          </div>
        )}
      {/*
        <div className={styles.footnoteGroup}>
          <p className={styles.disclaimerText}>
            Tiedot sisältävät vain julkisia työyhteystietoja sivulta{" "}
            <a
              href={effectiveKanslia.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.disclaimerLink}
            >
              tikkurilanlukio.vantaa.fi
            </a>{" "}
            (palvelinpäivitys 1 h, enimmäisvälimuisti 24 h; oikeusperuste: GDPR
            6 art. 1 f oikeutettu etu). Voit pyytää tietojesi oikaisua tai
            poistoa osoitteesta{" "}
            <a href="mailto:hello@ktd.one" className={styles.disclaimerLink}>
              hello@ktd.one
            </a>{" "}
            ·{" "}
            <Link href="/ehdot" className={styles.disclaimerLink}>
              Tietosuojaseloste (FI/EN)
            </Link>
          </p>
        </div>
        */}
      </section>
    </StudentShell>
  );
}
