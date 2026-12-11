"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type {
  CalendarEvent,
  CalendarPayload,
  EventCategory,
} from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatDateRangeLabel,
  formatFinnishShortDate,
  formatPeriodLabelEn,
  formatWeekRangeLabel,
  getEnglishWeekdayFullName,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
  getWeekStartDateKey,
  hasWeekendEventsInWeek,
  partitionWeekEvents,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import { getEventStatuses } from "@/components/calendar-ui";
import { DayCard } from "@/components/DayCard/DayCard";
import { EventCard } from "@/components/EventCard/EventCard";
import { EventDetailModal } from "@/components/EventDetailModal/EventDetailModal";
import { KioskFrame } from "@/components/KioskFrame/KioskFrame";
import { WeekBannerStrip } from "@/components/WeekBannerStrip/WeekBannerStrip";
import styles from "./LiveWeekBoard.module.css";

interface LiveWeekBoardProps {
  payload: CalendarPayload;
}

const BASE_CYCLE_DURATION_MS = 30000;
const BASE_OVERVIEW_END_MS = 3500;
const BASE_OTHER_DAYS_END_MS = 22500;
const BASE_NEXT_WEEK_AT_MS = 23200;

interface DayViewModel {
  idx: number;
  dateKey: string;
  fiName: string;
  enName: string;
  shortDate: string;
  isToday: boolean;
  isPast: boolean;
  isWeekend: boolean;
  events: CalendarEvent[];
}

interface WeekViewModel {
  mondayKey: string;
  weekEndKey: string;
  week: number;
  isoYear: number;
  hasWeekendEvents: boolean;
  dayCount: number;
  rangeLabel: string;
  periodLabel: string | null;
  spanningEvents: CalendarEvent[];
  days: DayViewModel[];
}

interface TimelineState {
  isNextWeek: boolean;
  focusedOtherIdx: number | null;
}

function getTimelineState(
  elapsedMs: number,
  otherCount: number,
  cycleDurationMs: number
): TimelineState {
  const scale = cycleDurationMs / BASE_CYCLE_DURATION_MS;
  const overviewEndMs = BASE_OVERVIEW_END_MS * scale;
  const otherDaysEndMs = BASE_OTHER_DAYS_END_MS * scale;
  const nextWeekAtMs = BASE_NEXT_WEEK_AT_MS * scale;

  if (elapsedMs < overviewEndMs) {
    return { isNextWeek: false, focusedOtherIdx: null };
  }
  if (elapsedMs < otherDaysEndMs && otherCount > 0) {
    const windowMs = otherDaysEndMs - overviewEndMs;
    const progressInWindow = elapsedMs - overviewEndMs;
    const idx = Math.min(
      otherCount - 1,
      Math.floor((progressInWindow / windowMs) * otherCount)
    );
    return { isNextWeek: false, focusedOtherIdx: idx };
  }
  if (elapsedMs < nextWeekAtMs) {
    return { isNextWeek: false, focusedOtherIdx: null };
  }
  return { isNextWeek: true, focusedOtherIdx: null };
}

function buildWeekViewModel(
  payload: CalendarPayload,
  nowDateKey: string,
  offset: number
): WeekViewModel {
  const mondayKey = getWeekStartDateKey(nowDateKey, offset);
  const { week, isoYear } = getIsoWeekInfo(mondayKey);

  const hasWeekendEvents = hasWeekendEventsInWeek(payload.events, mondayKey);
  const isCurrentWeekend =
    offset === 0 && getWeekdayIndexMondayFirst(nowDateKey) >= 5;
  const includeWeekend = hasWeekendEvents || isCurrentWeekend;

  const dayCount = includeWeekend ? 7 : 5;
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

  const allDays: DayViewModel[] = Array.from({ length: dayCount }, (_, idx) => {
    const dateKey = addDaysToDateKey(mondayKey, idx);
    return {
      idx,
      dateKey,
      fiName: getWeekdayFullName(idx),
      enName: getEnglishWeekdayFullName(idx),
      shortDate: formatFinnishShortDate(dateKey),
      isToday: dateKey === nowDateKey,
      isPast: dateKey < nowDateKey,
      isWeekend: idx >= 5,
      events: getDayEvents(dateKey),
    };
  });

  const filteredDays = allDays.filter((day) => !day.isPast);
  const days = filteredDays.length > 0 ? filteredDays : allDays;
  const rangeLabel =
    days.length > 0
      ? formatDateRangeLabel(days[0].dateKey, days[days.length - 1].dateKey)
      : formatWeekRangeLabel(mondayKey, includeWeekend);

  return {
    mondayKey,
    weekEndKey,
    week,
    isoYear,
    hasWeekendEvents,
    dayCount,
    rangeLabel,
    periodLabel,
    spanningEvents,
    days,
  };
}

function subscribeDemoHash(callback: () => void): () => void {
  window.addEventListener("hashchange", callback);
  return () => window.removeEventListener("hashchange", callback);
}

function getDemoHashSnapshot(): boolean {
  return window.location.hash.toLowerCase() === "#demo";
}

function getDemoHashServerSnapshot(): boolean {
  return false;
}

function buildDemoPayload(
  basePayload: CalendarPayload,
  nowDateKey: string
): CalendarPayload {
  const currentMonday = getWeekStartDateKey(nowDateKey, 0);
  const nextMonday = getWeekStartDateKey(nowDateKey, 1);

  const makeEvent = (
    dateKey: string,
    idSuffix: string,
    title: string,
    category: EventCategory,
    startTimeLabel: string | null,
    endTimeLabel: string | null,
    location: string | null,
    descriptionFull: string
  ): CalendarEvent => ({
    id: `demo-${dateKey}-${idSuffix}`,
    title,
    startDateKey: dateKey,
    endDateKey: dateKey,
    startIso: `${dateKey}T08:00:00.000Z`,
    endIso: `${dateKey}T09:00:00.000Z`,
    startTimeLabel,
    endTimeLabel,
    allDay: startTimeLabel === null,
    location,
    descriptionSnippet:
      descriptionFull.length > 100
        ? `${descriptionFull.slice(0, 97)}…`
        : descriptionFull,
    descriptionFull,
    category,
  });

  const demoTemplates: Array<
    Array<{
      title: string;
      category: EventCategory;
      start: string | null;
      end: string | null;
      loc: string | null;
      desc: string;
    }>
  > = [
    // Monday
    [
      {
        title: "Aamunavaus ja viikkoinfo",
        category: "general",
        start: "08:15",
        end: "08:45",
        loc: "Auditorio",
        desc: "Rehtorin ajankohtaiskatsaus jakson aikatauluihin, kokeisiin ja tuleviin teemapäiviin.",
      },
      {
        title: "Koeviikon ilmoittautuminen päättyy",
        category: "exam",
        start: "12:00",
        end: "13:00",
        loc: "Wilma",
        desc: "Muista tarkistaa omat koeilmoittautumiset Wilmasta ennen klo 13 määräaikaa.",
      },
      {
        title: "Abien yhteishakutunti",
        category: "abi",
        start: "14:15",
        end: "15:30",
        loc: "Kaarna-sali",
        desc: "Korkeakoulujen kevään yhteishaun ohjeistus, valintakokeet ja todistusvalinta.",
      },
    ],
    // Tuesday
    [
      {
        title: "Hyvinvointipäivä",
        category: "event",
        start: null,
        end: null,
        loc: "Koko koulu",
        desc: "Päivän aikana työpajoja, liikuntaa sekä rentoutumispisteitä aulassa ja liikuntasalissa.",
      },
      {
        title: "Opopäivystys kirjaston edessä",
        category: "general",
        start: "11:00",
        end: "12:30",
        loc: "Kirjasto",
        desc: "Pikakysymyksiä opintosuunnitelmasta, kurssivalinnoista ja ylioppilaskirjoituksista.",
      },
      {
        title: "Uusinta 1: Matematiikka & Kielet",
        category: "exam",
        start: "14:30",
        end: "17:30",
        loc: "Ruokala",
        desc: "Ota mukaan henkilöllisyystodistus, laskin ja omat eväät. Ovet avataan klo 14.15.",
      },
    ],
    // Wednesday
    [
      {
        title: "Ylioppilaskirjoitusten info abiturienteille",
        category: "abi",
        start: "09:45",
        end: "10:45",
        loc: "Auditorio",
        desc: "Abitti-järjestelmän testaus, koepäivien saapumisajat ja sallitut apuvälineet.",
      },
      {
        title: "Korkeakoulumessut",
        category: "event",
        start: "12:15",
        end: "14:30",
        loc: "Aula & Liikuntasali",
        desc: "Yliopistojen ja ammattikorkeakoulujen esittelypisteet toisen ja kolmannen vuoden opiskelijoille.",
      },
      {
        title: "Bändikerhon avoimet harjoitukset",
        category: "event",
        start: "15:00",
        end: "16:30",
        loc: "Musiikkiluokka",
        desc: "Tervetuloa kuuntelemaan tai kokeilemaan soittoa rennolla meiningillä!",
      },
    ],
    // Thursday
    [
      {
        title: "Palkki 3 & 4 arviointikeskustelut",
        category: "exam",
        start: "08:30",
        end: "11:30",
        loc: "Luokat 201–215",
        desc: "Jakson kurssipalautteet ja arvioinnit opettajien kanssa sovitun aikataulun mukaisesti.",
      },
      {
        title: "Opiskelijakunnan hallituksen kokous",
        category: "general",
        start: "13:15",
        end: "14:15",
        loc: "OPKH-tila",
        desc: "Käsitellään talvitapahtuman budjetti, kahvion vuorot ja opiskelijoiden aloitteet.",
      },
      {
        title: "Wanhojen tanssien harjoitus",
        category: "abi",
        start: "15:00",
        end: "16:45",
        loc: "Liikuntasali",
        desc: "Parit ja ryhmät paikalle liikuntavarusteissa viimeistään klo 14.55.",
      },
    ],
    // Friday
    [
      {
        title: "Futsal-turnaus",
        category: "event",
        start: "09:00",
        end: "13:00",
        loc: "Urheilutalo",
        desc: "Luokkien välinen turnaus. Kannustusjoukot tervetulleita katsomoon koko päivän ajan!",
      },
      {
        title: "Periodin päätös & vapaapäivän ennakko",
        category: "holiday",
        start: "13:15",
        end: "14:00",
        loc: "Kotiluokat",
        desc: "Jakson päättäminen ryhmänohjaajan kanssa ja seuraavan periodin lukujärjestyksen tarkistus.",
      },
      {
        title: "Perjantaikahvila aulassa",
        category: "general",
        start: "14:00",
        end: "15:15",
        loc: "Pääaula",
        desc: "Tuoretta pullaa, kahvia ja teetä opiskelijakunnan järjestämänä.",
      },
    ],
  ];

  const events: CalendarEvent[] = [];
  for (const monday of [currentMonday, nextMonday]) {
    for (let dayIdx = 0; dayIdx < 5; dayIdx++) {
      const dateKey = addDaysToDateKey(monday, dayIdx);
      const list = demoTemplates[dayIdx];
      list.forEach((item, idx) => {
        events.push(
          makeEvent(
            dateKey,
            `${idx}`,
            item.title,
            item.category,
            item.start,
            item.end,
            item.loc,
            item.desc
          )
        );
      });
    }
  }

  return {
    ...basePayload,
    calendarName: "Tilu Demo-kalenteri",
    events,
    usedFallbackCache: false,
  };
}

export function LiveWeekBoard({ payload }: LiveWeekBoardProps) {
  const { safeBorderPx, cycleSeconds, nowParts } = useKioskState(
    payload.generatedAtIso
  );
  const cycleDurationMs = cycleSeconds * 1000;
  const isDemo = useSyncExternalStore(
    subscribeDemoHash,
    getDemoHashSnapshot,
    getDemoHashServerSnapshot
  );
  const effectivePayload = useMemo(
    () => (isDemo ? buildDemoPayload(payload, nowParts.dateKey) : payload),
    [isDemo, payload, nowParts.dateKey]
  );
  const progressRef = useRef<HTMLDivElement | null>(null);
  const elapsedRef = useRef(0);
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CalendarEvent;
    dateKey: string;
    anchorEl: HTMLElement | null;
  } | null>(null);
  const isPaused = selectedEvent !== null;

  const currentWeek = useMemo(
    () => buildWeekViewModel(effectivePayload, nowParts.dateKey, 0),
    [effectivePayload, nowParts.dateKey]
  );

  const nextWeek = useMemo(
    () => buildWeekViewModel(effectivePayload, nowParts.dateKey, 1),
    [effectivePayload, nowParts.dateKey]
  );

  // Other days to gradually expand (prefer upcoming/non-past days with events, else all non-today days)
  const otherDaysToExpand = useMemo(() => {
    const nonToday = currentWeek.days.filter((d) => !d.isToday);
    const upcomingWithEvents = nonToday.filter(
      (d) => !d.isPast && d.events.length > 0
    );
    if (upcomingWithEvents.length > 0) return upcomingWithEvents;
    const anyWithEvents = nonToday.filter((d) => d.events.length > 0);
    return anyWithEvents.length > 0 ? anyWithEvents : nonToday;
  }, [currentWeek.days]);

  const [timeline, setTimeline] = useState<TimelineState>({
    isNextWeek: false,
    focusedOtherIdx: null,
  });

  useEffect(() => {
    if (isPaused) return;

    let rafId = 0;
    let lastNow = performance.now();
    const otherCount = otherDaysToExpand.length;

    const tick = (now: number) => {
      const delta = Math.max(0, now - lastNow);
      lastNow = now;
      elapsedRef.current = (elapsedRef.current + delta) % cycleDurationMs;
      const elapsed = elapsedRef.current;

      const nextState = getTimelineState(elapsed, otherCount, cycleDurationMs);

      setTimeline((prev) =>
        prev.isNextWeek === nextState.isNextWeek &&
        prev.focusedOtherIdx === nextState.focusedOtherIdx
          ? prev
          : nextState
      );

      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${
          elapsed / cycleDurationMs
        })`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [otherDaysToExpand.length, cycleDurationMs, isPaused]);

  const focusedOtherDay =
    !timeline.isNextWeek && timeline.focusedOtherIdx !== null
      ? otherDaysToExpand[timeline.focusedOtherIdx] ?? null
      : null;

  const activeWeek = timeline.isNextWeek ? nextWeek : currentWeek;
  const headerBadge: ReactNode = timeline.isNextWeek ? (
    isDemo ? (
      <BilingualText fi="Demo · Seuraava viikko" en="Demo · Next week" />
    ) : (
      <BilingualText fi="Seuraava viikko" en="Next week" />
    )
  ) : focusedOtherDay ? (
    <BilingualText
      fi={`${focusedOtherDay.fiName} tarkemmin`}
      en={`${focusedOtherDay.enName} in detail`}
    />
  ) : isDemo ? (
    <BilingualText fi="Demo-tila" en="Demo mode" />
  ) : null;

  const renderWeekLayer = (weekModel: WeekViewModel, isActiveLayer: boolean) => {
    const hasFocusedOther = isActiveLayer && focusedOtherDay !== null;

    return (
      <section
        className={[
          styles.weekLayer,
          isActiveLayer ? styles.weekLayerActive : styles.weekLayerInactive,
        ].join(" ")}
        aria-hidden={!isActiveLayer}
        inert={isActiveLayer ? undefined : true}
        aria-label={`Viikon ${weekModel.week} tapahtumat / Week ${weekModel.week} events`}
      >
        <WeekBannerStrip
          spanningEvents={weekModel.spanningEvents}
          mondayKey={weekModel.mondayKey}
          weekEndKey={weekModel.weekEndKey}
          bilingual
          onSelectEvent={(event, dateKey, anchorEl) =>
            setSelectedEvent({ event, dateKey, anchorEl })
          }
        />

        <div className={styles.daysRow}>
          {weekModel.days.map((day) => {
            const isFocusedOther =
              isActiveLayer &&
              focusedOtherDay !== null &&
              day.dateKey === focusedOtherDay.dateKey;
            const isCompressed =
              hasFocusedOther && !day.isToday && !isFocusedOther;
            const showDetails = day.isToday || isFocusedOther;

            const statusMap = getEventStatuses(
              day.events,
              day.isToday,
              nowParts
            );

            return (
              <DayCard
                key={day.dateKey}
                surface="kiosk"
                dayName={day.fiName}
                dayNameEn={day.enName}
                shortDate={day.shortDate}
                isToday={day.isToday}
                isPast={day.isPast}
                isWeekend={day.isWeekend}
                focusState={
                  isFocusedOther
                    ? "focused"
                    : isCompressed
                    ? "compressed"
                    : "default"
                }
                bilingual
                autoScroll={{
                  resetKey: day.dateKey,
                  topHoldMs: 700,
                  scrollDurationMs: 2600,
                  bottomHoldMs: 1200,
                }}
                isEmpty={day.events.length === 0}
                emptyText={
                  day.isToday ? (
                    <BilingualText
                      fi="Ei merkittyjä tapahtumia tänään"
                      en="No scheduled events today"
                    />
                  ) : undefined
                }
              >
                {day.events.map((ev) => (
                  <EventCard
                    key={`${day.dateKey}-${ev.id}`}
                    event={ev}
                    dateKey={day.dateKey}
                    bilingual
                    descriptionMode="expandable"
                    expanded={showDetails}
                    liveStatus={statusMap.get(ev.id) ?? null}
                    onSelect={(event, dateKey, anchorEl) =>
                      setSelectedEvent({ event, dateKey, anchorEl })
                    }
                  />
                ))}
              </DayCard>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <KioskFrame
      safeBorderPx={safeBorderPx}
      title={
        <BilingualText
          fi={`Viikko ${activeWeek.week}`}
          en={`Week ${activeWeek.week}`}
        />
      }
      subtitle={activeWeek.rangeLabel}
      periodLabel={
        activeWeek.periodLabel ? (
          <BilingualText
            fi={activeWeek.periodLabel}
            en={formatPeriodLabelEn(activeWeek.periodLabel)}
          />
        ) : null
      }
      badgeText={headerBadge}
      nowParts={nowParts}
      usedFallbackCache={effectivePayload.usedFallbackCache}
      showHomeQr
      overlay={
        <div className={styles.progressTrack} aria-hidden="true">
          <div ref={progressRef} className={styles.progressFill} />
        </div>
      }
    >
      <div className={styles.stage}>
        {renderWeekLayer(currentWeek, !timeline.isNextWeek)}
        {renderWeekLayer(nextWeek, timeline.isNextWeek)}
      </div>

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
