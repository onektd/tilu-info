"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  formatDateRangeLabel,
  formatWeekRangeLabel,
  getHelsinkiParts,
  getIsoWeekInfo,
  getWeekdayIndexMondayFirst,
  getWeekStartDateKey,
} from "@/lib/date-utils";
import {
  fetchWeeklyLunchMenuClient,
  getHelsinkiMondayKeyForOffset,
  readCachedWeeklyLunchMenu,
} from "@/lib/lunch-service";
import type {
  LunchDayMenu,
  LunchMealLine,
  WeeklyLunchMenuPayload,
} from "@/lib/lunch-types";
import { DayCard } from "@/components/DayCard/DayCard";
import { LunchMealList } from "@/components/LunchMealList/LunchMealList";
import { MealDetailModal } from "@/components/MealDetailModal/MealDetailModal";
import { StudentShell } from "@/components/StudentShell/StudentShell";
import { StudentSkeleton } from "@/components/StudentSkeleton/StudentSkeleton";
import styles from "./RuokalistatPage.module.css";

const AROMI_PUBLIC_URL =
  "https://aromimenu.cgisaas.fi/VantaaAromieMenus/FI/Default/Vantti/TikkurilaKO/Page/Restaurant";

const MIN_WEEK_OFFSET = 0;
const MAX_WEEK_OFFSET = 3;

function ChevronIcon({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "prev" ? (
        <path d="M9.75 3.75L5.5 8l4.25 4.25" />
      ) : (
        <path d="M6.25 3.75L10.5 8l-4.25 4.25" />
      )}
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6.5 3.5H3.5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3" />
      <path d="M9.5 2.5h4v4M13.5 2.5L7.5 8.5" />
    </svg>
  );
}

export function RuokalistatPage() {
  const [todayKey, setTodayKey] = useState(
    () => getHelsinkiParts(new Date()).dateKey
  );
  const defaultWeekOffset = getWeekdayIndexMondayFirst(todayKey) >= 5 ? 1 : 0;
  const [weekOffset, setWeekOffset] = useState(() =>
    getWeekdayIndexMondayFirst(getHelsinkiParts(new Date()).dateKey) >= 5 ? 1 : 0
  );
  const [showPastDays, setShowPastDays] = useState(false);
  const [menusByMonday, setMenusByMonday] = useState<
    Record<string, WeeklyLunchMenuPayload>
  >({});
  const [selectedMeal, setSelectedMeal] = useState<{
    meal: LunchMealLine;
    day: LunchDayMenu;
  } | null>(null);

  useEffect(() => {
    const sync = () => setTodayKey(getHelsinkiParts(new Date()).dateKey);
    const intervalId = window.setInterval(sync, 60_000);
    return () => window.clearInterval(intervalId);
  }, []);

  const mondayKey = getWeekStartDateKey(todayKey, weekOffset);
  const { week } = getIsoWeekInfo(mondayKey);
  const rangeLabel = formatWeekRangeLabel(mondayKey, 4);
  const menu = menusByMonday[mondayKey] ?? null;

  useEffect(() => {
    let cancelled = false;
    const targetMondayKey = getHelsinkiMondayKeyForOffset(weekOffset);

    (async () => {
      const cached = readCachedWeeklyLunchMenu(targetMondayKey);
      if (cached) {
        if (!cancelled) {
          setMenusByMonday((prev) =>
            prev[targetMondayKey] ? prev : { ...prev, [targetMondayKey]: cached }
          );
        }
        return;
      }

      const data = await fetchWeeklyLunchMenuClient(weekOffset);
      if (!cancelled) {
        setMenusByMonday((prev) => ({ ...prev, [data.mondayKey]: data }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [weekOffset]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedMeal) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      if (e.key === "ArrowLeft") {
        setWeekOffset((prev) => Math.max(MIN_WEEK_OFFSET, prev - 1));
      } else if (e.key === "ArrowRight") {
        setWeekOffset((prev) => Math.min(MAX_WEEK_OFFSET, prev + 1));
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedMeal]);

  const liveDays = menu
    ? menu.days.map((day) => ({
        ...day,
        isToday: day.dateKey === todayKey,
        isPast: day.dateKey < todayKey,
      }))
    : [];
  const upcomingOrTodayDays = liveDays.filter((day) => !day.isPast);
  const pastCount = liveDays.length - upcomingOrTodayDays.length;
  const canTogglePast =
    weekOffset === 0 && pastCount > 0 && upcomingOrTodayDays.length > 0;
  const visibleDays =
    canTogglePast && !showPastDays ? upcomingOrTodayDays : liveDays;

  const gridStyle = {
    "--day-count": visibleDays.length > 0 ? visibleDays.length : 5,
  } as CSSProperties;

  const displayedRangeLabel =
    visibleDays.length > 0 && visibleDays.length < liveDays.length
      ? formatDateRangeLabel(
          visibleDays[0].dateKey,
          visibleDays[visibleDays.length - 1].dateKey
        )
      : (menu?.weekRangeLabel ?? rangeLabel);

  const restaurantSubtitle = menu
    ? `${menu.restaurantName}${menu.dinerGroupName ? ` (${menu.dinerGroupName})` : ""}`
    : "Tikkurilan lukio (Lukio 2.aste)";

  return (
    <StudentShell activeTab="ruokalistat">
      <section className={styles.toolbar} aria-label="Ruokalistan viikkonavigaatio">
        <div className={styles.weekMeta}>
          <div className={styles.weekHeadingRow}>
            <h1 className={`${styles.weekTitle} tabular-nums`}>
              Viikko {menu?.weekNumber ?? week}
            </h1>
          </div>
          <p className={`${styles.weekRange} tabular-nums`}>
            {displayedRangeLabel} · {restaurantSubtitle}
          </p>
        </div>

        <div className={styles.controls}>

          {canTogglePast ? (
            <button
              type="button"
              className={styles.pastToggleBtn}
              onClick={() => setShowPastDays((prev) => !prev)}
              aria-pressed={showPastDays}
            >
              {showPastDays ? "Piilota menneet" : "Koko viikko"}
            </button>
          ) : null}

          <div
            className={styles.navSplitGroup}
            role="group"
            aria-label="Viikkonavigaatio"
          >
            <button
              type="button"
              className={`${styles.navBtn} ${styles.navBtnPrev}`}
              onClick={() =>
                setWeekOffset((w) => Math.max(MIN_WEEK_OFFSET, w - 1))
              }
              disabled={weekOffset <= MIN_WEEK_OFFSET}
              aria-label="Edellinen viikko"
            >
              <ChevronIcon direction="prev" />
            </button>
            <button
              type="button"
              className={`${styles.navBtn} ${styles.todayBtn}`}
              onClick={() => {
                setWeekOffset(defaultWeekOffset);
                setShowPastDays(false);
              }}
              disabled={weekOffset === defaultWeekOffset && !showPastDays}
              aria-label="Palaa kuluvaan päivään"
            >
              Tänään
            </button>
            <button
              type="button"
              className={`${styles.navBtn} ${styles.navBtnNext}`}
              onClick={() =>
                setWeekOffset((w) => Math.min(MAX_WEEK_OFFSET, w + 1))
              }
              disabled={weekOffset >= MAX_WEEK_OFFSET}
              aria-label="Seuraava viikko"
            >
              <ChevronIcon direction="next" />
            </button>
          </div>

          <a
            href={AROMI_PUBLIC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.openLink}
          >
            <span>Avaa Aromi</span>
            <ExternalLinkIcon />
          </a>
        </div>
      </section>

      {!menu ? (
        <StudentSkeleton variant="calendar" />
      ) : !menu.hasAnyMeals ? (
        <section className={styles.emptyState} aria-live="polite">
          <p className={styles.emptyTitle}>
            Ei julkaistua ruokalistaa tälle viikolle.
          </p>
          <p className={styles.emptySub}>
            {menu.usedFallback
              ? "Ruokalistan haku epäonnistui väliaikaisesti. Voit tarkistaa listan suoraan Aromista."
              : "Viikolla ei ole julkaistuja lounaspäiviä (esim. loma-aika tai tuleva viikko)."}
          </p>
        </section>
      ) : (
        <div className={styles.menuSheet}>
          <section
            className={styles.grid}
            style={gridStyle}
            aria-label={`Viikon ${menu.weekNumber} ruokalista`}
          >
            {visibleDays.map((day) => (
              <DayCard
                key={day.dateKey}
                surface="student"
                variant="column"
                dayName={day.weekdayLabelFi}
                shortDate={day.shortDateLabel}
                isToday={day.isToday}
                isPast={day.isPast}
                isEmpty={day.meals.length === 0}
                emptyText="Ei lounasta merkitty"
              >
                <LunchMealList
                  meals={day.meals}
                  dietLegends={menu.dietLegends}
                  surface="student"
                  singleDay={visibleDays.length === 1}
                  onSelectMeal={(meal) => setSelectedMeal({ meal, day })}
                />
              </DayCard>
            ))}
          </section>
        </div>
      )}

      <div className={styles.footnoteGroup}>
        <p className={styles.legend}>
          Merkinnät: VEG = Vegaaninen · M = Maidoton · KM = Kananmunaton · G =
          Gluteeniton · L = Laktoositon · VL = Vähälaktoosinen · S = Ei sisällä
          sianlihaa
        </p>

        <p className={styles.disclaimerText}>
          Ruokalistat, ruokavaliomerkinnät ja ravintoarvot perustuvat Vantti
          Oy:n julkiseen{" "}
          <a
            href={AROMI_PUBLIC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.disclaimerLink}
          >
            CGI Aromi
          </a>{" "}
          -palveluun ja esitetään sellaisenaan. Muutokset ovat mahdollisia –
          varmista vakavat allergiatiedot aina suoraan keittiöltä.{" "}
          <Link href="/ehdot" className={styles.disclaimerLink}>
            Käyttöehdot ja tietolähteet
          </Link>
          .
        </p>
      </div>

      {menu ? (
        <MealDetailModal
          meal={selectedMeal?.meal ?? null}
          day={selectedMeal?.day ?? null}
          restaurantId={menu.restaurantId}
          dinerGroup={menu.dinerGroup}
          dietLegends={menu.dietLegends}
          onClose={() => setSelectedMeal(null)}
        />
      ) : null}
    </StudentShell>
  );
}
