import assert from "node:assert/strict";
import test from "node:test";
import {
  CATEGORY_LABELS,
  CATEGORY_LABELS_FI,
  formatOffsetBadgeLabel,
  formatTimeLabel,
  getEventStatuses,
  getStaffDensity,
  translateRoleToEn,
} from "../../components/calendar-ui";
import type { CalendarEvent, EventCategory } from "../calendar-types";
import type { HelsinkiParts } from "../date-utils";

function makeEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: overrides.id ?? "ev-1",
    title: overrides.title ?? "Testitapahtuma",
    startDateKey: overrides.startDateKey ?? "2026-12-09",
    endDateKey: overrides.endDateKey ?? "2026-12-09",
    startIso: overrides.startIso ?? "2026-12-09T08:00:00.000Z",
    endIso: overrides.endIso ?? "2026-12-09T09:00:00.000Z",
    startTimeLabel:
      overrides.startTimeLabel !== undefined ? overrides.startTimeLabel : "10:00",
    endTimeLabel:
      overrides.endTimeLabel !== undefined ? overrides.endTimeLabel : "11:00",
    allDay: overrides.allDay ?? false,
    location: overrides.location ?? null,
    descriptionSnippet: overrides.descriptionSnippet ?? null,
    descriptionFull: overrides.descriptionFull ?? null,
    category: overrides.category ?? "general",
  };
}

function makeNow(hour: number, minute: number, dateKey = "2026-12-09"): HelsinkiParts {
  const [year, month, day] = dateKey.split("-").map(Number);
  return {
    year,
    month,
    day,
    hour,
    minute,
    second: 0,
    dateKey,
  };
}

test("CATEGORY_LABELS and CATEGORY_LABELS_FI cover every category with single-language labels", () => {
  const categories: EventCategory[] = [
    "yo",
    "exam",
    "abi",
    "holiday",
    "event",
    "opo",
    "paja",
    "schedule",
    "ib",
    "general",
  ];
  for (const cat of categories) {
    assert.ok(CATEGORY_LABELS[cat].fi.length > 0);
    assert.equal(CATEGORY_LABELS[cat].en, CATEGORY_LABELS[cat].fi);
    assert.equal(CATEGORY_LABELS_FI[cat], CATEGORY_LABELS[cat].fi);
  }
  assert.equal(CATEGORY_LABELS_FI.yo, "YO-koe");
  assert.equal(CATEGORY_LABELS_FI.event, "Tapahtuma");
  assert.equal(CATEGORY_LABELS_FI.opo, "OPO");
  assert.equal(CATEGORY_LABELS_FI.paja, "Pajat");
  assert.equal(CATEGORY_LABELS_FI.schedule, "Aikataulu");
  assert.equal(CATEGORY_LABELS_FI.ib, "IB");
});

test("formatOffsetBadgeLabel handles non-positive, +1, and +N offsets for week and month", () => {
  assert.equal(formatOffsetBadgeLabel("week", 0), null);
  assert.equal(formatOffsetBadgeLabel("week", -2), null);
  assert.equal(formatOffsetBadgeLabel("month", 0), null);
  assert.equal(formatOffsetBadgeLabel("month", -1), null);

  assert.deepEqual(formatOffsetBadgeLabel("week", 1), {
    fi: "Seuraava viikko (#1)",
    en: "Next week (#1)",
  });
  assert.deepEqual(formatOffsetBadgeLabel("week", 2), {
    fi: "+2 viikkoa (#2)",
    en: "+2 weeks (#2)",
  });
  assert.deepEqual(formatOffsetBadgeLabel("month", 1), {
    fi: "Seuraava kuukausi (#1)",
    en: "Next month (#1)",
  });
  assert.deepEqual(formatOffsetBadgeLabel("month", 3), {
    fi: "+3 kuukautta (#3)",
    en: "+3 months (#3)",
  });
});

test("translateRoleToEn translates known Finnish staff roles case-insensitively", () => {
  assert.equal(translateRoleToEn("  Lukiosihteeri "), "School Secretary");
  assert.equal(translateRoleToEn("koulusihteeri"), "School Secretary");
  assert.equal(translateRoleToEn("Toimistosihteeri"), "Office Secretary");
  assert.equal(translateRoleToEn("Apulaisrehtori"), "Vice Principal");
  assert.equal(translateRoleToEn("Vararehtori"), "Deputy Principal");
  assert.equal(translateRoleToEn("Rehtori"), "Principal");
  assert.equal(translateRoleToEn("IB-koordinaattori"), "IB Coordinator");
  assert.equal(translateRoleToEn("Tekninen kouluisäntä"), "Facility Manager");
  assert.equal(translateRoleToEn("Vartija"), "Security Guard");
  assert.equal(translateRoleToEn("Sihteeri"), "Secretary");
  assert.equal(translateRoleToEn("Opinto-ohjaaja"), "Staff");
  assert.equal(translateRoleToEn(""), "Staff");
});

test("getStaffDensity maps staff counts to layout density buckets", () => {
  assert.equal(getStaffDensity(0), "single");
  assert.equal(getStaffDensity(1), "single");
  assert.equal(getStaffDensity(2), "pair");
  assert.equal(getStaffDensity(3), "quad");
  assert.equal(getStaffDensity(4), "quad");
  assert.equal(getStaffDensity(5), "six");
  assert.equal(getStaffDensity(6), "six");
  assert.equal(getStaffDensity(7), "dense");
  assert.equal(getStaffDensity(15), "dense");
});

test("getEventStatuses returns empty map when isToday is false", () => {
  const events = [
    makeEvent({ id: "a", startTimeLabel: "10:00", endTimeLabel: "11:00" }),
  ];
  const statuses = getEventStatuses(events, false, makeNow(10, 30));
  assert.equal(statuses.size, 0);
});

test("getEventStatuses classifies ended, ongoing, next upcoming, all-day, and multi-day events", () => {
  const events = [
    makeEvent({
      id: "allday",
      allDay: true,
      startTimeLabel: null,
      endTimeLabel: null,
    }),
    makeEvent({
      id: "ended",
      startTimeLabel: "08:00",
      endTimeLabel: "10:00",
    }),
    makeEvent({
      id: "ongoing-boundary",
      startTimeLabel: "10:00",
      endTimeLabel: "11:30",
    }),
    makeEvent({
      id: "ongoing-no-end",
      startTimeLabel: "09:30",
      endTimeLabel: null,
    }),
    makeEvent({
      id: "multiday-span",
      startDateKey: "2026-12-08",
      endDateKey: "2026-12-10",
      startTimeLabel: "18:00",
      endTimeLabel: "09:00",
    }),
    makeEvent({
      id: "next-upcoming",
      startTimeLabel: "12:00",
      endTimeLabel: "13:00",
    }),
    makeEvent({
      id: "later-upcoming",
      startTimeLabel: "14:00",
      endTimeLabel: "15:00",
    }),
    makeEvent({
      id: "invalid-time",
      startTimeLabel: null,
      endTimeLabel: null,
    }),
  ];

  // At 10:00 sharp: 08:00-10:00 is ended, 10:00-11:30 is ongoing, 09:30 (+60m -> 10:30) is ongoing
  const statuses = getEventStatuses(events, true, makeNow(10, 0));

  assert.equal(statuses.get("allday"), null);
  assert.equal(statuses.get("ended"), "ended");
  assert.equal(statuses.get("ongoing-boundary"), "ongoing");
  assert.equal(statuses.get("ongoing-no-end"), "ongoing");
  assert.equal(statuses.get("multiday-span"), "ongoing");
  assert.equal(statuses.get("next-upcoming"), "upcoming");
  assert.equal(statuses.get("later-upcoming"), null);
  assert.equal(statuses.get("invalid-time"), null);
});

test("formatTimeLabel formats all-day, same-day, start-only, and multi-day events", () => {
  assert.deepEqual(
    formatTimeLabel(
      makeEvent({ allDay: true, startTimeLabel: null, endTimeLabel: null }),
      "2026-12-09"
    ),
    { isAllDay: true, fi: "Koko päivä", en: "All day" }
  );

  assert.deepEqual(
    formatTimeLabel(
      makeEvent({ startTimeLabel: "13:45", endTimeLabel: "15:00" }),
      "2026-12-09"
    ),
    { isAllDay: false, fi: "13:45–15:00", en: "13:45–15:00" }
  );

  assert.deepEqual(
    formatTimeLabel(
      makeEvent({ startTimeLabel: "13:00", endTimeLabel: null }),
      "2026-12-09"
    ),
    { isAllDay: false, fi: "13:00", en: "13:00" }
  );

  const multiDay = makeEvent({
    startDateKey: "2026-12-08",
    endDateKey: "2026-12-10",
    startTimeLabel: "18:00",
    endTimeLabel: "12:00",
  });
  assert.deepEqual(formatTimeLabel(multiDay, "2026-12-08"), {
    isAllDay: false,
    fi: "18:00→",
    en: "18:00→",
  });
  assert.deepEqual(formatTimeLabel(multiDay, "2026-12-09"), {
    isAllDay: true,
    fi: "Koko päivä",
    en: "All day",
  });
  assert.deepEqual(formatTimeLabel(multiDay, "2026-12-10"), {
    isAllDay: false,
    fi: "→12:00",
    en: "→12:00",
  });
});
