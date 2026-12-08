"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { CalendarEvent, EventCategory } from "@/lib/calendar-types";
import {
  formatFinnishShortDate,
  getEventDayTimeInfo,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
} from "@/lib/date-utils";
import styles from "./EventDetailModal.module.css";

interface EventDetailModalProps {
  event: CalendarEvent | null;
  dateKey: string | null;
  categoryLabels: Record<EventCategory, string>;
  onClose: () => void;
}

export function EventDetailModal({
  event,
  dateKey,
  categoryLabels,
  onClose,
}: EventDetailModalProps) {
  useEffect(() => {
    if (!event) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [event, onClose]);

  if (!event || !dateKey || typeof document === "undefined") return null;

  const timeInfo = getEventDayTimeInfo(event, dateKey);
  const timeText =
    timeInfo.isAllDayForDay || !timeInfo.timeLabel ? "Koko päivä" : timeInfo.timeLabel;
  const dateText = `${getWeekdayFullName(getWeekdayIndexMondayFirst(dateKey))} ${formatFinnishShortDate(dateKey)}`;
  const fullDesc = event.descriptionFull ?? event.descriptionSnippet;

  return createPortal(
    <div
      className={styles.backdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
      onClick={onClose}
    >
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <span
              className={`${styles.categoryDot} ${styles[`cat_${event.category}`]}`}
              aria-hidden="true"
            />
            <div>
              <h2 id="event-detail-title" className={styles.title}>
                {event.title}
              </h2>
              <p className={styles.metaLine}>
                {dateText} · <span className="tabular-nums">{timeText}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Sulje"
          >
            ✕
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.badges}>
            <span className={styles.badge}>{categoryLabels[event.category]}</span>
            {timeInfo.isAllDayForDay ? (
              <span className={styles.badge}>Koko päivä</span>
            ) : null}
          </div>

          {event.location ? (
            <div className={styles.locationRow}>
              <span className={styles.locationLabel}>Sijainti:</span>{" "}
              <span>{event.location}</span>
            </div>
          ) : null}

          {fullDesc ? (
            <p className={styles.description}>{fullDesc}</p>
          ) : (
            <p className={styles.emptyDesc}>Ei lisätietoja.</p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
