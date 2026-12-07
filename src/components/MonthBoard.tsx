"use client";

import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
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
import { BilingualText } from "./BilingualText";
import { DisplayHeader } from "./DisplayHeader";
import styles from "./MonthBoard.module.css";

interface MonthBoardProps {
  payload: CalendarPayload;
}

function formatMonthOffsetBadge(offset: number): ReactNode {
  if (offset <= 0) return null;
  if (offset === 1) {
    return <BilingualText fi="Seuraava kuukausi (#2)" en="Next month (#2)" />;
  }
  return (
    <BilingualText
      fi={`+${offset} kuukautta (#${offset + 1})`}
      en={`+${offset} months (#${offset + 1})`}
    />
  );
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

  const gridStyle = { "--week-rows": weeks.length } as CSSProperties;
  const viewportStyle = { "--safe-border": `${safeBorderPx}px` } as CSSProperties;

  return (
    <main className={styles.viewport} style={viewportStyle}>
      <DisplayHeader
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
        badgeText={formatMonthOffsetBadge(offset)}
        nowParts={nowParts}
        usedFallbackCache={payload.usedFallbackCache}
      />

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
                {week.isoWeek}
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
                      <span
                        className={`${styles.dayNum} tabular-nums ${
                          isToday ? styles.dayNumToday : ""
                        }`}
                      >
                        {day.dayOfMonth}
                      </span>
                      {isToday ? (
                        <span className={styles.todayTag}>
                          <BilingualText fi="Tänään" en="Today" />
                        </span>
                      ) : null}
                    </div>

                    <div className={styles.cellEvents}>
                      {visible.map((ev) => (
                        <div
                          key={`${day.dateKey}-${ev.id}`}
                          className={styles.eventPill}
                          data-category={ev.category}
                        >
                          {!ev.allDay && ev.startTimeLabel ? (
                            <span className={`${styles.pillTime} tabular-nums`}>
                              {ev.startTimeLabel}
                            </span>
                          ) : null}
                          <span className={styles.pillTitle}>{ev.title}</span>
                        </div>
                      ))}

                      {hiddenCount > 0 ? (
                        <div className={styles.moreCount}>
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
    </main>
  );
}
