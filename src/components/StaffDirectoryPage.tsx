"use client";

import { useEffect, useState } from "react";
import type { CalendarPayload } from "@/lib/calendar-types";
import { getHelsinkiParts } from "@/lib/date-utils";
import { getKansliaOpenStatus, isExamWeek } from "@/lib/kanslia-parser";
import type { KansliaPayload } from "@/lib/kanslia-types";
import { StudentShell } from "./StudentShell";
import styles from "./StaffDirectoryPage.module.css";

interface StaffDirectoryPageProps {
  kanslia: KansliaPayload;
  calendar: CalendarPayload;
}

export function StaffDirectoryPage({ kanslia, calendar }: StaffDirectoryPageProps) {
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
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

  const examWeek = isExamWeek(calendar.events, nowParts.dateKey);
  const openStatus = getKansliaOpenStatus(
    kanslia,
    nowParts,
    examWeek,
    calendar.events
  );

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
          <div>
            <h2 className={styles.sectionTitle}>Kanslian aukioloajat</h2>
            {openStatus.isExamWeek ? (
              <p className={styles.examNotice}>Koeviikon aukioloajat voimassa</p>
            ) : null}
          </div>
          <span
            className={`${styles.statusBadge} ${
              openStatus.isOpen ? styles.statusOpen : styles.statusClosed
            }`}
          >
            {openStatus.isOpen ? "Avoinna nyt" : "Suljettu"}
          </span>
        </div>

        <div className={styles.hoursGrid}>
          <div className={styles.scheduleBox}>
            <span className={styles.scheduleLabel}>Normaali aukiolo</span>
            <p className={styles.scheduleText}>{kanslia.normalHours.rawText}</p>
          </div>
          <div className={styles.scheduleBox}>
            <span className={styles.scheduleLabel}>Koeviikko</span>
            <p className={styles.scheduleText}>{kanslia.examWeekHours.rawText}</p>
          </div>
        </div>

        {kanslia.visitingAddress.length > 0 || kanslia.generalEmail ? (
          <div className={styles.metaRow}>
            {kanslia.visitingAddress.length > 0 ? (
              <div className={styles.metaItem}>
                <span className={styles.metaLabel}>Käyntiosoite:</span>{" "}
                <span>{kanslia.visitingAddress.join(", ")}</span>
              </div>
            ) : null}
            {kanslia.generalEmail ? (
              <div className={styles.metaItem}>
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
          <h2 className={styles.sectionTitle}>Henkilökunta</h2>
        </div>

        <div className={styles.staffGrid}>
          {kanslia.secretaries.map((person) => {
              const isCopied = person.email !== null && copiedEmail === person.email;
              return (
                <article key={`${person.name}-${person.role}`} className={styles.staffCard}>
                  <div className={styles.staffInfo}>
                    <h3 className={styles.staffName}>{person.name}</h3>
                    <p className={styles.staffRole}>{person.role}</p>
                  </div>

                  <div className={styles.contactActions}>
                    {person.email ? (
                      <div className={styles.emailRow}>
                        <a
                          href={`mailto:${person.email}`}
                          className={styles.emailLink}
                        >
                          {person.email}
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(person.email!)}
                          className={`${styles.copyBtn} ${
                            isCopied ? styles.copyBtnDone : ""
                          }`}
                        >
                          {isCopied ? "Kopioitu!" : "Kopioi"}
                        </button>
                      </div>
                    ) : null}

                    {person.phone ? (
                      <a href={`tel:${person.phone.replace(/\s+/g, "")}`} className={styles.phoneLink}>
                        {person.phone}
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
        </div>
      </section>
    </StudentShell>
  );
}
