"use client";

import type { CalendarPayload } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatPeriodLabelEn,
  getPeriodLabelForRange,
  getWeekStartDateKey,
} from "@/lib/date-utils";
import { getKansliaOpenStatus, isExamWeek } from "@/lib/kanslia-parser";
import type { KansliaPayload } from "@/lib/kanslia-types";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { AutoScrollList } from "./AutoScrollList";
import { BilingualText } from "./BilingualText";
import { KioskFrame } from "./KioskFrame";
import styles from "./KansliaBoard.module.css";

interface KansliaBoardProps {
  kanslia: KansliaPayload;
  calendar: CalendarPayload;
}

function getStaffDensity(count: number): "single" | "pair" | "quad" | "six" | "dense" {
  if (count <= 1) return "single";
  if (count === 2) return "pair";
  if (count <= 4) return "quad";
  if (count <= 6) return "six";
  return "dense";
}

function translateRoleToEn(role: string): string {
  const lower = role.trim().toLowerCase();
  if (lower.includes("lukiosihteeri")) return "School Secretary";
  if (lower.includes("koulusihteeri")) return "School Secretary";
  if (lower.includes("toimistosihteeri")) return "Office Secretary";
  if (lower.includes("apulaisrehtori")) return "Vice Principal";
  if (lower.includes("vararehtori")) return "Deputy Principal";
  if (lower.includes("rehtori")) return "Principal";
  if (lower.includes("sihteeri")) return "Secretary";
  return "Staff";
}

export function KansliaBoard({ kanslia, calendar }: KansliaBoardProps) {
  const { safeBorderPx, nowParts } = useKioskState(kanslia.fetchedAtIso);

  const mondayKey = getWeekStartDateKey(nowParts.dateKey, 0);
  const fridayKey = addDaysToDateKey(mondayKey, 4);
  const periodLabel = getPeriodLabelForRange(
    calendar.periods,
    mondayKey,
    fridayKey
  );

  const examWeek = isExamWeek(calendar.events, mondayKey);
  const status = getKansliaOpenStatus(
    kanslia,
    nowParts,
    examWeek,
    calendar.events
  );
  const staffDensity = getStaffDensity(kanslia.secretaries.length);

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
      periodLabel={
        periodLabel ? (
          <BilingualText
            fi={periodLabel}
            en={formatPeriodLabelEn(periodLabel)}
          />
        ) : null
      }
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
            {kanslia.secretaries.length === 0 ? (
              <div className={styles.emptyNotice}>
                <BilingualText
                  fi="Yhteystietoja ei voitu hakea juuri nyt."
                  en="Could not load contact details right now."
                />
              </div>
            ) : (
              <div className={styles.secretaryList} data-density={staffDensity}>
                {kanslia.secretaries.map((sec) => (
                  <article
                    key={`${sec.role}-${sec.name}-${sec.email ?? ""}`}
                    className={styles.secretaryCard}
                  >
                    <span className={styles.rolePill}>
                      <BilingualText
                        fi={sec.role}
                        en={translateRoleToEn(sec.role)}
                      />
                    </span>
                    <h3 className={styles.secretaryName}>{sec.name}</h3>
                    <div className={styles.contactRows}>
                      {sec.phone ? (
                        <a
                          href={`tel:${sec.phone.replace(/\s+/g, "")}`}
                          className={`${styles.contactLink} tabular-nums`}
                        >
                          <span className={styles.contactLabel}>
                            <BilingualText fi="Puh" en="Tel" />
                          </span>
                          <span className={styles.contactValue}>
                            {sec.phone}
                          </span>
                        </a>
                      ) : null}
                      {sec.email ? (
                        <a
                          href={`mailto:${sec.email}`}
                          className={styles.contactLink}
                        >
                          <span className={styles.contactLabel}>
                            <BilingualText fi="S-posti" en="Email" />
                          </span>
                          <span className={styles.contactValue}>
                            {sec.email}
                          </span>
                        </a>
                      ) : null}
                      <a
                        href="https://vantaa.inschool.fi"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.contactLink}
                      >
                        <span className={styles.contactLabel}>Wilma</span>
                        <span className={styles.contactValue}>
                          <BilingualText
                            fi="Wilma-viestillä"
                            en="Via Wilma"
                          />
                        </span>
                      </a>
                    </div>
                  </article>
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

          <div
            className={`${styles.statusCard} ${
              status.isOpen ? styles.statusCardOpen : styles.statusCardClosed
            }`}
          >
            <div className={styles.statusTop}>
              <span
                className={`${styles.statusBadge} ${
                  status.isOpen ? styles.statusOpen : styles.statusClosed
                }`}
              >
                <span className={styles.statusDot} aria-hidden="true" />
                {status.isOpen ? (
                  <BilingualText fi="Avoinna nyt" en="Open now" />
                ) : (
                  <BilingualText fi="Suljettu" en="Closed" />
                )}
              </span>
              <span className={`${styles.statusDetail} tabular-nums`}>
                {status.isOpen && status.currentWindowLabel ? (
                  <BilingualText
                    fi={`Palvelee klo ${status.currentWindowLabel}`}
                    en={`Open until ${status.currentWindowLabel.split("–")[1] ?? ""}`}
                  />
                ) : status.holidayTitle ? (
                  <BilingualText
                    fi={`Loma-aika (${status.holidayTitle})`}
                    en="School holiday"
                  />
                ) : status.nextWindowLabel ? (
                  <BilingualText
                    fi={`Seuraava klo ${status.nextWindowLabel}`}
                    en={`Next ${status.nextWindowLabel}`}
                  />
                ) : (
                  <BilingualText
                    fi="Kanslia on kiinni"
                    en="Office is closed"
                  />
                )}
              </span>
            </div>
          </div>

          <div className={styles.scheduleSection}>
            <h3 className={styles.scheduleSectionTitle}>
              <BilingualText
                fi="Viikoittaiset aukioloajat"
                en="Weekly schedules"
              />
            </h3>

            <div className={styles.scheduleGrid}>
              <div
                className={`${styles.scheduleBox} ${
                  !status.isExamWeek ? styles.scheduleBoxActive : ""
                }`}
              >
                <div className={styles.scheduleTitleRow}>
                  <span className={styles.scheduleTitle}>
                    <BilingualText fi="Normaalit viikot" en="Regular weeks" />
                  </span>
                  {!status.isExamWeek ? (
                    <span className={styles.activeTag}>
                      <BilingualText fi="Voimassa" en="Active" />
                    </span>
                  ) : null}
                </div>
                <div className={`${styles.scheduleTime} tabular-nums`}>
                  <span className={styles.scheduleDays}>
                    <BilingualText
                      fi={kanslia.normalHours.daysLabelFi}
                      en={kanslia.normalHours.daysLabelEn}
                    />
                  </span>
                  <span>{normalWindowsText}</span>
                </div>
              </div>

              <div
                className={`${styles.scheduleBox} ${
                  status.isExamWeek ? styles.scheduleBoxActive : ""
                }`}
              >
                <div className={styles.scheduleTitleRow}>
                  <span className={styles.scheduleTitle}>
                    <BilingualText fi="Päättöviikot" en="Exam weeks" />
                  </span>
                  {status.isExamWeek ? (
                    <span className={styles.activeTag}>
                      <BilingualText fi="Voimassa" en="Active" />
                    </span>
                  ) : null}
                </div>
                <div className={`${styles.scheduleTime} tabular-nums`}>
                  <span className={styles.scheduleDays}>
                    <BilingualText
                      fi={kanslia.examWeekHours.daysLabelFi}
                      en={kanslia.examWeekHours.daysLabelEn}
                    />
                  </span>
                  <span>{examWindowsText}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </KioskFrame>
  );
}
