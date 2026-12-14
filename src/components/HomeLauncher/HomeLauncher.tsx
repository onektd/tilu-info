"use client";

import { useState } from "react";
import Link from "next/link";
import type { CalendarPayload } from "@/lib/calendar-types";
import {
  buildKansliaUrl,
  buildKioskMiscUrl,
  buildLiveUrl,
  buildOffsetKioskUrl,
  DEFAULT_LIVE_CYCLE_SECONDS,
  formatFinnishFullDate,
  formatWeekRangeLabel,
  getEnglishMonthName,
  getEnglishWeekdayFullName,
  getEventsForDateKey,
  getIsoWeekInfo,
  getTargetYearMonth,
  getWeekdayIndexMondayFirst,
  getWeekStartDateKey,
  getWeekendDayFlags,
  MAX_LIVE_CYCLE_SECONDS,
  MIN_LIVE_CYCLE_SECONDS,
} from "@/lib/date-utils";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { Badge } from "@/components/Badge/Badge";
import { formatTimeLabel } from "@/components/calendar-ui";
import { SiteFooter } from "@/components/SiteFooter/SiteFooter";
import { TiluLogo } from "@/components/TiluLogo/TiluLogo";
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
          Border (<code>border</code>)
        </span>
        <span className={`${styles.generatorRange} tabular-nums`}>0–240 px</span>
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
            className={`${styles.generatorInput} tabular-nums`}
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
              } tabular-nums`}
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

interface FadeInControlFieldProps {
  enabled: boolean;
  onChange: (next: boolean) => void;
}

function FadeInControlField({ enabled, onChange }: FadeInControlFieldProps) {
  return (
    <div className={styles.generatorField}>
      <div className={styles.generatorLabel}>
        <span>
          Fade-in intro (<code>fadein</code>)
        </span>
        <span className={styles.generatorRange}>KTD draw reveal</span>
      </div>
      <div className={styles.generatorControlRow}>
        <div
          className={styles.presetRow}
          role="group"
          aria-label="Fade-in intro"
        >
          <button
            type="button"
            className={`${styles.presetBtn} ${
              !enabled ? styles.presetBtnActive : ""
            }`}
            aria-pressed={!enabled}
            onClick={() => onChange(false)}
          >
            Off
          </button>
          <button
            type="button"
            className={`${styles.presetBtn} ${
              enabled ? styles.presetBtnActive : ""
            }`}
            aria-pressed={enabled}
            onClick={() => onChange(true)}
          >
            On (?fadein=true)
          </button>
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
  const [liveFadeIn, setLiveFadeIn] = useState(false);
  const [weekBorderInput, setWeekBorderInput] = useState("0");
  const [weekFadeIn, setWeekFadeIn] = useState(false);
  const [monthBorderInput, setMonthBorderInput] = useState("0");
  const [monthFadeIn, setMonthFadeIn] = useState(false);
  const [kansliaBorderInput, setKansliaBorderInput] = useState("0");
  const [kansliaFadeIn, setKansliaFadeIn] = useState(false);
  const [miscBorderInput, setMiscBorderInput] = useState("0");
  const [miscFadeIn, setMiscFadeIn] = useState(false);

  const effectiveBorderPx = clampBorder(borderInput);
  const effectiveCycleSeconds = clampCycle(cycleInput);
  const effectiveWeekBorderPx = clampBorder(weekBorderInput);
  const effectiveMonthBorderPx = clampBorder(monthBorderInput);
  const effectiveKansliaBorderPx = clampBorder(kansliaBorderInput);
  const effectiveMiscBorderPx = clampBorder(miscBorderInput);
  const liveHref = buildLiveUrl(
    effectiveBorderPx,
    effectiveCycleSeconds,
    liveFadeIn
  );
  const kansliaHref = buildKansliaUrl(effectiveKansliaBorderPx, kansliaFadeIn);
  const miscHref = buildKioskMiscUrl(effectiveMiscBorderPx, miscFadeIn);

  const todayEvents = getEventsForDateKey(payload.events, nowParts.dateKey);
  const upcomingEventsCount = payload.events.filter(
    (ev) => ev.endDateKey >= nowParts.dateKey
  ).length;
  const todayWeekday = getEnglishWeekdayFullName(
    getWeekdayIndexMondayFirst(nowParts.dateKey)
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
            <h1 className={styles.heading}>General Realtime Info Display</h1>
            <p className={styles.lead}>
              <strong className={`${styles.leadDate} tabular-nums`}>
                {todayWeekday} {formatFinnishFullDate(nowParts.dateKey)}
              </strong>
              {" · "}
              General Realtime Info Display developed by{" "}
              <a
                href="https://ktd.one"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.heroLink}
              >
                ktd.one
              </a>{" "}
              for Tikkurilan lukio.
            </p>
          </div>
        </header>

        <section className={styles.section} aria-labelledby="live-heading">
          <div className={styles.sectionHeader}>
            <h2 id="live-heading" className={styles.sectionTitle}>
              Live View
            </h2>
            <span className={`${styles.sectionHint} tabular-nums`}>
              Kiosk route: <code>{liveHref}</code> · {effectiveCycleSeconds} s
              cycle
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={`${styles.liveGenerator} ${styles.liveGeneratorTriple}`}
              aria-label="Live view URL generator"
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
                    Cycle duration (<code>cycle</code>)
                  </span>
                  <span className={`${styles.generatorRange} tabular-nums`}>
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
                      className={`${styles.generatorInput} tabular-nums`}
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
                        } tabular-nums`}
                        onClick={() => setCycleInput(String(preset))}
                      >
                        {preset} s
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <FadeInControlField
                enabled={liveFadeIn}
                onChange={setLiveFadeIn}
              />
            </div>

            <div className={styles.liveCard}>
              <Link href={liveHref} prefetch={false} className={styles.liveLink}>
                <div className={styles.liveMeta}>
                  <Badge
                    variant="brandSolid"
                    size="xs"
                    radiusLevel="pill"
                    pulseDot
                  >
                    Animated Kiosk View
                  </Badge>
                  <span className={styles.routeTag}>{liveHref}</span>
                </div>
                <div className={styles.liveTitle}>
                  Current week, today&apos;s spotlight, and next week
                </div>
                <p className={`${styles.liveDesc} tabular-nums`}>
                  Highlights today, cycles through the rest of the week with
                  extra details, and transitions to next week every{" "}
                  {effectiveCycleSeconds} seconds.
                </p>
              </Link>
              <button
                type="button"
                className={`${styles.liveCopyBtn} ${
                  copiedPath === liveHref ? styles.copyBtnDone : ""
                }`}
                onClick={() => handleCopy(liveHref)}
                aria-label={`Copy URL ${liveHref}`}
              >
                {copiedPath === liveHref ? "Copied!" : "Copy Kiosk URL"}
              </button>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="weeks-heading">
          <div className={styles.sectionHeader}>
            <h2 id="weeks-heading" className={styles.sectionTitle}>
              Week Views
            </h2>
            <span className={styles.sectionHint}>
              Kiosk route:{" "}
              <code>
                {buildOffsetKioskUrl(
                  "/kiosk/viikko",
                  0,
                  effectiveWeekBorderPx,
                  weekFadeIn
                )}
              </code>
              ,{" "}
              <code>
                {buildOffsetKioskUrl(
                  "/kiosk/viikko",
                  1,
                  effectiveWeekBorderPx,
                  weekFadeIn
                )}
              </code>
              …
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={styles.liveGenerator}
              aria-label="Week views URL settings"
            >
              <BorderControlField
                id="week-border-input"
                value={weekBorderInput}
                effectivePx={effectiveWeekBorderPx}
                onChange={setWeekBorderInput}
              />
              <FadeInControlField
                enabled={weekFadeIn}
                onChange={setWeekFadeIn}
              />
            </div>

            <div className={styles.cardGrid}>
              {WEEK_OFFSETS.map((offset) => {
                const mondayKey = getWeekStartDateKey(nowParts.dateKey, offset);
                const { week } = getIsoWeekInfo(mondayKey);
                const { maxDayIndex } = getWeekendDayFlags(
                  payload.events,
                  mondayKey,
                  offset === 0 ? nowParts.dateKey : undefined
                );
                const range = formatWeekRangeLabel(mondayKey, maxDayIndex);
                const href = buildOffsetKioskUrl(
                  "/kiosk/viikko",
                  offset,
                  effectiveWeekBorderPx,
                  weekFadeIn
                );
                const label =
                  offset === 0
                    ? "Current week"
                    : offset === 1
                      ? "Next week"
                      : `+${offset} weeks`;

                return (
                  <div key={href} className={styles.navCard}>
                    <Link href={href} prefetch={false} className={styles.navLink}>
                      <div className={styles.cardTop}>
                        <Badge
                          variant={offset === 0 ? "brand" : "neutral"}
                          size="xs"
                          radiusLevel="pill"
                        >
                          {label}
                        </Badge>
                        <span className={styles.routeTag}>{href}</span>
                      </div>
                      <div className={`${styles.cardTitle} tabular-nums`}>
                        Week {week}
                      </div>
                      <div className={`${styles.cardSub} tabular-nums`}>
                        {range}
                      </div>
                    </Link>
                    <button
                      type="button"
                      className={`${styles.copyBtn} ${
                        copiedPath === href ? styles.copyBtnDone : ""
                      }`}
                      onClick={() => handleCopy(href)}
                      aria-label={`Copy URL ${href}`}
                    >
                      {copiedPath === href ? "Copied!" : "Copy Kiosk URL"}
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
              Month Views
            </h2>
            <span className={styles.sectionHint}>
              Kiosk route:{" "}
              <code>
                {buildOffsetKioskUrl(
                  "/kiosk/kuukausi",
                  0,
                  effectiveMonthBorderPx,
                  monthFadeIn
                )}
              </code>
              ,{" "}
              <code>
                {buildOffsetKioskUrl(
                  "/kiosk/kuukausi",
                  1,
                  effectiveMonthBorderPx,
                  monthFadeIn
                )}
              </code>
              …
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={styles.liveGenerator}
              aria-label="Month views URL settings"
            >
              <BorderControlField
                id="month-border-input"
                value={monthBorderInput}
                effectivePx={effectiveMonthBorderPx}
                onChange={setMonthBorderInput}
              />
              <FadeInControlField
                enabled={monthFadeIn}
                onChange={setMonthFadeIn}
              />
            </div>

            <div className={styles.cardGrid}>
              {MONTH_OFFSETS.map((offset) => {
                const { year, month } = getTargetYearMonth(
                  nowParts.dateKey,
                  offset
                );
                const monthName = getEnglishMonthName(month);
                const href = buildOffsetKioskUrl(
                  "/kiosk/kuukausi",
                  offset,
                  effectiveMonthBorderPx,
                  monthFadeIn
                );
                const label =
                  offset === 0
                    ? "Current month"
                    : offset === 1
                      ? "Next month"
                      : `+${offset} months`;

                return (
                  <div key={href} className={styles.navCard}>
                    <Link href={href} prefetch={false} className={styles.navLink}>
                      <div className={styles.cardTop}>
                        <Badge
                          variant={offset === 0 ? "brand" : "neutral"}
                          size="xs"
                          radiusLevel="pill"
                        >
                          {label}
                        </Badge>
                        <span className={styles.routeTag}>{href}</span>
                      </div>
                      <div className={styles.cardTitle}>{monthName}</div>
                      <div className={`${styles.cardSub} tabular-nums`}>
                        {year}
                      </div>
                    </Link>
                    <button
                      type="button"
                      className={`${styles.copyBtn} ${
                        copiedPath === href ? styles.copyBtnDone : ""
                      }`}
                      onClick={() => handleCopy(href)}
                      aria-label={`Copy URL ${href}`}
                    >
                      {copiedPath === href ? "Copied!" : "Copy Kiosk URL"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="kanslia-heading">
          <div className={styles.sectionHeader}>
            <h2 id="kanslia-heading" className={styles.sectionTitle}>
              Kanslia / School Office
            </h2>
            <span className={styles.sectionHint}>
              Kiosk route: <code>{kansliaHref}</code>
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={styles.liveGenerator}
              aria-label="Kanslia URL settings"
            >
              <BorderControlField
                id="kanslia-border-input"
                value={kansliaBorderInput}
                effectivePx={effectiveKansliaBorderPx}
                onChange={setKansliaBorderInput}
              />
              <FadeInControlField
                enabled={kansliaFadeIn}
                onChange={setKansliaFadeIn}
              />
            </div>

            <div className={styles.liveCard}>
              <Link href={kansliaHref} prefetch={false} className={styles.liveLink}>
                <div className={styles.liveMeta}>
                  <Badge
                    variant="brandSolid"
                    size="xs"
                    radiusLevel="pill"
                    pulseDot
                  >
                    Auto-Updated Info
                  </Badge>
                  <span className={styles.routeTag}>{kansliaHref}</span>
                </div>
                <div className={styles.liveTitle}>
                  Secretaries&apos; contacts &amp; opening hours
                </div>
                <p className={styles.liveDesc}>
                  Fetches secretaries automatically from vantaa.fi and detects
                  normal vs. exam week (päättöviikko) hours from the school
                  calendar.
                </p>
              </Link>
              <button
                type="button"
                className={`${styles.liveCopyBtn} ${
                  copiedPath === kansliaHref ? styles.copyBtnDone : ""
                }`}
                onClick={() => handleCopy(kansliaHref)}
                aria-label={`Copy URL ${kansliaHref}`}
              >
                {copiedPath === kansliaHref ? "Copied!" : "Copy Kiosk URL"}
              </button>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="misc-heading">
          <div className={styles.sectionHeader}>
            <h2 id="misc-heading" className={styles.sectionTitle}>
              Ruokalista / Lunch Menu
            </h2>
            <span className={styles.sectionHint}>
              Kiosk route: <code>{miscHref}</code>
            </span>
          </div>

          <div className={styles.sectionGroup}>
            <div
              className={styles.liveGenerator}
              aria-label="Lunch menu URL settings"
            >
              <BorderControlField
                id="misc-border-input"
                value={miscBorderInput}
                effectivePx={effectiveMiscBorderPx}
                onChange={setMiscBorderInput}
              />
              <FadeInControlField
                enabled={miscFadeIn}
                onChange={setMiscFadeIn}
              />
            </div>

            <div className={styles.liveCard}>
              <Link href={miscHref} prefetch={false} className={styles.liveLink}>
                <div className={styles.liveMeta}>
                  <Badge
                    variant="brandSolid"
                    size="xs"
                    radiusLevel="pill"
                    pulseDot
                  >
                    Auto-Updated Info
                  </Badge>
                  <span className={styles.routeTag}>{miscHref}</span>
                </div>
                <div className={styles.liveTitle}>
                  Weekly school lunch menu (Ma–Pe)
                </div>
                <p className={styles.liveDesc}>
                  Fetches the weekly lunch menu from CGI Aromi for Tikkurilan
                  lukio and highlights today&apos;s meals.
                </p>
              </Link>
              <button
                type="button"
                className={`${styles.liveCopyBtn} ${
                  copiedPath === miscHref ? styles.copyBtnDone : ""
                }`}
                onClick={() => handleCopy(miscHref)}
                aria-label={`Copy URL ${miscHref}`}
              >
                {copiedPath === miscHref ? "Copied!" : "Copy Kiosk URL"}
              </button>
            </div>
          </div>
        </section>

        <section
          className={styles.todaySection}
          aria-labelledby="today-heading"
        >
          <div className={styles.sectionHeader}>
            <h2 id="today-heading" className={styles.sectionTitle}>
              Today on the Calendar
            </h2>
            <span className={`${styles.sectionHint} tabular-nums`}>
              Cache (15 min) · {upcomingEventsCount} upcoming events
            </span>
          </div>

          {todayEvents.length === 0 ? (
            <p className={styles.noEventsToday}>
              No calendar events scheduled for today.
            </p>
          ) : (
            <ul className={styles.todayList}>
              {todayEvents.map((ev) => {
                const time = formatTimeLabel(ev, nowParts.dateKey);
                return (
                  <li key={ev.id} className={styles.todayItem}>
                    {time.isAllDay ? (
                      <span className={styles.todayTimeWrap}>
                        <Badge variant="neutral" size="xs" radiusLevel="pill">
                          {time.en}
                        </Badge>
                      </span>
                    ) : (
                      <span className={`${styles.todayTime} tabular-nums`}>
                        {time.en}
                      </span>
                    )}
                    <span className={styles.todayTitle} lang="fi">
                      {ev.title}
                    </span>
                    {ev.location ? (
                      <span className={styles.todayLoc} lang="fi">
                        {ev.location}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <SiteFooter variant="launcher" />
      </div>
    </main>
  );
}
