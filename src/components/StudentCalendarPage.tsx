"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { CalendarEvent, CalendarPayload, EventCategory } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatDateRangeLabel,
  formatFinnishShortDate,
  formatWeekRangeLabel,
  getEventDayTimeInfo,
  getHelsinkiParts,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getWeekdayFullName,
  getWeekStartDateKey,
  hasWeekendEventsInWeek,
  partitionWeekEvents,
} from "@/lib/date-utils";
import { EventDetailModal } from "./EventDetailModal";
import { StudentShell } from "./StudentShell";
import { SubscribeModal } from "./SubscribeModal";
import styles from "./StudentCalendarPage.module.css";

interface StudentCalendarPageProps {
  payload: CalendarPayload;
  icsUrl: string;
}

const CATEGORY_LABELS: Record<EventCategory, string> = {
  exam: "Koe / Arviointi",
  abi: "Abi",
  holiday: "Loma",
  event: "Tapahtuma",
  general: "Yleinen",
};

function renderEventCard(
  event: CalendarEvent,
  dateKey: string,
  onSelect: (event: CalendarEvent, dateKey: string) => void
) {
  const uniqueKey = `${dateKey}::${event.id}`;
  const timeInfo = getEventDayTimeInfo(event, dateKey);

  return (
    <div
      key={uniqueKey}
      className={`${styles.eventCard} ${styles[`cat_${event.category}`]}`}
    >
      <button
        type="button"
        className={styles.eventButton}
        onClick={() => onSelect(event, dateKey)}
      >
        <div className={styles.eventTopRow}>
          <span className={styles.eventTime}>
            {timeInfo.isAllDayForDay || !timeInfo.timeLabel
              ? "Koko päivä"
              : timeInfo.timeLabel}
          </span>
          <span className={styles.eventChevron} aria-hidden="true">
            ›
          </span>
        </div>
        <div className={styles.eventTitle}>{event.title}</div>
        {event.location ? (
          <div className={styles.eventLocationPreview}>{event.location}</div>
        ) : null}
      </button>
    </div>
  );
}

const MIN_WEEK_OFFSET = -1;

export function StudentCalendarPage({ payload, icsUrl }: StudentCalendarPageProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CalendarEvent;
    dateKey: string;
  } | null>(null);
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false);
  const [todayKey, setTodayKey] = useState(
    () => getHelsinkiParts(new Date(payload.generatedAtIso)).dateKey
  );

  useEffect(() => {
    const sync = () => setTodayKey(getHelsinkiParts(new Date()).dateKey);
    const timeoutId = window.setTimeout(sync, 0);
    const intervalId = window.setInterval(sync, 60_000);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  const mondayKey = getWeekStartDateKey(todayKey, weekOffset);
  const { week } = getIsoWeekInfo(mondayKey);
  const hasWeekend = hasWeekendEventsInWeek(payload.events, mondayKey);
  const dayCount = hasWeekend ? 7 : 5;
  const weekEndKey = addDaysToDateKey(mondayKey, dayCount - 1);
  const rangeLabel = formatWeekRangeLabel(mondayKey, hasWeekend);
  const periodLabel = getPeriodLabelForRange(payload.periods, mondayKey, weekEndKey);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSubscribeOpen || selectedEvent) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.key === "ArrowLeft") {
        setWeekOffset((prev) => Math.max(MIN_WEEK_OFFSET, prev - 1));
      } else if (e.key === "ArrowRight") {
        setWeekOffset((prev) => prev + 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubscribeOpen, selectedEvent]);

  const { spanningEvents, getDayEvents } = partitionWeekEvents(
    payload.events,
    mondayKey,
    dayCount
  );

  const days = Array.from({ length: dayCount }, (_, idx) => {
    const dateKey = addDaysToDateKey(mondayKey, idx);
    return {
      dateKey,
      name: getWeekdayFullName(idx),
      shortDate: formatFinnishShortDate(dateKey),
      isToday: dateKey === todayKey,
      isPast: dateKey < todayKey,
      events: getDayEvents(dateKey),
    };
  });

  const gridStyle = { "--day-count": dayCount } as CSSProperties;

  return (
    <StudentShell>
      <section className={styles.toolbar} aria-label="Viikkonavigaatio">
        <div className={styles.weekMeta}>
          <div className={styles.weekHeadingRow}>
            <h2 className={styles.weekTitle}>Viikko {week}</h2>
            {periodLabel ? (
              <span className={styles.periodBadge}>{periodLabel}</span>
            ) : null}
          </div>
          <p className={styles.weekRange}>{rangeLabel}</p>
        </div>

        <div className={styles.controls}>
          <div className={styles.navButtons}>
            {weekOffset !== 0 ? (
              <button
                type="button"
                className={styles.todayBtn}
                onClick={() => setWeekOffset(0)}
              >
                Tänään
              </button>
            ) : null}
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => setWeekOffset((w) => Math.max(MIN_WEEK_OFFSET, w - 1))}
              disabled={weekOffset <= MIN_WEEK_OFFSET}
              aria-label="Edellinen viikko"
            >
              ← Edellinen
            </button>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => setWeekOffset((w) => w + 1)}
              aria-label="Seuraava viikko"
            >
              Seuraava →
            </button>
          </div>

          <button
            type="button"
            className={styles.subscribeBtn}
            onClick={() => setIsSubscribeOpen(true)}
          >
            + Tilaa kalenteri
          </button>
        </div>
      </section>

      {spanningEvents.length > 0 ? (
        <section
          key={`banners-${mondayKey}`}
          className={styles.weekBanners}
          aria-label="Koko viikon tapahtumat"
        >
          {spanningEvents.map((event) => {
            const coversFullWeek =
              event.startDateKey <= mondayKey && event.endDateKey >= weekEndKey;
            const dateRange = formatDateRangeLabel(
              event.startDateKey,
              event.endDateKey
            );
            return (
              <button
                key={event.id}
                type="button"
                className={`${styles.weekBannerBtn} ${styles[`cat_${event.category}`]}`}
                onClick={() =>
                  setSelectedEvent({ event, dateKey: event.startDateKey })
                }
              >
                <span className={`${styles.bannerDatePill} tabular-nums`}>
                  {coversFullWeek ? `Koko viikko · ${dateRange}` : dateRange}
                </span>
                <span className={styles.bannerTitle}>{event.title}</span>
                {event.location ? (
                  <span className={styles.bannerLocation}>{event.location}</span>
                ) : null}
                <span className={styles.eventChevron} aria-hidden="true">
                  ›
                </span>
              </button>
            );
          })}
        </section>
      ) : null}

      <section
        key={mondayKey}
        className={styles.grid}
        style={gridStyle}
        aria-label="Viikon tapahtumat"
      >
        {days.map((day) => (
          <article
            key={day.dateKey}
            className={`${styles.dayCard} ${day.isToday ? styles.dayToday : ""} ${
              day.isPast ? styles.dayPast : ""
            }`}
          >
            <header className={styles.dayHeader}>
              <div className={styles.dayNameRow}>
                <h3 className={styles.dayName}>{day.name}</h3>
                {day.isToday ? <span className={styles.todayBadge}>Tänään</span> : null}
              </div>
              <span className={styles.dayDate}>{day.shortDate}</span>
            </header>

            <div className={styles.eventsList}>
              {day.events.length === 0 ? (
                <p className={styles.emptyDay}>Ei merkittyjä tapahtumia</p>
              ) : (
                day.events.map((event) =>
                  renderEventCard(event, day.dateKey, (ev, dk) =>
                    setSelectedEvent({ event: ev, dateKey: dk })
                  )
                )
              )}
            </div>
          </article>
        ))}
      </section>

      <EventDetailModal
        event={selectedEvent?.event ?? null}
        dateKey={selectedEvent?.dateKey ?? null}
        categoryLabels={CATEGORY_LABELS}
        onClose={() => setSelectedEvent(null)}
      />

      <SubscribeModal
        icsUrl={icsUrl}
        isOpen={isSubscribeOpen}
        onClose={() => setIsSubscribeOpen(false)}
      />
    </StudentShell>
  );
}
