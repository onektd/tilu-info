"use client";

import { useState, type CSSProperties } from "react";
import type { CalendarEvent } from "@/lib/calendar-types";
import {
  buildMonthGrid,
  formatFinnishFullDate,
  getEventsForDateKey,
  getMonthNameNominative,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
  getWeekdayShortName,
} from "@/lib/date-utils";
import { EventCard } from "@/components/EventCard/EventCard";
import styles from "./StudentMonthGrid.module.css";

interface StudentMonthGridProps {
  year: number;
  month: number;
  events: CalendarEvent[];
  todayKey: string;
  onSelectEvent: (
    event: CalendarEvent,
    dateKey: string,
    anchorEl: HTMLElement | null
  ) => void;
  onSelectWeek: (dateKey: string) => void;
}

const CATEGORIES = [
  "yo",
  "exam",
  "abi",
  "holiday",
  "event",
  "opo",
  "paja",
  "schedule",
  "ib",
  "general",
] as const;

function getDefaultMobileSelectedDate(
  year: number,
  month: number,
  todayKey: string
): string {
  const paddedMonth = String(month).padStart(2, "0");
  const prefix = `${year}-${paddedMonth}-`;
  if (todayKey.startsWith(prefix)) {
    return todayKey;
  }
  return `${prefix}01`;
}

export function StudentMonthGrid({
  year,
  month,
  events,
  todayKey,
  onSelectEvent,
  onSelectWeek,
}: StudentMonthGridProps) {
  const [mobileSelection, setMobileSelection] = useState<{
    monthKey: string;
    dateKey: string;
  } | null>(null);

  const monthKey = `${year}-${String(month).padStart(2, "0")}`;
  const weeks = buildMonthGrid(year, month);
  const monthName = getMonthNameNominative(month);

  const selectedDateKey =
    mobileSelection && mobileSelection.monthKey === monthKey
      ? mobileSelection.dateKey
      : getDefaultMobileSelectedDate(year, month, todayKey);

  const selectedDayEvents = getEventsForDateKey(events, selectedDateKey);
  const selectedWeekdayName = getWeekdayFullName(
    getWeekdayIndexMondayFirst(selectedDateKey)
  );

  const gridStyle = { "--week-rows": weeks.length } as CSSProperties;

  return (
    <div className={styles.monthWrapper}>
      <section
        className={styles.monthGridShell}
        style={gridStyle}
        aria-label={`${monthName} ${year}`}
      >
        <div className={styles.weekdayHeaderRow}>
          <div className={styles.weekColHeader} aria-hidden="true">
            Vko
          </div>
          {Array.from({ length: 7 }, (_, idx) => (
            <div
              key={idx}
              className={`${styles.weekdayHeaderCell} ${
                idx >= 5 ? styles.weekendHeader : ""
              }`}
            >
              {getWeekdayShortName(idx)}
            </div>
          ))}
        </div>

        <div className={styles.weeksGrid}>
          {weeks.map((week) => (
            <div key={week.days[0].dateKey} className={styles.weekRow}>
              <button
                type="button"
                className={`${styles.weekNumberBtn} tabular-nums`}
                onClick={() => onSelectWeek(week.days[0].dateKey)}
                aria-label={`Näytä viikko ${week.isoWeek}`}
                title={`Avaa viikko ${week.isoWeek}`}
              >
                {week.isoWeek}
              </button>

              {week.days.map((day) => {
                const dayEvents = getEventsForDateKey(events, day.dateKey);
                const isToday = day.dateKey === todayKey;
                const isWeekend = day.weekdayIdx >= 5;
                const isSelectedMobile = day.dateKey === selectedDateKey;

                return (
                  <div
                    key={day.dateKey}
                    className={[
                      styles.dayCell,
                      !day.isCurrentMonth ? styles.dayOutside : "",
                      isWeekend ? styles.dayWeekend : "",
                      isToday ? styles.dayToday : "",
                      isSelectedMobile ? styles.dayMobileSelected : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    {/* Mobile tap target covering the compact day cell */}
                    <button
                      type="button"
                      className={styles.mobileDayBtn}
                      onClick={() =>
                        setMobileSelection({ monthKey, dateKey: day.dateKey })
                      }
                      aria-label={`${getWeekdayFullName(day.weekdayIdx)} ${formatFinnishFullDate(day.dateKey)}, ${dayEvents.length} tapahtumaa`}
                      aria-pressed={isSelectedMobile}
                    >
                      <span
                        className={`${styles.dayNum} tabular-nums ${
                          isToday ? styles.dayNumToday : ""
                        }`}
                      >
                        {day.dayOfMonth}
                      </span>
                      {dayEvents.length > 0 ? (
                        <span className={styles.mobileDots} aria-hidden="true">
                          {dayEvents.slice(0, 3).map((ev) => (
                            <span
                              key={ev.id}
                              className={styles.mobileDot}
                              data-category={
                                CATEGORIES.includes(
                                  ev.category as (typeof CATEGORIES)[number]
                                )
                                  ? ev.category
                                  : "general"
                              }
                            />
                          ))}
                        </span>
                      ) : null}
                    </button>

                    {/* Desktop cell header + event pills */}
                    <div className={styles.desktopCellTop}>
                      <span
                        className={`${styles.dayNum} tabular-nums ${
                          isToday ? styles.dayNumToday : ""
                        }`}
                      >
                        {day.dayOfMonth}
                      </span>
                      {isToday ? (
                        <span className={styles.todayTag}>Tänään</span>
                      ) : null}
                    </div>

                    <div className={styles.desktopEvents}>
                      {dayEvents.map((ev) => (
                        <button
                          key={`${day.dateKey}::${ev.id}`}
                          type="button"
                          className={styles.eventPill}
                          data-category={ev.category}
                          data-event-popover-trigger="true"
                          onClick={(e) =>
                            onSelectEvent(ev, day.dateKey, e.currentTarget)
                          }
                        >
                          <span className={styles.pillDot} aria-hidden="true" />
                          {!ev.allDay && ev.startTimeLabel ? (
                            <span className={`${styles.pillTime} tabular-nums`}>
                              {ev.startTimeLabel}
                            </span>
                          ) : null}
                          <span className={styles.pillTitle}>{ev.title}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </section>

      {/* Mobile selected-day agenda */}
      <section
        className={styles.mobileAgenda}
        aria-label={`${selectedWeekdayName} ${formatFinnishFullDate(selectedDateKey)}`}
      >
        <div className={styles.mobileAgendaHeader}>
          <h2 className={styles.mobileAgendaTitle}>
            <span>{selectedWeekdayName}</span>{" "}
            <span className="tabular-nums">
              {formatFinnishFullDate(selectedDateKey)}
            </span>
          </h2>
          {selectedDateKey === todayKey ? (
            <span className={styles.mobileAgendaToday}>Tänään</span>
          ) : null}
        </div>

        {selectedDayEvents.length === 0 ? (
          <p className={styles.mobileAgendaEmpty}>Ei tapahtumia</p>
        ) : (
          <div className={styles.mobileAgendaList}>
            {selectedDayEvents.map((ev) => (
              <EventCard
                key={`${selectedDateKey}::${ev.id}`}
                event={ev}
                dateKey={selectedDateKey}
                descriptionMode="none"
                onSelect={onSelectEvent}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
