"use client";

import { useEffect, useState } from "react";
import type { CalendarPayload } from "@/lib/calendar-types";
import { getHelsinkiParts, getWeekStartDateKey } from "@/lib/date-utils";
import { getKansliaOpenStatus, isExamWeek } from "@/lib/kanslia-parser";
import type { KansliaPayload } from "@/lib/kanslia-types";
import { Badge } from "./Badge";
import { getStaffDensity } from "./calendar-ui";
import {
  KansliaScheduleCard,
  KansliaStatusCard,
  StaffContactCard,
} from "./KansliaCards";
import { StudentShell } from "./StudentShell";
import styles from "./StaffDirectoryPage.module.css";

interface StaffDirectoryPageProps {
  kanslia: KansliaPayload;
  calendar: CalendarPayload;
}

export function StaffDirectoryPage({ kanslia, calendar }: StaffDirectoryPageProps) {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [nowParts, setNowParts] = useState(() =>
    getHelsinkiParts(new Date(calendar.generatedAtIso))
  );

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
  const examWeek = isExamWeek(calendar.events, mondayKey);
  const openStatus = getKansliaOpenStatus(
    kanslia,
    nowParts,
    examWeek,
    calendar.events
  );

  const normalWindowsText = kanslia.normalHours.windows
    .map((w) => w.label)
    .join(", ");
  const examWindowsText = kanslia.examWeekHours.windows
    .map((w) => w.label)
    .join(" & ");

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredSecretaries = normalizedQuery
    ? kanslia.secretaries.filter((person) => {
        const haystack = [person.name, person.role, person.email, person.phone]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      })
    : kanslia.secretaries;

  const staffDensity = getStaffDensity(filteredSecretaries.length);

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
    <StudentShell>
      <section className={styles.hoursCard} aria-label="Kanslian aukioloajat">
        <div className={styles.hoursHeader}>
          <h2 className={styles.sectionTitle}>Kanslian aukioloajat</h2>
          {openStatus.isExamWeek ? (
            <Badge variant="warn" size="xs" radiusLevel="r1">
              Koeviikon aukioloajat voimassa
            </Badge>
          ) : null}
        </div>

        <KansliaStatusCard status={openStatus} />

        <div className={styles.hoursGrid}>
          <KansliaScheduleCard
            labelFi="Normaali aukiolo"
            daysLabelFi={kanslia.normalHours.daysLabelFi}
            hoursText={normalWindowsText || kanslia.normalHours.rawText}
            isActive={!openStatus.isExamWeek}
          />
          <KansliaScheduleCard
            labelFi="Koeviikko"
            daysLabelFi={kanslia.examWeekHours.daysLabelFi}
            hoursText={examWindowsText || kanslia.examWeekHours.rawText}
            isActive={openStatus.isExamWeek}
          />
        </div>

        {kanslia.visitingAddress.length > 0 || kanslia.generalEmail ? (
          <div className={styles.metaRow}>
            {kanslia.visitingAddress.length > 0 ? (
              <div className={styles.metaItem} lang="fi">
                <span className={styles.metaLabel}>Käyntiosoite:</span>{" "}
                <span>{kanslia.visitingAddress.join(", ")}</span>
              </div>
            ) : null}
            {kanslia.generalEmail ? (
              <div className={styles.metaItem} lang="fi">
                <span className={styles.metaLabel}>Yleinen sähköposti:</span>{" "}
                <a href={`mailto:${kanslia.generalEmail}`} className={styles.inlineLink}>
                  {kanslia.generalEmail}
                </a>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <section className={styles.staffSection} aria-label="Henkilökunta ja yhteystiedot">
        <div className={styles.staffHeader}>
          <div className={styles.staffTitleRow}>
            <h2 className={styles.sectionTitle}>Henkilökunta</h2>
            <Badge variant="neutral" size="xs" radiusLevel="r1">
              <span className="tabular-nums">{filteredSecretaries.length}</span>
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

        {filteredSecretaries.length === 0 ? (
          <p className={styles.emptyState}>
            {normalizedQuery
              ? "Hakuehdoilla ei löytynyt henkilöitä."
              : "Yhteystietoja ei voitu hakea juuri nyt."}
          </p>
        ) : (
          <div className={styles.staffGrid}>
            {filteredSecretaries.map((person) => (
              <StaffContactCard
                key={`${person.name}-${person.role}-${person.email ?? ""}`}
                person={person}
                density={staffDensity}
                showCopyEmail
                copiedEmail={copiedEmail}
                onCopyEmail={handleCopyEmail}
              />
            ))}
          </div>
        )}
      </section>
    </StudentShell>
  );
}
