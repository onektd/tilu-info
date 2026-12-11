import type { CalendarEvent } from "@/lib/calendar-types";
import { formatDateRangeLabel } from "@/lib/date-utils";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import styles from "./WeekBannerStrip.module.css";

export interface WeekBannerStripProps {
  spanningEvents: CalendarEvent[];
  mondayKey: string;
  weekEndKey: string;
  bilingual?: boolean;
  animated?: boolean;
  onSelectEvent: (event: CalendarEvent, dateKey: string, anchorEl: HTMLElement) => void;
}

export function WeekBannerStrip({
  spanningEvents,
  mondayKey,
  weekEndKey,
  bilingual = false,
  animated = false,
  onSelectEvent,
}: WeekBannerStripProps) {
  if (spanningEvents.length === 0) return null;

  return (
    <section
      className={[styles.weekBanners, animated ? styles.animated : ""]
        .filter(Boolean)
        .join(" ")}
      aria-label={
        bilingual
          ? "Koko viikon tapahtumat / Week-spanning events"
          : "Koko viikon tapahtumat"
      }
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
            className={styles.weekBannerBtn}
            data-category={event.category}
            data-event-popover-trigger="true"
            onClick={(e) => onSelectEvent(event, event.startDateKey, e.currentTarget)}
          >
            <span className={`${styles.bannerDatePill} tabular-nums`}>
              {coversFullWeek ? (
                bilingual ? (
                  <>
                    <BilingualText fi="Koko viikko" en="All week" />
                    {" · "}
                    {dateRange}
                  </>
                ) : (
                  `Koko viikko · ${dateRange}`
                )
              ) : (
                dateRange
              )}
            </span>

            <span className={styles.bannerTitle} lang="fi">
              {event.title}
            </span>

            {event.location ? (
              <span className={styles.bannerLocation} lang="fi">
                {event.location}
              </span>
            ) : null}

            <span className={styles.chevron} aria-hidden="true">
              ›
            </span>
          </button>
        );
      })}
    </section>
  );
}
