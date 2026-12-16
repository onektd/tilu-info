"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { CalendarEvent, CalendarPayload } from "@/lib/calendar-types";
import {
  formatFinnishFullDate,
  formatFinnishShortDate,
  getEventsForDateKey,
  getHelsinkiParts,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
  getWeekStartDateKey,
} from "@/lib/date-utils";
import { extractGoogleDriveFileId } from "@/lib/google-drive";
import {
  formatKansliaStatusSummary,
  getKansliaOpenStatus,
  isExamWeek,
} from "@/lib/kanslia-parser";
import type { KansliaPayload } from "@/lib/kanslia-types";
import {
  fetchWeeklyLunchMenuClient,
  getHelsinkiMondayKeyForOffset,
  readCachedWeeklyLunchMenu,
} from "@/lib/lunch-service";
import type {
  LunchDayMenu,
  LunchMealLine,
  WeeklyLunchMenuPayload,
} from "@/lib/lunch-types";
import {
  readRuokavuorotClientCache,
  writeRuokavuorotClientCache,
} from "@/lib/ruokavuorot-client-cache";
import {
  getLiveRuokavuoroStatus,
  getWeekdayKeyForDateKey,
  parseRuokavuorotPdfBuffer,
  type ParsedRuokavuorotTable,
} from "@/lib/ruokavuorot-parser";
import {
  detectAttachmentTypeHint,
  type RuokavuorotResolvedData,
} from "@/lib/ruokavuorot-service";
import {
  readCalendarClientCache,
  writeCalendarClientCache,
} from "@/lib/student-client-cache";
import {
  findNextSchoolDay,
  getUpcomingEventsAfterDate,
} from "@/lib/today-dashboard-utils";
import { Badge } from "@/components/Badge/Badge";
import { getEventStatuses } from "@/components/calendar-ui";
import { EventCard } from "@/components/EventCard/EventCard";
import { EventDetailModal } from "@/components/EventDetailModal/EventDetailModal";
import { LunchMealList } from "@/components/LunchMealList/LunchMealList";
import { MealDetailModal } from "@/components/MealDetailModal/MealDetailModal";
import { StudentShell } from "@/components/StudentShell/StudentShell";
import { StudentSkeleton } from "@/components/StudentSkeleton/StudentSkeleton";
import styles from "./TodayDashboardPage.module.css";

interface TodayDashboardPageProps {
  calendar: CalendarPayload;
  kanslia: KansliaPayload;
}

const CLIENT_FETCH_TIMEOUT_MS = 15_000;

export function TodayDashboardPage({
  calendar,
  kanslia,
}: TodayDashboardPageProps) {
  const [nowParts, setNowParts] = useState(() =>
    getHelsinkiParts(new Date(calendar.generatedAtIso))
  );
  const [cachedCalendar, setCachedCalendar] = useState<CalendarPayload | null>(
    null
  );
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CalendarEvent;
    dateKey: string;
    anchorEl: HTMLElement | null;
  } | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<{
    meal: LunchMealLine;
    day: LunchDayMenu;
  } | null>(null);
  const [menusByMonday, setMenusByMonday] = useState<
    Record<string, WeeklyLunchMenuPayload>
  >({});
  const [lunchLoading, setLunchLoading] = useState(true);

  const schedule = calendar.ruokavuorot ?? null;
  const isImageSchedule = Boolean(
    schedule && detectAttachmentTypeHint(schedule) === "image"
  );
  const needsPdfResolution = Boolean(schedule && !isImageSchedule);
  const scheduleKey = schedule ? `${schedule.url}::${schedule.filename}` : "";
  const [pdfResolution, setPdfResolution] = useState<{
    key: string;
    data: RuokavuorotResolvedData;
  } | null>(null);

  // Sync live Helsinki clock every 15s (and immediately after hydration)
  useEffect(() => {
    const sync = () => setNowParts(getHelsinkiParts(new Date()));
    const timeoutId = window.setTimeout(sync, 0);
    const intervalId = window.setInterval(sync, 15_000);
    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  // Calendar fallback cache
  useEffect(() => {
    if (!calendar.usedFallbackCache && calendar.events.length > 0) {
      writeCalendarClientCache(calendar);
      return;
    }
    const cached = readCalendarClientCache();
    if (cached) {
      const timer = window.setTimeout(() => {
        setCachedCalendar({ ...cached, usedFallbackCache: true });
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [calendar]);

  const effectiveCalendar =
    !calendar.usedFallbackCache && calendar.events.length > 0
      ? calendar
      : (cachedCalendar ?? calendar);

  const todayKey = nowParts.dateKey;
  const nowMinutes = nowParts.hour * 60 + nowParts.minute;
  const clockLabel = `${String(nowParts.hour).padStart(2, "0")}:${String(
    nowParts.minute
  ).padStart(2, "0")}`;

  const targetSchoolDay = useMemo(
    () => findNextSchoolDay(todayKey, effectiveCalendar.events),
    [todayKey, effectiveCalendar.events]
  );

  const displayDateKey = targetSchoolDay.dateKey;
  const isShowingToday = targetSchoolDay.isTodaySchoolDay;

  const currentMondayKey = getWeekStartDateKey(todayKey, 0);
  const targetMondayKey = getWeekStartDateKey(displayDateKey, 0);
  const lunchWeekOffset = targetMondayKey > currentMondayKey ? 1 : 0;

  // Fetch lunch menu for the target school day's week
  useEffect(() => {
    let cancelled = false;
    const mondayKey = getHelsinkiMondayKeyForOffset(lunchWeekOffset);
    const cached = readCachedWeeklyLunchMenu(mondayKey);
    if (cached) {
      const timer = window.setTimeout(() => {
        if (!cancelled) {
          setMenusByMonday((prev) =>
            prev[mondayKey] ? prev : { ...prev, [mondayKey]: cached }
          );
          setLunchLoading(false);
        }
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    (async () => {
      try {
        const data = await fetchWeeklyLunchMenuClient(lunchWeekOffset);
        if (!cancelled) {
          setMenusByMonday((prev) => ({ ...prev, [data.mondayKey]: data }));
        }
      } finally {
        if (!cancelled) {
          setLunchLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lunchWeekOffset]);

  // Resolve Ruokavuorot PDF table on the client
  useEffect(() => {
    if (!schedule || !needsPdfResolution) return;
    let cancelled = false;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      CLIENT_FETCH_TIMEOUT_MS
    );

    const driveId = extractGoogleDriveFileId(schedule.url);
    const cacheBuster = encodeURIComponent(driveId ?? schedule.url);

    (async () => {
      try {
        const cached = readRuokavuorotClientCache(schedule);
        if (cached?.kind === "pdf" && cached.parsedTable) {
          if (!cancelled) {
            setPdfResolution({ key: scheduleKey, data: cached });
          }
          return;
        }

        const res = await fetch(`/api/ruokavuorot-pdf?v=${cacheBuster}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const contentType = res.headers.get("content-type") ?? "";
        if (!contentType.includes("application/pdf")) return;

        const buffer = await res.arrayBuffer();
        const parsedTable = await parseRuokavuorotPdfBuffer(buffer);
        if (parsedTable && !cancelled) {
          const resolved: RuokavuorotResolvedData = {
            kind: "pdf",
            parsedTable,
            imageUrl: null,
          };
          writeRuokavuorotClientCache(schedule, resolved);
          setPdfResolution({ key: scheduleKey, data: resolved });
        }
      } catch {
        // Silent fallback: card still links to /ruokavuorot
      } finally {
        window.clearTimeout(timeoutId);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [schedule, needsPdfResolution, scheduleKey]);

  const periodLabel = getPeriodLabelForRange(
    effectiveCalendar.periods,
    todayKey,
    todayKey
  );

  const examWeek = isExamWeek(effectiveCalendar.events, currentMondayKey);
  const kansliaStatus = getKansliaOpenStatus(
    kanslia,
    nowParts,
    examWeek,
    effectiveCalendar.events
  );
  const kansliaSummary = formatKansliaStatusSummary(kansliaStatus);

  // Events for today (or next school day) + upcoming events
  const displayEvents = useMemo(
    () => getEventsForDateKey(effectiveCalendar.events, displayDateKey),
    [effectiveCalendar.events, displayDateKey]
  );
  const eventStatuses = useMemo(
    () => getEventStatuses(displayEvents, isShowingToday, nowParts),
    [displayEvents, isShowingToday, nowParts]
  );
  const upcomingEvents = useMemo(
    () => getUpcomingEventsAfterDate(effectiveCalendar.events, displayDateKey, 3),
    [effectiveCalendar.events, displayDateKey]
  );

  // Lunch menu for target school day
  const targetMenuPayload = menusByMonday[targetMondayKey] ?? null;
  const targetLunchDay = useMemo(
    () =>
      targetMenuPayload?.days.find((d) => d.dateKey === displayDateKey) ?? null,
    [targetMenuPayload, displayDateKey]
  );

  // Ruokavuorot live status
  const parsedTable: ParsedRuokavuorotTable | null =
    pdfResolution?.key === scheduleKey
      ? pdfResolution.data.parsedTable
      : null;
  const targetWeekdayKey = getWeekdayKeyForDateKey(displayDateKey);
  const liveRuokavuoro = useMemo(() => {
    if (!parsedTable || !targetWeekdayKey) return null;
    // On future preview days (weekends/holidays), evaluate at 0:00 so all shifts are listed cleanly
    const evalMinutes = isShowingToday ? nowMinutes : 0;
    return getLiveRuokavuoroStatus(parsedTable, targetWeekdayKey, evalMinutes);
  }, [parsedTable, targetWeekdayKey, isShowingToday, nowMinutes]);

  const { week: todayIsoWeek } = getIsoWeekInfo(todayKey);
  const targetWeekdayName = getWeekdayFullName(
    getWeekdayIndexMondayFirst(displayDateKey)
  );
  const targetShortDate = formatFinnishShortDate(displayDateKey);

  return (
    <StudentShell activeTab="today">
      <section className={styles.statusBar} aria-label="Päivän tilanne">
        <div className={styles.statusLeft}>
          <div className={styles.dateHeadingRow}>
            <h1 className={styles.dateTitle} lang="fi">
              {formatFinnishFullDate(todayKey)}
            </h1>
            <Badge variant="neutral" size="xs">
              Vko {todayIsoWeek}
            </Badge>
            {periodLabel ? (
              <Badge variant="brand" size="xs">
                {periodLabel}
              </Badge>
            ) : null}
          </div>
        </div>

        <div className={styles.statusRight}>
          <span
            className={`${styles.clockPill} tabular-nums`}
            aria-label={`Kellonaika ${clockLabel}`}
          >
            {clockLabel}
          </span>
          <Link
            href="/henkilokunta"
            className={`${styles.kansliaPill} ${
              kansliaStatus.isOpen
                ? styles.kansliaPillOpen
                : styles.kansliaPillClosed
            }`}
          >
            <span
              className={`${styles.kansliaDot} ${
                kansliaStatus.isOpen
                  ? styles.kansliaDotOpen
                  : styles.kansliaDotClosed
              }`}
              aria-hidden="true"
            />
            <span className={`${styles.kansliaText} tabular-nums`}>
              Kanslia: {kansliaSummary}
            </span>
          </Link>
        </div>
      </section>

      {!isShowingToday ? (
        <div className={styles.fallbackBanner} role="status">
          {targetSchoolDay.holidayTitle
            ? `Tänään on ${targetSchoolDay.holidayTitle}. `
            : "Tänään ei ole koulupäivä. "}
          Näytetään seuraavan koulupäivän ({targetWeekdayName.toLowerCase()}{" "}
          {targetShortDate}) tiedot.
        </div>
      ) : null}

      <div className={styles.dashboardGrid}>
        {/* 1. Events Card */}
        <section
          className={`${styles.panel} ${styles.eventsColumn}`}
          aria-labelledby="dashboard-events-title"
        >
          <header className={styles.panelHeader}>
            <div className={styles.panelTitleGroup}>
              <h2 id="dashboard-events-title" className={styles.panelTitle}>
                {isShowingToday
                  ? "Tänään & tulevat tapahtumat"
                  : `Tapahtumat · ${targetWeekdayName} ${targetShortDate}`}
              </h2>
            </div>
            <Link href="/kalenteri" className={styles.panelLink}>
              Kalenteri →
            </Link>
          </header>

          {displayEvents.length > 0 ? (
            <div className={styles.cardList}>
              {displayEvents.map((ev) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  dateKey={displayDateKey}
                  liveStatus={eventStatuses.get(ev.id) ?? null}
                  showChevron
                  onSelect={(event, dateKey, anchorEl) =>
                    setSelectedEvent({ event, dateKey, anchorEl })
                  }
                />
              ))}
            </div>
          ) : (
            <div className={styles.emptyCard}>
              {isShowingToday
                ? "Ei kalenteritapahtumia tänään."
                : "Ei kalenteritapahtumia seuraavana koulupäivänä."}
            </div>
          )}

          {upcomingEvents.length > 0 ? (
            <div className={styles.subSection}>
              <h3 className={styles.subHeading}>Tulossa seuraavaksi</h3>
              <div className={styles.cardList}>
                {upcomingEvents.map(({ dateKey, event }) => (
                  <button
                    key={`${dateKey}::${event.id}`}
                    type="button"
                    className={styles.upcomingItem}
                    onClick={(e) =>
                      setSelectedEvent({
                        event,
                        dateKey,
                        anchorEl: e.currentTarget,
                      })
                    }
                  >
                    <span className={`${styles.upcomingDate} tabular-nums`}>
                      {formatFinnishShortDate(dateKey)}
                    </span>
                    <span className={styles.upcomingTitle}>{event.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* 2. Lunch Menu Card */}
        <section
          className={styles.panel}
          aria-labelledby="dashboard-lunch-title"
        >
          <header className={styles.panelHeader}>
            <div className={styles.panelTitleGroup}>
              <h2 id="dashboard-lunch-title" className={styles.panelTitle}>
                {isShowingToday
                  ? "Päivän lounas"
                  : `Lounas · ${targetWeekdayName} ${targetShortDate}`}
              </h2>
            </div>
            <Link href="/ruokalistat" className={styles.panelLink}>
              Ruokalistat →
            </Link>
          </header>

          {lunchLoading ? (
            <StudentSkeleton variant="ruokavuorot" />
          ) : targetLunchDay && targetLunchDay.meals.length > 0 ? (
            <LunchMealList
              meals={targetLunchDay.meals}
              dietLegends={targetMenuPayload?.dietLegends}
              onSelectMeal={(meal) =>
                setSelectedMeal({ meal, day: targetLunchDay })
              }
            />
          ) : (
            <div className={styles.emptyCard}>
              Ruokalistaa ei löytynyt tälle päivälle.
            </div>
          )}
        </section>

        {/* 3. Live Ruokavuorot Card */}
        <section
          className={styles.panel}
          aria-labelledby="dashboard-shifts-title"
        >
          <header className={styles.panelHeader}>
            <div className={styles.panelTitleGroup}>
              <h2 id="dashboard-shifts-title" className={styles.panelTitle}>
                {isShowingToday
                  ? "Ruokailuvuorot"
                  : `Ruokavuorot · ${targetWeekdayName}`}
              </h2>
              {liveRuokavuoro?.palkki ? (
                <Badge variant="brand" size="xs">
                  {liveRuokavuoro.palkki}
                </Badge>
              ) : null}
            </div>
            <Link href="/ruokavuorot" className={styles.panelLink}>
              Ruokavuorot →
            </Link>
          </header>

          {!schedule ? (
            <div className={styles.emptyCard}>
              Ruokavuoroja ei ole vielä julkaistu.
            </div>
          ) : isImageSchedule ? (
            <div className={styles.emptyCard}>
              Ruokavuorotaulukko on kuvamuodossa — katso kaikki vuorot{" "}
              <Link href="/ruokavuorot">Ruokavuorot-sivulta</Link>.
            </div>
          ) : !liveRuokavuoro ? (
            <StudentSkeleton variant="ruokavuorot" />
          ) : (
            <>
              {isShowingToday && liveRuokavuoro.currentShift ? (
                <div
                  className={`${styles.shiftHighlight} ${styles.shiftHighlightActive}`}
                >
                  <div className={styles.shiftTopRow}>
                    <Badge variant="brandSolid" size="xs" pulseDot>
                      Käynnissä nyt
                    </Badge>
                    <span className={`${styles.shiftTime} tabular-nums`}>
                      {liveRuokavuoro.currentShift.row.ruokailuTime}
                    </span>
                  </div>
                  <div className={styles.shiftName}>
                    {liveRuokavuoro.currentShift.row.label}
                  </div>
                  {liveRuokavuoro.currentShift.courses.length > 0 ? (
                    <div className={styles.courseChips}>
                      {liveRuokavuoro.currentShift.courses.map((course) => (
                        <span
                          key={course}
                          className={`${styles.courseChip} tabular-nums`}
                        >
                          {course}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {isShowingToday && liveRuokavuoro.nextShift ? (
                <div className={styles.shiftHighlight}>
                  <div className={styles.shiftTopRow}>
                    <Badge variant="neutral" size="xs">
                      Seuraavaksi
                      {liveRuokavuoro.minutesUntilNext !== null
                        ? ` · ${liveRuokavuoro.minutesUntilNext} min`
                        : ""}
                    </Badge>
                    <span className={`${styles.shiftTime} tabular-nums`}>
                      {liveRuokavuoro.nextShift.row.ruokailuTime}
                    </span>
                  </div>
                  <div className={styles.shiftName}>
                    {liveRuokavuoro.nextShift.row.label}
                  </div>
                  {liveRuokavuoro.nextShift.courses.length > 0 ? (
                    <div className={styles.courseChips}>
                      {liveRuokavuoro.nextShift.courses.map((course) => (
                        <span
                          key={course}
                          className={`${styles.courseChip} tabular-nums`}
                        >
                          {course}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {isShowingToday && liveRuokavuoro.phase === "ended" ? (
                <div className={styles.emptyCard}>
                  Päivän ruokailuvuorot ovat päättyneet.
                </div>
              ) : null}

              <div className={styles.shiftList}>
                {liveRuokavuoro.shifts.map((shift) => {
                  const isCurrent =
                    isShowingToday &&
                    liveRuokavuoro.currentShift?.row.shiftNumber ===
                      shift.row.shiftNumber;
                  return (
                    <div
                      key={shift.row.shiftNumber}
                      className={`${styles.shiftRow} ${
                        isCurrent ? styles.shiftRowCurrent : ""
                      }`}
                    >
                      <span className={styles.shiftRowLabel}>
                        {shift.row.label}
                      </span>
                      <span
                        className={`${styles.shiftRowCourses} tabular-nums`}
                      >
                        {shift.courses.length > 0
                          ? shift.courses.join(", ")
                          : "—"}
                      </span>
                      {shift.row.ruokailuTime ? (
                        <span className={`${styles.shiftRowTime} tabular-nums`}>
                          {shift.row.ruokailuTime}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      </div>

      <EventDetailModal
        event={selectedEvent?.event ?? null}
        dateKey={selectedEvent?.dateKey ?? null}
        anchorEl={selectedEvent?.anchorEl ?? null}
        onClose={() => setSelectedEvent(null)}
      />

      <MealDetailModal
        meal={selectedMeal?.meal ?? null}
        day={selectedMeal?.day ?? null}
        restaurantId={targetMenuPayload?.restaurantId ?? ""}
        dinerGroup={targetMenuPayload?.dinerGroup ?? null}
        dietLegends={targetMenuPayload?.dietLegends ?? {}}
        onClose={() => setSelectedMeal(null)}
      />
    </StudentShell>
  );
}
