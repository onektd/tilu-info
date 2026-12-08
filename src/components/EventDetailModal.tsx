"use client";

import type { CalendarEvent, EventCategory } from "@/lib/calendar-types";
import {
  formatFinnishShortDate,
  getEnglishWeekdayFullName,
  getEventDayTimeInfo,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
} from "@/lib/date-utils";
import { Badge } from "./Badge";
import { BilingualText } from "./BilingualText";
import { CATEGORY_LABELS, CATEGORY_LABELS_FI } from "./calendar-ui";
import { ModalDialog } from "./ModalDialog";
import styles from "./EventDetailModal.module.css";

interface EventDetailModalProps {
  event: CalendarEvent | null;
  dateKey: string | null;
  categoryLabels?: Record<EventCategory, string>;
  bilingual?: boolean;
  onClose: () => void;
}

export function EventDetailModal({
  event,
  dateKey,
  categoryLabels = CATEGORY_LABELS_FI,
  bilingual = false,
  onClose,
}: EventDetailModalProps) {
  const isOpen = Boolean(event && dateKey);

  if (!event || !dateKey) {
    return (
      <ModalDialog
        isOpen={false}
        onClose={onClose}
        title=""
        titleId="event-detail-title"
      >
        {null}
      </ModalDialog>
    );
  }

  const timeInfo = getEventDayTimeInfo(event, dateKey);
  const timeText =
    timeInfo.isAllDayForDay || !timeInfo.timeLabel
      ? bilingual
        ? undefined
        : "Koko päivä"
      : timeInfo.timeLabel;

  const weekdayIdx = getWeekdayIndexMondayFirst(dateKey);
  const shortDate = formatFinnishShortDate(dateKey);
  const fullDesc = event.descriptionFull ?? event.descriptionSnippet;

  const subtitleNode = (
    <span className="tabular-nums">
      {bilingual ? (
        <>
          <BilingualText
            fi={`${getWeekdayFullName(weekdayIdx)} ${shortDate}`}
            en={`${getEnglishWeekdayFullName(weekdayIdx)} ${shortDate}`}
          />
          {" · "}
          {timeText ? (
            timeText
          ) : (
            <BilingualText fi="Koko päivä" en="All day" />
          )}
        </>
      ) : (
        `${getWeekdayFullName(weekdayIdx)} ${shortDate} · ${timeText}`
      )}
    </span>
  );

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={<span lang="fi">{event.title}</span>}
      titleId="event-detail-title"
      subtitle={subtitleNode}
      headerLeading={
        <span
          className={styles.categoryDot}
          data-category={event.category}
          aria-hidden="true"
        />
      }
      maxWidth="md"
      closeLabel={bilingual ? "Sulje / Close" : "Sulje"}
    >
      <div className={styles.infoBlock}>
        <div className={styles.badges}>
          <Badge
            variant="category"
            category={event.category}
            size="xs"
            radiusLevel="r2"
          >
            {bilingual ? (
              <BilingualText
                fi={CATEGORY_LABELS[event.category].fi}
                en={CATEGORY_LABELS[event.category].en}
              />
            ) : (
              categoryLabels[event.category]
            )}
          </Badge>

          {timeInfo.isAllDayForDay ? (
            <Badge variant="neutral" size="xs" radiusLevel="r2">
              {bilingual ? (
                <BilingualText fi="Koko päivä" en="All day" />
              ) : (
                "Koko päivä"
              )}
            </Badge>
          ) : null}
        </div>

        {event.location ? (
          <div className={styles.locationRow}>
            <span className={styles.locationLabel}>
              {bilingual ? (
                <BilingualText fi="Sijainti:" en="Location:" />
              ) : (
                "Sijainti:"
              )}
            </span>{" "}
            <span lang="fi">{event.location}</span>
          </div>
        ) : null}
      </div>

      {fullDesc ? (
        <p className={styles.description} lang="fi">
          {fullDesc}
        </p>
      ) : (
        <p className={styles.emptyDesc}>
          {bilingual ? (
            <BilingualText fi="Ei lisätietoja." en="No additional details." />
          ) : (
            "Ei lisätietoja."
          )}
        </p>
      )}
    </ModalDialog>
  );
}
