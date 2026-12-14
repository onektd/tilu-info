import {
  addDaysToDateKey,
  formatFinnishShortDate,
  formatWeekRangeLabel,
  getEnglishWeekdayFullName,
  getHelsinkiParts,
  getIsoWeekInfo,
  getWeekdayFullName,
  getWeekStartDateKey,
  parseDateKey,
} from "./date-utils";
import type {
  AromiDinerGroup,
  AromiLegendItem,
  AromiMealNutrientDish,
  AromiMenuDay,
  AromiPageInfoResponse,
  DietLabelInfo,
  DishNutrientInfo,
  LunchDayMenu,
  LunchDish,
  LunchMealLine,
  MealNutrientRow,
  MealNutrientsPayload,
  WeeklyLunchMenuPayload,
} from "./lunch-types";

export const FALLBACK_TIKKURILA_RESTAURANT_ID =
  "837ac1bb-f757-40a7-bd14-9722b89ab159";
export const FALLBACK_TIKKURILA_RESTAURANT_NAME = "Tikkurilan lukio";
export const TIKKURILA_RESTAURANT_UNIQUE_CODE = "TikkurilaKO";

export const AROMI_ALLOWED_PATHS = new Set<string>([
  "Common/Page/GetPageInfo",
  "GetRestaurantPublicDinerGroups",
  "Common/Restaurant/RestaurantMeals",
  "Common/Restaurant/GetRestaurentMealNutrients",
  "Common/Restaurant/Legends",
  "Legends",
]);

export function isAllowedAromiPath(path: string): boolean {
  const normalized = path.trim().replace(/^\/+/, "");
  return AROMI_ALLOWED_PATHS.has(normalized);
}

export function buildAromiProxyUrl(
  path: string,
  params?: Record<string, string | undefined>
): string {
  const normalized = path.trim().replace(/^\/+/, "");
  if (!isAllowedAromiPath(normalized)) {
    throw new Error(`Disallowed Aromi path: ${path}`);
  }
  const search = new URLSearchParams();
  search.set("path", normalized);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) {
        search.set(key, value);
      }
    }
  }
  return `/api/aromi?${search.toString()}`;
}

export const DEFAULT_DIETARY_LABELS: Record<string, DietLabelInfo> = {
  VEG: { code: "VEG", label: "Vegaaninen" },
  M: { code: "M", label: "Maidoton" },
  KM: { code: "KM", label: "Kananmunaton" },
  G: { code: "G", label: "Gluteeniton" },
  L: { code: "L", label: "Laktoositon" },
  VL: { code: "VL", label: "Vähälaktoosinen" },
  S: { code: "S", label: "Ei sisällä sianlihaa" },
};

export function buildDietaryLegendMap(
  legends?: AromiLegendItem[] | null
): Record<string, DietLabelInfo> {
  const map: Record<string, DietLabelInfo> = { ...DEFAULT_DIETARY_LABELS };
  if (!Array.isArray(legends)) return map;

  for (const item of legends) {
    const rawCode = (item.Code2 || item.Code || "").trim().toUpperCase();
    if (!rawCode) continue;
    const name = item.Name?.trim();
    const detail = item.Detail?.trim();
    const fallback = map[rawCode];
    map[rawCode] = {
      code: rawCode,
      label: name || fallback?.label || rawCode,
      ...(detail ? { detail } : fallback?.detail ? { detail: fallback.detail } : {}),
    };
  }
  return map;
}

export function getDietaryLabel(
  code: string,
  legends?: Record<string, DietLabelInfo>
): DietLabelInfo {
  const normalized = code.trim().toUpperCase();
  return (
    legends?.[normalized] ??
    DEFAULT_DIETARY_LABELS[normalized] ?? {
      code: normalized || code,
      label: code.trim(),
    }
  );
}

export function resolveTikkurilaRestaurant(
  pageInfo: AromiPageInfoResponse | null | undefined
): { id: string; name: string } {
  const restaurants = pageInfo?.Restaurants ?? [];
  const exactMatch = restaurants.find(
    (r) =>
      r.UniqueCode?.trim().toLowerCase() ===
        TIKKURILA_RESTAURANT_UNIQUE_CODE.toLowerCase() ||
      r.Code?.trim().toLowerCase() ===
        TIKKURILA_RESTAURANT_UNIQUE_CODE.toLowerCase()
  );
  if (exactMatch?.Id) {
    return {
      id: exactMatch.Id,
      name: exactMatch.Name?.trim() || FALLBACK_TIKKURILA_RESTAURANT_NAME,
    };
  }

  const nameMatch = restaurants.find((r) =>
    r.Name?.toLowerCase().includes("tikkurilan lukio")
  );
  if (nameMatch?.Id) {
    return {
      id: nameMatch.Id,
      name: nameMatch.Name?.trim() || FALLBACK_TIKKURILA_RESTAURANT_NAME,
    };
  }

  return {
    id: FALLBACK_TIKKURILA_RESTAURANT_ID,
    name: FALLBACK_TIKKURILA_RESTAURANT_NAME,
  };
}

export function selectStudentDinerGroup(
  groups: AromiDinerGroup[] | null | undefined
): AromiDinerGroup | null {
  if (!Array.isArray(groups) || groups.length === 0) return null;

  const lukioMatch = groups.find((g) => {
    const code = `${g.UniqueCode ?? ""} ${g.Code ?? ""} ${g.Name ?? ""}`.toLowerCase();
    return code.includes("lukio") || code.includes("opiskelija");
  });
  if (lukioMatch) return lukioMatch;

  const nonStaffMatch = groups.find((g) => {
    const text = `${g.UniqueCode ?? ""} ${g.Code ?? ""} ${g.Name ?? ""}`.toLowerCase();
    return !text.includes("henkilö") && !text.includes("staff");
  });
  return nonStaffMatch ?? groups[0];
}

export function parseDietaryTags(
  dietDetails?: string | null,
  dishDietDetails?: string | null
): string[] {
  const combined = [dietDetails, dishDietDetails]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .join(",");

  if (!combined) return [];

  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of combined.split(",")) {
    const tag = raw.trim();
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags;
}

/**
 * Computes UTC ISO bounds covering Monday 00:00:00 local Helsinki time through
 * Sunday 23:59:59.999 local Helsinki time for the week containing `mondayKey`.
 */
export function getHelsinkiWeekUtcBounds(mondayKey: string): {
  startIso: string;
  endIso: string;
} {
  const { year, month, day } = parseDateKey(mondayKey);
  const startUtc = new Date(Date.UTC(year, month - 1, day - 1, 21, 0, 0, 0));
  const endUtc = new Date(Date.UTC(year, month - 1, day + 6, 21, 59, 59, 999));
  return {
    startIso: startUtc.toISOString(),
    endIso: endUtc.toISOString(),
  };
}

function getMealSortPriority(mealName: string): number {
  const normalized = mealName.trim().toLowerCase();
  if (normalized === "lounas") return 0;
  if (normalized.includes("kasvis")) return 1;
  if (normalized.includes("lounas")) return 0;
  return 2;
}

function extractDateKey(day: AromiMenuDay): string | null {
  const candidate = day.DateOffset || day.Date;
  if (!candidate || typeof candidate !== "string") return null;
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(candidate.trim());
  return match ? match[1] : null;
}

export function normalizeWeeklyLunchMenu(
  rawDays: AromiMenuDay[] | null | undefined,
  nowDate: Date,
  meta: {
    weekOffset?: number;
    restaurantId?: string;
    restaurantName?: string;
    dinerGroupName?: string | null;
    dinerGroup?: AromiDinerGroup | null;
    dietLegends?: Record<string, DietLabelInfo>;
    usedFallback?: boolean;
    errorReason?: string;
  } = {}
): WeeklyLunchMenuPayload {
  const nowParts = getHelsinkiParts(nowDate);
  const mondayKey = getWeekStartDateKey(nowParts.dateKey, meta.weekOffset ?? 0);
  const { week } = getIsoWeekInfo(mondayKey);
  const weekRangeLabel = formatWeekRangeLabel(mondayKey, 4);

  const dayMap = new Map<string, AromiMenuDay>();
  if (Array.isArray(rawDays)) {
    for (const rawDay of rawDays) {
      const key = extractDateKey(rawDay);
      if (key) {
        dayMap.set(key, rawDay);
      }
    }
  }

  const days: LunchDayMenu[] = [];
  for (let idx = 0; idx < 5; idx++) {
    const dateKey = addDaysToDateKey(mondayKey, idx);
    const rawDay = dayMap.get(dateKey);

    const meals: LunchMealLine[] = [];
    if (rawDay && rawDay.IsDinerGroupAvailable !== false && Array.isArray(rawDay.Meals)) {
      const sortedMeals = [...rawDay.Meals].sort((a, b) => {
        const prioDiff =
          getMealSortPriority(a.MealName ?? "") -
          getMealSortPriority(b.MealName ?? "");
        if (prioDiff !== 0) return prioDiff;
        const idxDiff = (a.IndexNumber ?? 0) - (b.IndexNumber ?? 0);
        if (idxDiff !== 0) return idxDiff;
        return (a.MealName ?? "").localeCompare(b.MealName ?? "", "fi");
      });

      for (const rawMeal of sortedMeals) {
        const mealName = rawMeal.MealName?.trim();
        if (!mealName) continue;

        const rawDishes = Array.isArray(rawMeal.Dishes) ? rawMeal.Dishes : [];
        const sortedDishes = [...rawDishes].sort((a, b) => {
          const partDiff =
            (a.PartOfMealIndexNumber ?? a.DishIndexNumber ?? 0) -
            (b.PartOfMealIndexNumber ?? b.DishIndexNumber ?? 0);
          if (partDiff !== 0) return partDiff;
          return (a.DishIndexNumber ?? 0) - (b.DishIndexNumber ?? 0);
        });

        const dishes: LunchDish[] = [];
        for (const rawDish of sortedDishes) {
          const dishName = rawDish.DishName?.trim();
          if (!dishName) continue;
          dishes.push({
            id: rawDish.DishId || `${rawMeal.MealId}-${dishes.length}`,
            name: dishName,
            dietaryTags: parseDietaryTags(
              rawDish.DietDetails,
              rawDish.DishDietDetails
            ),
          });
        }

        if (dishes.length > 0) {
          meals.push({
            mealId: rawMeal.MealId,
            name: mealName,
            indexNumber: rawMeal.IndexNumber ?? 0,
            dishes,
          });
        }
      }
    }

    days.push({
      dateKey,
      dateOffset: rawDay?.DateOffset ?? null,
      weekdayIndex: idx,
      weekdayLabelFi: getWeekdayFullName(idx),
      weekdayLabelEn: getEnglishWeekdayFullName(idx),
      shortDateLabel: formatFinnishShortDate(dateKey),
      isToday: dateKey === nowParts.dateKey,
      isPast: dateKey < nowParts.dateKey,
      meals,
    });
  }

  return {
    generatedAtIso: nowDate.toISOString(),
    weekNumber: week,
    weekRangeLabel,
    mondayKey,
    restaurantId: meta.restaurantId ?? FALLBACK_TIKKURILA_RESTAURANT_ID,
    restaurantName: meta.restaurantName ?? FALLBACK_TIKKURILA_RESTAURANT_NAME,
    dinerGroupName: meta.dinerGroupName ?? null,
    dinerGroup: meta.dinerGroup ?? null,
    dietLegends: meta.dietLegends ?? { ...DEFAULT_DIETARY_LABELS },
    days,
    hasAnyMeals: days.some((d) => d.meals.length > 0),
    usedFallback: meta.usedFallback ?? false,
    ...(meta.errorReason ? { errorReason: meta.errorReason } : {}),
  };
}

function stripHtmlTags(raw: string): string {
  return raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export function parseMealNutrients(
  rawDishes: AromiMealNutrientDish[] | null | undefined,
  mealId: string,
  dateKey: string,
  fallbackDishNames: string[] = []
): MealNutrientsPayload {
  if (!Array.isArray(rawDishes)) {
    return { mealId, dateKey, dishes: [] };
  }

  const dishes: DishNutrientInfo[] = rawDishes.map((item, idx) => {
    const dishName =
      item.DishName?.trim() ||
      fallbackDishNames[idx]?.trim() ||
      `Ruokalaji ${idx + 1}`;
    const ingredients = item.IngredientName?.trim() || null;

    const nutrients: MealNutrientRow[] = [];
    if (Array.isArray(item.Nutrients)) {
      for (const entry of item.Nutrients) {
        const rawLabel = entry.NutrientWithPad ?? "";
        const label = stripHtmlTags(rawLabel);
        const value = (
          entry.NutrientWithUnitValue ||
          entry.NutrientWithUnit ||
          ""
        ).trim();
        if (!label || !value) continue;
        const isSubRow = /padding\s*:\s*8px/i.test(rawLabel);
        nutrients.push({ label, value, isSubRow });
      }
    }

    return { dishName, ingredients, nutrients };
  });

  return { mealId, dateKey, dishes };
}

export function formatMealNutritionForCopy(params: {
  restaurantName: string;
  mealName: string;
  weekdayLabelFi: string;
  shortDateLabel: string;
  dishes: DishNutrientInfo[];
}): string {
  const { restaurantName, mealName, weekdayLabelFi, shortDateLabel, dishes } =
    params;

  const lines: string[] = [
    `${restaurantName} – ${mealName} (${weekdayLabelFi} ${shortDateLabel})`,
  ];

  dishes.forEach((dish, index) => {
    lines.push("", `${index + 1}. ${dish.dishName}`);

    if (dish.nutrients.length > 0) {
      lines.push("Ravintosisältö (per 100 g):");
      for (let i = 0; i < dish.nutrients.length; i++) {
        const row = dish.nutrients[i];
        const nextRow = dish.nutrients[i + 1];

        if (
          row.label.toLowerCase() === "energia, kcal" &&
          nextRow?.label.toLowerCase() === "energia, kj"
        ) {
          lines.push(`- Energia: ${row.value} (${nextRow.value})`);
          i++;
          continue;
        }

        if (row.isSubRow) {
          lines.push(`- ${row.label}: ${row.value}`);
          continue;
        }

        const subParts: string[] = [];
        while (
          i + 1 < dish.nutrients.length &&
          dish.nutrients[i + 1].isSubRow
        ) {
          i++;
          const sub = dish.nutrients[i];
          subParts.push(`${sub.label} ${sub.value}`);
        }

        if (subParts.length > 0) {
          lines.push(`- ${row.label}: ${row.value} (${subParts.join(", ")})`);
        } else {
          lines.push(`- ${row.label}: ${row.value}`);
        }
      }
    } else {
      lines.push("Ravintosisältö: ei saatavilla");
    }

    if (dish.ingredients) {
      lines.push(`Ainesosat: ${dish.ingredients}`);
    }
  });

  lines.push(
    "",
    "Lähde: Vantti Oy / CGI Aromi (laskennallinen arvo per 100 g, muutokset mahdollisia)."
  );

  return lines.join("\n");
}
