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
  getEventDayTimeInfo,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
  getWeekStartDateKey,
  hasWeekendEventsInWeek,
  partitionWeekEvents,
  type HelsinkiParts,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { AutoScrollList } from "./AutoScrollList";
import { BilingualText } from "./BilingualText";
import { KioskFrame } from "./KioskFrame";
import styles from "./LiveWeekBoard.module.css";

interface LiveWeekBoardProps {
  payload: CalendarPayload;
}

const BASE_CYCLE_DURATION_MS = 30000;
const BASE_OVERVIEW_END_MS = 3500;
const BASE_OTHER_DAYS_END_MS = 22500;
const BASE_NEXT_WEEK_AT_MS = 23200;

const CATEGORY_LABELS: Record<EventCategory, { fi: string; en: string }> = {
  exam: { fi: "Koe / Arviointi", en: "Exam" },
  abi: { fi: "Abit", en: "Seniors" },
  holiday: { fi: "Loma / Vapaa", en: "Holiday" },
  event: { fi: "Tapahtuma", en: "Event" },
  general: { fi: "Yleinen", en: "General" },
};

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

function parseMinutes(hhmm: string | null): number | null {
  if (!hhmm) return null;
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

type EventLiveStatus = "ongoing" | "upcoming" | "ended" | null;

function getEventStatuses(
  events: CalendarEvent[],
  isToday: boolean,
  nowParts: HelsinkiParts
): Map<string, EventLiveStatus> {
  const result = new Map<string, EventLiveStatus>();
  if (!isToday) return result;

  const todayKey = nowParts.dateKey;
  const nowMinutes = nowParts.hour * 60 + nowParts.minute;
  let foundNextUpcoming = false;

  for (const ev of events) {
    if (ev.allDay) {
      result.set(ev.id, null);
      continue;
    }

    const startMin =
      ev.startDateKey < todayKey ? 0 : parseMinutes(ev.startTimeLabel);
    const rawEndMin =
      ev.endDateKey > todayKey ? 24 * 60 : parseMinutes(ev.endTimeLabel);
    const endMin =
      rawEndMin ?? (startMin !== null ? Math.min(24 * 60, startMin + 60) : null);

    if (startMin === null) {
      result.set(ev.id, null);
      continue;
    }

    if (endMin !== null && nowMinutes >= startMin && nowMinutes < endMin) {
      result.set(ev.id, "ongoing");
    } else if (nowMinutes < startMin) {
      if (!foundNextUpcoming) {
        result.set(ev.id, "upcoming");
        foundNextUpcoming = true;
      } else {
        result.set(ev.id, null);
      }
    } else {
      result.set(ev.id, "ended");
    }
  }

  return result;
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
    let rafId = 0;
    const startTime = performance.now();
    const otherCount = otherDaysToExpand.length;

    const tick = (now: number) => {
      const elapsed = (now - startTime) % cycleDurationMs;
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
  }, [otherDaysToExpand.length, cycleDurationMs]);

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
        aria-label={`Viikon ${weekModel.week} tapahtumat / Week ${weekModel.week} events`}
      >
        {weekModel.spanningEvents.length > 0 ? (
          <div
            className={styles.weekBanners}
            aria-label="Koko viikon tapahtumat / Week-spanning events"
          >
            {weekModel.spanningEvents.map((ev) => {
              const coversFullWeek =
                ev.startDateKey <= weekModel.mondayKey &&
                ev.endDateKey >= weekModel.weekEndKey;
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

        <div className={styles.daysRow}>
        {weekModel.days.map((day) => {
          const isFocusedOther =
            isActiveLayer &&
            focusedOtherDay !== null &&
            day.dateKey === focusedOtherDay.dateKey;
          // Today stays expanded at its default larger size; other non-focused days gently narrow
          const isCompressed =
            hasFocusedOther && !day.isToday && !isFocusedOther;
          const showDetails = day.isToday || isFocusedOther;

          const statusMap = getEventStatuses(
            day.events,
            day.isToday,
            nowParts
          );

          return (
            <article
              key={day.dateKey}
              className={[
                styles.dayColumn,
                day.isToday ? styles.dayToday : "",
                day.isPast ? styles.dayPast : "",
                day.isWeekend ? styles.dayWeekend : "",
                isFocusedOther ? styles.dayOtherExpanded : "",
                isCompressed ? styles.dayCompressed : "",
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
                ) : isFocusedOther ? (
                  <span className={styles.focusPill}>
                    <BilingualText fi="Nosto" en="Spotlight" />
                  </span>
                ) : null}
              </header>

              <AutoScrollList
                className={styles.eventsList}
                resetKey={day.dateKey}
                topHoldMs={700}
                scrollDurationMs={2600}
                bottomHoldMs={1200}
              >
                {day.events.length === 0 ? (
                  <div className={styles.emptyDay}>
                    {day.isToday ? (
                      <BilingualText
                        fi="Ei merkittyjä tapahtumia tänään"
                        en="No scheduled events today"
                      />
                    ) : (
                      <BilingualText
                        fi="Ei merkittyjä tapahtumia"
                        en="No scheduled events"
                      />
                    )}
                  </div>
                ) : (
                  day.events.map((ev) => {
                    const liveStatus = statusMap.get(ev.id) ?? null;
                    const extraDesc =
                      ev.descriptionFull ?? ev.descriptionSnippet;
                    const timeInfo = getEventDayTimeInfo(ev, day.dateKey);

                    return (
                      <div
                        key={`${day.dateKey}-${ev.id}`}
                        className={[
                          styles.eventCard,
                          showDetails ? styles.eventCardExpanded : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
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
                          <p
                            className={[
                              styles.eventDescCompact,
                              showDetails ? styles.eventDescHidden : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                          >
                            {ev.descriptionSnippet}
                          </p>
                        ) : null}

                        <div
                          className={[
                            styles.expandableWrap,
                            showDetails ? styles.expandableOpen : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                        >
                          <div className={styles.expandableInner}>
                            <div className={styles.expandedMeta}>
                              <span
                                className={styles.categoryBadge}
                                data-category={ev.category}
                              >
                                <BilingualText
                                  fi={CATEGORY_LABELS[ev.category].fi}
                                  en={CATEGORY_LABELS[ev.category].en}
                                />
                              </span>
                              {liveStatus === "ongoing" ? (
                                <span className={styles.statusOngoing}>
                                  <BilingualText
                                    fi="Käynnissä nyt"
                                    en="Happening now"
                                  />
                                </span>
                              ) : liveStatus === "upcoming" ? (
                                <span className={styles.statusUpcoming}>
                                  <BilingualText
                                    fi="Seuraavaksi"
                                    en="Up next"
                                  />
                                </span>
                              ) : liveStatus === "ended" ? (
                                <span className={styles.statusEnded}>
                                  <BilingualText
                                    fi="Päättynyt"
                                    en="Ended"
                                  />
                                </span>
                              ) : null}
                            </div>
                            {extraDesc ? (
                              <p className={styles.eventDescFull}>
                                {extraDesc}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </AutoScrollList>
            </article>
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
    </KioskFrame>
  );
}
