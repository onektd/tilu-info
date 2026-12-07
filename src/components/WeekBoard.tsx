"use client";

import type { CSSProperties } from "react";
import type { CalendarEvent, CalendarPayload } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatFinnishShortDate,
  formatWeekRangeLabel,
  getEventsForDateKey,
  getIsoWeekInfo,
  getWeekStartDateKey,
  getWeekdayFullName,
} from "@/lib/date-utils";
import { useAnthiasState } from "@/lib/use-anthias-clock";
import { DisplayHeader } from "./DisplayHeader";
import styles from "./WeekBoard.module.css";

interface WeekBoardProps {
  payload: CalendarPayload;
}

function formatOffsetBadge(offset: number): string | null {
  if (offset <= 0) return null;
  if (offset === 1) return "Seuraava viikko (#2)";
  return `+${offset} viikkoa (#${offset + 1})`;
}

function formatEventTimeRange(ev: CalendarEvent): string {
  if (ev.allDay) return "Koko päivä";
  if (ev.startTimeLabel && ev.endTimeLabel) {
    return `${ev.startTimeLabel}–${ev.endTimeLabel}`;
  }
  return ev.startTimeLabel ?? "";
}

export function WeekBoard({ payload }: WeekBoardProps) {
  const { offset, nowParts } = useAnthiasState(payload.generatedAtIso);

  const mondayKey = getWeekStartDateKey(nowParts.dateKey, offset);
  const { week, isoYear } = getIsoWeekInfo(mondayKey);

  const saturdayKey = addDaysToDateKey(mondayKey, 5);
  const sundayKey = addDaysToDateKey(mondayKey, 6);
  const hasWeekendEvents =
    getEventsForDateKey(payload.events, saturdayKey).length > 0 ||
    getEventsForDateKey(payload.events, sundayKey).length > 0;

  const dayCount = hasWeekendEvents ? 7 : 5;
  const days = Array.from({ length: dayCount }, (_, idx) => {
    const dateKey = addDaysToDateKey(mondayKey, idx);
    return {
      idx,
      dateKey,
      name: getWeekdayFullName(idx),
      shortDate: formatFinnishShortDate(dateKey),
      isToday: dateKey === nowParts.dateKey,
      isPast: dateKey < nowParts.dateKey,
      isWeekend: idx >= 5,
      events: getEventsForDateKey(payload.events, dateKey),
    };
  });

  const rangeLabel = formatWeekRangeLabel(mondayKey, hasWeekendEvents);
  const gridStyle = { "--day-count": dayCount } as CSSProperties;

  return (
    <main className={styles.viewport}>
      <DisplayHeader
        title={`Viikko ${week}`}
        subtitle={`${rangeLabel} · ${payload.calendarName} (${isoYear})`}
        badgeText={formatOffsetBadge(offset)}
        nowParts={nowParts}
        usedFallbackCache={payload.usedFallbackCache}
      />

      <section
        className={styles.grid}
        style={gridStyle}
        aria-label={`Viikon ${week} tapahtumat`}
      >
        {days.map((day) => {
          const isDense = day.events.length >= 5;
          const isVeryDense = day.events.length >= 7;

          return (
            <article
              key={day.dateKey}
              className={[
                styles.dayColumn,
                day.isToday ? styles.dayToday : "",
                day.isPast ? styles.dayPast : "",
                day.isWeekend ? styles.dayWeekend : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <header className={styles.dayHeader}>
                <div className={styles.dayTitleGroup}>
                  <span className={styles.dayName}>{day.name}</span>
                  <span className={`${styles.dayDate} tabular-nums`}>
                    {day.shortDate}
                  </span>
                </div>
                {day.isToday ? (
                  <span className={styles.todayPill}>Tänään</span>
                ) : null}
              </header>

              <div
                className={[
                  styles.eventsList,
                  isDense ? styles.eventsDense : "",
                  isVeryDense ? styles.eventsUltraDense : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {day.events.length === 0 ? (
                  <div className={styles.emptyDay}>Ei merkittyjä tapahtumia</div>
                ) : (
                  day.events.map((ev) => (
                    <div
                      key={`${day.dateKey}-${ev.id}`}
                      className={styles.eventCard}
                      data-category={ev.category}
                    >
                      <div className={styles.eventTopRow}>
                        <span
                          className={`${styles.eventTime} ${
                            ev.allDay ? styles.eventAllDay : "tabular-nums"
                          }`}
                        >
                          {formatEventTimeRange(ev)}
                        </span>
                        {ev.location ? (
                          <span className={styles.eventLocation}>{ev.location}</span>
                        ) : null}
                      </div>
                      <div className={styles.eventTitle}>{ev.title}</div>
                      {ev.descriptionSnippet && !isDense ? (
                        <p className={styles.eventDesc}>{ev.descriptionSnippet}</p>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}
