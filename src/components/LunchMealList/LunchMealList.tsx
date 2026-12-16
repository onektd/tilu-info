import { Fragment } from "react";
import { getDietaryLabel } from "@/lib/lunch-parser";
import type { DietLabelInfo, LunchMealLine } from "@/lib/lunch-types";
import styles from "./LunchMealList.module.css";

interface LunchMealListProps {
  meals: LunchMealLine[];
  dietLegends?: Record<string, DietLabelInfo>;
  surface?: "student" | "kiosk";
  singleDay?: boolean;
  onSelectMeal?: (meal: LunchMealLine, anchorEl: HTMLElement) => void;
}

function isVegetarianLine(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.includes("kasvis") || lower.includes("veg");
}

export function LunchMealList({
  meals,
  dietLegends,
  surface = "student",
  singleDay = false,
  onSelectMeal,
}: LunchMealListProps) {
  return (
    <div
      className={[
        styles.stack,
        surface === "kiosk" ? styles.surface_kiosk : styles.surface_student,
        singleDay ? styles.stackSingleDay : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {meals.map((meal) => {
        const isVeg = isVegetarianLine(meal.name);
        const mealVariantClass = isVeg
          ? styles.mealCardVeg
          : styles.mealCardStandard;

        const innerContent = (
          <>
            <header className={styles.mealHeader}>
              <span
                className={`${styles.mealName} ${
                  isVeg ? styles.mealNameVeg : ""
                }`}
                lang="fi"
              >
                {meal.name}
              </span>
              {onSelectMeal ? (
                <span className={styles.mealHint}>Ravintoarvot</span>
              ) : null}
            </header>

            <ul className={styles.dishList}>
              {meal.dishes.map((dish) => (
                <li key={dish.id} className={styles.dishItem}>
                  <span className={styles.dishName} lang="fi">
                    {dish.name}
                  </span>
                  {dish.dietaryTags.length > 0 ? (
                    <div
                      className={styles.tagRow}
                      aria-label="Ruokavaliomerkinnät"
                    >
                      {dish.dietaryTags.map((tag, tagIdx) => {
                        const info = getDietaryLabel(tag, dietLegends);
                        const isVegTag = info.code === "VEG";
                        const tooltipText = info.label;
                        const prevIsVeg =
                          tagIdx > 0 &&
                          getDietaryLabel(
                            dish.dietaryTags[tagIdx - 1],
                            dietLegends
                          ).code === "VEG";
                        const showDot = tagIdx > 0 && !isVegTag && !prevIsVeg;

                        return (
                          <Fragment key={tag}>
                            {showDot ? (
                              <span
                                className={styles.tagDot}
                                aria-hidden="true"
                              >
                                ·
                              </span>
                            ) : null}
                            <span
                              className={`${styles.tag} ${
                                isVegTag ? styles.tagVeg : ""
                              }`}
                              title={tooltipText}
                              aria-label={`${tag} — ${tooltipText}`}
                              data-tooltip={tooltipText}
                            >
                              {tag}
                            </span>
                          </Fragment>
                        );
                      })}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        );

        if (onSelectMeal) {
          return (
            <button
              key={meal.mealId || meal.name}
              type="button"
              className={`${styles.mealCard} ${mealVariantClass} ${styles.mealCardInteractive}`}
              onClick={(e) => onSelectMeal(meal, e.currentTarget)}
              aria-label={`${meal.name}: näytä ravintoarvot ja ainesosat`}
            >
              {innerContent}
            </button>
          );
        }

        return (
          <section
            key={meal.mealId || meal.name}
            className={`${styles.mealCard} ${mealVariantClass}`}
            aria-label={meal.name}
          >
            {innerContent}
          </section>
        );
      })}
    </div>
  );
}
