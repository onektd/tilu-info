import { getHelsinkiParts, getWeekStartDateKey } from "./date-utils";
import {
  buildAromiProxyUrl,
  buildDietaryLegendMap,
  FALLBACK_TIKKURILA_RESTAURANT_ID,
  FALLBACK_TIKKURILA_RESTAURANT_NAME,
  getHelsinkiWeekUtcBounds,
  normalizeWeeklyLunchMenu,
  parseMealNutrients,
  resolveTikkurilaRestaurant,
  selectStudentDinerGroup,
} from "./lunch-parser";
import type {
  AromiDinerGroup,
  AromiLegendItem,
  AromiMealNutrientDish,
  AromiMenuDay,
  AromiPageInfoResponse,
  DietLabelInfo,
  MealNutrientsPayload,
  WeeklyLunchMenuPayload,
} from "./lunch-types";

const AROMI_PAGE_INFO_CURRENT_PAGE =
  "/VantaaAromieMenus/FI/Default/Vantti/TikkurilaKO/Page/Restaurant";
const AROMI_FI_CULTURE_ID = "4286d1a6-3f4d-469a-8219-a72d3e84b9f1";

const FETCH_TIMEOUT_MS = 10_000;
const MENU_CACHE_PREFIX = "tilu:lunch-menu:v2:";
const MENU_CACHE_TTL_MS = 3600 * 1000; // 1 hour
const NUTRIENT_CACHE_PREFIX = "tilu:lunch-nutrients:v1:";
const NUTRIENT_CACHE_TTL_MS = 86_400 * 1000; // 24 hours

interface CachedMenuEntry {
  cachedAt: number;
  payload: WeeklyLunchMenuPayload;
}

interface CachedNutrientEntry {
  cachedAt: number;
  payload: MealNutrientsPayload;
}

const memoryMenuCache = new Map<string, CachedMenuEntry>();
const memoryNutrientCache = new Map<string, CachedNutrientEntry>();
const inFlightMenuPromises = new Map<string, Promise<WeeklyLunchMenuPayload>>();

export function getHelsinkiMondayKeyForOffset(
  weekOffset: number = 0,
  now: Date = new Date()
): string {
  const parts = getHelsinkiParts(now);
  return getWeekStartDateKey(parts.dateKey, weekOffset);
}

export function getCurrentHelsinkiMondayKey(now: Date = new Date()): string {
  return getHelsinkiMondayKeyForOffset(0, now);
}

export function readCachedWeeklyLunchMenu(
  mondayKey: string = getCurrentHelsinkiMondayKey()
): WeeklyLunchMenuPayload | null {
  const now = Date.now();
  const mem = memoryMenuCache.get(mondayKey);
  if (mem && now - mem.cachedAt < MENU_CACHE_TTL_MS) {
    return mem.payload;
  }

  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${MENU_CACHE_PREFIX}${mondayKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedMenuEntry;
    if (
      !parsed ||
      typeof parsed.cachedAt !== "number" ||
      !parsed.payload ||
      now - parsed.cachedAt >= MENU_CACHE_TTL_MS
    ) {
      window.localStorage.removeItem(`${MENU_CACHE_PREFIX}${mondayKey}`);
      return null;
    }
    memoryMenuCache.set(mondayKey, parsed);
    return parsed.payload;
  } catch {
    return null;
  }
}

function writeCachedWeeklyLunchMenu(payload: WeeklyLunchMenuPayload): void {
  const entry: CachedMenuEntry = {
    cachedAt: Date.now(),
    payload,
  };
  memoryMenuCache.set(payload.mondayKey, entry);

  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${MENU_CACHE_PREFIX}${payload.mondayKey}`,
      JSON.stringify(entry)
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export async function resolveRestaurantInfoClient(
  fetchImpl: typeof fetch = fetch
): Promise<{
  id: string;
  name: string;
}> {
  try {
    const url = buildAromiProxyUrl("Common/Page/GetPageInfo", {
      currentpage: AROMI_PAGE_INFO_CURRENT_PAGE,
    });
    const res = await fetchImpl(url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) {
      throw new Error(`GetPageInfo failed with status ${res.status}`);
    }
    const data = (await res.json()) as AromiPageInfoResponse;
    return resolveTikkurilaRestaurant(data);
  } catch {
    return {
      id: FALLBACK_TIKKURILA_RESTAURANT_ID,
      name: FALLBACK_TIKKURILA_RESTAURANT_NAME,
    };
  }
}

async function fetchDinerGroupClient(
  restaurantId: string,
  startIso: string,
  endIso: string
): Promise<AromiDinerGroup | null> {
  const url = buildAromiProxyUrl("GetRestaurantPublicDinerGroups", {
    id: restaurantId,
    startDate: startIso,
    endDate: endIso,
  });

  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { Accept: "application/json" },
  });

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`GetRestaurantPublicDinerGroups failed with status ${res.status}`);
  }

  const groups = (await res.json()) as AromiDinerGroup[];
  return selectStudentDinerGroup(groups);
}

async function fetchLegendsClient(
  dinerGroup: AromiDinerGroup
): Promise<Record<string, DietLabelInfo>> {
  if (!dinerGroup.DietGroupId) {
    return buildDietaryLegendMap(null);
  }

  try {
    const url = buildAromiProxyUrl("Common/Restaurant/Legends", {
      orgcultureid: AROMI_FI_CULTURE_ID,
      DietgroupId: dinerGroup.DietGroupId,
    });

    const res = await fetch(url, {
      method: "POST",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        ...dinerGroup,
        SuitabilityDietIds: Array.isArray(dinerGroup.SuitabilityDietIds)
          ? dinerGroup.SuitabilityDietIds
          : [],
      }),
    });

    if (!res.ok) {
      return buildDietaryLegendMap(null);
    }

    const legends = (await res.json()) as AromiLegendItem[];
    return buildDietaryLegendMap(legends);
  } catch {
    return buildDietaryLegendMap(null);
  }
}

async function fetchRestaurantMealsClient(
  restaurantId: string,
  startIso: string,
  endIso: string,
  dinerGroup: AromiDinerGroup
): Promise<AromiMenuDay[]> {
  const url = buildAromiProxyUrl("Common/Restaurant/RestaurantMeals", {
    Id: restaurantId,
    StartDate: startIso,
    EndDate: endIso,
  });

  const payloadBody: AromiDinerGroup = {
    ...dinerGroup,
    SuitabilityDietIds: Array.isArray(dinerGroup.SuitabilityDietIds)
      ? dinerGroup.SuitabilityDietIds
      : [],
  };

  const res = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payloadBody),
  });

  if (res.status === 404) {
    return [];
  }
  if (!res.ok) {
    throw new Error(`RestaurantMeals failed with status ${res.status}`);
  }

  const text = await res.text();
  if (!text.trim()) return [];
  const parsed = JSON.parse(text) as unknown;
  return Array.isArray(parsed) ? (parsed as AromiMenuDay[]) : [];
}

export async function fetchWeeklyLunchMenuClient(
  weekOffset: number = 0
): Promise<WeeklyLunchMenuPayload> {
  const now = new Date();
  const mondayKey = getHelsinkiMondayKeyForOffset(weekOffset, now);
  const cached = readCachedWeeklyLunchMenu(mondayKey);
  if (cached) {
    return cached;
  }

  const existingInFlight = inFlightMenuPromises.get(mondayKey);
  if (existingInFlight) {
    return existingInFlight;
  }

  const promise = (async () => {
    const { startIso, endIso } = getHelsinkiWeekUtcBounds(mondayKey);

    try {
      const restaurant = await resolveRestaurantInfoClient();
      const dinerGroup = await fetchDinerGroupClient(
        restaurant.id,
        startIso,
        endIso
      );

      if (!dinerGroup) {
        const emptyPayload = normalizeWeeklyLunchMenu([], now, {
          weekOffset,
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          dinerGroupName: null,
          dinerGroup: null,
          usedFallback: false,
        });
        writeCachedWeeklyLunchMenu(emptyPayload);
        return emptyPayload;
      }

      const [rawDays, dietLegends] = await Promise.all([
        fetchRestaurantMealsClient(restaurant.id, startIso, endIso, dinerGroup),
        fetchLegendsClient(dinerGroup),
      ]);

      const payload = normalizeWeeklyLunchMenu(rawDays, now, {
        weekOffset,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        dinerGroupName: dinerGroup.Name ?? null,
        dinerGroup,
        dietLegends,
        usedFallback: false,
      });

      writeCachedWeeklyLunchMenu(payload);
      return payload;
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      return normalizeWeeklyLunchMenu([], now, {
        weekOffset,
        usedFallback: true,
        errorReason: reason,
      });
    } finally {
      inFlightMenuPromises.delete(mondayKey);
    }
  })();

  inFlightMenuPromises.set(mondayKey, promise);
  return promise;
}

export function readCachedMealNutrients(
  dateKey: string,
  mealId: string
): MealNutrientsPayload | null {
  const cacheKey = `${dateKey}::${mealId}`;
  const now = Date.now();
  const mem = memoryNutrientCache.get(cacheKey);
  if (mem && now - mem.cachedAt < NUTRIENT_CACHE_TTL_MS) {
    return mem.payload;
  }

  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${NUTRIENT_CACHE_PREFIX}${cacheKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedNutrientEntry;
    if (
      !parsed ||
      typeof parsed.cachedAt !== "number" ||
      !parsed.payload ||
      now - parsed.cachedAt >= NUTRIENT_CACHE_TTL_MS
    ) {
      window.localStorage.removeItem(`${NUTRIENT_CACHE_PREFIX}${cacheKey}`);
      return null;
    }
    memoryNutrientCache.set(cacheKey, parsed);
    return parsed.payload;
  } catch {
    return null;
  }
}

export async function fetchMealNutrientsClient(params: {
  restaurantId: string;
  dateKey: string;
  dateOffset: string | null;
  mealId: string;
  dinerGroup: AromiDinerGroup | null;
  dishNames: string[];
}): Promise<MealNutrientsPayload> {
  const { restaurantId, dateKey, dateOffset, mealId, dinerGroup, dishNames } =
    params;
  const cached = readCachedMealNutrients(dateKey, mealId);
  if (cached) return cached;

  const offsetStr = dateOffset || `${dateKey}T00:00:00+02:00`;
  const url = buildAromiProxyUrl("Common/Restaurant/GetRestaurentMealNutrients", {
    Id: restaurantId,
    StartDateOffset: offsetStr,
    EndDateOffset: offsetStr,
    orgCultureId: AROMI_FI_CULTURE_ID,
    showNutritional: "true",
    mealId,
  });

  const body: AromiDinerGroup | Record<string, never> = dinerGroup
    ? {
        ...dinerGroup,
        SuitabilityDietIds: Array.isArray(dinerGroup.SuitabilityDietIds)
          ? dinerGroup.SuitabilityDietIds
          : [],
      }
    : {};

  const res = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(body),
  });

  if (res.status === 404) {
    return { mealId, dateKey, dishes: [] };
  }
  if (!res.ok) {
    throw new Error(`GetRestaurentMealNutrients failed with status ${res.status}`);
  }

  const raw = (await res.json()) as AromiMealNutrientDish[];
  const payload = parseMealNutrients(raw, mealId, dateKey, dishNames);

  const cacheKey = `${dateKey}::${mealId}`;
  const entry: CachedNutrientEntry = { cachedAt: Date.now(), payload };
  memoryNutrientCache.set(cacheKey, entry);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        `${NUTRIENT_CACHE_PREFIX}${cacheKey}`,
        JSON.stringify(entry)
      );
    } catch {
      // Ignore storage errors
    }
  }

  return payload;
}
