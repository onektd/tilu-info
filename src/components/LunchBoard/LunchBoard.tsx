"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { getIsoWeekInfo, getWeekStartDateKey, formatWeekRangeLabel } from "@/lib/date-utils";
import {
  fetchWeeklyLunchMenuClient,
  readCachedWeeklyLunchMenu,
} from "@/lib/lunch-service";
import type { WeeklyLunchMenuPayload } from "@/lib/lunch-types";
import { useKioskState } from "@/lib/use-kiosk-clock";
import { BilingualText } from "@/components/BilingualText/BilingualText";
import { DayCard } from "@/components/DayCard/DayCard";
import { KioskFrame } from "@/components/KioskFrame/KioskFrame";
import { LunchMealList } from "@/components/LunchMealList/LunchMealList";
import styles from "./LunchBoard.module.css";

export function LunchBoard() {
  const [menu, setMenu] = useState<WeeklyLunchMenuPayload | null>(null);
  const { safeBorderPx, nowParts } = useKioskState(
    menu?.generatedAtIso ?? "2026-01-01T00:00:00.000Z"
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const cached = readCachedWeeklyLunchMenu();
      if (cached && !cancelled) {
        setMenu(cached);
        return;
      }
      const data = await fetchWeeklyLunchMenuClient();
      if (!cancelled) {
        setMenu(data);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const mondayKey = menu?.mondayKey ?? getWeekStartDateKey(nowParts.dateKey, 0);
  const weekNumber = menu?.weekNumber ?? getIsoWeekInfo(mondayKey).week;
  const weekRangeLabel =
    menu?.weekRangeLabel ?? formatWeekRangeLabel(mondayKey, 4);
  const gridStyle = {
    "--day-count": menu?.days.length ?? 5,
  } as CSSProperties;

  return (
    <KioskFrame
      safeBorderPx={safeBorderPx}
      title={<BilingualText fi="Ruokalista" en="Lunch Menu" />}
      subtitle={weekRangeLabel}
      badgeText={
        <BilingualText fi={`Viikko ${weekNumber}`} en={`Week ${weekNumber}`} />
      }
      nowParts={nowParts}
      usedFallbackCache={menu?.usedFallback ?? false}
      showHomeQr
    >
      <div className={styles.boardWrap}>
        {!menu ? (
          <div className={styles.emptyBoard} aria-busy="true">
            <p className={styles.emptyTitle}>
              <BilingualText
                fi="Ladataan ruokalistaa…"
                en="Loading lunch menu…"
              />
            </p>
          </div>
        ) : !menu.hasAnyMeals ? (
          <div className={styles.emptyBoard}>
            <p className={styles.emptyTitle}>
              <BilingualText
                fi="Tämän viikon ruokalistaa ei ole saatavilla"
                en="No lunch menu available for this week"
              />
            </p>
            <p className={styles.emptySub}>
              {menu.usedFallback ? (
                <BilingualText
                  fi="Tietojen haku Aromista epäonnistui väliaikaisesti"
                  en="Temporary error fetching menu from Aromi"
                />
              ) : (
                <BilingualText
                  fi="Viikolla ei ole julkaistuja lounaspäiviä"
                  en="No lunch days published for this week"
                />
              )}
            </p>
          </div>
        ) : (
          <section
            className={styles.grid}
            style={gridStyle}
            aria-label={`Viikon ${weekNumber} ruokalista / Week ${weekNumber} lunch menu`}
          >
            {menu.days.map((day) => {
              const isToday = day.dateKey === nowParts.dateKey;
              const isPast = day.dateKey < nowParts.dateKey;
              return (
                <DayCard
                  key={day.dateKey}
                  surface="kiosk"
                  variant="column"
                  dayName={day.weekdayLabelFi}
                  dayNameEn={day.weekdayLabelEn}
                  shortDate={day.shortDateLabel}
                  isToday={isToday}
                  isPast={isPast}
                  bilingual
                  autoScroll={{ resetKey: day.dateKey }}
                  isEmpty={day.meals.length === 0}
                  emptyText={
                    <BilingualText
                      fi="Ei lounasta merkitty"
                      en="No lunch scheduled"
                    />
                  }
                >
                  <LunchMealList
                    meals={day.meals}
                    dietLegends={menu.dietLegends}
                    surface="kiosk"
                  />
                </DayCard>
              );
            })}
          </section>
        )}
      </div>
    </KioskFrame>
  );
}
