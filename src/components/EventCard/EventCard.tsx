import type { ReactNode } from "react";
import type { CalendarEvent } from "@/lib/calendar-types";
import { Badge } from "@/components/Badge/Badge";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import {
  CATEGORY_LABELS,
  formatTimeLabel,
  type EventLiveStatus,
} from "@/components/calendar-ui";
import styles from "./EventCard.module.css";

export interface EventCardProps {
  event: CalendarEvent;
  dateKey: string;
  onSelect: (event: CalendarEvent, dateKey: string, anchorEl: HTMLElement) => void;
  bilingual?: boolean;
  showChevron?: boolean;
  descriptionMode?: "none" | "snippet" | "expandable";
  expanded?: boolean;
  liveStatus?: EventLiveStatus;
  categoryLabel?: ReactNode;
}

export function EventCard({
  event,
  dateKey,
  onSelect,
  bilingual = false,
  showChevron = false,
  descriptionMode = "none",
  expanded = false,
  liveStatus = null,
  categoryLabel,
}: EventCardProps) {
  const time = formatTimeLabel(event, dateKey);
  const fullDesc = event.descriptionFull ?? event.descriptionSnippet;
  const resolvedCategoryLabel =
    categoryLabel ??
    (bilingual ? (
      <BilingualText
        fi={CATEGORY_LABELS[event.category].fi}
        en={CATEGORY_LABELS[event.category].en}
      />
    ) : (
      CATEGORY_LABELS[event.category].fi
    ));

  return (
    <button
      type="button"
      className={[
        styles.card,
        expanded ? styles.cardExpanded : "",
      ]
        .filter(Boolean)
        .join(" ")}
      data-category={event.category}
      data-event-popover-trigger="true"
      onClick={(e) => onSelect(event, dateKey, e.currentTarget)}
    >
      <span className={styles.topRow}>
        <span className={styles.topLeft}>
          {time.isAllDay ? (
            <Badge variant="neutral" size="xs" radiusLevel="pill">
              {bilingual ? <BilingualText fi={time.fi} en={time.en} /> : time.fi}
            </Badge>
          ) : (
            <span className={`${styles.eventTime} tabular-nums`}>{time.fi}</span>
          )}
        </span>

        <span className={styles.topRight}>
          {event.location && descriptionMode !== "none" ? (
            <span className={styles.locationInline} lang="fi">
              {event.location}
            </span>
          ) : null}
          {showChevron ? (
            <span className={styles.chevron} aria-hidden="true">
              ›
            </span>
          ) : null}
        </span>
      </span>

      <span className={styles.eventTitle} lang="fi">
        {event.title}
      </span>

      {event.location && descriptionMode === "none" ? (
        <span className={styles.locationRow} lang="fi">
          {event.location}
        </span>
      ) : null}

      {descriptionMode === "snippet" && event.descriptionSnippet ? (
        <span className={styles.descSnippet} lang="fi">
          {event.descriptionSnippet}
        </span>
      ) : null}

      {descriptionMode === "expandable" ? (
        <>
          {event.descriptionSnippet ? (
            <span
              className={[
                styles.compactWrap,
                !expanded ? styles.compactOpen : "",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span className={styles.compactInner}>
                <span className={styles.descSnippet} lang="fi">
                  {event.descriptionSnippet}
                </span>
              </span>
            </span>
          ) : null}

          <span
            className={[
              styles.expandableWrap,
              expanded ? styles.expandableOpen : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span className={styles.expandableInner}>
              <span className={styles.expandedMeta}>
                <Badge
                  variant="category"
                  category={event.category}
                  size="xs"
                  radiusLevel="pill"
                >
                  {resolvedCategoryLabel}
                </Badge>

                {liveStatus === "ongoing" ? (
                  <Badge
                    variant="brandSolid"
                    size="xs"
                    radiusLevel="pill"
                    pulseDot
                  >
                    {bilingual ? (
                      <BilingualText fi="Käynnissä nyt" en="Happening now" />
                    ) : (
                      "Käynnissä nyt"
                    )}
                  </Badge>
                ) : liveStatus === "upcoming" ? (
                  <Badge variant="brand" size="xs" radiusLevel="pill">
                    {bilingual ? (
                      <BilingualText fi="Seuraavaksi" en="Up next" />
                    ) : (
                      "Seuraavaksi"
                    )}
                  </Badge>
                ) : liveStatus === "ended" ? (
                  <Badge variant="neutral" size="xs" radiusLevel="pill">
                    {bilingual ? (
                      <BilingualText fi="Päättynyt" en="Ended" />
                    ) : (
                      "Päättynyt"
                    )}
                  </Badge>
                ) : null}
              </span>

              {fullDesc ? (
                <span className={styles.descFull} lang="fi">
                  {fullDesc}
                </span>
              ) : null}
            </span>
          </span>
        </>
      ) : null}
    </button>
  );
}
