import assert from "node:assert/strict";
import test from "node:test";
import {
  buildKansliaUrl,
  buildLiveUrl,
  buildMonthGrid,
  buildOffsetKioskUrl,
  formatPeriodLabelEn,
  getEnglishMonthName,
  getEnglishWeekdayFullName,
  getEnglishWeekdayShortName,
  getEventsForDateKey,
  getIsoWeekInfo,
  getMonthOffsetForDateKey,
  getTargetYearMonth,
  getWeekOffsetForDateKey,
  getWeekStartDateKey,
  parseBorderQueryParam,
  parseCycleQueryParam,
  parseFadeInQueryParam,
  parseHashOffset,
} from "../date-utils";
import {
  categorizeEvent,
  cleanDescriptionToSnippet,
  parseIcsTextToPayload,
  toGoogleDrivePreviewUrl,
} from "../ics-parser";

test("parseHashOffset maps empty/#0 to 0, #1 to 1, #2 to 2, and handles invalid inputs", () => {
  assert.equal(parseHashOffset(""), 0);
  assert.equal(parseHashOffset("#"), 0);
  assert.equal(parseHashOffset("#0"), 0);
  assert.equal(parseHashOffset("#1"), 1);
  assert.equal(parseHashOffset("#2"), 2);
  assert.equal(parseHashOffset("#4"), 4);
  assert.equal(parseHashOffset("#-2"), 0);
  assert.equal(parseHashOffset("#foobar"), 0);
  assert.equal(parseHashOffset("#200"), 52);
});

test("parseBorderQueryParam parses ?border=<px> and clamps to [0, 240]", () => {
  assert.equal(parseBorderQueryParam(""), 0);
  assert.equal(parseBorderQueryParam("?foo=bar"), 0);
  assert.equal(parseBorderQueryParam("?border=0"), 0);
  assert.equal(parseBorderQueryParam("?border=-12"), 0);
  assert.equal(parseBorderQueryParam("?border=abc"), 0);
  assert.equal(parseBorderQueryParam("?border=24"), 24);
  assert.equal(parseBorderQueryParam("?foo=1&border=48"), 48);
  assert.equal(parseBorderQueryParam("?border=500"), 240);
});

test("parseCycleQueryParam parses ?cycle=<s> and clamps to [10, 300] with default 30", () => {
  assert.equal(parseCycleQueryParam(""), 30);
  assert.equal(parseCycleQueryParam("?foo=bar"), 30);
  assert.equal(parseCycleQueryParam("?cycle=0"), 30);
  assert.equal(parseCycleQueryParam("?cycle=-15"), 30);
  assert.equal(parseCycleQueryParam("?cycle=abc"), 30);
  assert.equal(parseCycleQueryParam("?cycle=4"), 10);
  assert.equal(parseCycleQueryParam("?cycle=45"), 45);
  assert.equal(parseCycleQueryParam("?border=24&cycle=60"), 60);
  assert.equal(parseCycleQueryParam("?cycle=999"), 300);
});

test("parseFadeInQueryParam parses ?fadein=true and ?fadein=1 accurately", () => {
  assert.equal(parseFadeInQueryParam(""), false);
  assert.equal(parseFadeInQueryParam("?border=24"), false);
  assert.equal(parseFadeInQueryParam("?fadein="), false);
  assert.equal(parseFadeInQueryParam("?fadein=false"), false);
  assert.equal(parseFadeInQueryParam("?fadein=0"), false);
  assert.equal(parseFadeInQueryParam("?fadein=no"), false);
  assert.equal(parseFadeInQueryParam("?fadein=true"), true);
  assert.equal(parseFadeInQueryParam("?fadein=TRUE"), true);
  assert.equal(parseFadeInQueryParam("?fadein=1"), true);
  assert.equal(parseFadeInQueryParam("?border=24&fadein=true"), true);
});

test("buildLiveUrl omits default values and formats query params cleanly", () => {
  assert.equal(buildLiveUrl(0, 30), "/kiosk/live");
  assert.equal(buildLiveUrl(0, 30, false), "/kiosk/live");
  assert.equal(buildLiveUrl(0, 30, true), "/kiosk/live?fadein=true");
  assert.equal(buildLiveUrl(24, 30), "/kiosk/live?border=24");
  assert.equal(buildLiveUrl(0, 45), "/kiosk/live?cycle=45");
  assert.equal(buildLiveUrl(24, 45), "/kiosk/live?border=24&cycle=45");
  assert.equal(
    buildLiveUrl(24, 45, true),
    "/kiosk/live?border=24&cycle=45&fadein=true"
  );
  assert.equal(buildLiveUrl(500, 5), "/kiosk/live?border=240&cycle=10");
});

test("buildOffsetKioskUrl formats /kiosk/viikko and /kiosk/kuukausi URLs with optional border and fadein", () => {
  assert.equal(buildOffsetKioskUrl("/kiosk/viikko", 0, 0), "/kiosk/viikko");
  assert.equal(
    buildOffsetKioskUrl("/kiosk/viikko", 0, 0, true),
    "/kiosk/viikko?fadein=true"
  );
  assert.equal(
    buildOffsetKioskUrl("/kiosk/viikko", 1, 24),
    "/kiosk/viikko?border=24#1"
  );
  assert.equal(
    buildOffsetKioskUrl("/kiosk/viikko", 1, 24, true),
    "/kiosk/viikko?border=24&fadein=true#1"
  );
  assert.equal(
    buildOffsetKioskUrl("/kiosk/kuukausi", 2, 48),
    "/kiosk/kuukausi?border=48#2"
  );
  assert.equal(
    buildOffsetKioskUrl("/kiosk/kuukausi", 0, 500),
    "/kiosk/kuukausi?border=240"
  );
});

test("buildKansliaUrl formats /kiosk/kanslia URLs with optional border and fadein", () => {
  assert.equal(buildKansliaUrl(0), "/kiosk/kanslia");
  assert.equal(buildKansliaUrl(0, true), "/kiosk/kanslia?fadein=true");
  assert.equal(buildKansliaUrl(24), "/kiosk/kanslia?border=24");
  assert.equal(
    buildKansliaUrl(24, true),
    "/kiosk/kanslia?border=24&fadein=true"
  );
});

test("getIsoWeekInfo and getWeekStartDateKey calculate Helsinki weeks accurately", () => {
  assert.deepEqual(getIsoWeekInfo("2026-12-07"), { week: 50, isoYear: 2026 });
  assert.equal(getWeekStartDateKey("2026-12-09", 0), "2026-12-07");
  assert.equal(getWeekStartDateKey("2026-12-09", 1), "2026-12-14");
});

test("buildMonthGrid builds Monday-first weeks for December 2026", () => {
  const target = getTargetYearMonth("2026-12-07", 0);
  assert.deepEqual(target, { year: 2026, month: 12 });
  const grid = buildMonthGrid(2026, 12);
  assert.equal(grid[0].days[0].dateKey, "2026-11-30");
  assert.equal(grid[0].days[0].isCurrentMonth, false);
  assert.equal(grid[0].days[1].dateKey, "2026-12-01");
  assert.equal(grid[0].days[1].isCurrentMonth, true);
  assert.equal(grid[grid.length - 1].days[6].dateKey, "2027-01-03");
});

test("cleanDescriptionToSnippet strips HTML and URLs cleanly", () => {
  const raw =
    'Ohjeistus alkaa<br>Ruokailu: 11.15<br><a href="https://example.com/foo">Lisätiedot</a> https://drive.google.com/open?id=123';
  const cleaned = cleanDescriptionToSnippet(raw);
  assert.equal(cleaned, "Ohjeistus alkaa · Ruokailu: 11.15 · Lisätiedot");
});

test("categorizeEvent detects exams, abi events, holidays, and festivities", () => {
  assert.equal(categorizeEvent("Uusinta 1", null), "exam");
  assert.equal(categorizeEvent("Abien yhteishakutunti", null), "opo");
  assert.equal(categorizeEvent("Joululoma", null), "holiday");
  assert.equal(categorizeEvent("Joulujuhla", null), "event");
  assert.equal(categorizeEvent("Opopäivystys kirjaston edessä", null), "opo");
});

test("categorizeEvent handles opo, paja, schedule, ib, and ICS edge cases", () => {
  // Holiday false-positive guards
  assert.equal(
    categorizeEvent(
      "Tilun bändi-ilta",
      "Paikka: Kulttuuritehdas Vernissa · Vapaa pääsy"
    ),
    "event"
  );
  assert.equal(categorizeEvent("Vappugaala", null), "event");
  assert.equal(categorizeEvent("Vappugaala ja kulttuurien päivä", null), "event");
  assert.equal(categorizeEvent("Vappu", null), "holiday");

  // YO non-exam vs exam
  assert.equal(categorizeEvent("Yo-juhla / lakkiaiset", null), "abi");
  assert.equal(categorizeEvent("Syksyn yo-juhlan kenraaliharjoitus", null), "abi");
  assert.equal(categorizeEvent("YO-päivystys kirjaston edessä", null), "opo");
  assert.equal(categorizeEvent("YO-ilmoittautuminen jatkaville Wilmassa", null), "opo");

  // Abi traditions & courses
  assert.equal(categorizeEvent("Wanhojen tanssit", null), "abi");
  assert.equal(categorizeEvent("Vanhojen tanssien harjoitukset", null), "abi");
  assert.equal(categorizeEvent("Penkkarigaala", null), "abi");
  assert.equal(categorizeEvent("Penkkarit", null), "abi");
  assert.equal(categorizeEvent("ENA-abikurssin aloitus", null), "abi");

  // Exams (including IB exams & uusinnat)
  assert.equal(categorizeEvent("IB final exams", null), "exam");
  assert.equal(categorizeEvent("IB November exams", null), "exam");
  assert.equal(categorizeEvent("IB-finals", null), "exam");
  assert.equal(categorizeEvent("Uusintojen arvosanat Wilmaan", null), "exam");
  assert.equal(categorizeEvent("S2-opiskelijoiden kielitesti Kaarna-salissa", null), "exam");

  // Pajat
  assert.equal(categorizeEvent("Study Cafe", null), "paja");
  assert.equal(categorizeEvent("Matikkapaja", null), "paja");
  assert.equal(categorizeEvent("Z-paja", null), "paja");
  assert.equal(categorizeEvent("Opiskelupaja", null), "paja");

  // OPO
  assert.equal(categorizeEvent("Korkeakoulujen kevään 2. yhteishaku", null), "opo");
  assert.equal(categorizeEvent("1. periodin Wilma-valinnat päättyvät", null), "opo");
  assert.equal(categorizeEvent("Valintamuutokset periodiin 5", null), "opo");

  // Schedule
  assert.equal(categorizeEvent("Etäpäivä", null), "schedule");
  assert.equal(categorizeEvent("Poikkeusaikataulu 1. oppitunnilla", null), "schedule");
  assert.equal(categorizeEvent("Palkit 6+8", null), "schedule");
  assert.equal(categorizeEvent("5-palkin tunti klo 9-10", null), "schedule");
  assert.equal(categorizeEvent("Lukuviikko", null), "schedule");
  assert.equal(categorizeEvent("Sisällesuojautuminen, harjoitus", null), "schedule");
  assert.equal(categorizeEvent("Ruokailuvuorot 10.12.", null), "schedule");

  // IB programme
  assert.equal(categorizeEvent("IB23 TOK ESSAY Final version", null), "ib");
  assert.equal(categorizeEvent("IB23 CHEMISTRY IA First draft", null), "ib");
  assert.equal(categorizeEvent("IB23 CAS 60% DONE", null), "ib");

  // Title-first fallback to description
  assert.equal(categorizeEvent("Yleinen tiedote", "Study Cafe klo 14"), "paja");
});

test("categorizeEvent detects YO matriculation exams without false-positives", () => {
  // Positive matches
  assert.equal(categorizeEvent("YO-koe", null), "yo");
  assert.equal(categorizeEvent("YO: Äidinkieli", null), "yo");
  assert.equal(categorizeEvent("YO-kirjoitukset", null), "yo");
  assert.equal(categorizeEvent("YO matematiikka", null), "yo");
  assert.equal(categorizeEvent("yo englanti", null), "yo");
  assert.equal(categorizeEvent("Ylioppilaskoe", null), "yo");
  assert.equal(categorizeEvent("Ylioppilastutkinto", null), "yo");
  assert.equal(categorizeEvent("Ylioppilaskirjoitukset", null), "yo");

  // Non-matches (words containing "yo" as substring or non-exam ylioppilas events)
  assert.equal(categorizeEvent("Tokyo-teemapäivä", null), "event");
  assert.equal(categorizeEvent("Crayon-työpaja", null), "general");
  assert.equal(categorizeEvent("Yolo-kerho", null), "general");
  assert.equal(categorizeEvent("Kyoto-vierailu", null), "event");
  assert.equal(categorizeEvent("Ylioppilasjuhla", null), "abi");
});

test("parseIcsTextToPayload handles DATE, UTC, DST, milestones, and RRULE overrides", () => {
  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "X-WR-CALNAME:Tilu Lukuvuosi",
    "X-WR-CALDESC:Tikkurilan lukion opiskelijakalenteri",
    "BEGIN:VEVENT",
    "UID:allday-single",
    "DTSTART;VALUE=DATE:20261209",
    "DTEND;VALUE=DATE:20261210",
    "SUMMARY:Futsal-turnaus",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:allday-multi",
    "DTSTART;VALUE=DATE:20261221",
    "DTEND;VALUE=DATE:20270107",
    "SUMMARY:Joululoma",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:winter-timed",
    "DTSTART:20261215T123000Z",
    "DTEND:20261215T153000Z",
    "LOCATION:Kaarna-sali",
    "SUMMARY:Uusinta 1",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:milestone",
    "DTSTART:20261210T110000Z",
    "DTEND:20261210T110000Z",
    "SUMMARY:Uusintailmoittautuminen päättyy kello 13",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:summer-dst",
    "DTSTART:20270515T100000Z",
    "DTEND:20270515T113000Z",
    "SUMMARY:Kevätjuhlaharjoitus",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:rec-1",
    "DTSTART;TZID=Europe/Helsinki:20261214T083000",
    "DTEND;TZID=Europe/Helsinki:20261214T100000",
    "RRULE:FREQ=DAILY;COUNT=3",
    "EXDATE;TZID=Europe/Helsinki:20261215T083000",
    "SUMMARY:Palkki A",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:rec-1",
    "RECURRENCE-ID;TZID=Europe/Helsinki:20261216T083000",
    "DTSTART;TZID=Europe/Helsinki:20261216T090000",
    "DTEND;TZID=Europe/Helsinki:20261216T103000",
    "SUMMARY:Palkki B (muutettu)",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const now = new Date("2026-12-07T10:00:00Z");
  const payload = parseIcsTextToPayload(sampleIcs, now);

  assert.equal(payload.calendarName, "Tilu Lukuvuosi");

  const futsal = payload.events.find((e) => e.title === "Futsal-turnaus");
  assert.ok(futsal);
  assert.equal(futsal.allDay, true);
  assert.equal(futsal.startDateKey, "2026-12-09");
  assert.equal(futsal.endDateKey, "2026-12-09");

  const holiday = payload.events.find((e) => e.title === "Joululoma");
  assert.ok(holiday);
  assert.equal(holiday.startDateKey, "2026-12-21");
  assert.equal(holiday.endDateKey, "2027-01-06");

  const uusinta = payload.events.find((e) => e.title === "Uusinta 1");
  assert.ok(uusinta);
  assert.equal(uusinta.startDateKey, "2026-12-15");
  assert.equal(uusinta.startTimeLabel, "14:30");
  assert.equal(uusinta.endTimeLabel, "17:30");
  assert.equal(uusinta.location, "Kaarna-sali");

  const milestone = payload.events.find((e) => e.title.startsWith("Uusintailmoittautuminen"));
  assert.ok(milestone);
  assert.equal(milestone.startTimeLabel, "13:00");
  assert.equal(milestone.endTimeLabel, null);

  const summer = payload.events.find((e) => e.title === "Kevätjuhlaharjoitus");
  assert.ok(summer);
  assert.equal(summer.startTimeLabel, "13:00");
  assert.equal(summer.endTimeLabel, "14:30");

  // RRULE occurrences: Dec 14 (Palkki A), Dec 15 excluded, Dec 16 overridden (Palkki B)
  assert.equal(
    getEventsForDateKey(payload.events, "2026-12-14").some((e) => e.title === "Palkki A"),
    true
  );
  assert.equal(
    getEventsForDateKey(payload.events, "2026-12-15").some((e) => e.title === "Palkki A"),
    false
  );
  assert.equal(
    getEventsForDateKey(payload.events, "2026-12-16").some(
      (e) => e.title === "Palkki B (muutettu)"
    ),
    true
  );
});

test("parseIcsTextToPayload moves Periodi 1-5 banners into periods and keeps regular events", () => {
  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:period-3",
    "DTSTART;VALUE=DATE:20261202",
    "DTEND;VALUE=DATE:20270210",
    "SUMMARY:Periodi 3",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:lunch-shift",
    "DTSTART:20261202T091500Z",
    "DTEND:20261202T101500Z",
    "SUMMARY:Ruokavuorot periodissa 3",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const payload = parseIcsTextToPayload(sampleIcs, new Date("2026-12-07T10:00:00Z"));
  assert.equal(payload.periods.length, 1);
  assert.equal(payload.periods[0].label, "Periodi 3");
  assert.equal(payload.events.some((e) => e.title === "Periodi 3"), false);
  assert.equal(
    payload.events.some((e) => e.title === "Ruokavuorot periodissa 3"),
    true
  );
});

test("English date and period helpers format labels accurately", () => {
  assert.equal(getEnglishWeekdayFullName(0), "Monday");
  assert.equal(getEnglishWeekdayFullName(6), "Sunday");
  assert.equal(getEnglishWeekdayShortName(0), "Mon");
  assert.equal(getEnglishWeekdayShortName(4), "Fri");
  assert.equal(getEnglishMonthName(1), "January");
  assert.equal(getEnglishMonthName(12), "December");
  assert.equal(formatPeriodLabelEn("Periodi 3"), "Period 3");
  assert.equal(
    formatPeriodLabelEn("Periodi 3 · Periodi 4"),
    "Period 3 · Period 4"
  );
});

test("parseIcsTextToPayload produces deterministic UTC startIso/endIso for all-day events and detects public holidays", async () => {
  const {
    formatDateRangeLabel,
    getEventDayTimeInfo,
    hasWeekendEventsInWeek,
  } = await import("../date-utils");

  assert.equal(categorizeEvent("Loppiainen", null), "holiday");
  assert.equal(categorizeEvent("Vappu", null), "holiday");

  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:allday-det",
    "DTSTART;VALUE=DATE:20261212",
    "DTEND;VALUE=DATE:20261213",
    "SUMMARY:Lauantaiturnaus",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:multiday-timed",
    "DTSTART:20261211T160000Z",
    "DTEND:20261213T120000Z",
    "SUMMARY:Leirikoulu",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const payload = parseIcsTextToPayload(
    sampleIcs,
    new Date("2026-12-07T10:00:00Z")
  );
  const sat = payload.events.find((e) => e.title === "Lauantaiturnaus");
  assert.ok(sat);
  assert.equal(sat.startIso, "2026-12-12T00:00:00.000Z");
  assert.equal(sat.endIso, "2026-12-12T23:59:59.999Z");

  assert.equal(hasWeekendEventsInWeek(payload.events, "2026-12-07"), true);
  assert.equal(hasWeekendEventsInWeek(payload.events, "2026-12-14"), false);

  assert.equal(formatDateRangeLabel("2026-12-11", "2026-12-11"), "11.12.2026");
  assert.equal(formatDateRangeLabel("2026-12-09", "2026-12-11"), "9.–11.12.2026");

  const camp = payload.events.find((e) => e.title === "Leirikoulu");
  assert.ok(camp);
  assert.deepEqual(getEventDayTimeInfo(camp, "2026-12-11"), {
    isAllDayForDay: false,
    timeLabel: "18:00→",
  });
  assert.deepEqual(getEventDayTimeInfo(camp, "2026-12-12"), {
    isAllDayForDay: true,
    timeLabel: "",
  });
  assert.deepEqual(getEventDayTimeInfo(camp, "2026-12-13"), {
    isAllDayForDay: false,
    timeLabel: "→14:00",
  });
});

test("partitionWeekEvents hoists 3+ day all-day events and keeps short/timed events in day columns", async () => {
  const { partitionWeekEvents } = await import("../date-utils");

  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:whole-week",
    "DTSTART;VALUE=DATE:20270111",
    "DTEND;VALUE=DATE:20270118",
    "SUMMARY:Korkeakoulujen kevään 1. yhteishaku",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:two-day",
    "DTSTART;VALUE=DATE:20270112",
    "DTEND;VALUE=DATE:20270114",
    "SUMMARY:Lyhyt teemapäivä",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:timed-mon",
    "DTSTART:20270111T111500Z",
    "DTEND:20270111T121500Z",
    "SUMMARY:OPKH-kokous",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const payload = parseIcsTextToPayload(
    sampleIcs,
    new Date("2027-01-11T08:00:00Z")
  );

  const partition = partitionWeekEvents(payload.events, "2027-01-11", 7);
  assert.equal(partition.spanningEvents.length, 1);
  assert.equal(
    partition.spanningEvents[0].title,
    "Korkeakoulujen kevään 1. yhteishaku"
  );

  const monTitles = partition.getDayEvents("2027-01-11").map((e) => e.title);
  assert.deepEqual(monTitles, ["OPKH-kokous"]);

  const tueTitles = partition.getDayEvents("2027-01-12").map((e) => e.title);
  assert.deepEqual(tueTitles, ["Lyhyt teemapäivä"]);

  const thuTitles = partition.getDayEvents("2027-01-14").map((e) => e.title);
  assert.deepEqual(thuTitles, []);

  const { hasWeekendEventsInWeek } = await import("../date-utils");
  assert.equal(hasWeekendEventsInWeek(payload.events, "2027-01-11"), false);
});

test("parseIcsTextToPayload extracts ATTACH URLs, filenames, and mimeTypes while ignoring binary values", () => {
  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:attach-test",
    "DTSTART:20270112T080000Z",
    "DTEND:20270112T090000Z",
    "SUMMARY:Ruokailuinfo",
    'ATTACH;FILENAME="Ruokavuorot%20periodissa%203.pdf";FMTTYPE=application/pdf:https://drive.google.com/file/d/123/view',
    "ATTACH;FILENAME=Ohje.docx:https://drive.google.com/file/d/45",
    " 6/view",
    "ATTACH:https://example.com/plain.pdf",
    "ATTACH;VALUE=BINARY;ENCODING=BASE64:SGVsbG8=",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const payload = parseIcsTextToPayload(
    sampleIcs,
    new Date("2027-01-11T08:00:00Z")
  );

  assert.equal(payload.events.length, 1);
  assert.deepEqual(payload.events[0].attachments, [
    {
      url: "https://drive.google.com/file/d/123/view",
      filename: "Ruokavuorot periodissa 3.pdf",
      mimeType: "application/pdf",
    },
    {
      url: "https://drive.google.com/file/d/456/view",
      filename: "Ohje.docx",
    },
    {
      url: "https://example.com/plain.pdf",
      filename: "Liite",
    },
  ]);
});

test("toGoogleDrivePreviewUrl converts Drive view and open URLs to preview URLs", () => {
  assert.equal(
    toGoogleDrivePreviewUrl("https://drive.google.com/file/d/1AbC_123/view?usp=sharing"),
    "https://drive.google.com/file/d/1AbC_123/preview"
  );
  assert.equal(
    toGoogleDrivePreviewUrl("https://drive.google.com/open?id=9XyZ-456"),
    "https://drive.google.com/file/d/9XyZ-456/preview"
  );
  assert.equal(
    toGoogleDrivePreviewUrl("https://example.com/schedule.pdf"),
    "https://example.com/schedule.pdf"
  );
});

test("parseIcsTextToPayload selects active Ruokavuorot schedule by DTSTART", () => {
  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:ruoka-p2",
    "DTSTART;VALUE=DATE:20261015",
    "DTEND;VALUE=DATE:20261016",
    "SUMMARY:Ruokavuorot periodissa 2",
    'ATTACH;FILENAME="Ruokavuorot_P2.pdf";FMTTYPE=application/pdf:https://drive.google.com/file/d/oldP2/view',
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:ruoka-p3",
    "DTSTART;VALUE=DATE:20261120",
    "DTEND;VALUE=DATE:20261121",
    "SUMMARY:Ruokavuorot periodissa 3",
    'ATTACH;FILENAME="Ruokavuorot_P3.pdf";FMTTYPE=application/pdf:https://drive.google.com/file/d/activeP3/view',
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:ruoka-p4",
    "DTSTART;VALUE=DATE:20270201",
    "DTEND;VALUE=DATE:20270202",
    "SUMMARY:Ruokavuorot periodissa 4",
    'ATTACH;FILENAME="Ruokavuorot_P4.pdf";FMTTYPE=application/pdf:https://drive.google.com/file/d/futureP4/view',
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:ruoka-no-attach",
    "DTSTART;VALUE=DATE:20261201",
    "DTEND;VALUE=DATE:20261202",
    "SUMMARY:Ruokavuorot muutos",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  // On 2026-12-09, Period 3 (2026-11-20, even >14 days old) is active over Period 2 and Period 4
  const payload = parseIcsTextToPayload(
    sampleIcs,
    new Date("2026-12-09T10:00:00Z")
  );
  assert.deepEqual(payload.ruokavuorot, {
    eventId: "ruoka-p3",
    title: "Ruokavuorot periodissa 3",
    startDateKey: "2026-11-20",
    filename: "Ruokavuorot_P3.pdf",
    url: "https://drive.google.com/file/d/activeP3/view",
    previewUrl: "https://drive.google.com/file/d/activeP3/preview",
    mimeType: "application/pdf",
  });

  // Before any have started (2026-10-01), falls back to nearest upcoming (Period 2)
  const earlyPayload = parseIcsTextToPayload(
    sampleIcs,
    new Date("2026-10-01T10:00:00Z")
  );
  assert.equal(earlyPayload.ruokavuorot?.eventId, "ruoka-p2");
});

test("parseIcsTextToPayload breaks same-date Ruokavuorot ties by LAST-MODIFIED / DTSTAMP descending", () => {
  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:ruoka-old",
    "DTSTART;VALUE=DATE:20261209",
    "DTEND;VALUE=DATE:20261210",
    "DTSTAMP:20261201T080000Z",
    "LAST-MODIFIED:20261201T080000Z",
    "SUMMARY:Ruokavuorot periodissa 3 (vanha)",
    'ATTACH;FILENAME="Ruokavuorot_old.pdf";FMTTYPE=application/pdf:https://drive.google.com/file/d/oldSameDay/view',
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:ruoka-new",
    "DTSTART;VALUE=DATE:20261209",
    "DTEND;VALUE=DATE:20261210",
    "DTSTAMP:20261208T090000Z",
    "LAST-MODIFIED:20261209T073000Z",
    "SUMMARY:Ruokavuorot periodissa 3 (korjattu)",
    'ATTACH;FILENAME="Ruokavuorot_new.pdf";FMTTYPE=application/pdf:https://drive.google.com/file/d/newSameDay/view',
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const payload = parseIcsTextToPayload(
    sampleIcs,
    new Date("2026-12-09T10:00:00Z")
  );
  assert.equal(payload.ruokavuorot?.eventId, "ruoka-new");
  assert.equal(
    payload.ruokavuorot?.url,
    "https://drive.google.com/file/d/newSameDay/view"
  );
});


test("getVisibleWeekDayIndices and getWeekendDayFlags show Saturday and Sunday independently", async () => {
  const {
    formatWeekRangeLabel,
    getVisibleWeekDayIndices,
    getWeekendDayFlags,
  } = await import("../date-utils");

  // Week starting Monday 2026-12-14 (Sat = 2026-12-19, Sun = 2026-12-20)
  const satOnlyIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:joulujuhla-sat",
    "DTSTART;VALUE=DATE:20261219",
    "DTEND;VALUE=DATE:20261220",
    "SUMMARY:Joulujuhla",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const satPayload = parseIcsTextToPayload(
    satOnlyIcs,
    new Date("2026-12-14T08:00:00Z")
  );
  assert.deepEqual(
    getVisibleWeekDayIndices(satPayload.events, "2026-12-14"),
    [0, 1, 2, 3, 4, 5]
  );
  const satFlags = getWeekendDayFlags(satPayload.events, "2026-12-14");
  assert.deepEqual(satFlags, {
    includeSaturday: true,
    includeSunday: false,
    maxDayIndex: 5,
  });
  assert.equal(
    formatWeekRangeLabel("2026-12-14", satFlags.maxDayIndex),
    "14.–19.12.2026"
  );

  // Sunday-only event
  const sunOnlyIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:sun-event",
    "DTSTART;VALUE=DATE:20261220",
    "DTEND;VALUE=DATE:20261221",
    "SUMMARY:Sunnuntain tapahtuma",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const sunPayload = parseIcsTextToPayload(
    sunOnlyIcs,
    new Date("2026-12-14T08:00:00Z")
  );
  assert.deepEqual(
    getVisibleWeekDayIndices(sunPayload.events, "2026-12-14"),
    [0, 1, 2, 3, 4, 6]
  );
  assert.deepEqual(getWeekendDayFlags(sunPayload.events, "2026-12-14"), {
    includeSaturday: false,
    includeSunday: true,
    maxDayIndex: 6,
  });

  // Today is Saturday with no events: Saturday is preserved, empty Sunday is excluded
  assert.deepEqual(
    getVisibleWeekDayIndices([], "2026-12-14", "2026-12-19"),
    [0, 1, 2, 3, 4, 5]
  );
});

test("parseIcsTextToPayload retains single and recurring events at least 3 months (14 weeks) in the past", () => {
  // Reference date: 2026-12-14; 14 weeks earlier is 2026-09-07 (98 days back), 105 days earlier is 2026-08-31.
  const now = new Date("2026-12-14T10:00:00Z");
  const sampleIcs = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    "UID:past-105d",
    "DTSTART;VALUE=DATE:20260831",
    "DTEND;VALUE=DATE:20260901",
    "SUMMARY:Lukuvuoden alku",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:past-too-old",
    "DTSTART;VALUE=DATE:20260801",
    "DTEND;VALUE=DATE:20260802",
    "SUMMARY:Vanha kesätapahtuma",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:past-rrule",
    "DTSTART;TZID=Europe/Helsinki:20260907T090000",
    "DTEND;TZID=Europe/Helsinki:20260907T100000",
    "RRULE:FREQ=WEEKLY;COUNT=3",
    "SUMMARY:Viikkoinfo",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const payload = parseIcsTextToPayload(sampleIcs, now);

  assert.ok(
    payload.fromDateKey <= "2026-08-31",
    `Expected fromDateKey (${payload.fromDateKey}) to cover at least 105 days before 2026-12-14`
  );
  assert.ok(
    getEventsForDateKey(payload.events, "2026-08-31").some(
      (e) => e.title === "Lukuvuoden alku"
    ),
    "Expected single event 105 days in the past to be retained"
  );
  assert.equal(
    getEventsForDateKey(payload.events, "2026-08-01").some(
      (e) => e.title === "Vanha kesätapahtuma"
    ),
    false,
    "Expected events older than the lookback window to be excluded"
  );
  assert.ok(
    getEventsForDateKey(payload.events, "2026-09-07").some(
      (e) => e.title === "Viikkoinfo"
    ),
    "Expected recurring event 14 weeks in the past to be expanded and retained"
  );
  assert.ok(
    getEventsForDateKey(payload.events, "2026-09-21").some(
      (e) => e.title === "Viikkoinfo"
    ),
    "Expected subsequent recurring instances in the past window to be retained"
  );
});

test("getMonthOffsetForDateKey and getWeekOffsetForDateKey sync across month/year boundaries", () => {
  assert.equal(getMonthOffsetForDateKey("2026-12-17", "2026-12-01"), 0);
  assert.equal(getMonthOffsetForDateKey("2026-12-17", "2027-01-10"), 1);
  assert.equal(getMonthOffsetForDateKey("2026-12-17", "2026-10-05"), -2);

  assert.equal(getWeekOffsetForDateKey("2026-12-17", "2026-12-14"), 0);
  assert.equal(getWeekOffsetForDateKey("2026-12-17", "2027-01-01"), 2);
  assert.equal(getWeekOffsetForDateKey("2026-12-17", "2026-12-07"), -1);
});
