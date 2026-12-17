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
    "DayCard.module.css .dayName must allow Finnish compound words to wrap without overflowing 360px."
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
    "KansliaCards.module.css .staffName must stay constrained inside .staffHeaderBlock at 360px."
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

test("StudentShell marks Kalenteri active for / on initial render and excludes kiosk routes", () => {
  for (const route of ["/", "/index.html", "", null, undefined]) {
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
  assert.equal(getActiveStudentNavTab("/kiosk/live"), null);
  assert.equal(getActiveStudentNavTab("/kiosk/viikko"), null);
  assert.equal(getActiveStudentNavTab("/kiosk/kuukausi"), null);
  assert.equal(getActiveStudentNavTab("/kiosk/kanslia"), null);

  const shellTsx = readCss("components/StudentShell/StudentShell.tsx");
  assert.match(shellTsx, /getActiveStudentNavTab/);
  assert.match(shellTsx, /tab:\s*"calendar",\s*href:\s*"\/",\s*label:\s*"Kalenteri"/);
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

test("CSS uses Skiff architectural border-radius tokens with zero squircle or viewport-scaled radii", () => {
  const globalsCss = readCss("app/globals.css");
  for (const [token, value] of [
    ["--r-2xs", "2px"],
    ["--r-xs", "4px"],
    ["--r-sm", "6px"],
    ["--r-md", "8px"],
    ["--r-lg", "10px"],
    ["--r-xl", "12px"],
    ["--r-min", "4px"],
    ["--r-pill", "9999px"],
  ]) {
    assert.match(
      globalsCss,
      new RegExp(`${token}\\s*:\\s*${value}\\s*;`),
      `Expected ${token}: ${value}; in globals.css`
    );
  }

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

test("Anti-slop motion & typography rules: no upward-float keyframes, pulse dots, shimmers, or --ease-pop", () => {
  for (const filePath of collectCssFiles(SRC_ROOT)) {
    const css = fs.readFileSync(filePath, "utf8");
    const rel = path.relative(SRC_ROOT, filePath);

    assert.doesNotMatch(
      css,
      /@keyframes\s+(?:pageEnter|weekSlideIn|stripSlideIn|badgePulse|ytlGoldShimmer|ktdFadeIn)\b/,
      `Unexpected decorative animation keyframe in ${rel}`
    );
    assert.doesNotMatch(
      css,
      /--ease-pop/,
      `Unexpected spring overshoot token --ease-pop in ${rel}`
    );
    assert.doesNotMatch(
      css,
      /text-transform\s*:\s*uppercase/,
      `Unexpected uppercase transform in ${rel}`
    );
  }
});

test("Skiff component-tier rounding rules hold across navigation, buttons, events, and modals", () => {
  const calendarCss = readCss("components/StudentCalendarPage/StudentCalendarPage.module.css");
  assert.match(
    extractRuleBlock(calendarCss, ".navSplitGroup"),
    /border-radius\s*:\s*var\(--r-md\)\s*;/
  );
  assert.match(
    extractRuleBlock(calendarCss, ".subscribeBtn"),
    /border-radius\s*:\s*var\(--r-md\)\s*;/
  );
  assert.match(
    extractRuleBlock(calendarCss, ".calendarSheet"),
    /border-radius\s*:\s*var\(--r-md\)\s*;/
  );

  const shellCss = readCss("components/StudentShell/StudentShell.module.css");
  assert.match(
    extractRuleBlock(shellCss, ".nav"),
    /border-radius\s*:\s*var\(--r-md\)\s*;/
  );
  assert.match(
    extractRuleBlock(shellCss, ".navIndicator"),
    /border-radius\s*:\s*var\(--r-sm\)\s*;/
  );
  assert.match(
    extractRuleBlock(shellCss, ".navTab"),
    /border-radius\s*:\s*var\(--r-sm\)\s*;/
  );

  const monthCss = readCss("components/MonthBoard/MonthBoard.module.css");
  assert.match(
    extractRuleBlock(monthCss, ".eventPill"),
    /border-radius\s*:\s*var\(--r-2xs\)\s*;/
  );

  const popoverCss = readCss("components/EventDetailModal/EventDetailModal.module.css");
  assert.match(
    extractRuleBlock(popoverCss, ".closeBtn"),
    /border-radius\s*:\s*var\(--r-sm\)\s*;/
  );

  const modalCss = readCss("components/ModalDialog/ModalDialog.module.css");
  assert.match(
    extractRuleBlock(modalCss, ".closeBtn"),
    /border-radius\s*:\s*var\(--r-sm\)\s*;/
  );
});

test("White canvas, Skiff subtle/tonal surfaces, Geist fonts, themeColor, and reduced transparency fallbacks are configured", () => {
  const layoutTsx = readCss("app/layout.tsx");
  assert.match(layoutTsx, /Geist_Mono/);
  assert.match(layoutTsx, /Geist/);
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
    parseHexToken(globalsCss, "--bg-subtle").toLowerCase(),
    "#fafafa",
    "Expected --bg-subtle to resolve to #fafafa in globals.css"
  );
  assert.equal(
    parseHexToken(globalsCss, "--bg-tonal").toLowerCase(),
    "#f5f5f5",
    "Expected --bg-tonal to resolve to #f5f5f5 in globals.css"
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

test("EventCard uses 4px Skiff block geometry with 3px category border-left accent and no chevron or badge clutter", () => {
  const eventCardCss = readCss("components/EventCard/EventCard.module.css");
  const cardBlock = extractRuleBlock(eventCardCss, ".card");
  assert.match(cardBlock, /border-radius\s*:\s*var\(--r-xs\)\s*;/);
  assert.match(
    eventCardCss,
    /border-left\s*:\s*3px\s+solid\s+var\(--cat-/,
    "Expected EventCard.module.css to use 3px category border-left accent"
  );

  const eventCardTsx = readCss("components/EventCard/EventCard.tsx");
  assert.doesNotMatch(eventCardTsx, /styles\.chevron/);
  const topRightMatch = eventCardTsx.match(/styles\.topRight[\s\S]*?<\/span>\s*<\/span>/);
  assert.ok(topRightMatch, "Expected styles.topRight block in EventCard.tsx");
  assert.doesNotMatch(
    topRightMatch[0],
    /variant="category"/,
    "EventCard.tsx topRight should not render wrapping category Badge"
  );
});

test("DayCard keeps weekends on --bg-subtle and uses student monochrome date badge on Today", () => {
  const dayCardCss = readCss("components/DayCard/DayCard.module.css");
  const weekendBlock = extractRuleBlock(dayCardCss, ".dayWeekend");
  assert.match(
    weekendBlock,
    /background(?:-color)?\s*:\s*var\(--bg-subtle\)\s*;/,
    "Expected DayCard .dayWeekend to use var(--bg-subtle)"
  );

  const dayCardTsx = readCss("components/DayCard/DayCard.tsx");
  assert.match(dayCardTsx, /dayDateToday/);
  assert.doesNotMatch(dayCardTsx, /pulseDot/);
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
    /weekOffset <= MIN_WEEK_OFFSET/,
    "Expected prev button to be disabled when weekOffset <= MIN_WEEK_OFFSET"
  );
  assert.match(
    studentPageTsx,
    /monthOffset <= MIN_MONTH_OFFSET/,
    "Expected prev button to be disabled when monthOffset <= MIN_MONTH_OFFSET"
  );
  assert.match(
    studentPageTsx,
    /weekOffset === 0/,
    "Expected Tänään button to remain enabled whenever weekOffset !== 0"
  );
});

test("StudentShell renders 4 nav tab icons and uses a 4-column stacked grid on mobile (< 640px)", () => {
  const shellTsx = readCss("components/StudentShell/StudentShell.tsx");
  assert.match(shellTsx, /NavTabIcon/, "Expected inline NavTabIcon in StudentShell.tsx");
  assert.match(shellTsx, /width:\s*16/, "Expected 16px icon width in StudentShell.tsx");
  assert.match(shellTsx, /strokeWidth:\s*1\.8/, "Expected strokeWidth 1.8 in StudentShell.tsx");

  const shellCss = readCss("components/StudentShell/StudentShell.module.css");
  const mobileBlockMatch = shellCss.match(/@media\s*\(max-width:\s*639px\)\s*\{([\s\S]*?\n\})/);
  assert.ok(mobileBlockMatch, "Expected @media (max-width: 639px) block in StudentShell.module.css");
  assert.match(
    mobileBlockMatch[1],
    /grid-template-columns\s*:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)\s*;/,
    "Expected 4-column equal grid for mobile .nav"
  );
  assert.match(
    mobileBlockMatch[1],
    /flex-direction\s*:\s*column\s*;/,
    "Expected stacked icon + label in mobile .navTab"
  );
  assert.match(
    mobileBlockMatch[1],
    /font-size\s*:\s*var\(--t-2xs\)\s*;/,
    "Expected --t-2xs font-size in mobile .navTab"
  );
  assert.match(
    mobileBlockMatch[1],
    /min-height\s*:\s*var\(--s-12\)\s*;/,
    "Expected 48px (--s-12) touch target min-height in mobile .navTab"
  );
});

test("LunchMealList frames standard and veg meals with 3px accent bars and hairline-separated dishes", () => {
  const mealCss = readCss("components/LunchMealList/LunchMealList.module.css");
  const standardBlock = extractRuleBlock(mealCss, ".mealCardStandard");
  const vegBlock = extractRuleBlock(mealCss, ".mealCardVeg");
  const dishSepBlock = extractRuleBlock(mealCss, ".dishItem + .dishItem");

  assert.match(standardBlock, /border-left\s*:\s*3px\s+solid/);
  assert.match(vegBlock, /border-left\s*:\s*3px\s+solid/);
  assert.match(vegBlock, /background\s*:\s*var\(--meal-veg-bg\)\s*;/);
  assert.match(dishSepBlock, /border-top\s*:\s*1px\s+solid\s+var\(--border-hairline\)\s*;/);

  const mealTsx = readCss("components/LunchMealList/LunchMealList.tsx");
  assert.match(mealTsx, /styles\.tagDot/);
  assert.doesNotMatch(mealCss, /\.tag:not\(\.tagVeg\)[^{]*::after/);
});

test("RuokalistatPage and LunchBoard filter past days on current week so Today renders first", () => {
  const ruokalistatTsx = readCss("components/RuokalistatPage/RuokalistatPage.tsx");
  assert.match(ruokalistatTsx, /liveDays\.filter\(\(day\)\s*=>\s*!day\.isPast\)/);
  assert.match(ruokalistatTsx, /showPastDays/);
  assert.match(ruokalistatTsx, /singleDay=\{visibleDays\.length === 1\}/);

  const lunchBoardTsx = readCss("components/LunchBoard/LunchBoard.tsx");
  assert.match(lunchBoardTsx, /liveDays\.filter\(\(day\)\s*=>\s*!day\.isPast\)/);
  assert.match(lunchBoardTsx, /singleDay=\{visibleDays\.length === 1\}/);
});

test("DayCard mobile view collapses empty days, drops inner header rule, and shows spaced Tänään prefix", () => {
  const dayCardTsx = readCss("components/DayCard/DayCard.tsx");
  assert.match(dayCardTsx, /styles\.todayPrefix/);
  assert.match(dayCardTsx, />Tänään<\/span>/);
  assert.match(dayCardTsx, />\s*·\s*<\/span>/);

  const dayCardCss = readCss("components/DayCard/DayCard.module.css");
  const todayBadgeBlock = extractRuleBlock(dayCardCss, ".dayDateToday");
  assert.match(todayBadgeBlock, /gap\s*:\s*var\(--s-1\)\s*;/);

  const mobileBlock = dayCardCss.match(/@media\s*\(max-width:\s*1023px\)\s*\{([\s\S]*?\n\})/);
  assert.ok(mobileBlock, "Expected @media (max-width: 1023px) block in DayCard.module.css");
  assert.match(mobileBlock[1], /\.surface_student\.dayEmpty/);
  assert.match(mobileBlock[1], /\.surface_student\.dayPast/);
  assert.match(mobileBlock[1], /\.surface_student\.dayToday/);

  const studentHeaderBlock = extractRuleBlock(dayCardCss, ".surface_student .dayHeader");
  assert.match(studentHeaderBlock, /border-bottom\s*:\s*none\s*;/);
});

test("EventDetailModal centers over scrim on mobile and drops empty infoBlock wrapper", () => {
  const eventModalTsx = readCss("components/EventDetailModal/EventDetailModal.tsx");
  assert.match(eventModalTsx, /styles\.mobileScrim/);
  assert.doesNotMatch(eventModalTsx, /styles\.infoBlock/);

  const eventModalCss = readCss("components/EventDetailModal/EventDetailModal.module.css");
  const mobileBlock = eventModalCss.match(/@media\s*\(max-width:\s*639px\)\s*\{([\s\S]*?\n\})/);
  assert.ok(mobileBlock, "Expected @media (max-width: 639px) block in EventDetailModal.module.css");
  assert.match(mobileBlock[1], /top\s*:\s*50%\s*;/);
  assert.match(mobileBlock[1], /\.mobileScrim/);
});

test("SubscribeModal renders as an anchored Skiff popover card with shared-border links and ICS copy group", () => {
  const subscribeTsx = readCss("components/SubscribeModal/SubscribeModal.tsx");
  assert.match(subscribeTsx, /anchorEl/);
  assert.match(subscribeTsx, /styles\.linkList/);
  assert.match(subscribeTsx, /styles\.copyGroup/);
  assert.doesNotMatch(subscribeTsx, /ModalDialog/);

  const subscribeCss = readCss("components/SubscribeModal/SubscribeModal.module.css");
  assert.match(extractRuleBlock(subscribeCss, ".linkList"), /border-radius\s*:\s*var\(--r-md\)\s*;/);
  assert.match(extractRuleBlock(subscribeCss, ".copyGroup"), /border-radius\s*:\s*var\(--r-md\)\s*;/);
});

test("EventCard applies semantic category ink tokens for Skiff pigment contrast", () => {
  const eventCss = readCss("components/EventCard/EventCard.module.css");
  for (const cat of ["exam", "abi", "holiday", "event", "general"]) {
    assert.match(
      eventCss,
      new RegExp(`var\\(--cat-${cat}-ink\\)`),
      `Expected EventCard.module.css to use var(--cat-${cat}-ink)`
    );
  }
});
