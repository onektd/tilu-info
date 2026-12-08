import type { ReactNode } from "react";
import { KtdLogo } from "./KtdLogo";
import { TiluLogo } from "./TiluLogo";
import { BilingualText } from "./BilingualText";
import { HomeQrBadge } from "./HomeQrBadge";
import {
  formatFinnishShortDate,
  getEnglishWeekdayFullName,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
  type HelsinkiParts,
} from "@/lib/date-utils";
import styles from "./DisplayHeader.module.css";

interface DisplayHeaderProps {
  title: ReactNode;
  subtitle?: ReactNode;
  periodLabel?: ReactNode;
  badgeText?: ReactNode;
  nowParts: HelsinkiParts;
  usedFallbackCache?: boolean;
  showHomeQr?: boolean;
}

export function DisplayHeader({
  title,
  subtitle,
  periodLabel,
  badgeText,
  nowParts,
  usedFallbackCache = false,
  showHomeQr = true,
}: DisplayHeaderProps) {
  const weekdayIdx = getWeekdayIndexMondayFirst(nowParts.dateKey);
  const shortDate = formatFinnishShortDate(nowParts.dateKey);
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
            <span className={styles.todayText}>
              <BilingualText
                fi={getWeekdayFullName(weekdayIdx)}
                en={getEnglishWeekdayFullName(weekdayIdx)}
              />{" "}
              {shortDate}
            </span>
            {usedFallbackCache ? (
              <span
                className={styles.cacheNote}
                title="Näytetään välimuistiversio / Showing cached version"
              >
                <BilingualText fi="Välimuisti" en="Cache" />
              </span>
            ) : null}
          </div>
          <div
            className={`${styles.clockTime} tabular-nums`}
            aria-label={`Kello / Clock ${clockLabel}`}
          >
            {clockLabel}
          </div>
        </div>

        {showHomeQr ? (
          <>
            <span className={styles.brandDivider} aria-hidden="true" />
            <HomeQrBadge />
          </>
        ) : null}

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
