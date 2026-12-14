import { getDietaryLabel } from "@/lib/lunch-parser";
import type { DietLabelInfo, LunchMealLine } from "@/lib/lunch-types";
import styles from "./LunchMealList.module.css";

interface LunchMealListProps {
  meals: LunchMealLine[];
  dietLegends?: Record<string, DietLabelInfo>;
  surface?: "student" | "kiosk";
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
  onSelectMeal,
}: LunchMealListProps) {
  return (
    <div
      className={`${styles.stack} ${
        surface === "kiosk" ? styles.surface_kiosk : styles.surface_student
      }`}
    >
      {meals.map((meal) => {
        const isVeg = isVegetarianLine(meal.name);
        const innerContent = (
          <>
            <header className={styles.mealHeader}>
              <span className={styles.mealTitleGroup}>
                <span
                  className={`${styles.mealDot} ${
                    isVeg ? styles.mealDotVeg : styles.mealDotStandard
                  }`}
                  aria-hidden="true"
                />
                <span className={styles.mealName} lang="fi">
                  {meal.name}
                </span>
              </span>
              {onSelectMeal ? (
                <span className={styles.chevron} aria-hidden="true">
                  ›
                </span>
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
                      {dish.dietaryTags.map((tag) => {
                        const info = getDietaryLabel(tag, dietLegends);
                        const isVegTag = info.code === "VEG";
                        const tooltipText = info.label;
                        return (
                          <span
                            key={tag}
                            className={`${styles.tag} ${
                              isVegTag ? styles.tagVeg : ""
                            }`}
                            title={tooltipText}
                            aria-label={`${tag} — ${tooltipText}`}
                            data-tooltip={tooltipText}
                          >
                            {tag}
                          </span>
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
              className={`${styles.mealCard} ${styles.mealCardInteractive}`}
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
            className={styles.mealCard}
            aria-label={meal.name}
          >
            {innerContent}
          </section>
        );
      })}
    </div>
  );
}
