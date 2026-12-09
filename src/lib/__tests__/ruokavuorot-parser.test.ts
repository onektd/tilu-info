import assert from "node:assert/strict";
import test from "node:test";
import {
  parseRuokavuorotFromTextItems,
  type PdfTextItem,
} from "../ruokavuorot-parser";

function buildSamplePdfItems(): PdfTextItem[] {
  return [
    { text: "Periodi 3", x: 50, y: 780 },

    // Weekday headers
    { text: "MAANANTAI", x: 150, y: 740 },
    { text: "TIISTAI", x: 250, y: 740 },
    { text: "KESKIVIIKKO", x: 350, y: 740 },
    { text: "TORSTAI", x: 450, y: 740 },
    { text: "PERJANTAI", x: 550, y: 740 },

    // Palkki subheaders
    { text: "1. PALKKI", x: 150, y: 724 },
    { text: "2. PALKKI", x: 250, y: 724 },
    { text: "3. PALKKI", x: 350, y: 724 },
    { text: "4. PALKKI", x: 450, y: 724 },
    { text: "5. PALKKI", x: 550, y: 724 },

    // 1. VUORO
    { text: "1. VUORO", x: 40, y: 690 },
    { text: "Ruokailu 10:45-11:15", x: 40, y: 676 },
    { text: "Oppitunti 11:15-12:00", x: 40, y: 664 },
    { text: "ENA06", x: 152, y: 690 },
    { text: "IBPHIH2+S.37", x: 152, y: 676 },
    { text: "MAA04", x: 252, y: 690 },
    { text: "Hyppytunti", x: 352, y: 690 },
    { text: "RUB11", x: 452, y: 690 },
    { text: "FI01", x: 552, y: 690 },

    // 2. VUORO
    { text: "2. VUORO", x: 40, y: 610 },
    { text: "Ruokailu 11:15-11:45", x: 40, y: 596 },
    { text: "Oppitunti 10:45-11:15", x: 40, y: 584 },
    { text: "KE02", x: 152, y: 610 },
    { text: "BI03", x: 252, y: 610 },
    { text: "UE01", x: 352, y: 610 },
    { text: "HI02", x: 452, y: 610 },
    { text: "YH01", x: 552, y: 610 },
  ];
}

test("parseRuokavuorotFromTextItems extracts period, weekdays, palkki, shifts, and course codes by coordinates", () => {
  const parsed = parseRuokavuorotFromTextItems(buildSamplePdfItems());
  assert.ok(parsed);
  assert.equal(parsed.periodTitle, "Periodi 3");
  assert.equal(parsed.columns.length, 5);
  assert.deepEqual(
    parsed.columns.map((c) => `${c.label}:${c.palkki}`),
    [
      "Maanantai:1. PALKKI",
      "Tiistai:2. PALKKI",
      "Keskiviikko:3. PALKKI",
      "Torstai:4. PALKKI",
      "Perjantai:5. PALKKI",
    ]
  );

  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].label, "1. VUORO");
  assert.equal(parsed.rows[0].ruokailuTime, "10:45-11:15");
  assert.deepEqual(parsed.rows[0].oppituntiTimes, ["Oppitunti 11:15-12:00"]);
  assert.deepEqual(parsed.rows[0].cells.maanantai, ["ENA06", "IBPHIH2+S.37"]);
  assert.deepEqual(parsed.rows[0].cells.keskiviikko, ["Hyppytunti"]);

  assert.equal(parsed.rows[1].label, "2. VUORO");
  assert.equal(parsed.rows[1].ruokailuTime, "11:15-11:45");
  assert.deepEqual(parsed.rows[1].cells.perjantai, ["YH01"]);
});

test("parseRuokavuorotFromTextItems returns null when PDF has no text layer or missing weekdays", () => {
  assert.equal(parseRuokavuorotFromTextItems([]), null);

  const missingFriday = buildSamplePdfItems().filter(
    (item) => item.text !== "PERJANTAI"
  );
  assert.equal(parseRuokavuorotFromTextItems(missingFriday), null);
});
