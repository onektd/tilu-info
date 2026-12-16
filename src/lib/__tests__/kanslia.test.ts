import assert from "node:assert/strict";
import test from "node:test";
import type { CalendarEvent } from "../calendar-types";
import type { HelsinkiParts } from "../date-utils";
import {
  filterStaffByRoles,
  formatFinnishPhone,
  getConfiguredExcludedPeople,
  getKansliaOpenStatus,
  isExamWeek,
  normalizeStaffRole,
  parseKansliaHoursFromHtml,
  parseServicemapUnitJson,
} from "../kanslia-parser";
import {
  KANSLIA_FALLBACK_MAX_AGE_MS,
  selectFreshFallbackKansliaPayload,
} from "../kanslia-service";
import { KANSLIA_CLIENT_TTL_MS } from "../student-client-cache";

const SAMPLE_SERVICEMAP_UNIT = {
  id: 19274,
  street_address: {
    fi: "Valkoisenlähteentie 53",
    sv: "Vitbäcksvägen 53",
    en: "Valkoisenlähteentie 53",
  },
  address_zip: "01370",
  address_city: {
    fi: "Vantaa",
    sv: "Vanda",
    en: "Vantaa",
  },
  connections: [
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Rehtori" },
      email: "m.sydanmaanlakka@vantaa.fi",
      phone: "+358 40 595 1530",
      contact_person: "Marianna Sydänmaanlakka",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Apulaisrehtori" },
      email: "marianne.heikkila@vantaa.fi",
      phone: "+358 43 825 4071",
      contact_person: "Marianne Heikkilä",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Apulaisrehtori" },
      email: "saija.tynkkynen@vantaa.fi",
      phone: "+358 40 551 8302",
      contact_person: "Saija Tynkkynen",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Vararehtori" },
      email: "saara.koskelainen1@eduvantaa.fi",
      phone: "+358 40 840 4439",
      contact_person: "Saara Koskelainen",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Vararehtori" },
      email: "aino.nuortimo@eduvantaa.fi",
      phone: "+358 50 327 7501",
      contact_person: "Aino Nuortimo",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Opettajainhuone" },
      email: null,
      phone: "+358 50 303 0257",
      contact_person: null,
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "IB-koordinaattori" },
      email: "maarit.berg@vantaa.fi",
      phone: "+358 40 505 3314",
      contact_person: "Maarit Berg",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Lukiosihteeri" },
      email: "sari.roulamo@vantaa.fi ",
      phone: "+358 50 302 9605",
      contact_person: "Sari Roulamo",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Tekninen kouluisäntä ma-pe 07-15:30" },
      email: "sakari.pietarila@vantti.fi",
      phone: "+358 40 715 3240",
      contact_person: "Sakari Pietarila",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Vartija" },
      email: "niklas.muinonen@vantti.fi",
      phone: "+358 40 838 2840",
      contact_person: "Niklas Muinonen",
    },
    {
      section_type: "PHONE_OR_EMAIL",
      name: { fi: "Vartija" },
      email: "markku.lindgren@vantti.fi",
      phone: "+358 400 450 787",
      contact_person: "Markku Lindgren",
    },
    {
      section_type: "LINK",
      name: { fi: "Anna palautetta" },
      www: { fi: "http://vantaa.fi/palaute" },
      email: null,
      phone: null,
      contact_person: null,
    },
    {
      section_type: "ESERVICE_LINK",
      name: { fi: "Wilma kirjautumissivu vantaa.inschool.fi" },
      www: { fi: "https://vantaa.inschool.fi" },
      email: null,
      phone: null,
      contact_person: null,
    },
  ],
};

const SAMPLE_HOURS_HTML = `
<div class="field__item">
  <h3>Käyntiosoite</h3>
  <p>Valkoisenlähteentie 53<br>01370 Vantaa</p>
  <p><strong>Kanslian asiakaspalvelun aukioloajat</strong><br>ma - to 8.15 - 12.30<br>päättöviikon aikana&nbsp;ma - to 8.15 - 9.15 ja 12.00 - 14.00</p>
</div>
`;

test("parseServicemapUnitJson extracts structured person contacts, trims emails, and formats phones", () => {
  const payload = parseServicemapUnitJson(
    SAMPLE_SERVICEMAP_UNIT,
    new Date("2026-12-07T10:00:00Z"),
    { excludedPeople: [] },
  );

  // 10 named people (ignores Opettajainhuone, LINK, ESERVICE_LINK)
  assert.equal(payload.staff.length, 10);

  const sari = payload.staff.find((p) => p.role === "Lukiosihteeri");
  assert.deepEqual(sari, {
    role: "Lukiosihteeri",
    name: "Sari Roulamo",
    email: "sari.roulamo@vantaa.fi",
    phone: "050 302 9605",
  });

  const kouluisanta = payload.staff.find(
    (p) => p.name === "Sakari Pietarila",
  );
  assert.deepEqual(kouluisanta, {
    role: "Tekninen kouluisäntä",
    name: "Sakari Pietarila",
    email: "sakari.pietarila@vantti.fi",
    phone: "040 715 3240",
  });

  assert.deepEqual(payload.visitingAddress, [
    "Valkoisenlähteentie 53",
    "01370 Vantaa",
  ]);
  assert.deepEqual(payload.postalAddress, ["PL 4515", "01030 Vantaan kaupunki"]);
  assert.equal(payload.generalEmail, "tikkurilanlukio@vantaa.fi");
});

test("filterStaffByRoles performs exact role matching so Rehtori never matches Apulaisrehtori", () => {
  const payload = parseServicemapUnitJson(
    SAMPLE_SERVICEMAP_UNIT,
    new Date("2026-12-07T10:00:00Z"),
    { excludedPeople: [] },
  );

  const onlyRehtori = filterStaffByRoles(payload.staff, ["Rehtori"]);
  assert.deepEqual(
    onlyRehtori.map((p) => `${p.role}: ${p.name}`),
    ["Rehtori: Marianna Sydänmaanlakka"],
  );

  const onlyApulais = filterStaffByRoles(payload.staff, ["Apulaisrehtori"]);
  assert.deepEqual(
    onlyApulais.map((p) => `${p.role}: ${p.name}`),
    [
      "Apulaisrehtori: Marianne Heikkilä",
      "Apulaisrehtori: Saija Tynkkynen",
    ],
  );

  const ordered = filterStaffByRoles(payload.staff, [
    "Lukiosihteeri",
    "Rehtori",
  ]);
  assert.deepEqual(
    ordered.map((p) => p.role),
    ["Lukiosihteeri", "Rehtori"],
  );
});

test("normalizeStaffRole and formatFinnishPhone normalize API values cleanly", () => {
  assert.equal(
    normalizeStaffRole("Tekninen kouluisäntä ma-pe 07-15:30"),
    "Tekninen kouluisäntä",
  );
  assert.equal(normalizeStaffRole("  Rehtori "), "Rehtori");
  assert.equal(formatFinnishPhone("+358 400 450 787"), "0400 450 787");
  assert.equal(formatFinnishPhone("  "), null);
  assert.equal(formatFinnishPhone(null), null);
});

test("parseKansliaHoursFromHtml extracts normal and exam-week opening hours", () => {
  const hours = parseKansliaHoursFromHtml(SAMPLE_HOURS_HTML);

  assert.equal(hours.normalHours.windows.length, 1);
  assert.equal(hours.normalHours.windows[0].label, "08:15–12:30");
  assert.equal(hours.examWeekHours.windows.length, 2);
  assert.equal(hours.examWeekHours.windows[0].label, "08:15–09:15");
  assert.equal(hours.examWeekHours.windows[1].label, "12:00–14:00");
});

test("parseServicemapUnitJson parses OPENING_HOURS connections if present in API", () => {
  const withHours = {
    ...SAMPLE_SERVICEMAP_UNIT,
    connections: [
      ...SAMPLE_SERVICEMAP_UNIT.connections,
      {
        section_type: "OPENING_HOURS",
        name: { fi: "ma - pe 9.00 - 13.00" },
      },
    ],
  };

  const payload = parseServicemapUnitJson(
    withHours,
    new Date("2026-12-07T10:00:00Z"),
  );
  assert.equal(payload.normalHours.windows[0].label, "09:00–13:00");
  assert.deepEqual(payload.normalHours.weekdays, [0, 1, 2, 3, 4]);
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

  assert.equal(isExamWeek([baseEvent], "2026-11-30"), true);
  assert.equal(isExamWeek([baseEvent], "2026-12-07"), false);
});

test("getKansliaOpenStatus evaluates normal vs exam week and Friday closed", () => {
  const openingHours = parseKansliaHoursFromHtml(SAMPLE_HOURS_HTML);
  const payload = parseServicemapUnitJson(
    SAMPLE_SERVICEMAP_UNIT,
    new Date("2026-12-07T10:00:00Z"),
    { openingHours },
  );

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

test("getKansliaOpenStatus marks office closed during all-day school holidays", () => {
  const payload = parseServicemapUnitJson(SAMPLE_SERVICEMAP_UNIT);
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
    "  Sari Roulamo , , m.sydanmaanlakka@vantaa.fi  ",
  );
  assert.deepEqual(excluded, ["Sari Roulamo", "m.sydanmaanlakka@vantaa.fi"]);

  const payload = parseServicemapUnitJson(
    SAMPLE_SERVICEMAP_UNIT,
    new Date("2026-12-07T10:00:00Z"),
    { excludedPeople: excluded },
  );
  assert.equal(payload.staff.some((p) => p.name === "Sari Roulamo"), false);
  assert.equal(
    payload.staff.some((p) => p.name === "Marianna Sydänmaanlakka"),
    false,
  );
});

test("selectFreshFallbackKansliaPayload expires stale staff fallback after 24 hours", () => {
  const payload = parseServicemapUnitJson(
    SAMPLE_SERVICEMAP_UNIT,
    new Date("2026-12-07T10:00:00Z"),
  );
  const cachedAt = Date.parse("2026-12-07T10:00:00Z");

  const fresh = selectFreshFallbackKansliaPayload(
    { payload, cachedAt },
    cachedAt + KANSLIA_FALLBACK_MAX_AGE_MS - 1000,
  );
  assert.equal(fresh.usedFallbackCache, true);
  assert.equal(fresh.staff.length, 10);

  const expired = selectFreshFallbackKansliaPayload(
    { payload, cachedAt },
    cachedAt + KANSLIA_FALLBACK_MAX_AGE_MS,
  );
  assert.equal(expired.usedFallbackCache, true);
  assert.deepEqual(expired.staff, []);
  assert.equal(KANSLIA_CLIENT_TTL_MS, 24 * 60 * 60 * 1000);
});
