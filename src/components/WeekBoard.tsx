"use client";

import type { CSSProperties, ReactNode } from "react";
import type { CalendarEvent, CalendarPayload } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatFinnishShortDate,
  formatPeriodLabelEn,
  formatWeekRangeLabel,
  getEnglishWeekdayFullName,
  getEventsForDateKey,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getWeekStartDateKey,
  getWeekdayFullName,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { AutoScrollList } from "./AutoScrollList";
import { BilingualText } from "./BilingualText";
import { DisplayHeader } from "./DisplayHeader";
import styles from "./WeekBoard.module.css";

interface WeekBoardProps {
  payload: CalendarPayload;
}

function formatOffsetBadge(offset: number): ReactNode {
  if (offset <= 0) return null;
  if (offset === 1) {
    return <BilingualText fi="Seuraava viikko (#2)" en="Next week (#2)" />;
  }
  return (
    <BilingualText
      fi={`+${offset} viikkoa (#${offset + 1})`}
      en={`+${offset} weeks (#${offset + 1})`}
    />
  );
}

function formatEventTimeRange(ev: CalendarEvent): ReactNode {
  if (ev.allDay) return <BilingualText fi="Koko päivä" en="All day" />;
  if (ev.startTimeLabel && ev.endTimeLabel) {
    return `${ev.startTimeLabel}–${ev.endTimeLabel}`;
  }
  return ev.startTimeLabel ?? "";
}

export function WeekBoard({ payload }: WeekBoardProps) {
  const { offset, safeBorderPx, nowParts } = useKioskState(payload.generatedAtIso);

  const mondayKey = getWeekStartDateKey(nowParts.dateKey, offset);
  const { week } = getIsoWeekInfo(mondayKey);

  const saturdayKey = addDaysToDateKey(mondayKey, 5);
  const sundayKey = addDaysToDateKey(mondayKey, 6);
  const hasWeekendEvents =
    getEventsForDateKey(payload.events, saturdayKey).length > 0 ||
    getEventsForDateKey(payload.events, sundayKey).length > 0;

  const dayCount = hasWeekendEvents ? 7 : 5;
  const weekEndKey = addDaysToDateKey(mondayKey, dayCount - 1);
  const periodLabel = getPeriodLabelForRange(
    payload.periods,
    mondayKey,
    weekEndKey
  );

  const days = Array.from({ length: dayCount }, (_, idx) => {
    const dateKey = addDaysToDateKey(mondayKey, idx);
    return {
      idx,
      dateKey,
      fiName: getWeekdayFullName(idx),
      enName: getEnglishWeekdayFullName(idx),
      shortDate: formatFinnishShortDate(dateKey),
      isToday: dateKey === nowParts.dateKey,
      isPast: dateKey < nowParts.dateKey,
      isWeekend: idx >= 5,
      events: getEventsForDateKey(payload.events, dateKey),
    };
  });

  const rangeLabel = formatWeekRangeLabel(mondayKey, hasWeekendEvents);
  const gridStyle = { "--day-count": dayCount } as CSSProperties;
  const viewportStyle = { "--safe-border": `${safeBorderPx}px` } as CSSProperties;

  return (
    <main className={styles.viewport} style={viewportStyle}>
      <DisplayHeader
        title={<BilingualText fi={`Viikko ${week}`} en={`Week ${week}`} />}
        subtitle={rangeLabel}
        periodLabel={
          periodLabel ? (
            <BilingualText
              fi={periodLabel}
              en={formatPeriodLabelEn(periodLabel)}
            />
          ) : null
        }
        badgeText={formatOffsetBadge(offset)}
        nowParts={nowParts}
        usedFallbackCache={payload.usedFallbackCache}
      />

      <section
        className={styles.grid}
        style={gridStyle}
        aria-label={`Viikon ${week} tapahtumat / Week ${week} events`}
      >
        {days.map((day) => (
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
                <span className={styles.dayName}>
                  <BilingualText fi={day.fiName} en={day.enName} />
                </span>
                <span className={`${styles.dayDate} tabular-nums`}>
                  {day.shortDate}
                </span>
              </div>
              {day.isToday ? (
                <span className={styles.todayPill}>
                  <BilingualText fi="Tänään" en="Today" />
                </span>
              ) : null}
            </header>

            <AutoScrollList
              className={styles.eventsList}
              resetKey={`${day.dateKey}-${offset}`}
            >
              {day.events.length === 0 ? (
                <div className={styles.emptyDay}>
                  <BilingualText
                    fi="Ei merkittyjä tapahtumia"
                    en="No scheduled events"
                  />
                </div>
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
                    {ev.descriptionSnippet ? (
                      <p className={styles.eventDesc}>{ev.descriptionSnippet}</p>
                    ) : null}
                  </div>
                ))
              )}
            </AutoScrollList>
          </article>
        ))}
      </section>
    </main>
  );
}
