"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import type { CalendarEvent, EventCategory } from "@/lib/calendar-types";
import {
  formatFinnishShortDate,
  getEnglishWeekdayFullName,
  getEventDayTimeInfo,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
} from "@/lib/date-utils";
import { Badge } from "@/components/Badge/Badge";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import { CATEGORY_LABELS, CATEGORY_LABELS_FI } from "@/components/calendar-ui";
import styles from "./EventDetailModal.module.css";

type PopoverPlacement = "right" | "left" | "bottom" | "top" | "center" | "mobile";

const MOBILE_BREAKPOINT = 640;
const POPOVER_GAP = 10;
const VIEWPORT_MARGIN = 12;

interface EventDetailModalProps {
  event: CalendarEvent | null;
  dateKey: string | null;
  anchorEl?: HTMLElement | null;
  categoryLabels?: Record<EventCategory, string>;
  bilingual?: boolean;
  onClose: () => void;
}

export function EventDetailModal({
  event,
  dateKey,
  anchorEl = null,
  categoryLabels = CATEGORY_LABELS_FI,
  bilingual = false,
  onClose,
}: EventDetailModalProps) {
  const isOpen = Boolean(event && dateKey);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const pointerDownInsideRef = useRef(false);
  const wasOpenRef = useRef(false);
  const lastAnchorRef = useRef<HTMLElement | null>(null);

  const restoreAnchorFocus = useCallback(() => {
    const target = lastAnchorRef.current;
    if (target && target.isConnected) {
      target.focus({ preventScroll: true });
    }
  }, []);

  const handleCloseWithFocusRestore = useCallback(() => {
    onClose();
    requestAnimationFrame(restoreAnchorFocus);
  }, [onClose, restoreAnchorFocus]);

  const updatePosition = useCallback(() => {
    const el = popoverRef.current;
    if (!el || typeof window === "undefined") return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    if (vw < MOBILE_BREAKPOINT) {
      el.style.left = "";
      el.style.top = "";
      el.dataset.placement = "mobile";
      return;
    }

    const pw = el.offsetWidth;
    const ph = el.offsetHeight;

    if (!anchorEl || !anchorEl.isConnected) {
      const left = Math.max(VIEWPORT_MARGIN, Math.round((vw - pw) / 2));
      const top = Math.max(VIEWPORT_MARGIN, Math.round((vh - ph) / 2));
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
      el.dataset.placement = "center";
      return;
    }

    const rect = anchorEl.getBoundingClientRect();
    let nextLeft: number;
    let nextTop: number;
    let nextPlacement: PopoverPlacement;

    const fitsRight = rect.right + POPOVER_GAP + pw <= vw - VIEWPORT_MARGIN;
    const fitsLeft = rect.left - POPOVER_GAP - pw >= VIEWPORT_MARGIN;

    if (fitsRight) {
      nextLeft = rect.right + POPOVER_GAP;
      nextTop = Math.max(
        VIEWPORT_MARGIN,
        Math.min(rect.top, vh - VIEWPORT_MARGIN - ph)
      );
      nextPlacement = "right";
    } else if (fitsLeft) {
      nextLeft = rect.left - POPOVER_GAP - pw;
      nextTop = Math.max(
        VIEWPORT_MARGIN,
        Math.min(rect.top, vh - VIEWPORT_MARGIN - ph)
      );
      nextPlacement = "left";
    } else {
      nextLeft = Math.max(
        VIEWPORT_MARGIN,
        Math.min(rect.left, vw - VIEWPORT_MARGIN - pw)
      );
      if (rect.bottom + POPOVER_GAP + ph <= vh - VIEWPORT_MARGIN) {
        nextTop = rect.bottom + POPOVER_GAP;
        nextPlacement = "bottom";
      } else if (rect.top - POPOVER_GAP - ph >= VIEWPORT_MARGIN) {
        nextTop = rect.top - POPOVER_GAP - ph;
        nextPlacement = "top";
      } else {
        nextTop = Math.max(VIEWPORT_MARGIN, Math.round((vh - ph) / 2));
        nextPlacement = "center";
      }
    }

    el.style.left = `${Math.round(nextLeft)}px`;
    el.style.top = `${Math.round(nextTop)}px`;
    el.dataset.placement = nextPlacement;
  }, [anchorEl]);

  useLayoutEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }

    if (anchorEl) {
      lastAnchorRef.current = anchorEl;
    }

    updatePosition();

    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      const rafId = requestAnimationFrame(() => {
        if (popoverRef.current) {
          popoverRef.current.dataset.moveAnimated = "true";
        }
      });
      return () => cancelAnimationFrame(rafId);
    }
  }, [isOpen, event, dateKey, anchorEl, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    let rafId = 0;
    const scheduleReposition = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updatePosition);
    };

    window.addEventListener("resize", scheduleReposition);
    window.addEventListener("scroll", scheduleReposition, true);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", scheduleReposition);
      window.removeEventListener("scroll", scheduleReposition, true);
    };
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        handleCloseWithFocusRestore();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      pointerDownInsideRef.current = Boolean(
        target && popoverRef.current?.contains(target)
      );
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (pointerDownInsideRef.current) {
        pointerDownInsideRef.current = false;
        return;
      }

      const target = e.target as Element | null;
      if (!target) return;
      if (popoverRef.current?.contains(target)) return;
      if (target.closest('[data-event-popover-trigger="true"]')) return;

      onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("click", handleDocumentClick);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [isOpen, onClose, handleCloseWithFocusRestore]);

  if (!event || !dateKey || typeof document === "undefined") {
    return null;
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
  const attachments = event.attachments ?? [];
  const hasDetails = Boolean(fullDesc) || attachments.length > 0;
  const hasBody = Boolean(event.location) || hasDetails;

  return createPortal(
    <>
      <div
        className={styles.mobileScrim}
        aria-hidden="true"
        onClick={handleCloseWithFocusRestore}
      />
      <div
        ref={popoverRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="event-detail-title"
        className={styles.popover}
        data-category={event.category}
      >
        <div className={styles.header}>
          <div className={styles.titleStack}>
            <h2 id="event-detail-title" className={styles.title} lang="fi">
              {event.title}
            </h2>
            <div className={styles.metaRow}>
              <span className={`${styles.subtitle} tabular-nums`}>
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

              <Badge
                variant="category"
                category={event.category}
                size="xs"
                radiusLevel="xs"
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
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            className={styles.closeBtn}
            onClick={handleCloseWithFocusRestore}
            aria-label={bilingual ? "Sulje / Close" : "Sulje"}
          >
            ✕
          </button>
        </div>

        {hasBody ? (
          <div className={styles.body}>
            {event.location ? (
              <div
                className={[
                  styles.locationRow,
                  hasDetails ? styles.locationRowDivided : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <svg
                  className={styles.locationIcon}
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M8 14s4.5-3.9 4.5-7.5a4.5 4.5 0 1 0-9 0C3.5 10.1 8 14 8 14Z" />
                  <circle cx="8" cy="6.5" r="1.5" />
                </svg>
                <LocationText
                  location={
                    event.locations && event.locations.length > 0
                      ? event.locations.join(", ")
                      : event.location
                  }
                />
              </div>
            ) : null}

            {hasDetails ? (
              <div className={styles.detailsSection}>
                {fullDesc ? (
                  <p className={styles.description} lang="fi">
                    {fullDesc}
                  </p>
                ) : null}

                {attachments.length > 0 ? (
                  <ul
                    className={styles.attachmentList}
                    aria-label={
                      bilingual ? "Liitteet / Attachments" : "Liitteet"
                    }
                  >
                    {attachments.map((att, idx) => (
                      <li key={`${att.url}-${idx}`}>
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.attachmentLink}
                        >
                          <svg
                            className={styles.attachmentIcon}
                            viewBox="0 0 20 20"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M11.5 2.5H5.5a1.5 1.5 0 0 0-1.5 1.5v12a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V7l-4.5-4.5Z" />
                            <path d="M11.5 2.5V7H16" />
                          </svg>
                          <span className={styles.attachmentName} lang="fi">
                            {att.filename}
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </>,
    document.body
  );
}

/**
 * Renders comma-separated locations, fitting as many complete items as
 * possible on one line and truncating the rest with "..." and a hover title.
 */
function LocationText({ location }: { location: string }) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const locations = useMemo(
    () =>
      location
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean),
    [location]
  );
  const [visibleCount, setVisibleCount] = useState(locations.length);

  useLayoutEffect(() => {
    const el = spanRef.current;
    if (!el || locations.length <= 1) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const measure = () => {
      const availableWidth = el.clientWidth;
      if (availableWidth <= 0) return;

      const style = getComputedStyle(el);
      ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

      if (ctx.measureText(locations.join(", ")).width <= availableWidth) {
        setVisibleCount(locations.length);
        return;
      }

      let count = 1;
      for (let i = 1; i < locations.length; i++) {
        const candidate = `${locations.slice(0, i).join(", ")}, ...`;
        if (ctx.measureText(candidate).width <= availableWidth) {
          count = i;
        } else {
          break;
        }
      }
      setVisibleCount(count);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [locations]);

  if (locations.length <= 1) {
    return (
      <span className={styles.locationText} lang="fi" title={location}>
        {location}
      </span>
    );
  }

  const isTruncated = visibleCount < locations.length;
  const displayText = isTruncated
    ? `${locations.slice(0, visibleCount).join(", ")}, ...`
    : locations.join(", ");
  const hiddenText = isTruncated
    ? locations.slice(visibleCount).join(", ")
    : undefined;

  return (
    <span
      ref={spanRef}
      className={styles.locationText}
      lang="fi"
      title={hiddenText}
    >
      {displayText}
    </span>
  );
}
