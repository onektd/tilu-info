"use client";

import { useEffect, useState } from "react";
import {
  formatMealNutritionForCopy,
  getDietaryLabel,
} from "@/lib/lunch-parser";
import {
  fetchMealNutrientsClient,
  readCachedMealNutrients,
} from "@/lib/lunch-service";
import type {
  AromiDinerGroup,
  DietLabelInfo,
  LunchDayMenu,
  LunchMealLine,
  MealNutrientsPayload,
} from "@/lib/lunch-types";
import { ModalDialog } from "@/components/ModalDialog/ModalDialog";
import styles from "./MealDetailModal.module.css";

interface MealDetailModalProps {
  meal: LunchMealLine | null;
  day: LunchDayMenu | null;
  restaurantId: string;
  restaurantName?: string;
  dinerGroup: AromiDinerGroup | null;
  dietLegends: Record<string, DietLabelInfo>;
  onClose: () => void;
}

export function MealDetailModal({
  meal,
  day,
  restaurantId,
  restaurantName = "Tikkurilan lukio",
  dinerGroup,
  dietLegends,
  onClose,
}: MealDetailModalProps) {
  const isOpen = Boolean(meal && day);
  const mealId = meal?.mealId ?? "";
  const dateKey = day?.dateKey ?? "";

  const [state, setState] = useState<{
    key: string;
    data: MealNutrientsPayload | null;
    error: boolean;
  }>({ key: "", data: null, error: false });
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const requestKey = isOpen ? `${dateKey}::${mealId}` : "";

  useEffect(() => {
    if (!isOpen || !meal || !day) return;

    let cancelled = false;
    (async () => {
      const cached = readCachedMealNutrients(day.dateKey, meal.mealId);
      if (cached) {
        if (!cancelled) {
          setState({ key: requestKey, data: cached, error: false });
        }
        return;
      }

      try {
        const data = await fetchMealNutrientsClient({
          restaurantId,
          dateKey: day.dateKey,
          dateOffset: day.dateOffset,
          mealId: meal.mealId,
          dinerGroup,
          dishNames: meal.dishes.map((d) => d.name),
        });
        if (!cancelled) {
          setState({ key: requestKey, data, error: false });
        }
      } catch {
        if (!cancelled) {
          setState({ key: requestKey, data: null, error: true });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, meal, day, restaurantId, dinerGroup, requestKey]);

  const isLoading = isOpen && state.key !== requestKey;
  const nutrientsData = state.key === requestKey ? state.data : null;
  const hasError = state.key === requestKey && state.error;
  const isCopied = copiedKey === requestKey && Boolean(requestKey);
  const canCopy = !isLoading && !hasError && Boolean(nutrientsData?.dishes.length);

  const handleCopyNutrition = async () => {
    if (!meal || !day || !nutrientsData) return;
    const text = formatMealNutritionForCopy({
      restaurantName,
      mealName: meal.name,
      weekdayLabelFi: day.weekdayLabelFi,
      shortDateLabel: day.shortDateLabel,
      dishes: nutrientsData.dishes,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(requestKey);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === requestKey ? null : prev));
      }, 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      title={meal?.name ?? ""}
      titleId="meal-detail-title"
      subtitle={
        day ? `${day.weekdayLabelFi} ${day.shortDateLabel}` : undefined
      }
      maxWidth="md"
    >
      {meal ? (
        <div className={styles.body}>
          <section className={styles.section} aria-label="Ruokalajit">
            <div className={styles.sectionHeader}>
              <h3 className={styles.sectionTitle}>Ruokalajit ja merkinnät</h3>
              <button
                type="button"
                className={`${styles.copyBtn} ${
                  isCopied ? styles.copyBtnDone : ""
                }`}
                onClick={handleCopyNutrition}
                disabled={!canCopy}
                aria-label="Kopioi koko aterian ravintosisältö leikepöydälle"
              >
                {isCopied ? (
                  <svg
                    className={styles.copyIcon}
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 4.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg
                    className={styles.copyIcon}
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect
                      x="5.5"
                      y="5.5"
                      width="8"
                      height="8"
                      rx="1.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M10.5 5.5V3.5C10.5 2.95 10.05 2.5 9.5 2.5H3.5C2.95 2.5 2.5 2.95 2.5 3.5V9.5C2.5 10.05 2.95 10.5 3.5 10.5H5.5"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                <span>{isCopied ? "Kopioitu!" : "Kopioi ravintosisältö"}</span>
              </button>
            </div>
            <ul className={styles.dishList}>
              {meal.dishes.map((dish, idx) => {
                const dishDetail = nutrientsData?.dishes[idx];
                return (
                  <li key={dish.id} className={styles.dishCard}>
                    <div className={styles.dishHeader}>
                      <span className={styles.dishName} lang="fi">
                        {dish.name}
                      </span>
                    </div>

                    {dish.dietaryTags.length > 0 ? (
                      <ul className={styles.dietList}>
                        {dish.dietaryTags.map((tag) => {
                          const info = getDietaryLabel(tag, dietLegends);
                          const isVeg = info.code === "VEG";
                          return (
                            <li
                              key={tag}
                              className={`${styles.dietChip} ${
                                isVeg ? styles.dietChipVeg : ""
                              }`}
                            >
                              <span className={styles.dietCode}>{tag}</span>
                              <span className={styles.dietSep}>–</span>
                              <span className={styles.dietLabel}>
                                {info.label}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}

                    {isLoading ? (
                      <div
                        className={styles.skeletonWrap}
                        aria-busy="true"
                        aria-label="Ladataan ravintoarvoja"
                      >
                        <div className={styles.skeletonLine} />
                        <div className={styles.skeletonTable} />
                      </div>
                    ) : hasError ? (
                      <p className={styles.mutedNote}>
                        Ravintoarvojen haku epäonnistui väliaikaisesti.
                      </p>
                    ) : dishDetail ? (
                      <div className={styles.detailBlock}>
                        {dishDetail.ingredients ? (
                          <div className={styles.ingredientsBox}>
                            <span className={styles.subHeading}>Ainesosat</span>
                            <p className={styles.ingredientsText} lang="fi">
                              {dishDetail.ingredients}
                            </p>
                          </div>
                        ) : null}

                        {dishDetail.nutrients.length > 0 ? (
                          <div className={styles.nutrientTableWrap}>
                            <span className={styles.subHeading}>
                              Ravintosisältö (per 100 g)
                            </span>
                            <table className={styles.nutrientTable}>
                              <tbody>
                                {dishDetail.nutrients.map((row, rIdx) => (
                                  <tr
                                    key={`${row.label}-${rIdx}`}
                                    className={
                                      row.isSubRow ? styles.subRow : undefined
                                    }
                                  >
                                    <th scope="row" className={styles.nutLabel}>
                                      {row.label}
                                    </th>
                                    <td
                                      className={`${styles.nutValue} tabular-nums`}
                                    >
                                      {row.value}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p className={styles.mutedNote}>
                            Ravintoarvoja ei ole julkaistu tälle ruokalajille.
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className={styles.mutedNote}>
                        Ravintoarvoja ei ole saatavilla.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className={styles.sourceFootnote}>
              Lähde: Vantti Oy / CGI Aromi (sellaisenaan, laskennallinen arvo
              per 100 g — varmista allergiatiedot aina keittiöltä).
            </p>
          </section>
        </div>
      ) : null}
    </ModalDialog>
  );
}
