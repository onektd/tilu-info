import assert from "node:assert/strict";
import test from "node:test";
import {
  buildRuokavuorotStorageKey,
  readRuokavuorotClientCache,
  RUOKAVUOROT_CLIENT_TTL_MS,
  writeRuokavuorotClientCache,
} from "../ruokavuorot-client-cache";
import type { RuokavuorotResolvedData } from "../ruokavuorot-service";

test("buildRuokavuorotStorageKey keys by Google Drive file ID when available", () => {
  const key = buildRuokavuorotStorageKey({
    url: "https://drive.google.com/file/d/1AbCDefGhiJKlmNoPqRsTuVwXyZ/view?usp=sharing",
  });
  assert.equal(key, "tilu:ruokavuorot:v1:1AbCDefGhiJKlmNoPqRsTuVwXyZ");
});

test("writeRuokavuorotClientCache and readRuokavuorotClientCache round-trip valid PDF data and respect 7-day TTL", () => {
  assert.equal(RUOKAVUOROT_CLIENT_TTL_MS, 604_800 * 1000);

  const schedule = {
    url: "https://drive.google.com/file/d/TEST_PERIOD_3_ID/view",
  };
  const data: RuokavuorotResolvedData = {
    kind: "pdf",
    imageUrl: null,
    parsedTable: {
      periodTitle: "Periodi 3",
      columns: [],
      rows: [],
    },
  };

  writeRuokavuorotClientCache(schedule, data);
  const cached = readRuokavuorotClientCache(schedule);
  assert.deepEqual(cached, data);

  // Fallback results are never cached
  const fallbackSchedule = {
    url: "https://drive.google.com/file/d/TEST_FALLBACK_ID/view",
  };
  writeRuokavuorotClientCache(fallbackSchedule, {
    kind: "fallback",
    parsedTable: null,
    imageUrl: null,
  });
  assert.equal(readRuokavuorotClientCache(fallbackSchedule), null);
});
