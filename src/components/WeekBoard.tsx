"use client";

import type { CSSProperties, ReactNode } from "react";
import type { CalendarPayload } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatDateRangeLabel,
  formatFinnishShortDate,
  formatPeriodLabelEn,
  formatWeekRangeLabel,
  getEnglishWeekdayFullName,
  getEventDayTimeInfo,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getWeekdayFullName,
  getWeekStartDateKey,
  hasWeekendEventsInWeek,
  partitionWeekEvents,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { AutoScrollList } from "./AutoScrollList";
import { BilingualText } from "./BilingualText";
import { KioskFrame } from "./KioskFrame";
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

export function WeekBoard({ payload }: WeekBoardProps) {
  const { offset, safeBorderPx, nowParts } = useKioskState(payload.generatedAtIso);

  const mondayKey = getWeekStartDateKey(nowParts.dateKey, offset);
  const { week } = getIsoWeekInfo(mondayKey);

  const hasWeekendEvents = hasWeekendEventsInWeek(payload.events, mondayKey);

  const dayCount = hasWeekendEvents ? 7 : 5;
  const weekEndKey = addDaysToDateKey(mondayKey, dayCount - 1);
  const periodLabel = getPeriodLabelForRange(
    payload.periods,
    mondayKey,
    weekEndKey
  );

  const { spanningEvents, getDayEvents } = partitionWeekEvents(
    payload.events,
    mondayKey,
    dayCount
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
      events: getDayEvents(dateKey),
    };
  });

  const rangeLabel = formatWeekRangeLabel(mondayKey, hasWeekendEvents);
  const gridStyle = { "--day-count": dayCount } as CSSProperties;

  return (
    <KioskFrame
      safeBorderPx={safeBorderPx}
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
      showHomeQr
    >
      <div className={styles.boardWrap}>
        {spanningEvents.length > 0 ? (
          <div
            className={styles.weekBanners}
            aria-label="Koko viikon tapahtumat / Week-spanning events"
          >
            {spanningEvents.map((ev) => {
              const coversFullWeek =
                ev.startDateKey <= mondayKey && ev.endDateKey >= weekEndKey;
              const dateRange = formatDateRangeLabel(ev.startDateKey, ev.endDateKey);
              return (
                <div
                  key={ev.id}
                  className={styles.weekBannerItem}
                  data-category={ev.category}
                >
                  <span className={`${styles.bannerDatePill} tabular-nums`}>
                    {coversFullWeek ? (
                      <>
                        <BilingualText fi="Koko viikko" en="All week" />
                        {" · "}
                        {dateRange}
                      </>
                    ) : (
                      dateRange
                    )}
                  </span>
                  <span className={styles.bannerTitle}>{ev.title}</span>
                  {ev.location ? (
                    <span className={styles.bannerLocation}>{ev.location}</span>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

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
                day.events.map((ev) => {
                  const timeInfo = getEventDayTimeInfo(ev, day.dateKey);
                  return (
                    <div
                      key={`${day.dateKey}-${ev.id}`}
                      className={styles.eventCard}
                      data-category={ev.category}
                    >
                      <div className={styles.eventTopRow}>
                        <span
                          className={`${styles.eventTime} ${
                            timeInfo.isAllDayForDay
                              ? styles.eventAllDay
                              : "tabular-nums"
                          }`}
                        >
                          {timeInfo.isAllDayForDay ? (
                            <BilingualText fi="Koko päivä" en="All day" />
                          ) : (
                            timeInfo.timeLabel
                          )}
                        </span>
                        {ev.location ? (
                          <span className={styles.eventLocation}>
                            {ev.location}
                          </span>
                        ) : null}
                      </div>
                      <div className={styles.eventTitle}>{ev.title}</div>
                      {ev.descriptionSnippet ? (
                        <p className={styles.eventDesc}>
                          {ev.descriptionSnippet}
                        </p>
                      ) : null}
                    </div>
                  );
                })
              )}
            </AutoScrollList>
          </article>
        ))}
      </section>
      </div>
    </KioskFrame>
  );
}
