"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { CalendarEvent, CalendarPayload } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatDateKey,
  formatFinnishShortDate,
  formatWeekRangeLabel,
  getHelsinkiParts,
  getIsoWeekInfo,
  getMonthNameNominative,
  getMonthOffsetForDateKey,
  getPeriodLabelForRange,
  getTargetYearMonth,
  getVisibleWeekDayIndices,
  getWeekdayFullName,
  getWeekOffsetForDateKey,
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
import { StudentMonthGrid } from "@/components/StudentMonthGrid/StudentMonthGrid";
import { StudentShell } from "@/components/StudentShell/StudentShell";
import { SubscribeModal } from "@/components/SubscribeModal/SubscribeModal";
import { WeekBannerStrip } from "@/components/WeekBannerStrip/WeekBannerStrip";
import styles from "./StudentCalendarPage.module.css";

type CalendarViewMode = "week" | "month";

interface StudentCalendarPageProps {
  payload: CalendarPayload;
  icsUrl: string;
}

const MIN_WEEK_OFFSET = -14;
const MIN_MONTH_OFFSET = -4;

function capitalizeFirst(value: string): string {
  return value.length > 0 ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

function ChevronIcon({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "prev" ? (
        <path d="M9.75 3.75L5.5 8l4.25 4.25" />
      ) : (
        <path d="M6.25 3.75L10.5 8l-4.25 4.25" />
      )}
    </svg>
  );
}

function CalendarPlusIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="12" height="11" rx="2" />
      <path d="M5.5 1.5v3M10.5 1.5v3M2 6.5h12" />
    </svg>
  );
}

export function StudentCalendarPage({ payload, icsUrl }: StudentCalendarPageProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>("week");
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CalendarEvent;
    dateKey: string;
    anchorEl: HTMLElement | null;
  } | null>(null);
  const [isSubscribeOpen, setIsSubscribeOpen] = useState(false);
  const [subscribeAnchorEl, setSubscribeAnchorEl] = useState<HTMLElement | null>(null);
  const [cachedFallback, setCachedFallback] = useState<CalendarPayload | null>(null);
  const [todayKey, setTodayKey] = useState(
    () => getHelsinkiParts(new Date(payload.generatedAtIso)).dateKey
  );
  const viewSwitchRef = useRef<HTMLDivElement | null>(null);
  const viewIndicatorRef = useRef<HTMLSpanElement | null>(null);
  const prevViewModeRef = useRef<CalendarViewMode>(viewMode);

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

  const targetMonth = getTargetYearMonth(todayKey, monthOffset);
  const monthFirstKey = formatDateKey(targetMonth.year, targetMonth.month, 1);
  const daysInTargetMonth = new Date(
    Date.UTC(targetMonth.year, targetMonth.month, 0)
  ).getUTCDate();
  const monthLastKey = formatDateKey(
    targetMonth.year,
    targetMonth.month,
    daysInTargetMonth
  );
  const monthTitle = `${capitalizeFirst(getMonthNameNominative(targetMonth.month))} ${targetMonth.year}`;

  const periodLabel =
    viewMode === "week"
      ? getPeriodLabelForRange(effectivePayload.periods, mondayKey, weekEndKey)
      : getPeriodLabelForRange(
          effectivePayload.periods,
          monthFirstKey,
          monthLastKey
        );

  const switchViewMode = (nextMode: CalendarViewMode) => {
    if (nextMode === viewMode) return;
    if (nextMode === "month") {
      const nextMonth =
        weekOffset === 0 ? 0 : getMonthOffsetForDateKey(todayKey, mondayKey);
      setMonthOffset(Math.max(MIN_MONTH_OFFSET, nextMonth));
    } else {
      const nextWeek =
        monthOffset === 0 ? 0 : getWeekOffsetForDateKey(todayKey, monthFirstKey);
      setWeekOffset(Math.max(MIN_WEEK_OFFSET, nextWeek));
    }
    setViewMode(nextMode);
  };

  useLayoutEffect(() => {
    const switchEl = viewSwitchRef.current;
    const indicatorEl = viewIndicatorRef.current;
    if (!switchEl || !indicatorEl) return;

    const updateIndicator = (animate: boolean) => {
      const activeEl = switchEl.querySelector<HTMLElement>(
        '[aria-selected="true"]'
      );
      if (!activeEl) return;
      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (!animate || prefersReducedMotion) {
        indicatorEl.style.transition = "none";
      }
      indicatorEl.style.transform = `translate3d(${activeEl.offsetLeft}px, 0, 0)`;
      indicatorEl.style.width = `${activeEl.offsetWidth}px`;
      switchEl.dataset.indicatorReady = "true";
      if (!animate || prefersReducedMotion) {
        void indicatorEl.offsetWidth;
        indicatorEl.style.transition = "";
      }
    };

    const didChangeMode = prevViewModeRef.current !== viewMode;
    prevViewModeRef.current = viewMode;
    updateIndicator(didChangeMode);

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => updateIndicator(false));
    observer.observe(switchEl);
    return () => observer.disconnect();
  }, [viewMode]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isSubscribeOpen || selectedEvent) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.key === "ArrowLeft") {
        if (viewMode === "week") {
          setWeekOffset((prev) => Math.max(MIN_WEEK_OFFSET, prev - 1));
        } else {
          setMonthOffset((prev) => Math.max(MIN_MONTH_OFFSET, prev - 1));
        }
      } else if (e.key === "ArrowRight") {
        if (viewMode === "week") {
          setWeekOffset((prev) => prev + 1);
        } else {
          setMonthOffset((prev) => prev + 1);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubscribeOpen, selectedEvent, viewMode]);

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
  const isAtPrevLimit =
    viewMode === "week"
      ? weekOffset <= MIN_WEEK_OFFSET
      : monthOffset <= MIN_MONTH_OFFSET;
  const isAtToday = viewMode === "week" ? weekOffset === 0 : monthOffset === 0;

  return (
    <StudentShell activeTab="calendar">
      <section
        className={styles.toolbar}
        aria-label={viewMode === "week" ? "Viikkonavigaatio" : "Kuukausinavigaatio"}
      >
        <div className={styles.weekMeta}>
          <div className={styles.weekHeadingRow}>
            <h1 className={`${styles.weekTitle} tabular-nums`}>
              {viewMode === "week" ? `Viikko ${week}` : monthTitle}
            </h1>
            {periodLabel ? (
              <Badge variant="neutral" size="xs" radiusLevel="xs">
                {periodLabel}
              </Badge>
            ) : null}
          </div>
          {viewMode === "week" ? (
            <p className={`${styles.weekRange} tabular-nums`}>{rangeLabel}</p>
          ) : null}
        </div>

        <div className={styles.controls}>
          <div
            ref={viewSwitchRef}
            className={styles.viewSwitch}
            role="tablist"
            aria-label="Kalenterinäkymä"
          >
            <span
              ref={viewIndicatorRef}
              className={styles.viewIndicator}
              aria-hidden="true"
            />
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "week"}
              className={`${styles.viewTab} ${
                viewMode === "week" ? styles.viewTabActive : ""
              }`}
              onClick={() => switchViewMode("week")}
            >
              Viikko
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "month"}
              className={`${styles.viewTab} ${
                viewMode === "month" ? styles.viewTabActive : ""
              }`}
              onClick={() => switchViewMode("month")}
            >
              Kuukausi
            </button>
          </div>

          <div
            className={styles.navSplitGroup}
            role="group"
            aria-label={
              viewMode === "week" ? "Viikkonavigaatio" : "Kuukausinavigaatio"
            }
          >
            <button
              type="button"
              className={`${styles.navBtn} ${styles.navBtnPrev}`}
              onClick={() => {
                if (viewMode === "week") {
                  setWeekOffset((w) => Math.max(MIN_WEEK_OFFSET, w - 1));
                } else {
                  setMonthOffset((m) => Math.max(MIN_MONTH_OFFSET, m - 1));
                }
              }}
              disabled={isAtPrevLimit}
              aria-label={
                viewMode === "week" ? "Edellinen viikko" : "Edellinen kuukausi"
              }
            >
              <ChevronIcon direction="prev" />
            </button>
            <button
              type="button"
              className={`${styles.navBtn} ${styles.todayBtn}`}
              onClick={() => {
                setWeekOffset(0);
                setMonthOffset(0);
              }}
              disabled={isAtToday}
              aria-label={
                viewMode === "week" ? "Nykyinen viikko" : "Nykyinen kuukausi"
              }
            >
              Tänään
            </button>
            <button
              type="button"
              className={`${styles.navBtn} ${styles.navBtnNext}`}
              onClick={() => {
                if (viewMode === "week") {
                  setWeekOffset((w) => w + 1);
                } else {
                  setMonthOffset((m) => m + 1);
                }
              }}
              aria-label={
                viewMode === "week" ? "Seuraava viikko" : "Seuraava kuukausi"
              }
            >
              <ChevronIcon direction="next" />
            </button>
          </div>

          <button
            type="button"
            className={styles.subscribeBtn}
            data-subscribe-popover-trigger="true"
            aria-expanded={isSubscribeOpen}
            onClick={(e) => {
              setSelectedEvent(null);
              setSubscribeAnchorEl(e.currentTarget);
              setIsSubscribeOpen((prev) => !prev);
            }}
          >
            <CalendarPlusIcon />
            <span>Tilaa kalenteri</span>
          </button>
        </div>
      </section>

      <div className={styles.calendarSheet}>
        <div key={viewMode} className={styles.viewFade}>
          {viewMode === "week" ? (
            <>
              <WeekBannerStrip
                spanningEvents={spanningEvents}
                mondayKey={mondayKey}
                weekEndKey={weekEndKey}
                surface="student"
                onSelectEvent={(event, dateKey, anchorEl) => {
                  setIsSubscribeOpen(false);
                  setSelectedEvent({ event, dateKey, anchorEl });
                }}
              />

              <section
                className={styles.grid}
                style={gridStyle}
                aria-label="Viikon tapahtumat"
              >
                {days.map((day) => (
                  <DayCard
                    key={day.dateKey}
                    surface="student"
                    variant="column"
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
                        onSelect={(ev, dk, anchorEl) => {
                          setIsSubscribeOpen(false);
                          setSelectedEvent({ event: ev, dateKey: dk, anchorEl });
                        }}
                      />
                    ))}
                  </DayCard>
                ))}
              </section>
            </>
          ) : (
            <StudentMonthGrid
              year={targetMonth.year}
              month={targetMonth.month}
              events={effectivePayload.events}
              todayKey={todayKey}
              onSelectEvent={(ev, dk, anchorEl) => {
                setIsSubscribeOpen(false);
                setSelectedEvent({ event: ev, dateKey: dk, anchorEl });
              }}
              onSelectWeek={(dateKey) => {
                setWeekOffset(
                  Math.max(
                    MIN_WEEK_OFFSET,
                    getWeekOffsetForDateKey(todayKey, dateKey)
                  )
                );
                setViewMode("week");
              }}
            />
          )}
        </div>
      </div>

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
        anchorEl={subscribeAnchorEl}
        onClose={() => setIsSubscribeOpen(false)}
      />
    </StudentShell>
  );
}
