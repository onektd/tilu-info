import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  getActiveStudentNavTab,
  normalizeStudentPathname,
} from "../../components/calendar-ui";

const SRC_ROOT = path.resolve(__dirname, "../..");

function readCss(relPath: string): string {
  return fs.readFileSync(path.join(SRC_ROOT, relPath), "utf8");
}

function extractRuleBlock(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, "m"));
  assert.ok(match, `Expected CSS rule for ${selector}`);
  return match[1];
}

function parseHexToken(globalsCss: string, tokenName: string): string {
  const match = globalsCss.match(
    new RegExp(`${tokenName}\\s*:\\s*(#[0-9a-fA-F]{6})\\s*;`)
  );
  if (match) return match[1];

  const aliasMatch = globalsCss.match(
    new RegExp(`${tokenName}\\s*:\\s*var\\((--[a-z0-9-]+)\\)\\s*;`)
  );
  assert.ok(aliasMatch, `Expected token ${tokenName} in globals.css`);
  return parseHexToken(globalsCss, aliasMatch[1]);
}

function contrastRatio(hexA: string, hexB: string): number {
  const toRgb = (hex: string) => {
    const clean = hex.replace("#", "");
    return [0, 2, 4].map((i) => Number.parseInt(clean.slice(i, i + 2), 16));
  };
  const relLum = (rgb: number[]) =>
    rgb
      .map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      })
      .reduce((acc, v, idx) => acc + v * [0.2126, 0.7152, 0.0722][idx], 0);

  const l1 = relLum(toRgb(hexA));
  const l2 = relLum(toRgb(hexB));
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test("DayCard .dayName allows unhyphenated Finnish compound words to wrap inside flex .dayTitleGroup", () => {
  const css = readCss("components/DayCard.module.css");
  const block = extractRuleBlock(css, ".dayName");

  const hasAnywhere = /overflow-wrap\s*:\s*anywhere\s*;/.test(block);
  const hasConstrainedFlex =
    /min-width\s*:\s*0\s*;/.test(block) &&
    (/max-width\s*:\s*100%\s*;/.test(block) || /width\s*:\s*100%\s*;/.test(block));

  assert.ok(
    hasAnywhere || hasConstrainedFlex,
    "DayCard.module.css .dayName is a flex item inside .dayTitleGroup; without `overflow-wrap: anywhere` or `min-width: 0; max-width: 100%`, long Finnish compound words expand past 360px (scrollWidth=407 on / and clipped on /viikko)."
  );
});

test("KansliaCards .staffName wraps within .staffHeaderBlock and .staffCard at 360px", () => {
  const css = readCss("components/KansliaCards.module.css");
  const headerBlock = extractRuleBlock(css, ".staffHeaderBlock");
  const nameBlock = extractRuleBlock(css, ".staffName");

  const headerConstrained =
    /min-width\s*:\s*0\s*;/.test(headerBlock) &&
    /width\s*:\s*100%\s*;/.test(headerBlock);
  const nameConstrained =
    /overflow-wrap\s*:\s*anywhere\s*;/.test(nameBlock) ||
    (/max-width\s*:\s*100%\s*;/.test(nameBlock) &&
      (/min-width\s*:\s*0\s*;/.test(nameBlock) || headerConstrained));

  assert.ok(
    nameConstrained,
    "KansliaCards.module.css .staffName inside flex column .staffHeaderBlock overflows .staffCard at 360px (scrollWidth=498 on /henkilokunta) unless constrained with `overflow-wrap: anywhere` or `min-width: 0; max-width: 100%`."
  );
});

test("StaffDirectoryPage .searchInput placeholder meets WCAG AA (>= 4.5:1) contrast against input background", () => {
  const globalsCss = readCss("app/globals.css");
  const staffCss = readCss("components/StaffDirectoryPage.module.css");

  const inputBlock = extractRuleBlock(staffCss, ".searchInput");
  const placeholderBlock = extractRuleBlock(staffCss, ".searchInput::placeholder");

  const bgMatch = inputBlock.match(/background\s*:\s*var\((--[a-z0-9-]+)\)\s*;/);
  const fgMatch = placeholderBlock.match(/color\s*:\s*var\((--[a-z0-9-]+)\)\s*;/);
  assert.ok(bgMatch && fgMatch, "Expected CSS variable colors on .searchInput and ::placeholder");

  const bgHex = parseHexToken(globalsCss, bgMatch[1]);
  const fgHex = parseHexToken(globalsCss, fgMatch[1]);
  const ratio = contrastRatio(fgHex, bgHex);

  assert.ok(
    ratio >= 4.5,
    `StaffDirectoryPage .searchInput::placeholder (${fgMatch[1]}=${fgHex} on ${bgMatch[1]}=${bgHex}) has contrast ${ratio.toFixed(2)}:1 < 4.5:1 WCAG AA`
  );
});

test("StudentShell marks Kalenteri active for /, /viikko, and /kuukausi on initial render", () => {
  for (const route of ["/", "/index.html", "/viikko", "/viikko/", "/kuukausi", "/kuukausi/", "", null, undefined]) {
    assert.equal(
      getActiveStudentNavTab(route),
      "calendar",
      `Expected route ${String(route)} to activate calendar tab`
    );
  }

  assert.equal(normalizeStudentPathname("/ruokavuorot/"), "/ruokavuorot");
  assert.equal(getActiveStudentNavTab("/ruokavuorot"), "ruokavuorot");
  assert.equal(getActiveStudentNavTab("/ruokavuorot/"), "ruokavuorot");
  assert.equal(getActiveStudentNavTab("/henkilokunta"), "staff");
  assert.equal(getActiveStudentNavTab("/henkilokunta/"), "staff");
  assert.equal(getActiveStudentNavTab("/kanslia"), null);

  const shellTsx = readCss("components/StudentShell.tsx");
  assert.match(shellTsx, /getActiveStudentNavTab/);
  assert.match(shellTsx, /isCalendar\s*\?\s*styles\.navTabActive\s*:\s*""/);
  assert.match(shellTsx, /aria-current=\{isCalendar\s*\?\s*"page"\s*:\s*undefined\}/);

  const calendarPageTsx = readCss("components/StudentCalendarPage.tsx");
  assert.match(calendarPageTsx, /<StudentShell\s+activeTab="calendar">/);
});

test("ModalDialog implements Tab/Shift+Tab focus trapping and Escape dismissal", () => {
  const modalTsx = readCss("components/ModalDialog.tsx");
  assert.match(modalTsx, /event\.key === "Escape"/);
  assert.match(modalTsx, /event\.key === "Tab"/);
  assert.match(modalTsx, /event\.shiftKey/);
  assert.match(modalTsx, /aria-modal="true"/);
});
