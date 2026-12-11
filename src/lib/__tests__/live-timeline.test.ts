import assert from "node:assert/strict";
import test from "node:test";
import {
  getAdaptiveTimelineConfig,
  getTimelineState,
} from "../live-timeline";

test("Monday-Wednesday preserves classic ~77% current / ~23% next week pacing", () => {
  for (const weekdayIdx of [0, 1, 2]) {
    const config = getAdaptiveTimelineConfig({
      weekdayIdx,
      hour: 10,
      currentWeekEventCount: 0,
    });
    assert.equal(config.nextWeekAtRatio, 23200 / 30000);

    // Early overview
    assert.deepEqual(getTimelineState(1000, 2, 30000, config), {
      isNextWeek: false,
      focusedOtherIdx: null,
    });

    // Focused other day
    assert.deepEqual(getTimelineState(5000, 2, 30000, config), {
      isNextWeek: false,
      focusedOtherIdx: 0,
    });
    assert.deepEqual(getTimelineState(15000, 2, 30000, config), {
      isNextWeek: false,
      focusedOtherIdx: 1,
    });

    // Next week
    assert.deepEqual(getTimelineState(24000, 2, 30000, config), {
      isNextWeek: true,
      focusedOtherIdx: null,
    });
  }
});

test("Thursday shifts rotation toward next week, especially when empty or afternoon", () => {
  const emptyThu = getAdaptiveTimelineConfig({
    weekdayIdx: 3,
    hour: 10,
    currentWeekEventCount: 0,
  });
  assert.equal(emptyThu.nextWeekAtRatio, 0.18);
  assert.equal(
    getTimelineState(5500, 0, 30000, emptyThu).isNextWeek,
    true,
    "Empty Thursday should switch to next week after ~5.4s on a 30s cycle"
  );

  const morningThu = getAdaptiveTimelineConfig({
    weekdayIdx: 3,
    hour: 10,
    currentWeekEventCount: 3,
  });
  assert.equal(morningThu.nextWeekAtRatio, 0.45);
  assert.equal(getTimelineState(13000, 1, 30000, morningThu).isNextWeek, false);
  assert.equal(getTimelineState(14000, 1, 30000, morningThu).isNextWeek, true);

  const afternoonThu = getAdaptiveTimelineConfig({
    weekdayIdx: 3,
    hour: 15,
    currentWeekEventCount: 3,
  });
  assert.equal(afternoonThu.nextWeekAtRatio, 0.35);
  assert.equal(getTimelineState(11000, 1, 30000, afternoonThu).isNextWeek, true);
});

test("Friday and weekend shorten empty/single-day dwell and prioritize next week", () => {
  for (const weekdayIdx of [4, 5, 6]) {
    const emptyConfig = getAdaptiveTimelineConfig({
      weekdayIdx,
      hour: 10,
      currentWeekEventCount: 0,
    });
    assert.equal(emptyConfig.nextWeekAtRatio, 0.15);
    assert.equal(
      getTimelineState(4400, 0, 30000, emptyConfig).isNextWeek,
      false
    );
    assert.equal(
      getTimelineState(4600, 0, 30000, emptyConfig).isNextWeek,
      true,
      "Empty Friday/weekend should switch to next week at 4.5s on a 30s cycle"
    );
  }

  const busyFriMorning = getAdaptiveTimelineConfig({
    weekdayIdx: 4,
    hour: 10,
    currentWeekEventCount: 2,
  });
  assert.equal(busyFriMorning.nextWeekAtRatio, 0.3);
  assert.equal(getTimelineState(8500, 0, 30000, busyFriMorning).isNextWeek, false);
  assert.equal(getTimelineState(9500, 0, 30000, busyFriMorning).isNextWeek, true);

  const busyFriAfternoon = getAdaptiveTimelineConfig({
    weekdayIdx: 4,
    hour: 14,
    currentWeekEventCount: 2,
  });
  assert.equal(busyFriAfternoon.nextWeekAtRatio, 0.2);
  assert.equal(getTimelineState(6200, 0, 30000, busyFriAfternoon).isNextWeek, true);
});

test("Adaptive timeline scales proportionally with custom cycleDurationMs", () => {
  const emptyFri = getAdaptiveTimelineConfig({
    weekdayIdx: 4,
    hour: 10,
    currentWeekEventCount: 0,
  });
  // On a 60s cycle, 15% = 9000ms
  assert.equal(getTimelineState(8500, 0, 60000, emptyFri).isNextWeek, false);
  assert.equal(getTimelineState(9500, 0, 60000, emptyFri).isNextWeek, true);
});
