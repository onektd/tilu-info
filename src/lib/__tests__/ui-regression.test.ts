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
  const css = readCss("components/DayCard/DayCard.module.css");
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
  const css = readCss("components/KansliaCards/KansliaCards.module.css");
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
  const staffCss = readCss("components/StaffDirectoryPage/StaffDirectoryPage.module.css");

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

test("StudentShell marks Tänään active for / and Kalenteri for /kalenteri, excluding kiosk routes", () => {
  for (const route of ["/", "/index.html", "", null, undefined]) {
    assert.equal(
      getActiveStudentNavTab(route),
      "today",
      `Expected route ${String(route)} to activate today tab`
    );
  }

  assert.equal(getActiveStudentNavTab("/kalenteri"), "calendar");
  assert.equal(getActiveStudentNavTab("/kalenteri/"), "calendar");
  assert.equal(normalizeStudentPathname("/ruokavuorot/"), "/ruokavuorot");
  assert.equal(getActiveStudentNavTab("/ruokavuorot"), "ruokavuorot");
  assert.equal(getActiveStudentNavTab("/ruokavuorot/"), "ruokavuorot");
  assert.equal(getActiveStudentNavTab("/henkilokunta"), "staff");
  assert.equal(getActiveStudentNavTab("/henkilokunta/"), "staff");
  assert.equal(getActiveStudentNavTab("/kanslia"), null);
  assert.equal(getActiveStudentNavTab("/kiosk/live"), null);
  assert.equal(getActiveStudentNavTab("/kiosk/viikko"), null);
  assert.equal(getActiveStudentNavTab("/kiosk/kuukausi"), null);
  assert.equal(getActiveStudentNavTab("/kiosk/kanslia"), null);

  const shellTsx = readCss("components/StudentShell/StudentShell.tsx");
  assert.match(shellTsx, /getActiveStudentNavTab/);
  assert.match(shellTsx, /tab:\s*"today",\s*href:\s*"\/",\s*label:\s*"Tänään"/);
  assert.match(shellTsx, /tab:\s*"calendar",\s*href:\s*"\/kalenteri",\s*label:\s*"Kalenteri"/);
  assert.match(shellTsx, /isActive\s*\?\s*styles\.navTabActive\s*:\s*""/);
  assert.match(shellTsx, /aria-current=\{isActive\s*\?\s*"page"\s*:\s*undefined\}/);

  const calendarPageTsx = readCss("components/StudentCalendarPage/StudentCalendarPage.tsx");
  assert.match(calendarPageTsx, /<StudentShell\s+activeTab="calendar">/);
});

test("ModalDialog implements Tab/Shift+Tab focus trapping and Escape dismissal", () => {
  const modalTsx = readCss("components/ModalDialog/ModalDialog.tsx");
  assert.match(modalTsx, /event\.key === "Escape"/);
  assert.match(modalTsx, /event\.key === "Tab"/);
  assert.match(modalTsx, /event\.shiftKey/);
  assert.match(modalTsx, /aria-modal="true"/);
});

function collectCssFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectCssFiles(fullPath));
    } else if (entry.name.endsWith(".css")) {
      results.push(fullPath);
    }
  }
  return results;
}

test("CSS uses fixed deterministic border-radius tokens with zero squircle or viewport-scaled radii", () => {
  const globalsCss = readCss("app/globals.css");
  for (const [token, value] of [
    ["--r-2xl", "24px"],
    ["--r-xl", "20px"],
    ["--r-lg", "16px"],
    ["--r-md", "12px"],
    ["--r-sm", "10px"],
    ["--r-xs", "6px"],
    ["--r-min", "6px"],
    ["--r-pill", "9999px"],
  ]) {
    assert.match(
      globalsCss,
      new RegExp(`${token}\\s*:\\s*${value}\\s*;`),
      `Expected ${token}: ${value}; in globals.css`
    );
  }

  assert.match(
    globalsCss,
    /--ease-pop\s*:\s*[^;]+;/,
    "Expected --ease-pop motion token in globals.css"
  );

  for (const filePath of collectCssFiles(SRC_ROOT)) {
    const css = fs.readFileSync(filePath, "utf8");
    const rel = path.relative(SRC_ROOT, filePath);
    assert.doesNotMatch(
      css,
      /corner-shape\s*:\s*squircle|\.squircle\b|\[data-squircle\]/,
      `Unexpected squircle rule in ${rel}`
    );

    const radiusMatches = css.matchAll(/border-radius\s*:\s*([^;]+);/g);
    for (const match of radiusMatches) {
      const value = match[1].trim();
      assert.match(
        value,
        /^(?:var\(--r[a-z0-9-]*\)|var\(--kiosk-panel-radius\)|max\(|calc\(|50%|0)/,
        `Unexpected non-token border-radius "${value}" in ${rel}`
      );
    }
  }
});

test("Nested-box containers use symmetric padding so inner badges/cards have equal edge gaps", () => {
  const kansliaCss = readCss("components/KansliaCards/KansliaCards.module.css");
  for (const selector of [
    ".statusCard",
    ".statusCard.surface_kiosk",
    ".contactRow",
    ".surface_kiosk .contactRow",
  ]) {
    const block = extractRuleBlock(kansliaCss, selector);
    assert.match(
      block,
      /padding\s*:\s*var\(--p[12]\)\s*;/,
      `Expected symmetric single-value padding in KansliaCards ${selector}`
    );
  }

  const bannerCss = readCss("components/WeekBannerStrip/WeekBannerStrip.module.css");
  assert.match(
    extractRuleBlock(bannerCss, ".weekBannerBtn"),
    /padding\s*:\s*var\(--p0\)\s*;/,
    "Expected symmetric padding in WeekBannerStrip .weekBannerBtn"
  );

  const eventCardCss = readCss("components/EventCard/EventCard.module.css");
  assert.match(
    extractRuleBlock(eventCardCss, ".card"),
    /padding\s*:\s*var\(--p1\)\s*;/,
    "Expected symmetric padding in EventCard .card"
  );

  const dayCardCss = readCss("components/DayCard/DayCard.module.css");
  assert.match(
    extractRuleBlock(dayCardCss, ".surface_student"),
    /padding\s*:\s*var\(--p0\)\s*;/,
    "Expected symmetric padding in DayCard .surface_student"
  );

  const headerCss = readCss("components/DisplayHeader/DisplayHeader.module.css");
  assert.match(
    extractRuleBlock(headerCss, ".header"),
    /padding\s*:\s*var\(--p0\)\s+var\(--s-5\)\s*;/,
    "Expected balanced horizontal optical inset in DisplayHeader .header"
  );
});

test("Buttons, segmented controls, inputs, and status badges follow component-tier rounding rules", () => {
  const calendarCss = readCss("components/StudentCalendarPage/StudentCalendarPage.module.css");
  assert.match(
    extractRuleBlock(calendarCss, ".navBtn,\n.todayBtn,\n.subscribeBtn"),
    /border-radius\s*:\s*var\(--r-pill\)\s*;/
  );

  const shellCss = readCss("components/StudentShell/StudentShell.module.css");
  const navBlock = extractRuleBlock(shellCss, ".nav");
  assert.match(navBlock, /border-radius\s*:\s*var\(--r-pill\)\s*;/);

  const kansliaCss = readCss("components/KansliaCards/KansliaCards.module.css");
  assert.match(
    extractRuleBlock(kansliaCss, ".copyBtn"),
    /border-radius\s*:\s*var\(--r-pill\)\s*;/
  );
  assert.match(
    extractRuleBlock(kansliaCss, ".statusBadge"),
    /border-radius\s*:\s*var\(--r-pill\)\s*;/
  );

  const popoverCss = readCss("components/EventDetailModal/EventDetailModal.module.css");
  assert.match(
    extractRuleBlock(popoverCss, ".closeBtn"),
    /border-radius\s*:\s*var\(--r-pill\)\s*;/
  );

  const modalCss = readCss("components/ModalDialog/ModalDialog.module.css");
  assert.match(
    extractRuleBlock(modalCss, ".closeBtn"),
    /border-radius\s*:\s*var\(--r-pill\)\s*;/
  );
});

test("White canvas, tonal grey surfaces, themeColor, and reduced transparency fallbacks are configured", () => {
  const layoutTsx = readCss("app/layout.tsx");
  assert.match(
    layoutTsx,
    /viewport\s*:\s*Viewport\s*=\s*\{[\s\S]*?themeColor\s*:\s*["']#ffffff["']/i,
    "Expected viewport.themeColor in src/app/layout.tsx to be #ffffff"
  );

  const globalsCss = readCss("app/globals.css");
  assert.equal(
    parseHexToken(globalsCss, "--bg-canvas").toLowerCase(),
    "#ffffff",
    "Expected --bg-canvas to resolve to #ffffff in globals.css"
  );
  assert.equal(
    parseHexToken(globalsCss, "--bg-tonal").toLowerCase(),
    "#f5f5f7",
    "Expected --bg-tonal to resolve to #f5f5f7 in globals.css"
  );

  const reducedTransparencyMatch = globalsCss.match(
    /@media\s*\(\s*prefers-reduced-transparency\s*:\s*reduce\s*\)\s*\{([\s\S]*?\n\})/
  );
  assert.ok(
    reducedTransparencyMatch,
    "Expected @media (prefers-reduced-transparency: reduce) rule in globals.css"
  );
  assert.match(
    reducedTransparencyMatch[1],
    /--bg-glass\s*:/,
    "Expected --bg-glass fallback inside prefers-reduced-transparency in globals.css"
  );
  assert.match(
    reducedTransparencyMatch[1],
    /--glass-blur\s*:\s*none\s*;/,
    "Expected --glass-blur: none inside prefers-reduced-transparency in globals.css"
  );
});

test("EventCard uses category-tinted background and border-left accent without wrapping category badge", () => {
  const eventCardCss = readCss("components/EventCard/EventCard.module.css");
  assert.match(
    eventCardCss,
    /border-left\s*:\s*var\(--s-1\)\s+solid\s+var\(--cat-/,
    "Expected EventCard.module.css to use category border-left accent"
  );

  const eventCardTsx = readCss("components/EventCard/EventCard.tsx");
  const topRightMatch = eventCardTsx.match(/styles\.topRight[\s\S]*?<\/span>\s*<\/span>/);
  assert.ok(topRightMatch, "Expected styles.topRight block in EventCard.tsx");
  assert.doesNotMatch(
    topRightMatch[0],
    /variant="category"/,
    "EventCard.tsx topRight should not render wrapping category Badge"
  );
});

test("DayCard keeps weekends on --bg-tonal and passes pulseDot on Tänään badge", () => {
  const dayCardCss = readCss("components/DayCard/DayCard.module.css");
  const weekendBlock = extractRuleBlock(dayCardCss, ".dayWeekend");
  assert.match(
    weekendBlock,
    /background(?:-color)?\s*:\s*var\(--bg-tonal\)\s*;/,
    "Expected DayCard .dayWeekend to use var(--bg-tonal)"
  );

  const dayCardTsx = readCss("components/DayCard/DayCard.tsx");
  assert.match(
    dayCardTsx,
    /isToday[\s\S]*?<Badge[^>]*\bpulseDot\b[^>]*>[\s\S]*?Tänään/,
    "Expected DayCard.tsx to pass pulseDot on the 'Tänään' Badge"
  );
});

test("ehdot/page.module.css has no invalid var(--s-9) token references", () => {
  const ehdotCss = readCss("app/ehdot/page.module.css");
  assert.doesNotMatch(
    ehdotCss,
    /var\(--s-9\)/,
    "ehdot/page.module.css must not reference undefined var(--s-9)"
  );
});

test("StudentCalendarPage allows at least 14 weeks (~3+ months) of backward navigation", () => {
  const studentPageTsx = readCss("components/StudentCalendarPage/StudentCalendarPage.tsx");
  const minOffsetMatch = studentPageTsx.match(/const\s+MIN_WEEK_OFFSET\s*=\s*(-?\d+)\s*;/);
  assert.ok(minOffsetMatch, "Expected MIN_WEEK_OFFSET constant in StudentCalendarPage.tsx");

  const minOffset = Number.parseInt(minOffsetMatch[1], 10);
  assert.ok(
    minOffset <= -14,
    `Expected MIN_WEEK_OFFSET (${minOffset}) to allow at least 14 weeks backward`
  );
  assert.match(
    studentPageTsx,
    /disabled=\{weekOffset <= MIN_WEEK_OFFSET\}/,
    "Expected ← Edellinen button to be disabled when weekOffset <= MIN_WEEK_OFFSET"
  );
  assert.match(
    studentPageTsx,
    /disabled=\{weekOffset === 0\}/,
    "Expected Tänään button to remain enabled whenever weekOffset !== 0"
  );
});

test("StudentShell renders 5 desktop nav tabs and a clean mobile (< 640px) logo header + 5-tab bottom bar", () => {
  const shellTsx = readCss("components/StudentShell/StudentShell.tsx");
  assert.match(shellTsx, /NavTabIcon/, "Expected inline NavTabIcon in StudentShell.tsx");
  assert.match(shellTsx, /width:\s*size/, "Expected sized SVG icons in StudentShell.tsx");
  assert.match(shellTsx, /strokeWidth:\s*1\.8/, "Expected strokeWidth 1.8 in StudentShell.tsx");
  assert.match(shellTsx, /MOBILE_BOTTOM_ITEMS/, "Expected 5-item mobile bottom nav list in StudentShell.tsx");
  assert.match(shellTsx, /ariaLabel:\s*"Ruokavuorot"/);
  assert.match(shellTsx, /ariaLabel:\s*"Ruokalistat"/);
  assert.match(shellTsx, /ariaLabel:\s*"Henkilökunta ja kanslia"/);
  assert.doesNotMatch(shellTsx, /mobileStaffLink/, "Expected no separate mobile staff pill in top header");

  const shellCss = readCss("components/StudentShell/StudentShell.module.css");
  const mobileBlockMatch = shellCss.match(/@media\s*\(max-width:\s*639px\)\s*\{([\s\S]*?\n\})/);
  assert.ok(mobileBlockMatch, "Expected @media (max-width: 639px) block in StudentShell.module.css");
  assert.match(
    mobileBlockMatch[1],
    /\.nav\s*\{[^}]*display\s*:\s*none\s*;/,
    "Expected top .nav to be hidden on mobile"
  );
  assert.match(
    mobileBlockMatch[1],
    /grid-template-columns\s*:\s*repeat\(5,\s*minmax\(0,\s*1fr\)\)\s*;/,
    "Expected 5-column equal grid for mobile .bottomNav"
  );
  assert.match(
    mobileBlockMatch[1],
    /flex-direction\s*:\s*column\s*;/,
    "Expected stacked icon + label in mobile .bottomNavTab"
  );
  assert.match(
    mobileBlockMatch[1],
    /font-size\s*:\s*var\(--t-2xs\)\s*;/,
    "Expected --t-2xs font-size in mobile .bottomNavTab"
  );
  assert.match(
    mobileBlockMatch[1],
    /min-height\s*:\s*calc\(var\(--s-12\)\s*\+\s*var\(--s-1\)\)\s*;/,
    "Expected 52px touch target min-height in mobile .bottomNavTab"
  );

  const dashboardTsx = readCss("components/TodayDashboardPage/TodayDashboardPage.tsx");
  assert.doesNotMatch(dashboardTsx, /clockPill/, "Expected no clockPill in TodayDashboardPage.tsx");
});
