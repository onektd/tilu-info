"use client";

import { useState } from "react";
import Link from "next/link";
import type { CalendarPayload } from "@/lib/calendar-types";
import {
  buildLiveUrl,
  buildOffsetKioskUrl,
  DEFAULT_LIVE_CYCLE_SECONDS,
  formatFinnishFullDate,
  formatWeekRangeLabel,
  getEventsForDateKey,
  getIsoWeekInfo,
  getMonthNameNominative,
  getTargetYearMonth,
  getWeekStartDateKey,
  getWeekdayFullName,
  getWeekdayIndexMondayFirst,
  MAX_LIVE_CYCLE_SECONDS,
  MIN_LIVE_CYCLE_SECONDS,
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
const BORDER_PRESETS = [0, 16, 24, 48];
const CYCLE_PRESETS = [15, 30, 45, 60];

function clampBorder(raw: string): number {
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return Math.min(parsed, 240);
}

function clampCycle(raw: string): number {
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_LIVE_CYCLE_SECONDS;
  }
  return Math.min(
    Math.max(parsed, MIN_LIVE_CYCLE_SECONDS),
    MAX_LIVE_CYCLE_SECONDS
  );
}

interface BorderControlFieldProps {
  id: string;
  value: string;
  effectivePx: number;
  onChange: (next: string) => void;
}

function BorderControlField({
  id,
  value,
  effectivePx,
  onChange,
}: BorderControlFieldProps) {
  return (
    <div className={styles.generatorField}>
      <label htmlFor={id} className={styles.generatorLabel}>
        <span>
          Reunus (<code>border</code>)
        </span>
        <span className={styles.generatorRange}>0–240 px</span>
      </label>
      <div className={styles.generatorControlRow}>
        <div className={styles.generatorInputWrap}>
          <input
            id={id}
            type="number"
            min={0}
            max={240}
            step={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onBlur={() => onChange(String(effectivePx))}
            className={styles.generatorInput}
          />
          <span className={styles.generatorUnit}>px</span>
        </div>
        <div className={styles.presetRow}>
          {BORDER_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              className={`${styles.presetBtn} ${
                effectivePx === preset ? styles.presetBtnActive : ""
              }`}
              onClick={() => onChange(String(preset))}
            >
              {preset} px
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeLauncher({ payload }: HomeLauncherProps) {
  const { nowParts } = useKioskState(payload.generatedAtIso);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [borderInput, setBorderInput] = useState("0");
  const [cycleInput, setCycleInput] = useState(
    String(DEFAULT_LIVE_CYCLE_SECONDS)
  );
  const [weekBorderInput, setWeekBorderInput] = useState("0");
  const [monthBorderInput, setMonthBorderInput] = useState("0");

  const effectiveBorderPx = clampBorder(borderInput);
  const effectiveCycleSeconds = clampCycle(cycleInput);
  const effectiveWeekBorderPx = clampBorder(weekBorderInput);
  const effectiveMonthBorderPx = clampBorder(monthBorderInput);
  const liveHref = buildLiveUrl(effectiveBorderPx, effectiveCycleSeconds);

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
              Kiosk-reititys: <code>{liveHref}</code> · {effectiveCycleSeconds} s sykli
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={styles.liveGenerator}
              aria-label="Live-näkymän URL-generaattori"
            >
              <BorderControlField
                id="live-border-input"
                value={borderInput}
                effectivePx={effectiveBorderPx}
                onChange={setBorderInput}
              />

              <div className={styles.generatorField}>
                <label
                  htmlFor="live-cycle-input"
                  className={styles.generatorLabel}
                >
                  <span>
                    Syklin pituus (<code>cycle</code>)
                  </span>
                  <span className={styles.generatorRange}>
                    {MIN_LIVE_CYCLE_SECONDS}–{MAX_LIVE_CYCLE_SECONDS} s
                  </span>
                </label>
                <div className={styles.generatorControlRow}>
                  <div className={styles.generatorInputWrap}>
                    <input
                      id="live-cycle-input"
                      type="number"
                      min={MIN_LIVE_CYCLE_SECONDS}
                      max={MAX_LIVE_CYCLE_SECONDS}
                      step={5}
                      value={cycleInput}
                      onChange={(e) => setCycleInput(e.target.value)}
                      onBlur={() =>
                        setCycleInput(String(effectiveCycleSeconds))
                      }
                      className={styles.generatorInput}
                    />
                    <span className={styles.generatorUnit}>s</span>
                  </div>
                  <div className={styles.presetRow}>
                    {CYCLE_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`${styles.presetBtn} ${
                          effectiveCycleSeconds === preset
                            ? styles.presetBtnActive
                            : ""
                        }`}
                        onClick={() => setCycleInput(String(preset))}
                      >
                        {preset} s
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.liveCard}>
              <Link href={liveHref} className={styles.liveLink}>
                <div className={styles.liveMeta}>
                  <span className={styles.liveBadge}>Animoitu Kiosk-näkymä</span>
                  <span className={styles.routeTag}>{liveHref}</span>
                </div>
                <div className={styles.liveTitle}>
                  Kuluva viikko, päivän nosto ja seuraava viikko
                </div>
                <p className={styles.liveDesc}>
                  Korostaa kuluvan päivän, kierrättää viikon muut päivät
                  lisätietoineen ja siirtyy seuraavaan viikkoon{" "}
                  {effectiveCycleSeconds} sekunnin välein.
                </p>
              </Link>
              <button
                type="button"
                className={styles.liveCopyBtn}
                onClick={() => handleCopy(liveHref)}
                aria-label={`Kopioi osoite ${liveHref}`}
              >
                {copiedPath === liveHref ? "Kopioitu!" : "Kopioi Kiosk-URL"}
              </button>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="weeks-heading">
          <div className={styles.sectionHeader}>
            <h2 id="weeks-heading" className={styles.sectionTitle}>
              Viikkonäkymät
            </h2>
            <span className={styles.sectionHint}>
              Kiosk-reititys:{" "}
              <code>{buildOffsetKioskUrl("/viikko", 0, effectiveWeekBorderPx)}</code>
              ,{" "}
              <code>{buildOffsetKioskUrl("/viikko", 1, effectiveWeekBorderPx)}</code>
              …
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={`${styles.liveGenerator} ${styles.liveGeneratorSingle}`}
              aria-label="Viikkonäkymien reunusasetus"
            >
              <BorderControlField
                id="week-border-input"
                value={weekBorderInput}
                effectivePx={effectiveWeekBorderPx}
                onChange={setWeekBorderInput}
              />
            </div>

            <div className={styles.cardGrid}>
              {WEEK_OFFSETS.map((offset) => {
                const mondayKey = getWeekStartDateKey(nowParts.dateKey, offset);
                const { week } = getIsoWeekInfo(mondayKey);
                const range = formatWeekRangeLabel(mondayKey, false);
                const href = buildOffsetKioskUrl(
                  "/viikko",
                  offset,
                  effectiveWeekBorderPx
                );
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
          </div>
        </section>

        <section className={styles.section} aria-labelledby="months-heading">
          <div className={styles.sectionHeader}>
            <h2 id="months-heading" className={styles.sectionTitle}>
              Kuukausinäkymät
            </h2>
            <span className={styles.sectionHint}>
              Kiosk-reititys:{" "}
              <code>{buildOffsetKioskUrl("/kuukausi", 0, effectiveMonthBorderPx)}</code>
              ,{" "}
              <code>{buildOffsetKioskUrl("/kuukausi", 1, effectiveMonthBorderPx)}</code>
              …
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={`${styles.liveGenerator} ${styles.liveGeneratorSingle}`}
              aria-label="Kuukausinäkymien reunusasetus"
            >
              <BorderControlField
                id="month-border-input"
                value={monthBorderInput}
                effectivePx={effectiveMonthBorderPx}
                onChange={setMonthBorderInput}
              />
            </div>

            <div className={styles.cardGrid}>
              {MONTH_OFFSETS.map((offset) => {
                const { year, month } = getTargetYearMonth(
                  nowParts.dateKey,
                  offset
                );
                const monthName = getMonthNameNominative(month);
                const href = buildOffsetKioskUrl(
                  "/kuukausi",
                  offset,
                  effectiveMonthBorderPx
                );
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
