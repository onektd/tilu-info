export interface AromiRestaurantItem {
  Id: string;
  Name?: string | null;
  Code?: string | null;
  UniqueCode?: string | null;
}

export interface AromiPageInfoResponse {
  Restaurants?: AromiRestaurantItem[] | null;
}

export interface AromiDinerGroup {
  Id: string;
  DinerGroupId: string;
  DietGroupId?: string | null;
  Name: string;
  Code?: string | null;
  UniqueCode?: string | null;
  RestaurantId?: string;
  SuitabilityDietIds?: string[] | null;
  [key: string]: unknown;
}

export interface AromiDish {
  DishId: string;
  DishName: string;
  DishIndexNumber?: number;
  PartOfMealIndexNumber?: number;
  DietDetails?: string | null;
  DishDietDetails?: string | null;
}

export interface AromiMeal {
  MealId: string;
  MealName: string;
  IndexNumber?: number;
  Dishes?: AromiDish[] | null;
}

export interface AromiMenuDay {
  MenuDate?: string | null;
  Date: string;
  DateOffset?: string | null;
  IsDinerGroupAvailable?: boolean;
  Meals?: AromiMeal[] | null;
}

export interface AromiLegendItem {
  Code2?: string | null;
  Code?: string | null;
  Name?: string | null;
  Detail?: string | null;
}

export interface AromiNutrientEntry {
  NutrientWithPad?: string | null;
  NutrientWithUnitValue?: string | null;
  NutrientWithUnit?: string | null;
  NutrientUnit?: string | null;
  FormatedNutritionValue?: string | null;
}

export interface AromiMealNutrientDish {
  DishName?: string | null;
  IngredientName?: string | null;
  DietDetails?: string | null;
  Nutrients?: AromiNutrientEntry[] | null;
}

export interface DietLabelInfo {
  code: string;
  label: string;
  detail?: string;
}

export interface LunchDish {
  id: string;
  name: string;
  dietaryTags: string[];
}

export interface LunchMealLine {
  mealId: string;
  name: string;
  indexNumber: number;
  dishes: LunchDish[];
}

export interface LunchDayMenu {
  dateKey: string;
  dateOffset: string | null;
  weekdayIndex: number;
  weekdayLabelFi: string;
  weekdayLabelEn: string;
  shortDateLabel: string;
  isToday: boolean;
  isPast: boolean;
  meals: LunchMealLine[];
}

export interface WeeklyLunchMenuPayload {
  generatedAtIso: string;
  weekNumber: number;
  weekRangeLabel: string;
  mondayKey: string;
  restaurantId: string;
  restaurantName: string;
  dinerGroupName: string | null;
  dinerGroup: AromiDinerGroup | null;
  dietLegends: Record<string, DietLabelInfo>;
  days: LunchDayMenu[];
  hasAnyMeals: boolean;
  usedFallback: boolean;
  errorReason?: string;
}

export interface MealNutrientRow {
  label: string;
  value: string;
  isSubRow: boolean;
}

export interface DishNutrientInfo {
  dishName: string;
  ingredients: string | null;
  nutrients: MealNutrientRow[];
}

export interface MealNutrientsPayload {
  mealId: string;
  dateKey: string;
  dishes: DishNutrientInfo[];
}
