"use client";

import { useEffect, useState, type CSSProperties } from "react";
import type { CalendarEvent, CalendarPayload } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatFinnishShortDate,
  formatWeekRangeLabel,
  getHelsinkiParts,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getVisibleWeekDayIndices,
  getWeekdayFullName,
  getWeekStartDateKey,
  getWeekendDayFlags,
  partitionWeekEvents,
} from "@/lib/date-utils";
import {
  readCalendarClientCache,
  writeCalendarClientCache,
} from "@/lib/student-client-cache";
import { Badge } from "@/components/Badge/Badge";
import { CATEGORY_LABELS_FI } from "@/components/calendar-ui";
import { DayCard } from "@/components/DayCard/DayCard";
import { EventCard } from "@/components/EventCard/EventCard";
import { EventDetailModal } from "@/components/EventDetailModal/EventDetailModal";
import { StudentShell } from "@/components/StudentShell/StudentShell";
import { SubscribeModal } from "@/components/SubscribeModal/SubscribeModal";
import { WeekBannerStrip } from "@/components/WeekBannerStrip/WeekBannerStrip";
import styles from "./StudentCalendarPage.module.css";

interface StudentCalendarPageProps {
  payload: CalendarPayload;
  icsUrl: string;
}

const MIN_WEEK_OFFSET = -14;

export function StudentCalendarPage({ payload, icsUrl }: StudentCalendarPageProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CalendarEvent;
    dateKey: string;
    anchorEl: HTMLElement | null;
  } | null>(null);
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false);
  const [cachedFallback, setCachedFallback] = useState<CalendarPayload | null>(null);
  const [todayKey, setTodayKey] = useState(
    () => getHelsinkiParts(new Date(payload.generatedAtIso)).dateKey
  );

  useEffect(() => {
    if (!payload.usedFallbackCache && payload.events.length > 0) {
      writeCalendarClientCache(payload);
      return;
    }
    const cached = readCalendarClientCache();
    if (cached) {
      const cacheTimer = window.setTimeout(() => {
        setCachedFallback({ ...cached, usedFallbackCache: true });
      }, 0);
      return () => window.clearTimeout(cacheTimer);
    }
  }, [payload]);

  const effectivePayload =
    !payload.usedFallbackCache && payload.events.length > 0
      ? payload
      : (cachedFallback ?? payload);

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
  const { maxDayIndex } = getWeekendDayFlags(
    effectivePayload.events,
    mondayKey,
    todayKey
  );
  const visibleDayIndices = getVisibleWeekDayIndices(
    effectivePayload.events,
    mondayKey,
    todayKey
  );
  const partitionDayCount = maxDayIndex + 1;
  const weekEndKey = addDaysToDateKey(mondayKey, maxDayIndex);
  const rangeLabel = formatWeekRangeLabel(mondayKey, maxDayIndex);
  const periodLabel = getPeriodLabelForRange(effectivePayload.periods, mondayKey, weekEndKey);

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
    effectivePayload.events,
    mondayKey,
    partitionDayCount
  );

  const days = visibleDayIndices.map((idx) => {
    const dateKey = addDaysToDateKey(mondayKey, idx);
    return {
      dateKey,
      name: getWeekdayFullName(idx),
      shortDate: formatFinnishShortDate(dateKey),
      isToday: dateKey === todayKey,
      isPast: dateKey < todayKey,
      isWeekend: idx >= 5,
      events: getDayEvents(dateKey),
    };
  });

  const gridStyle = { "--day-count": days.length } as CSSProperties;

  return (
    <StudentShell activeTab="calendar">
      <section className={styles.toolbar} aria-label="Viikkonavigaatio">
        <div className={styles.weekMeta}>
          <div className={styles.weekHeadingRow}>
            <h1 className={`${styles.weekTitle} tabular-nums`}>Viikko {week}</h1>
            {periodLabel ? (
              <Badge variant="brand" size="xs" radiusLevel="pill">
                {periodLabel}
              </Badge>
            ) : null}
          </div>
          <p className={`${styles.weekRange} tabular-nums`}>{rangeLabel}</p>
        </div>

        <div className={styles.controls}>
          <div
            className={styles.navSplitGroup}
            role="group"
            aria-label="Viikkonavigaatio"
          >
            <button
              type="button"
              className={`${styles.navBtn} ${styles.navBtnPrev}`}
              onClick={() =>
                setWeekOffset((w) => Math.max(MIN_WEEK_OFFSET, w - 1))
              }
              disabled={weekOffset <= MIN_WEEK_OFFSET}
              aria-label="Edellinen viikko"
            >
              ← Edellinen
            </button>
            <button
              type="button"
              className={`${styles.navBtn} ${styles.todayBtn}`}
              onClick={() => setWeekOffset(0)}
              disabled={weekOffset === 0}
              aria-label="Nykyinen viikko"
            >
              Tänään
            </button>
            <button
              type="button"
              className={`${styles.navBtn} ${styles.navBtnNext}`}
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

      <WeekBannerStrip
        key={`banners-${mondayKey}`}
        spanningEvents={spanningEvents}
        mondayKey={mondayKey}
        weekEndKey={weekEndKey}
        animated
        onSelectEvent={(event, dateKey, anchorEl) =>
          setSelectedEvent({ event, dateKey, anchorEl })
        }
      />

      <section
        key={mondayKey}
        className={styles.grid}
        style={gridStyle}
        aria-label="Viikon tapahtumat"
      >
        {days.map((day) => (
          <DayCard
            key={day.dateKey}
            surface="student"
            dayName={day.name}
            shortDate={day.shortDate}
            isToday={day.isToday}
            isPast={day.isPast}
            isWeekend={day.isWeekend}
            isEmpty={day.events.length === 0}
          >
            {day.events.map((event) => (
              <EventCard
                key={`${day.dateKey}::${event.id}`}
                event={event}
                dateKey={day.dateKey}
                descriptionMode="none"
                showChevron
                onSelect={(ev, dk, anchorEl) =>
                  setSelectedEvent({ event: ev, dateKey: dk, anchorEl })
                }
              />
            ))}
          </DayCard>
        ))}
      </section>

      <EventDetailModal
        event={selectedEvent?.event ?? null}
        dateKey={selectedEvent?.dateKey ?? null}
        anchorEl={selectedEvent?.anchorEl ?? null}
        categoryLabels={CATEGORY_LABELS_FI}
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
