import assert from "node:assert/strict";
import test from "node:test";
import type { CalendarEvent } from "../calendar-types";
import {
  getLiveRuokavuoroStatus,
  getWeekdayKeyForDateKey,
  parseRuokailuTimeRange,
  type ParsedRuokavuorotTable,
} from "../ruokavuorot-parser";
import {
  findNextSchoolDay,
  getUpcomingEventsAfterDate,
} from "../today-dashboard-utils";

function makeEvent(overrides: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: overrides.id ?? "ev-1",
    title: overrides.title ?? "Tapahtuma",
    startDateKey: overrides.startDateKey ?? "2026-12-16",
    endDateKey: overrides.endDateKey ?? "2026-12-16",
    startIso: overrides.startIso ?? "2026-12-16T08:00:00.000Z",
    endIso: overrides.endIso ?? "2026-12-16T09:00:00.000Z",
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

const SAMPLE_TABLE: ParsedRuokavuorotTable = {
  periodTitle: "Periodi 3",
  columns: [
    { key: "maanantai", label: "Maanantai", palkki: "1. PALKKI" },
    { key: "tiistai", label: "Tiistai", palkki: "2. PALKKI" },
    { key: "keskiviikko", label: "Keskiviikko", palkki: "3. PALKKI" },
    { key: "torstai", label: "Torstai", palkki: "4. PALKKI" },
    { key: "perjantai", label: "Perjantai", palkki: "5. PALKKI" },
  ],
  rows: [
    {
      shiftNumber: 1,
      label: "1. VUORO",
      ruokailuTime: "10:45–11:15",
      oppituntiTimes: ["11:15–12:30"],
      cells: {
        maanantai: ["MAA01", "ENA02"],
        tiistai: ["RUB11"],
        keskiviikko: ["FY01"],
        torstai: ["HI01"],
        perjantai: ["ÄI01"],
      },
    },
    {
      shiftNumber: 2,
      label: "2. VUORO",
      ruokailuTime: "11:15–11:45",
      oppituntiTimes: ["10:45–11:15", "11:45–12:30"],
      cells: {
        maanantai: ["BI01"],
        tiistai: ["KE01"],
        keskiviikko: ["UE01"],
        torstai: ["TE01"],
        perjantai: ["LI01"],
      },
    },
    {
      shiftNumber: 3,
      label: "3. VUORO",
      ruokailuTime: "11.45 - 12.15",
      oppituntiTimes: ["10:45–11:45"],
      cells: {
        maanantai: ["KU01"],
        tiistai: ["MU01"],
        keskiviikko: ["PS01"],
        torstai: ["FI01"],
        perjantai: ["YH01"],
      },
    },
  ],
};

test("getWeekdayKeyForDateKey maps weekdays and returns null on weekends", () => {
  assert.equal(getWeekdayKeyForDateKey("2026-12-14"), "maanantai");
  assert.equal(getWeekdayKeyForDateKey("2026-12-16"), "keskiviikko");
  assert.equal(getWeekdayKeyForDateKey("2026-12-18"), "perjantai");
  assert.equal(getWeekdayKeyForDateKey("2026-12-19"), null);
  assert.equal(getWeekdayKeyForDateKey("2026-12-20"), null);
});

test("parseRuokailuTimeRange parses colon and dot formats", () => {
  assert.deepEqual(parseRuokailuTimeRange("10:45–11:15"), {
    startMinute: 10 * 60 + 45,
    endMinute: 11 * 60 + 15,
  });
  assert.deepEqual(parseRuokailuTimeRange("11.45 - 12.15"), {
    startMinute: 11 * 60 + 45,
    endMinute: 12 * 60 + 15,
  });
  assert.equal(parseRuokailuTimeRange(null), null);
  assert.equal(parseRuokailuTimeRange("invalid"), null);
});

test("getLiveRuokavuoroStatus computes before, active, and ended phases", () => {
  // Before first shift (10:00)
  const before = getLiveRuokavuoroStatus(SAMPLE_TABLE, "keskiviikko", 10 * 60);
  assert.equal(before.phase, "before");
  assert.equal(before.palkki, "3. PALKKI");
  assert.equal(before.currentShift, null);
  assert.equal(before.nextShift?.row.shiftNumber, 1);
  assert.equal(before.minutesUntilNext, 45);
  assert.deepEqual(before.nextShift?.courses, ["FY01"]);

  // During 2. VUORO (11:20)
  const active = getLiveRuokavuoroStatus(
    SAMPLE_TABLE,
    "keskiviikko",
    11 * 60 + 20
  );
  assert.equal(active.phase, "active");
  assert.equal(active.currentShift?.row.shiftNumber, 2);
  assert.deepEqual(active.currentShift?.courses, ["UE01"]);
  assert.equal(active.nextShift?.row.shiftNumber, 3);
  assert.equal(active.minutesUntilNext, 25);

  // After last shift (13:00)
  const ended = getLiveRuokavuoroStatus(SAMPLE_TABLE, "keskiviikko", 13 * 60);
  assert.equal(ended.phase, "ended");
  assert.equal(ended.currentShift, null);
  assert.equal(ended.nextShift, null);
  assert.equal(ended.minutesUntilNext, null);
});

test("findNextSchoolDay returns today on normal weekday and skips weekends/holidays", () => {
  const holiday = makeEvent({
    id: "hol-1",
    title: "Itsenäisyyspäivä",
    startDateKey: "2026-12-18",
    endDateKey: "2026-12-18",
    allDay: true,
    category: "holiday",
  });

  // Normal Wednesday
  assert.deepEqual(findNextSchoolDay("2026-12-16", [holiday]), {
    dateKey: "2026-12-16",
    isTodaySchoolDay: true,
    holidayTitle: null,
  });

  // Friday holiday -> skips Sat/Sun -> Monday 2026-12-21
  assert.deepEqual(findNextSchoolDay("2026-12-18", [holiday]), {
    dateKey: "2026-12-21",
    isTodaySchoolDay: false,
    holidayTitle: "Itsenäisyyspäivä",
  });

  // Saturday -> Monday 2026-12-21
  assert.deepEqual(findNextSchoolDay("2026-12-19", [holiday]), {
    dateKey: "2026-12-21",
    isTodaySchoolDay: false,
    holidayTitle: null,
  });
});

test("getUpcomingEventsAfterDate returns next N distinct events chronologically", () => {
  const events = [
    makeEvent({ id: "today", title: "Today", startDateKey: "2026-12-16", endDateKey: "2026-12-16" }),
    makeEvent({ id: "e1", title: "Next 1", startDateKey: "2026-12-17", endDateKey: "2026-12-18" }),
    makeEvent({ id: "e2", title: "Next 2", startDateKey: "2026-12-18", endDateKey: "2026-12-18" }),
    makeEvent({ id: "e3", title: "Next 3", startDateKey: "2026-12-21", endDateKey: "2026-12-21" }),
    makeEvent({ id: "e4", title: "Next 4", startDateKey: "2026-12-22", endDateKey: "2026-12-22" }),
  ];

  const upcoming = getUpcomingEventsAfterDate(events, "2026-12-16", 3);
  assert.deepEqual(
    upcoming.map((u) => ({ dateKey: u.dateKey, id: u.event.id })),
    [
      { dateKey: "2026-12-17", id: "e1" },
      { dateKey: "2026-12-18", id: "e2" },
      { dateKey: "2026-12-21", id: "e3" },
    ]
  );
});
