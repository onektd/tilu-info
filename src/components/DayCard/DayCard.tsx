import type { ReactNode } from "react";
import { AutoScrollList } from "@/components/AutoScrollList/AutoScrollList";
import { Badge } from "@/components/Badge/Badge";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import styles from "./DayCard.module.css";

export interface DayCardAutoScrollOptions {
  resetKey: string;
  topHoldMs?: number;
  scrollDurationMs?: number;
  bottomHoldMs?: number;
}

export interface DayCardProps {
  surface?: "student" | "kiosk";
  variant?: "column" | "panel";
  dayName: string;
  dayNameEn?: string;
  shortDate: string;
  isToday?: boolean;
  isPast?: boolean;
  isWeekend?: boolean;
  focusState?: "default" | "focused" | "compressed";
  bilingual?: boolean;
  autoScroll?: DayCardAutoScrollOptions;
  emptyText?: ReactNode;
  isEmpty?: boolean;
  className?: string;
  children?: ReactNode;
}

export function DayCard({
  surface = "student",
  variant = "column",
  dayName,
  dayNameEn,
  shortDate,
  isToday = false,
  isPast = false,
  isWeekend = false,
  focusState = "default",
  bilingual = false,
  autoScroll,
  emptyText,
  isEmpty = false,
  className,
  children,
}: DayCardProps) {
  const pill =
    surface === "kiosk" && isToday ? (
      <Badge variant="brandSolid" size="xs" radiusLevel="xs">
        {bilingual ? <BilingualText fi="Tänään" en="Today" /> : "Tänään"}
      </Badge>
    ) : focusState === "focused" ? (
      <Badge variant="inverse" size="xs" radiusLevel="xs">
        {bilingual ? <BilingualText fi="Nosto" en="Spotlight" /> : "Nosto"}
      </Badge>
    ) : null;

  const content = isEmpty ? (
    <div className={styles.emptyDay}>
      {emptyText ??
        (bilingual ? (
          <BilingualText
            fi="Ei merkittyjä tapahtumia"
            en="No scheduled events"
          />
        ) : (
          "Ei tapahtumia"
        ))}
    </div>
  ) : (
    children
  );

  return (
    <article
      className={[
        styles.dayCard,
        surface === "kiosk" ? styles.surface_kiosk : styles.surface_student,
        variant === "panel" ? styles.variant_panel : styles.variant_column,
        isToday ? styles.dayToday : "",
        isPast ? styles.dayPast : "",
        isWeekend ? styles.dayWeekend : "",
        isEmpty ? styles.dayEmpty : "",
        focusState === "focused" ? styles.focus_focused : "",
        focusState === "compressed" ? styles.focus_compressed : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <header className={styles.dayHeader}>
        <div className={styles.dayTitleGroup}>
          <h3 className={styles.dayName} lang="fi">
            {bilingual && dayNameEn ? (
              <BilingualText fi={dayName} en={dayNameEn} />
            ) : (
              dayName
            )}
          </h3>
          <span
            className={[
              styles.dayDate,
              "tabular-nums",
              isToday && surface === "student" ? styles.dayDateToday : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {isToday && surface === "student" ? (
              <>
                <span className={styles.todayPrefix}>Tänään</span>
                <span className={styles.todayPrefix} aria-hidden="true">
                  ·
                </span>
              </>
            ) : null}
            <span>{shortDate}</span>
          </span>
        </div>
        {pill}
      </header>

      {autoScroll ? (
        <AutoScrollList
          className={styles.eventsList}
          resetKey={autoScroll.resetKey}
          topHoldMs={autoScroll.topHoldMs}
          scrollDurationMs={autoScroll.scrollDurationMs}
          bottomHoldMs={autoScroll.bottomHoldMs}
        >
          {content}
        </AutoScrollList>
      ) : (
        <div className={styles.eventsList}>{content}</div>
      )}
    </article>
  );
}
