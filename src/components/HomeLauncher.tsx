"use client";

import { useState } from "react";
import Link from "next/link";
import type { CalendarPayload } from "@/lib/calendar-types";
import {
  formatFinnishFullDate,
  formatWeekRangeLabel,
  getEventsForDateKey,
  getIsoWeekInfo,
  getMonthNameNominative,
  getTargetYearMonth,
  getWeekStartDateKey,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { KtdLogo } from "./KtdLogo";
import { TiluLogo } from "./TiluLogo";
import styles from "./HomeLauncher.module.css";

interface HomeLauncherProps {
  payload: CalendarPayload;
}

const WEEK_OFFSETS = [0, 1, 2, 3];
const MONTH_OFFSETS = [0, 1, 2, 3];

export function HomeLauncher({ payload }: HomeLauncherProps) {
  const { nowParts } = useKioskState(payload.generatedAtIso);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const todayEvents = getEventsForDateKey(payload.events, nowParts.dateKey);
  const todayWeekday = getWeekdayFullName(
    getWeekdayIndexMondayFirst(nowParts.dateKey),
  );

  const handleCopy = async (path: string) => {
    try {
      const fullUrl = `${window.location.origin}${path}`;
      await navigator.clipboard.writeText(fullUrl);
      setCopiedPath(path);
      window.setTimeout(() => {
        setCopiedPath((prev) => (prev === path ? null : prev));
      }, 1800);
    } catch {
      // Clipboard might be unavailable in restricted contexts
    }
  };

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <TiluLogo size="lg" />
          <div className={styles.heroText}>
            <h1 className={styles.heading}>Tikkurilan lukion infonäytöt</h1>
            <p className={styles.lead}>
              <strong>
                {todayWeekday} {formatFinnishFullDate(nowParts.dateKey)}
              </strong>
              {" · "}
              Lukuvuosikalenteri ja Kiosk-näkymät
            </p>
          </div>
        </header>

        <section className={styles.section} aria-labelledby="live-heading">
          <div className={styles.sectionHeader}>
            <h2 id="live-heading" className={styles.sectionTitle}>
              Live-näkymä
            </h2>
            <span className={styles.sectionHint}>
              Kiosk-reititys: <code>/live</code> · 30 s sykli
            </span>
          </div>

          <div className={styles.liveCard}>
            <Link href="/live" className={styles.liveLink}>
              <div className={styles.liveMeta}>
                <span className={styles.liveBadge}>Animoitu Kiosk-näkymä</span>
                <span className={styles.routeTag}>/live</span>
              </div>
              <div className={styles.liveTitle}>
                Kuluva viikko, päivän nosto ja seuraava viikko
              </div>
              <p className={styles.liveDesc}>
                Korostaa kuluvan päivän, kierrättää viikon muut päivät
                lisätietoineen ja siirtyy seuraavaan viikkoon 30 sekunnin
                välein.
              </p>
            </Link>
            <button
              type="button"
              className={styles.liveCopyBtn}
              onClick={() => handleCopy("/live")}
              aria-label="Kopioi osoite /live"
            >
              {copiedPath === "/live" ? "Kopioitu!" : "Kopioi Kiosk-URL"}
            </button>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="weeks-heading">
          <div className={styles.sectionHeader}>
            <h2 id="weeks-heading" className={styles.sectionTitle}>
              Viikkonäkymät
            </h2>
            <span className={styles.sectionHint}>
              Kiosk-reititys: <code>/viikko#1</code>, <code>/viikko#2</code>…
            </span>
          </div>

          <div className={styles.cardGrid}>
            {WEEK_OFFSETS.map((offset) => {
              const mondayKey = getWeekStartDateKey(nowParts.dateKey, offset);
              const { week } = getIsoWeekInfo(mondayKey);
              const range = formatWeekRangeLabel(mondayKey, false);
              const href = `/viikko#${offset + 1}`;
              const label =
                offset === 0
                  ? "Kuluva viikko"
                  : offset === 1
                    ? "Seuraava viikko"
                    : `+${offset} viikkoa`;

              return (
                <div key={href} className={styles.navCard}>
                  <Link href={href} className={styles.navLink}>
                    <div className={styles.cardTop}>
                      <span
                        className={`${styles.cardBadge} ${
                          offset === 0 ? styles.cardBadgePrimary : ""
                        }`}
                      >
                        {label}
                      </span>
                      <span className={styles.routeTag}>{href}</span>
                    </div>
                    <div className={styles.cardTitle}>Viikko {week}</div>
                    <div className={`${styles.cardSub} tabular-nums`}>
                      {range}
                    </div>
                  </Link>
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={() => handleCopy(href)}
                    aria-label={`Kopioi osoite ${href}`}
                  >
                    {copiedPath === href ? "Kopioitu!" : "Kopioi Kiosk-URL"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className={styles.section} aria-labelledby="months-heading">
          <div className={styles.sectionHeader}>
            <h2 id="months-heading" className={styles.sectionTitle}>
              Kuukausinäkymät
            </h2>
            <span className={styles.sectionHint}>
              Kiosk-reititys: <code>/kuukausi#1</code>, <code>/kuukausi#2</code>
              …
            </span>
          </div>

          <div className={styles.cardGrid}>
            {MONTH_OFFSETS.map((offset) => {
              const { year, month } = getTargetYearMonth(
                nowParts.dateKey,
                offset,
              );
              const monthName = getMonthNameNominative(month);
              const href = `/kuukausi#${offset + 1}`;
              const label =
                offset === 0
                  ? "Kuluva kuukausi"
                  : offset === 1
                    ? "Seuraava kuukausi"
                    : `+${offset} kuukautta`;

              return (
                <div key={href} className={styles.navCard}>
                  <Link href={href} className={styles.navLink}>
                    <div className={styles.cardTop}>
                      <span
                        className={`${styles.cardBadge} ${
                          offset === 0 ? styles.cardBadgePrimary : ""
                        }`}
                      >
                        {label}
                      </span>
                      <span className={styles.routeTag}>{href}</span>
                    </div>
                    <div className={styles.cardTitle}>{monthName}</div>
                    <div className={`${styles.cardSub} tabular-nums`}>
                      {year}
                    </div>
                  </Link>
                  <button
                    type="button"
                    className={styles.copyBtn}
                    onClick={() => handleCopy(href)}
                    aria-label={`Kopioi osoite ${href}`}
                  >
                    {copiedPath === href ? "Kopioitu!" : "Kopioi Kiosk-URL"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section
          className={styles.todaySection}
          aria-labelledby="today-heading"
        >
          <div className={styles.sectionHeader}>
            <h2 id="today-heading" className={styles.sectionTitle}>
              Tänään kalenterissa
            </h2>
            <span className={styles.sectionHint}>
              Välimuisti (15 min) · {payload.events.length} tulevaa tapahtumaa
            </span>
          </div>

          {todayEvents.length === 0 ? (
            <p className={styles.noEventsToday}>
              Tälle päivälle ei ole merkitty kalenteritapahtumia.
            </p>
          ) : (
            <ul className={styles.todayList}>
              {todayEvents.map((ev) => (
                <li key={ev.id} className={styles.todayItem}>
                  <span className={`${styles.todayTime} tabular-nums`}>
                    {ev.allDay
                      ? "Koko päivä"
                      : ev.endTimeLabel
                        ? `${ev.startTimeLabel}–${ev.endTimeLabel}`
                        : ev.startTimeLabel}
                  </span>
                  <span className={styles.todayTitle}>{ev.title}</span>
                  {ev.location ? (
                    <span className={styles.todayLoc}>{ev.location}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>

        <footer className={styles.footer}>
          <div className={styles.footerBrand}>
            <a
              href="https://ktd.one"
              target="_blank"
              rel="noopener noreferrer"
              className={styles.footerBrandLink}
              aria-label="ktd.one"
            >
              <KtdLogo size="md" />
            </a>
            <span className={styles.footerCredit}>
              <strong>Kasatkin</strong>
            </span>
          </div>
          <div className={styles.footerLinks}>
            <span className={styles.footerContactLabel}>
              Vian sattuessa yhteystiedot:
            </span>
            <a href="mailto:hello@ktd.one" className={styles.footerLink}>
              hello@ktd.one
            </a>
          </div>
        </footer>
      </div>
    </main>
  );
}
