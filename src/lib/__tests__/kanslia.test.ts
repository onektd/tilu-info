import assert from "node:assert/strict";
import test from "node:test";
import type { CalendarEvent } from "../calendar-types";
import type { HelsinkiParts } from "../date-utils";
import {
  getConfiguredExcludedPeople,
  getKansliaOpenStatus,
  isExamWeek,
  parseKansliaHtml,
} from "../kanslia-parser";
import {
  KANSLIA_FALLBACK_MAX_AGE_MS,
  selectFreshFallbackKansliaPayload,
} from "../kanslia-service";
import { KANSLIA_CLIENT_TTL_MS } from "../student-client-cache";

const SAMPLE_HTML = `
<div class="field__item">
  <h3>Käyntiosoite</h3>
  <p>Valkoisenlähteentie 53<br>01370 Vantaa</p>
  <p><strong>Kanslian asiakaspalvelun aukioloajat</strong><br>ma - to 8.15 - 12.30<br>päättöviikon aikana&nbsp;ma - to 8.15 - 9.15 ja 12.00 - 14.00</p>
  <h3>Postiosoite</h3>
  <p>PL 4515<br>01030 Vantaan kaupunki</p>
  <p>Sähköposti: tikkurilanlukio@vantaa.fi&nbsp;</p>
</div>
<table>
  <tbody>
    <tr>
      <td>Rehtori</td>
      <td>Marianna Sydänmaanlakka<br>m.sydanmaanlakka@vantaa.fi</td>
      <td>040 595 1530</td>
    </tr>
    <tr>
      <td>Lukiosihteeri</td>
      <td>Sari Roulamo<br>sari.roulamo@vantaa.fi</td>
      <td><span>050 302 9605</span></td>
    </tr>
    <tr>
      <td>Koulusihteeri</td>
      <td>Matti Meik&auml;l&auml;inen<br>matti.meikalainen@vantaa.fi</td>
      <td><span>040 123 4567&nbsp;</span></td>
    </tr>
    <tr>
      <td>Apulaisrehtori</td>
      <td>Marianne Heikkil&auml;<br>marianne.heikkila@vantaa.fi</td>
      <td>043 825 4071</td>
    </tr>
    <tr>
      <td>Apulaisrehtori</td>
      <td>Saija Tynkkynen<br>saija.tynkkynen@vantaa.fi</td>
      <td>040 111 2222</td>
    </tr>
  </tbody>
</table>
`;

test("parseKansliaHtml extracts all secretaries dynamically and ignores non-secretaries", () => {
  const payload = parseKansliaHtml(
    SAMPLE_HTML,
    new Date("2026-12-07T10:00:00Z"),
    undefined,
    {
      includedRolePatterns: [/sihteeri/i],
      excludedPeople: [],
    }
  );

  assert.equal(payload.secretaries.length, 2);
  assert.deepEqual(payload.secretaries[0], {
    role: "Lukiosihteeri",
    name: "Sari Roulamo",
    email: "sari.roulamo@vantaa.fi",
    phone: "050 302 9605",
  });
  assert.deepEqual(payload.secretaries[1], {
    role: "Koulusihteeri",
    name: "Matti Meikäläinen",
    email: "matti.meikalainen@vantaa.fi",
    phone: "040 123 4567",
  });

  assert.equal(payload.generalEmail, "tikkurilanlukio@vantaa.fi");
  assert.deepEqual(payload.visitingAddress, [
    "Valkoisenlähteentie 53",
    "01370 Vantaa",
  ]);
  assert.deepEqual(payload.postalAddress, ["PL 4515", "01030 Vantaan kaupunki"]);
  assert.equal(payload.normalHours.windows.length, 1);
  assert.equal(payload.normalHours.windows[0].label, "08:15–12:30");
  assert.equal(payload.examWeekHours.windows.length, 2);
  assert.equal(payload.examWeekHours.windows[0].label, "08:15–09:15");
  assert.equal(payload.examWeekHours.windows[1].label, "12:00–14:00");
});

test("isExamWeek detects Palkki 1-7 events within Mon-Fri", () => {
  const baseEvent: CalendarEvent = {
    id: "ev-1",
    title: "Palkki 7",
    startDateKey: "2026-12-01",
    endDateKey: "2026-12-01",
    startIso: "2026-12-01T00:00:00.000Z",
    endIso: "2026-12-01T23:59:59.000Z",
    startTimeLabel: null,
    endTimeLabel: null,
    allDay: true,
    location: null,
    descriptionSnippet: null,
    descriptionFull: null,
    category: "exam",
  };

  // Week starting Monday 2026-11-30 includes Tuesday 2026-12-01
  assert.equal(isExamWeek([baseEvent], "2026-11-30"), true);
  // Next week starting 2026-12-07 does not include it
  assert.equal(isExamWeek([baseEvent], "2026-12-07"), false);
});

test("getKansliaOpenStatus evaluates normal vs exam week and Friday closed", () => {
  const payload = parseKansliaHtml(SAMPLE_HTML);

  const monMorning: HelsinkiParts = {
    year: 2026,
    month: 12,
    day: 7,
    hour: 10,
    minute: 30,
    second: 0,
    dateKey: "2026-12-07",
  };
  const normalMon = getKansliaOpenStatus(payload, monMorning, false);
  assert.equal(normalMon.isOpen, true);
  assert.equal(normalMon.currentWindowLabel, "08:15–12:30");

  // At 10:30 during exam week, kanslia is between 08:15-09:15 and 12:00-14:00 -> closed
  const examMonMid = getKansliaOpenStatus(payload, monMorning, true);
  assert.equal(examMonMid.isOpen, false);
  assert.equal(examMonMid.nextWindowLabel, "12:00–14:00");

  const monAfternoon: HelsinkiParts = {
    ...monMorning,
    hour: 12,
    minute: 30,
  };
  const examMonPm = getKansliaOpenStatus(payload, monAfternoon, true);
  assert.equal(examMonPm.isOpen, true);
  assert.equal(examMonPm.currentWindowLabel, "12:00–14:00");

  const fridayMorning: HelsinkiParts = {
    year: 2026,
    month: 12,
    day: 11,
    hour: 10,
    minute: 0,
    second: 0,
    dateKey: "2026-12-11",
  };
  const fri = getKansliaOpenStatus(payload, fridayMorning, false);
  assert.equal(fri.isOpen, false);
  assert.equal(fri.nextWindowLabel, null);
});

test("parseKansliaHtml supports adding roles and excluding specific people", () => {
  const payload = parseKansliaHtml(
    SAMPLE_HTML,
    new Date("2026-12-07T10:00:00Z"),
    undefined,
    {
      includedRolePatterns: [/sihteeri/i, /apulaisrehtori/i],
      excludedPeople: ["Apulaisrehtori Marianne"],
    }
  );

  const names = payload.secretaries.map((s) => `${s.role}: ${s.name}`);
  assert.deepEqual(names, [
    "Lukiosihteeri: Sari Roulamo",
    "Koulusihteeri: Matti Meikäläinen",
    "Apulaisrehtori: Saija Tynkkynen",
  ]);
});

test("getKansliaOpenStatus marks office closed during all-day school holidays", () => {
  const payload = parseKansliaHtml(SAMPLE_HTML);
  const tueMorningHoliday: HelsinkiParts = {
    year: 2026,
    month: 12,
    day: 22,
    hour: 10,
    minute: 0,
    second: 0,
    dateKey: "2026-12-22",
  };
  const christmasBreak: CalendarEvent = {
    id: "holiday-1",
    title: "Joululoma",
    startDateKey: "2026-12-21",
    endDateKey: "2027-01-06",
    startIso: "2026-12-21T00:00:00.000Z",
    endIso: "2027-01-06T23:59:59.999Z",
    startTimeLabel: null,
    endTimeLabel: null,
    allDay: true,
    location: null,
    descriptionSnippet: null,
    descriptionFull: null,
    category: "holiday",
  };

  const status = getKansliaOpenStatus(payload, tueMorningHoliday, false, [
    christmasBreak,
  ]);
  assert.equal(status.isOpen, false);
  assert.equal(status.currentWindowLabel, null);
  assert.equal(status.nextWindowLabel, null);
  assert.equal(status.holidayTitle, "Joululoma");
});

test("getConfiguredExcludedPeople parses comma-separated opt-out entries", () => {
  const excluded = getConfiguredExcludedPeople(
    "  Sari Roulamo , , m.sydanmaanlakka@vantaa.fi  "
  );
  assert.deepEqual(excluded, ["Sari Roulamo", "m.sydanmaanlakka@vantaa.fi"]);

  const payload = parseKansliaHtml(
    SAMPLE_HTML,
    new Date("2026-12-07T10:00:00Z"),
    undefined,
    { excludedPeople: excluded }
  );
  assert.equal(payload.secretaries.length, 1);
  assert.equal(payload.secretaries[0].name, "Matti Meikäläinen");
});

test("selectFreshFallbackKansliaPayload expires stale staff fallback after 24 hours", () => {
  const payload = parseKansliaHtml(
    SAMPLE_HTML,
    new Date("2026-12-07T10:00:00Z")
  );
  const cachedAt = Date.parse("2026-12-07T10:00:00Z");

  const fresh = selectFreshFallbackKansliaPayload(
    { payload, cachedAt },
    cachedAt + KANSLIA_FALLBACK_MAX_AGE_MS - 1000
  );
  assert.equal(fresh.usedFallbackCache, true);
  assert.equal(fresh.secretaries.length, 2);

  const expired = selectFreshFallbackKansliaPayload(
    { payload, cachedAt },
    cachedAt + KANSLIA_FALLBACK_MAX_AGE_MS
  );
  assert.equal(expired.usedFallbackCache, true);
  assert.deepEqual(expired.secretaries, []);
  assert.equal(KANSLIA_CLIENT_TTL_MS, 24 * 60 * 60 * 1000);
});
