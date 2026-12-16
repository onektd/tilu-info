"use client";

import { useState, type CSSProperties } from "react";
import type { CalendarEvent, CalendarPayload } from "@/lib/calendar-types";
import {
  addDaysToDateKey,
  formatFinnishShortDate,
  formatPeriodLabelEn,
  formatWeekRangeLabel,
  getEnglishWeekdayFullName,
  getIsoWeekInfo,
  getPeriodLabelForRange,
  getVisibleWeekDayIndices,
  getWeekdayFullName,
  getWeekStartDateKey,
  getWeekendDayFlags,
  partitionWeekEvents,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import { formatOffsetBadgeLabel } from "@/components/calendar-ui";
import { DayCard } from "@/components/DayCard/DayCard";
import { EventCard } from "@/components/EventCard/EventCard";
import { EventDetailModal } from "@/components/EventDetailModal/EventDetailModal";
import { KioskFrame } from "@/components/KioskFrame/KioskFrame";
import { WeekBannerStrip } from "@/components/WeekBannerStrip/WeekBannerStrip";
import styles from "./WeekBoard.module.css";

interface WeekBoardProps {
  payload: CalendarPayload;
}

export function WeekBoard({ payload }: WeekBoardProps) {
  const { offset, safeBorderPx, nowParts } = useKioskState(payload.generatedAtIso);
  const [selectedEvent, setSelectedEvent] = useState<{
    event: CalendarEvent;
    dateKey: string;
    anchorEl: HTMLElement | null;
  } | null>(null);

  const mondayKey = getWeekStartDateKey(nowParts.dateKey, offset);
  const { week } = getIsoWeekInfo(mondayKey);

  const { maxDayIndex } = getWeekendDayFlags(
    payload.events,
    mondayKey,
    nowParts.dateKey
  );
  const visibleDayIndices = getVisibleWeekDayIndices(
    payload.events,
    mondayKey,
    nowParts.dateKey
  );

  const partitionDayCount = maxDayIndex + 1;
  const weekEndKey = addDaysToDateKey(mondayKey, maxDayIndex);
  const periodLabel = getPeriodLabelForRange(
    payload.periods,
    mondayKey,
    weekEndKey
  );

  const { spanningEvents, getDayEvents } = partitionWeekEvents(
    payload.events,
    mondayKey,
    partitionDayCount
  );

  const days = visibleDayIndices.map((idx) => {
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

  const rangeLabel = formatWeekRangeLabel(mondayKey, maxDayIndex);
  const offsetBadge = formatOffsetBadgeLabel("week", offset);
  const gridStyle = { "--day-count": days.length } as CSSProperties;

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
      badgeText={
        offsetBadge ? (
          <BilingualText fi={offsetBadge.fi} en={offsetBadge.en} />
        ) : null
      }
      nowParts={nowParts}
      usedFallbackCache={payload.usedFallbackCache}
      showHomeQr
    >
      <div className={styles.boardWrap}>
        <WeekBannerStrip
          spanningEvents={spanningEvents}
          mondayKey={mondayKey}
          weekEndKey={weekEndKey}
          bilingual
          surface="kiosk"
          onSelectEvent={(event, dateKey, anchorEl) =>
            setSelectedEvent({ event, dateKey, anchorEl })
          }
        />

        <section
          className={styles.grid}
          style={gridStyle}
          aria-label={`Viikon ${week} tapahtumat / Week ${week} events`}
        >
          {days.map((day) => (
            <DayCard
              key={day.dateKey}
              surface="kiosk"
              variant="column"
              dayName={day.fiName}
              dayNameEn={day.enName}
              shortDate={day.shortDate}
              isToday={day.isToday}
              isPast={day.isPast}
              isWeekend={day.isWeekend}
              bilingual
              autoScroll={{ resetKey: `${day.dateKey}-${offset}` }}
              isEmpty={day.events.length === 0}
            >
              {day.events.map((ev) => (
                <EventCard
                  key={`${day.dateKey}-${ev.id}`}
                  event={ev}
                  dateKey={day.dateKey}
                  bilingual
                  descriptionMode="snippet"
                  onSelect={(event, dateKey, anchorEl) =>
                    setSelectedEvent({ event, dateKey, anchorEl })
                  }
                />
              ))}
            </DayCard>
          ))}
        </section>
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
