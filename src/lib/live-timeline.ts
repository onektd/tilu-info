export interface LiveTimelineConfig {
  /** Fraction of cycle [0..1] where current-week overview ends and other-day focus begins. */
  overviewEndRatio: number;
  /** Fraction of cycle [0..1] where other-day focus ends. */
  otherDaysEndRatio: number;
  /** Fraction of cycle [0..1] where next-week layer becomes active. */
  nextWeekAtRatio: number;
}

export interface LiveTimelineInput {
  /** 0 = Monday .. 6 = Sunday */
  weekdayIdx: number;
  /** Local Helsinki hour 0..23 */
  hour: number;
  /** Total events (day events + spanning events) in the visible current-week days */
  currentWeekEventCount: number;
}

export interface LiveTimelineState {
  isNextWeek: boolean;
  focusedOtherIdx: number | null;
}

const BASE_CYCLE_MS = 30000;
const EARLY_WEEK_CONFIG: LiveTimelineConfig = {
  overviewEndRatio: 3500 / BASE_CYCLE_MS,
  otherDaysEndRatio: 22500 / BASE_CYCLE_MS,
  nextWeekAtRatio: 23200 / BASE_CYCLE_MS,
};

/**
 * Computes adaptive cycle proportions for `/live` based on day of week, time of day,
 * and remaining current-week event density.
 *
 * - Monday–Wednesday (weekdayIdx 0..2): unchanged classic pacing (~77% current week, ~23% next week).
 * - Thursday (weekdayIdx 3): shifts balance toward next week (55%–82% next week).
 * - Friday & weekend (weekdayIdx 4..6): shortens single/empty current-week dwell (15%–30%)
 *   and dedicates 70%–85% of the cycle to next week.
 */
export function getAdaptiveTimelineConfig({
  weekdayIdx,
  hour,
  currentWeekEventCount,
}: LiveTimelineInput): LiveTimelineConfig {
  // Early week (Mon–Wed): preserve existing behavior unchanged
  if (weekdayIdx <= 2) {
    return EARLY_WEEK_CONFIG;
  }

  const isEmpty = currentWeekEventCount <= 0;
  const isAfternoon = hour >= 14;

  // Thursday
  if (weekdayIdx === 3) {
    if (isEmpty) {
      return {
        overviewEndRatio: 0.18,
        otherDaysEndRatio: 0.18,
        nextWeekAtRatio: 0.18,
      };
    }
    if (isAfternoon) {
      return {
        overviewEndRatio: 0.1,
        otherDaysEndRatio: 0.32,
        nextWeekAtRatio: 0.35,
      };
    }
    return {
      overviewEndRatio: 0.12,
      otherDaysEndRatio: 0.42,
      nextWeekAtRatio: 0.45,
    };
  }

  // Friday (weekdayIdx === 4) and Weekend (weekdayIdx >= 5)
  if (isEmpty) {
    return {
      overviewEndRatio: 0.15,
      otherDaysEndRatio: 0.15,
      nextWeekAtRatio: 0.15,
    };
  }

  if (weekdayIdx === 4 && isAfternoon) {
    return {
      overviewEndRatio: 0.1,
      otherDaysEndRatio: 0.18,
      nextWeekAtRatio: 0.2,
    };
  }

  return {
    overviewEndRatio: 0.1,
    otherDaysEndRatio: 0.27,
    nextWeekAtRatio: 0.3,
  };
}

/**
 * Evaluates the active slide and focused day index at `elapsedMs` within `cycleDurationMs`.
 */
export function getTimelineState(
  elapsedMs: number,
  otherCount: number,
  cycleDurationMs: number,
  config: LiveTimelineConfig = EARLY_WEEK_CONFIG
): LiveTimelineState {
  const safeDuration = Math.max(1, cycleDurationMs);
  const overviewEndMs = config.overviewEndRatio * safeDuration;
  const otherDaysEndMs = config.otherDaysEndRatio * safeDuration;
  const nextWeekAtMs = config.nextWeekAtRatio * safeDuration;

  if (elapsedMs < overviewEndMs) {
    return { isNextWeek: false, focusedOtherIdx: null };
  }
  if (elapsedMs < otherDaysEndMs && otherCount > 0) {
    const windowMs = Math.max(1, otherDaysEndMs - overviewEndMs);
    const progressInWindow = elapsedMs - overviewEndMs;
    const idx = Math.min(
      otherCount - 1,
      Math.floor((progressInWindow / windowMs) * otherCount)
    );
    return { isNextWeek: false, focusedOtherIdx: idx };
  }
  if (elapsedMs < nextWeekAtMs) {
    return { isNextWeek: false, focusedOtherIdx: null };
  }
  return { isNextWeek: true, focusedOtherIdx: null };
}
