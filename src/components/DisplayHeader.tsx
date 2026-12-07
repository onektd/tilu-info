import { KtdLogo } from "./KtdLogo";
import { TiluLogo } from "./TiluLogo";
import {
  formatFinnishShortDate,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
  type HelsinkiParts,
} from "@/lib/date-utils";
import styles from "./DisplayHeader.module.css";

interface DisplayHeaderProps {
  title: string;
  subtitle?: string | null;
  periodLabel?: string | null;
  badgeText?: string | null;
  nowParts: HelsinkiParts;
  usedFallbackCache?: boolean;
}

export function DisplayHeader({
  title,
  subtitle,
  periodLabel,
  badgeText,
  nowParts,
  usedFallbackCache = false,
}: DisplayHeaderProps) {
  const weekdayIdx = getWeekdayIndexMondayFirst(nowParts.dateKey);
  const todayLabel = `${getWeekdayFullName(weekdayIdx)} ${formatFinnishShortDate(
    nowParts.dateKey
  )}`;
  const clockLabel = `${String(nowParts.hour).padStart(2, "0")}:${String(
    nowParts.minute
  ).padStart(2, "0")}`;

  return (
    <header className={styles.header}>
      <div className={styles.leftGroup}>
        <TiluLogo size="md" />
        <span className={styles.divider} aria-hidden="true" />
        <div className={styles.titleBlock}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>{title}</h1>
            {periodLabel ? (
              <span className={styles.periodBadge}>{periodLabel}</span>
            ) : null}
            {badgeText ? (
              <span className={styles.offsetBadge}>{badgeText}</span>
            ) : null}
          </div>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
        </div>
      </div>

      <div className={styles.rightGroup}>
        <div className={styles.timeCluster}>
          <div className={styles.clockMeta}>
            <span className={styles.todayText}>{todayLabel}</span>
            {usedFallbackCache ? (
              <span
                className={styles.cacheNote}
                title="Näytetään välimuistiversio"
              >
                Välimuisti
              </span>
            ) : null}
          </div>
          <div
            className={`${styles.clockTime} tabular-nums`}
            aria-label={`Kello ${clockLabel}`}
          >
            {clockLabel}
          </div>
        </div>

        <span className={styles.brandDivider} aria-hidden="true" />

        <a
          href="https://www.ktd.one"
          target="_blank"
          rel="noopener noreferrer"
          className={styles.brandBadge}
          aria-label="www.ktd.one"
        >
          <KtdLogo size="sm" />
          <span className={styles.brandText}>www.ktd.one</span>
        </a>
      </div>
    </header>
  );
}
