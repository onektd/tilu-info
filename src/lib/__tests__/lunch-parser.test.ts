import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAromiProxyUrl,
  buildDietaryLegendMap,
  FALLBACK_TIKKURILA_RESTAURANT_ID,
  formatMealNutritionForCopy,
  getDietaryLabel,
  getHelsinkiWeekUtcBounds,
  isAllowedAromiPath,
  normalizeWeeklyLunchMenu,
  parseDietaryTags,
  parseMealNutrients,
  resolveTikkurilaRestaurant,
  selectStudentDinerGroup,
} from "../lunch-parser";
import {
  getHelsinkiMondayKeyForOffset,
  resolveRestaurantInfoClient,
} from "../lunch-service";
import type { AromiDinerGroup, AromiMenuDay } from "../lunch-types";

describe("resolveTikkurilaRestaurant", () => {
  it("resolves TikkurilaKO by UniqueCode", () => {
    const res = resolveTikkurilaRestaurant({
      Restaurants: [
        { Id: "other-id", Name: "Tikkurilan päiväkoti", UniqueCode: "TikkurilaPK" },
        { Id: "tiksi-id", Name: "Tikkurilan lukio", UniqueCode: "TikkurilaKO" },
      ],
    });
    assert.deepEqual(res, { id: "tiksi-id", name: "Tikkurilan lukio" });
  });

  it("falls back to hardcoded Tikkurila ID when missing", () => {
    const res = resolveTikkurilaRestaurant({ Restaurants: [] });
    assert.equal(res.id, FALLBACK_TIKKURILA_RESTAURANT_ID);
    assert.equal(res.name, "Tikkurilan lukio");
  });
});

describe("selectStudentDinerGroup", () => {
  it("prefers Lukio diner group over staff", () => {
    const groups: AromiDinerGroup[] = [
      { Id: "1", DinerGroupId: "dg-1", Name: "Henkilökunta", UniqueCode: "Staff" },
      { Id: "2", DinerGroupId: "dg-2", Name: "Lukio 2.aste", UniqueCode: "Lukio" },
    ];
    const selected = selectStudentDinerGroup(groups);
    assert.equal(selected?.DinerGroupId, "dg-2");
  });

  it("returns null for empty array", () => {
    assert.equal(selectStudentDinerGroup([]), null);
  });
});

describe("parseDietaryTags", () => {
  it("splits, trims, and deduplicates dietary tags", () => {
    assert.deepEqual(parseDietaryTags("VEG, M, KM, G, M", "L, G"), [
      "VEG",
      "M",
      "KM",
      "G",
      "L",
    ]);
  });

  it("returns empty array for null/empty", () => {
    assert.deepEqual(parseDietaryTags(null, ""), []);
  });
});

describe("buildDietaryLegendMap & getDietaryLabel", () => {
  it("maps standard Finnish kitchen codes and merges Aromi legends", () => {
    const map = buildDietaryLegendMap([
      {
        Code2: "VEG",
        Name: "Vegaani",
        Detail: "Vain kasvikunnan tuotteita.",
      },
    ]);
    assert.equal(getDietaryLabel("VEG", map).label, "Vegaani");
    assert.equal(getDietaryLabel("VEG", map).detail, "Vain kasvikunnan tuotteita.");
    assert.equal(getDietaryLabel("G", map).label, "Gluteeniton");
    assert.equal(getDietaryLabel("VL", map).label, "Vähälaktoosinen");
    assert.equal(getDietaryLabel("S", map).label, "Ei sisällä sianlihaa");
  });
});

describe("getHelsinkiWeekUtcBounds", () => {
  it("returns ISO UTC bounds spanning the week", () => {
    const { startIso, endIso } = getHelsinkiWeekUtcBounds("2026-12-14");
    assert.equal(startIso, "2026-12-13T21:00:00.000Z");
    assert.equal(endIso, "2026-12-20T21:59:59.999Z");
  });
});

describe("normalizeWeeklyLunchMenu", () => {
  it("places Lounas before Kasvislounas regardless of IndexNumber, sorts dishes, and marks today", () => {
    const rawDays: AromiMenuDay[] = [
      {
        Date: "2026-12-14T00:00:00",
        DateOffset: "2026-12-14T00:00:00+02:00",
        IsDinerGroupAvailable: true,
        Meals: [
          {
            MealId: "m-veg",
            MealName: "Kasvislounas",
            IndexNumber: 2,
            Dishes: [
              {
                DishId: "d-3",
                DishName: "Linssibolognese",
                PartOfMealIndexNumber: 1,
                DietDetails: "VEG, M, L",
              },
            ],
          },
          {
            MealId: "m-lounas",
            MealName: "Lounas",
            IndexNumber: 7,
            Dishes: [
              {
                DishId: "d-2",
                DishName: "Keitetty peruna",
                PartOfMealIndexNumber: 3,
                DietDetails: "VEG, M, G, L",
              },
              {
                DishId: "d-1",
                DishName: "Jauhelihakastike",
                PartOfMealIndexNumber: 1,
                DietDetails: "M, G, L",
              },
            ],
          },
        ],
      },
    ];

    const now = new Date("2026-12-15T08:00:00.000Z");
    const result = normalizeWeeklyLunchMenu(rawDays, now, {
      dinerGroupName: "Lukio 2.aste",
    });

    assert.equal(result.weekNumber, 51);
    assert.equal(result.mondayKey, "2026-12-14");
    assert.equal(result.days.length, 5);
    assert.equal(result.hasAnyMeals, true);

    assert.equal(result.days[0].dateKey, "2026-12-14");
    assert.equal(result.days[0].isPast, true);
    assert.equal(result.days[0].isToday, false);
    assert.equal(result.days[0].meals[0].name, "Lounas");
    assert.equal(result.days[0].meals[1].name, "Kasvislounas");
    assert.deepEqual(
      result.days[0].meals[0].dishes.map((d) => d.name),
      ["Jauhelihakastike", "Keitetty peruna"]
    );

    assert.equal(result.days[1].dateKey, "2026-12-15");
    assert.equal(result.days[1].isToday, true);
    assert.equal(result.days[1].meals.length, 0);
  });

  it("handles empty/holiday weeks gracefully", () => {
    const now = new Date("2026-12-15T08:00:00.000Z");
    const result = normalizeWeeklyLunchMenu([], now, {
      usedFallback: true,
      errorReason: "Network error",
    });
    assert.equal(result.days.length, 5);
    assert.equal(result.hasAnyMeals, false);
    assert.equal(result.usedFallback, true);
    assert.equal(result.errorReason, "Network error");
  });
});

describe("parseMealNutrients", () => {
  it("strips HTML labels, detects sub-rows, and pairs fallback dish names", () => {
    const parsed = parseMealNutrients(
      [
        {
          DishName: null,
          IngredientName: "peruna, vesi",
          Nutrients: [
            {
              NutrientWithPad: "<span>Energia, kcal</span>",
              NutrientWithUnitValue: "75 kcal",
            },
            {
              NutrientWithPad:
                "<span style='padding:8px;'><span>josta tyydyttynyttä</span></span>",
              NutrientWithUnitValue: "0,1 g",
            },
          ],
        },
      ],
      "meal-1",
      "2026-12-14",
      ["Keitetty peruna"]
    );

    assert.equal(parsed.dishes.length, 1);
    assert.equal(parsed.dishes[0].dishName, "Keitetty peruna");
    assert.equal(parsed.dishes[0].ingredients, "peruna, vesi");
    assert.deepEqual(parsed.dishes[0].nutrients, [
      { label: "Energia, kcal", value: "75 kcal", isSubRow: false },
      { label: "josta tyydyttynyttä", value: "0,1 g", isSubRow: true },
    ]);
  });
});

describe("resolveRestaurantInfoClient", () => {
  it("requests /api/aromi with Accept: application/json and falls back on HTTP 400", async () => {
    let seenUrl = "";
    let seenAccept: string | null = null;
    const mockFetch: typeof fetch = async (input, init) => {
      seenUrl = typeof input === "string" ? input : input.toString();
      const headers = new Headers(init?.headers);
      seenAccept = headers.get("Accept");
      return new Response("Bad Request", { status: 400 });
    };

    const result = await resolveRestaurantInfoClient(mockFetch);
    assert.ok(seenUrl.startsWith("/api/aromi?path=Common%2FPage%2FGetPageInfo"));
    assert.equal(seenAccept, "application/json");
    assert.deepEqual(result, {
      id: FALLBACK_TIKKURILA_RESTAURANT_ID,
      name: "Tikkurilan lukio",
    });
  });
});

describe("isAllowedAromiPath & buildAromiProxyUrl", () => {
  it("allows only allowlisted Aromi endpoints", () => {
    assert.equal(isAllowedAromiPath("Common/Page/GetPageInfo"), true);
    assert.equal(isAllowedAromiPath("/Common/Restaurant/RestaurantMeals"), true);
    assert.equal(isAllowedAromiPath("GetRestaurantPublicDinerGroups"), true);
    assert.equal(isAllowedAromiPath("Common/Restaurant/GetRestaurentMealNutrients"), true);
    assert.equal(isAllowedAromiPath("Common/Restaurant/Legends"), true);
    assert.equal(isAllowedAromiPath("Legends"), true);
    assert.equal(isAllowedAromiPath("../Admin/Secret"), false);
    assert.equal(isAllowedAromiPath("https://evil.example/api"), false);
  });

  it("builds /api/aromi URL with encoded path and query params", () => {
    const url = buildAromiProxyUrl("Common/Restaurant/RestaurantMeals", {
      Id: "abc-123",
      StartDate: "2026-12-14T00:00:00.000Z",
      Omitted: undefined,
    });
    assert.equal(
      url,
      "/api/aromi?path=Common%2FRestaurant%2FRestaurantMeals&Id=abc-123&StartDate=2026-12-14T00%3A00%3A00.000Z"
    );
  });

  it("throws when building a URL for a disallowed path", () => {
    assert.throws(() => buildAromiProxyUrl("Admin/DropTable"));
  });
});

describe("formatMealNutritionForCopy", () => {
  it("formats all dishes with combined energy/sub-rows and ingredients", () => {
    const formatted = formatMealNutritionForCopy({
      restaurantName: "Tikkurilan lukio",
      mealName: "Lounas",
      weekdayLabelFi: "Maanantai",
      shortDateLabel: "14.12.",
      dishes: [
        {
          dishName: "Jauhelihakastike",
          ingredients: "vesi, naudanjauheliha",
          nutrients: [
            { label: "Energia, kcal", value: "64 kcal", isSubRow: false },
            { label: "Energia, kJ", value: "268 kJ", isSubRow: false },
            { label: "Rasva", value: "1,9 g", isSubRow: false },
            { label: "josta tyydyttynyttä", value: "0,8 g", isSubRow: true },
            { label: "Proteiini", value: "5,3 g", isSubRow: false },
          ],
        },
        {
          dishName: "Keitetty peruna",
          ingredients: "peruna",
          nutrients: [
            { label: "Energia, kcal", value: "75 kcal", isSubRow: false },
          ],
        },
      ],
    });

    assert.equal(
      formatted,
      [
        "Tikkurilan lukio – Lounas (Maanantai 14.12.)",
        "",
        "1. Jauhelihakastike",
        "Ravintosisältö (per 100 g):",
        "- Energia: 64 kcal (268 kJ)",
        "- Rasva: 1,9 g (josta tyydyttynyttä 0,8 g)",
        "- Proteiini: 5,3 g",
        "Ainesosat: vesi, naudanjauheliha",
        "",
        "2. Keitetty peruna",
        "Ravintosisältö (per 100 g):",
        "- Energia, kcal: 75 kcal",
        "Ainesosat: peruna",
        "",
        "Lähde: Vantti Oy / CGI Aromi (laskennallinen arvo per 100 g, muutokset mahdollisia).",
      ].join("\n")
    );
  });
});

describe("multi-week offset & empty-week handling", () => {
  it("computes Monday keys and normalized week ranges for weekOffset 0, 1, 2", () => {
    const now = new Date("2026-12-15T08:00:00.000Z"); // Tue of week 51 (Mon 2026-12-14)
    assert.equal(getHelsinkiMondayKeyForOffset(0, now), "2026-12-14");
    assert.equal(getHelsinkiMondayKeyForOffset(1, now), "2026-12-21");
    assert.equal(getHelsinkiMondayKeyForOffset(2, now), "2026-12-28");

    const week1 = normalizeWeeklyLunchMenu([], now, {
      weekOffset: 1,
      usedFallback: false,
    });
    assert.equal(week1.mondayKey, "2026-12-21");
    assert.equal(week1.weekNumber, 52);
    assert.equal(week1.days[0].dateKey, "2026-12-21");
    assert.equal(week1.days[4].dateKey, "2026-12-25");
    assert.equal(week1.hasAnyMeals, false);
    assert.equal(week1.usedFallback, false);

    const week2 = normalizeWeeklyLunchMenu([], now, {
      weekOffset: 2,
      usedFallback: false,
    });
    assert.equal(week2.mondayKey, "2026-12-28");
    assert.equal(week2.weekNumber, 53);
    assert.equal(week2.days[0].dateKey, "2026-12-28");
    assert.equal(week2.days[4].dateKey, "2027-01-01");
    assert.equal(week2.hasAnyMeals, false);
    assert.equal(week2.usedFallback, false);
  });
});
