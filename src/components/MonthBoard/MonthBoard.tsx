"use client";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import type { CalendarEvent, CalendarPayload } from "@/lib/calendar-types";
import {
  buildMonthGrid,
  formatDateKey,
  formatPeriodLabelEn,
  getEnglishMonthName,
  getEnglishWeekdayShortName,
  getEventsForDateKey,
  getMonthNameNominative,
  getPeriodLabelForRange,
  getTargetYearMonth,
  getWeekdayShortName,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import { formatOffsetBadgeLabel } from "@/components/calendar-ui";
import { EventDetailModal } from "@/components/EventDetailModal/EventDetailModal";
import { KioskFrame } from "@/components/KioskFrame/KioskFrame";
import styles from "./MonthBoard.module.css";

interface MonthBoardProps {
  payload: CalendarPayload;
}

function subscribePortrait(callback: () => void): () => void {
  const mq = window.matchMedia("(orientation: portrait)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getPortraitSnapshot(): boolean {
  return window.matchMedia("(orientation: portrait)").matches;
}

export function MonthBoard({ payload }: MonthBoardProps) {
  const { offset, safeBorderPx, nowParts } = useKioskState(payload.generatedAtIso);
  const isPortrait = useSyncExternalStore(
    subscribePortrait,
    getPortraitSnapshot,
    () => false
  );
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CalendarEvent;
    dateKey: string;
    anchorEl: HTMLElement | null;
  } | null>(null);

  const target = getTargetYearMonth(nowParts.dateKey, offset);
  const monthName = getMonthNameNominative(target.month);
  const enMonthName = getEnglishMonthName(target.month);
  const weeks = buildMonthGrid(target.year, target.month);

  const monthFirstKey = formatDateKey(target.year, target.month, 1);
  const daysInMonth = new Date(Date.UTC(target.year, target.month, 0)).getUTCDate();
  const monthLastKey = formatDateKey(target.year, target.month, daysInMonth);
  const periodLabel = getPeriodLabelForRange(
    payload.periods,
    monthFirstKey,
    monthLastKey
  );

  const maxEventsPerCell = isPortrait
    ? weeks.length >= 6
      ? 5
      : 6
    : weeks.length >= 6
    ? 3
    : 4;

  const offsetBadge = formatOffsetBadgeLabel("month", offset);
  const gridStyle = { "--week-rows": weeks.length } as CSSProperties;

  return (
    <KioskFrame
      safeBorderPx={safeBorderPx}
      title={
        <BilingualText
          fi={`${monthName} ${target.year}`}
          en={`${enMonthName} ${target.year}`}
        />
      }
      subtitle={
        <BilingualText fi="Opiskelijakalenteri" en="Student Calendar" />
      }
      periodLabel={
        periodLabel ? (
          <BilingualText
            fi={periodLabel}
            en={formatPeriodLabelEn(periodLabel)}
          />
        ) : null
      }
      badgeText={
        offsetBadge ? (
          <BilingualText fi={offsetBadge.fi} en={offsetBadge.en} />
        ) : null
      }
      nowParts={nowParts}
      usedFallbackCache={payload.usedFallbackCache}
      showHomeQr
    >
      <section
        className={styles.calendarShell}
        style={gridStyle}
        aria-label={`${monthName} / ${enMonthName} ${target.year}`}
      >
        <div className={styles.weekdayHeaderRow}>
          <div className={styles.weekColHeader}>
            <BilingualText fi="Vko" en="Wk" />
          </div>
          {Array.from({ length: 7 }, (_, idx) => (
            <div
              key={idx}
              className={`${styles.weekdayHeaderCell} ${
                idx >= 5 ? styles.weekendHeader : ""
              }`}
            >
              <BilingualText
                fi={getWeekdayShortName(idx)}
                en={getEnglishWeekdayShortName(idx)}
              />
            </div>
          ))}
        </div>

        <div className={styles.weeksGrid}>
          {weeks.map((week) => (
            <div key={week.days[0].dateKey} className={styles.weekRow}>
              <div className={`${styles.weekNumberCell} tabular-nums`}>
                <span className={styles.mobileWeekPrefix}>
                  <BilingualText fi="Viikko" en="Week" />
                </span>{" "}
                <span>{week.isoWeek}</span>
              </div>

              {week.days.map((day) => {
                const dayEvents: CalendarEvent[] = getEventsForDateKey(
                  payload.events,
                  day.dateKey
                );
                const visible = dayEvents.slice(0, maxEventsPerCell);
                const hiddenCount = Math.max(0, dayEvents.length - visible.length);
                const isToday = day.dateKey === nowParts.dateKey;
                const isWeekend = day.weekdayIdx >= 5;

                return (
                  <div
                    key={day.dateKey}
                    className={[
                      styles.dayCell,
                      !day.isCurrentMonth ? styles.dayOutside : "",
                      isWeekend ? styles.dayWeekend : "",
                      isToday ? styles.dayToday : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <div className={styles.dayCellTop}>
                      <div className={styles.dayLabelGroup}>
                        <span
                          className={`${styles.dayNum} tabular-nums ${
                            isToday ? styles.dayNumToday : ""
                          }`}
                        >
                          {day.dayOfMonth}
                        </span>
                        <span className={styles.mobileWeekday}>
                          <BilingualText
                            fi={getWeekdayShortName(day.weekdayIdx)}
                            en={getEnglishWeekdayShortName(day.weekdayIdx)}
                          />
                        </span>
                      </div>
                      {isToday ? (
                        <span className={styles.todayTag}>
                          <span className={styles.todayDot} aria-hidden="true" />
                          <BilingualText fi="Tänään" en="Today" />
                        </span>
                      ) : null}
                    </div>

                    <div className={styles.cellEvents}>
                      {visible.map((ev) => (
                        <button
                          key={`${day.dateKey}-${ev.id}`}
                          type="button"
                          className={styles.eventPill}
                          data-category={ev.category}
                          data-event-popover-trigger="true"
                          onClick={(e) =>
                            setSelectedEvent({
                              event: ev,
                              dateKey: day.dateKey,
                              anchorEl: e.currentTarget,
                            })
                          }
                        >
                          {!ev.allDay && ev.startTimeLabel ? (
                            <>
                              <span className={styles.pillTop}>
                                <span className={styles.pillDot} aria-hidden="true" />
                                <span className={`${styles.pillTime} tabular-nums`}>
                                  {ev.startTimeLabel}
                                </span>
                              </span>
                              <span className={styles.pillTitle} lang="fi">
                                {ev.title}
                              </span>
                            </>
                          ) : (
                            <span className={styles.pillInline}>
                              <span className={styles.pillDot} aria-hidden="true" />
                              <span className={styles.pillTitle} lang="fi">
                                {ev.title}
                              </span>
                            </span>
                          )}
                        </button>
                      ))}

                      {hiddenCount > 0 ? (
                        <div className={`${styles.moreCount} tabular-nums`}>
                          <BilingualText
                            fi={`+${hiddenCount} lisää`}
                            en={`+${hiddenCount} more`}
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      <EventDetailModal
        event={selectedEvent?.event ?? null}
        dateKey={selectedEvent?.dateKey ?? null}
        anchorEl={selectedEvent?.anchorEl ?? null}
        bilingual
        onClose={() => setSelectedEvent(null)}
      />
    </KioskFrame>
  );
}
