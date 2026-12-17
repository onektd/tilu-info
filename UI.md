# Tilu Info — UI Design System (`UI.md`)

> **Rule:** Read this file before creating or changing any UI. When you add a token, component, pattern, or animation, update this file in the same change.
> **Stack:** Next.js 16 (App Router), React 19, CSS Modules, `next/font/google`. Read `node_modules/next/dist/docs/` before using Next APIs.

Contents: 1 Principles · 2 Border-radius hierarchy & surface geometry · 3 Spacing & shared-border grids · 4 Typography (Geist & Geist Mono) · 5 Color palette & contrast · 6 Elevation, frosted glass & hairline borders · 7 Motion & accessibility · 8 Component inventory · 9 Checklist and audits

---

## 1. Principles
1. **Continuous shared-border workspace — zero floating grey islands.** The application sits on `#ffffff` (`--bg-canvas`) with flush editorial headers directly on the canvas. Multi-day schedules (`/`, `/ruokalistat`, `/kiosk/viikko`, `/kiosk/kuukausi`, `/kiosk/misc`), lunch-shift tables (`/ruokavuorot`), and office/staff directories (`/henkilokunta`) use zero-gap shared-border grids (`1px` `rgb(0 0 0 / 0.08)` internal rules inside a `1px` `rgb(0 0 0 / 0.12)` `--r-md` outer frame) instead of nested grey wrapper panels or floating day boxes.
2. **Skiff-inspired light theme (`nightwatch-ui` / `calendar-web`).** Secondary surfaces use subtle black-on-white opacity tints: `--bg-subtle` (`#fafafa`, 2% black) for weekend columns, out-of-month cells, table headers, and inactive schedule splits, and `--bg-tonal` (`#f5f5f5`, 4% black) for segmented tab tracks and code/course chips.
3. **Architectural border-radius hierarchy (`2px`–`12px`).** Match Skiff's crisp geometry: `2px` (`--r-2xs`) monthly event strips, `4px` (`--r-xs`) week event blocks & tags, `6px` (`--r-sm`) segmented tab sliders, Today date badge, and compact controls, `8px` (`--r-md`) CTA buttons, search inputs, segmented tracks, and shared-border sheet frames, `10px` (`--r-lg`) kiosk board frames, and `12px` (`--r-xl`) modals and anchored popovers. Never use `corner-shape: squircle`, viewport-scaled radii, or `--r-pill` (`9999px`) on buttons, tabs, inputs, or status/category tags (`--r-pill` is reserved strictly for true circles).
4. **Tokens only.** No raw `px` radii, no raw hex colors, and no raw `font-weight`/`font-size` numbers in component CSS. The only exceptions are `1px`–`3px` borders/dividers/progress tracks, `50%` for circular dots, and `viewport.themeColor` (`"#ffffff"`) in `src/app/layout.tsx`.
5. **Geist + Geist Mono, sentence case.** Load `Geist` (`--font-geist`, `latin` + `latin-ext`) and `Geist_Mono` (`--font-geist-mono`, `latin` + `latin-ext`) via `next/font/google`. Reserve `--font-mono` strictly for Today date badge numerals, `/ruokavuorot` course codes, route tags, and ICS URLs. Keep all headings, UI controls, prose, and labels in `--font` (`Geist`) using sentence case (`text-transform: uppercase` is disallowed).
6. **Charcoal primary CTAs + Tilu Red calendar signature.** Primary buttons use Skiff charcoal (`--cta-primary: #141414` with `#ffffff` ink). Tilu Red (`--red-500: #eb3b32` / `--red-600: #d12a22`) is reserved for Today's solid `6px`-radius date badge + `2px` top column accent, focus-visible rings, live progress bars, and search match highlights. Category colors (`yo`, `exam`, `abi`, `holiday`, `event`, `opo`, `paja`, `schedule`, `ib`, `general`) are delivered via flat category-tinted event blocks (`--cat-{name}-bg`, `--cat-{name}-border`, `3px` `--cat-{name}-accent` left bar).
7. **Flat opacity feedback & zero decorative motion.** Interactive elements respond with flat background/border shifts (`--bg-hover`, `--cat-{name}-bg-hover`) rather than hover-lifts (`translateY`), press-scale bounces, pulsing dots (`badgePulse`), upward-float page/week entrances (`pageEnter`, `weekSlideIn`, `stripSlideIn`), or chevron/arrow clutter (`←`, `→`, `›`).
8. **Two surfaces, one system.** The student site (mobile-first, fixed type scale) and the wall-mounted kiosk displays (`/kiosk/live`, `/kiosk/viikko`, `/kiosk/kuukausi`, `/kiosk/kanslia`, `/kiosk/misc`, fluid `.kiosk` type scale) share every color, radius, motion, and spacing token while keeping kiosk UIs legible from across a room (`--t-sm` minimum fluid copy, max 2 columns on `/kiosk/kanslia`, `QR_QUIET_ZONE = 2` on `HomeQrBadge`).

---

## 2. Border-radius hierarchy & surface geometry

### 2.1 Radius tokens (`globals.css`)
| Token | Value | Typical role |
| :-- | :-- | :-- |
| `--r-2xs` | `2px` | Monthly calendar event strips (`MonthBoard` `.eventPill`) |
| `--r-xs` | `4px` | Week `EventCard` blocks, `WeekBannerStrip` all-day bars, `Badge`, dietary tags, `/ruokavuorot` course chips, `MonthBoard` Today number badge, inline code chips |
| `--r-sm` | `6px` | Segmented `Tabs` active slider (`StudentShell` `.navIndicator`, `RuokavuorotPage` `.dayTab`), Week Today date badge, `EventDetailModal` info block & attachment links, `SubscribeModal` icon box, modal/popover close buttons, launcher preset buttons & inputs, `HomeQrBadge` inner |
| `--r-md` | `8px` | Primary/secondary buttons, joined `ButtonGroup` nav controls, search inputs, segmented `Tabs` outer track, shared-border calendar/menu/table/directory frames, `KansliaStatusCard`, `SubscribeModal` options, `MealDetailModal` dish cards, launcher cards, `HomeQrBadge` outer |
| `--r-lg` | `10px` | Kiosk board frames (`--kiosk-panel-radius`), `LiveWeekBoard` spotlight panels, `KansliaBoard` panels |
| `--r-xl` | `12px` | `ModalDialog` & `EventDetailModal` popover surfaces (`Surface`) |
| `--r-min` | `4px` | Floor for computed inner radii |
| `--r-pill` | `9999px` | Reserved strictly for true circles (`50%` also valid for circles) |

### 2.2 Component-tier rounding & nesting pairs
| Surface / Role | Outer Radius | Inner Element Radius | Notes |
| :-- | :-- | :-- | :-- |
| **Modals & Popovers** | `--r-xl` (`12px`) | `--r-md` (`8px`) / `--r-sm` (`6px`) | `ModalDialog` `.modal`, `EventDetailModal` `.popover` |
| **Kiosk Boards & Spotlight Panels** | `--kiosk-panel-radius` (`10px`) | `--r-sm` (`6px`) / `--r-xs` (`4px`) / `--r-2xs` (`2px`) | `DisplayHeader`, `WeekBoard`, `LiveWeekBoard`, `MonthBoard`, `KansliaBoard`, `LunchBoard` |
| **Shared-Border Sheets & Tables** | `--r-md` (`8px`) | `0` cells / `--r-xs` (`4px`) blocks | `StudentCalendarPage` `.calendarSheet`, `RuokalistatPage` `.menuSheet`, `RuokavuorotPage` `.tableFrame`, `StaffDirectoryPage` `.hoursGrid` / `.staffGrid` |
| **Segmented Controls & Button Groups** | `--r-md` (`8px`) | `--r-sm` (`6px`) slider / `0` inner splits | `StudentShell` `.nav` (`2px` padding → `--r-sm`), `RuokavuorotPage` `.dayTabs`, `.navSplitGroup` |
| **Buttons, Inputs & Search** | `--r-md` (`8px`) | — | `.subscribeBtn`, `.openLink`, `.searchInput`, `.backLink` |
| **Tags, Course Chips & Event Blocks** | `--r-xs` (`4px`) / `--r-2xs` (`2px`) | — | `EventCard` (`--r-xs`), `Badge` (`--r-xs`), `.courseChip` (`--r-xs`), `MonthBoard` `.eventPill` (`--r-2xs`) |

### 2.3 Focus rings & borders
- **Focus ring:** `outline: 2px solid var(--red-500); outline-offset: 2px;`.
- **Shared-border grid technique:** Multi-column grids (`StaffDirectoryPage` `.hoursGrid` / `.staffGrid`, `HomeLauncher` `.todayList`) use `background: var(--border-hairline); gap: 1px; border: 1px solid var(--border-subtle); border-radius: var(--r-md); overflow: hidden;` with opaque cell backgrounds (`var(--bg-surface)` / `var(--bg-subtle)`), guaranteeing crisp `1px` dividers across every responsive breakpoint without double borders.

---

## 3. Spacing & shared-border grids
4px grid (`globals.css`):

| Token | px | Token | px |
| :-- | :-- | :-- | :-- |
| `--s-0_5` | 2 | `--s-6` | 24 |
| `--s-1` | 4 | `--s-8` | 32 |
| `--s-1_5` | 6 | `--s-10` | 40 |
| `--s-2` | 8 | `--s-11` | 44 |
| `--s-3` | 12 | `--s-12` | 48 |
| `--s-4` | 16 | `--s-16` | 64 |
| `--s-5` | 20 | | |

- **Roles:** modal/popover padding `--s-4` (`16px`) · column header padding `--s-2` `--s-3` · event list padding `--s-2` · section gap `--s-6` / `--s-8` · Apple HIG touch targets `--s-11` (`44px`) / `--s-12` (`48px`) under `@media (pointer: coarse)`.
- **Kiosk frame tokens:** `--kiosk-pad-y`, `--kiosk-pad-x`, `--kiosk-gap`, `--kiosk-panel-radius: var(--r-lg)`, and `--kiosk-safe-border` (`?border=`) keep their orientation (`portrait`) and mobile (`<= 768px`) overrides.

---

## 4. Typography (Geist & Geist Mono)

### 4.1 Loading (`src/app/layout.tsx`)
```tsx
import { Geist, Geist_Mono } from "next/font/google";

const geist = Geist({
  subsets: ["latin", "latin-ext"], // latin-ext for ä ö å š ž
  display: "swap",
  variable: "--font-geist",
});

const geistMono = Geist_Mono({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-geist-mono",
});
// <html lang="fi" className={`${geist.variable} ${geistMono.variable}`}>
```
Use only `var(--font)` and `var(--font-mono)`. Never introduce `Poppins`, `Inter`, or `Plus_Jakarta_Sans`.

### 4.2 Weight tokens and roles
| Token | Weight | Use |
| :-- | :-- | :-- |
| `--w-regular` | `400` | Body text, descriptions, meta, timestamps, helper text |
| `--w-medium` | `500` | Labels, nav tabs, buttons, badges, form inputs, table headers |
| `--w-semibold` | `600` | Card titles, event titles, section headings, modal titles, staff names, kiosk clock |
| `--w-bold` | `700` | Hero/page titles, large numerals |

### 4.3 Size and line-height scale
| Token | Student (fixed) | Kiosk (fluid `.kiosk`) | Line-height | Letter-spacing | Typical role |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `--t-2xs` | `11px` | — | `1.2` | `0` | Compact mobile nav labels, dietary codes |
| `--t-xs` | `12px` | `clamp(0.75rem, 0.85vw, 0.9rem)` | `1.35` | `0` | Badges, meta, times |
| `--t-sm` | `14px` | `clamp(0.85rem, 1vw, 1.05rem)` | `1.45` | `0` | Secondary text, buttons, weekday headers |
| `--t-base` | `15px` | `clamp(0.95rem, 1.15vw, 1.2rem)` | `1.5` | `0` | Body, event titles |
| `--t-lg` | `17px` | `clamp(1.05rem, 1.35vw, 1.4rem)` | `1.35` | `-0.01em` | Card/modal titles |
| `--t-xl` | `22px` | `clamp(1.25rem, 1.8vw, 1.8rem)` | `1.3` | `-0.02em` | Section & week headings |
| `--t-2xl` | `28px` | `clamp(1.6rem, 2.4vw, 2.4rem)` | `1.2` | `-0.02em` | Page titles |
| `--t-3xl` | `34px` | `clamp(2rem, 3.4vw, 3.6rem)` | `1.1` | `-0.02em` | Kiosk clock, hero numerals |

- Use `font-variant-numeric: tabular-nums` (or `.tabular-nums`) on times, dates, course chips, and counts.
- **Mono discipline:** Apply `var(--font-mono)` strictly to Today date badge numerals, `/ruokavuorot` course chips (`ENA06`), route tags (`/kiosk/*`), and ICS URLs.
- **Finnish compound word wrapping:** Flex/grid title elements (`DayCard` `.dayName`, `KansliaCards` `.staffName`) MUST keep `min-width: 0; max-width: 100%; overflow-wrap: anywhere; hyphens: auto;` so long Finnish words never overflow `360px`.

### 4.4 Badge / chip vertical centering
Badges and chips use cap-height trimming:
```css
display: inline-flex;
align-items: center;
justify-content: center;
line-height: 1;
text-box: trim-both cap alphabetic;
```
`BilingualText` propagates `line-height: inherit; text-box: inherit;` onto `.bilingual`, `.fi`, `.sep`, and `.en`, while badges set `--bilingual-en-opacity: 1` (and `--bilingual-sep-opacity: 0.85`) for full AA contrast.

---

## 5. Color palette & contrast

### 5.1 Brand red ramp (`#eb3b32`)
| Token | Hex | Use |
| :-- | :-- | :-- |
| `--red-50` | `#fff1f0` | Soft red tint, closed status surface |
| `--red-100` | `#ffe0dd` | Soft red hover tint |
| `--red-200` | `#ffc6c1` | Accent border (`--accent-border`) |
| `--red-300` | `#ff9d95` | Disabled brand accents |
| `--red-400` | `#f76e64` | Light red highlight |
| **`--red-500`** | **`#eb3b32`** | **Tilu red: brand mark, Today column top rule, live progress fill, focus ring** |
| `--red-600` | `#d12a22` | Today solid date badge, `brandSolid` badges, course search hits (`5.17:1` with `#ffffff`) |
| `--red-700` | `#ae211b` | AA accent text on `--bg-today` / `--red-50` (`6.42:1` / `6.29:1`) |
| `--red-800` | `#8c1f1a` | Dark red accents |
| `--red-900` | `#741f1b` | Deepest red |

> **AA contrast rule:** Solid red badges/chips with `#ffffff` ink MUST use `--red-600` (`#d12a22`) for `5.17:1` WCAG AA contrast.

### 5.2 Neutral ramp (Skiff Light aligned)
| Token | Hex | Token | Hex |
| :-- | :-- | :-- | :-- |
| `--n-0` | `#ffffff` | `--n-400` | `#8f8f8f` |
| `--n-25` | `#fafafa` | `--n-500` | `#6b6b6b` |
| `--n-50` | `#f5f5f5` | `--n-600` | `#595959` |
| `--n-100` | `#efefef` | `--n-700` | `#404040` |
| `--n-200` | `#dfdfdf` | `--n-800` | `#262626` |
| `--n-300` | `#cfcfcf` | `--n-900` | `#141414` |

### 5.3 Semantic surface, border & ink tokens
| Token | Value | Role & Verified AA Contrast |
| :-- | :-- | :-- |
| `--bg-canvas` | `#ffffff` | Page canvas (`viewport.themeColor` = `"#ffffff"`) |
| `--bg-surface` | `#ffffff` | Primary cells, modals, active segmented slider, inputs |
| `--bg-subtle` | `#fafafa` | Weekend columns, outside-month cells, table headers, inactive schedule panels |
| `--bg-tonal` | `#f5f5f5` | Segmented tab tracks, code/course chips, skeleton blocks |
| `--bg-hover` | `rgb(0 0 0 / 0.05)` | Flat hover wash on interactive rows and secondary buttons |
| `--bg-active` | `rgb(0 0 0 / 0.08)` | Active/pressed flat wash |
| `--bg-today` | `#fff7f6` | Subtle Today highlight surface (`MonthBoard` / kiosk Today) |
| `--bg-glass` | `rgb(255 255 255 / 0.88)` | Sticky student header & kiosk `DisplayHeader` translucent fill |
| `--glass-blur` | `saturate(180%) blur(16px)` | Frosted glass backdrop filter |
| `--bg-scrim` | `rgb(0 0 0 / 0.36)` | Modal backdrop scrim |
| `--border-tertiary` | `rgb(0 0 0 / 0.04)` | Ultra-faint internal dividers |
| `--border-hairline` | `rgb(0 0 0 / 0.08)` | Default grid lines & hairline dividers (`--border-secondary` equivalent) |
| `--border-subtle` | `rgb(0 0 0 / 0.12)` | Outer sheet/table/control frames (`--border-primary` equivalent) |
| `--border-strong` | `rgb(0 0 0 / 0.24)` | Emphasized hover/focus control borders |
| `--ink-primary` | `#141414` | Titles & body (`18.31:1` on `#ffffff`, `17.54:1` on `#fafafa`, `16.77:1` on `#f5f5f5`) |
| `--ink-secondary` | `#595959` | Secondary labels & subtitles (`7.00:1` on `#ffffff`, `6.41:1` on `#f5f5f5`) |
| `--ink-muted` | `#6b6b6b` | Meta, placeholders (`5.32:1` on `#ffffff`, `4.88:1` on `#f5f5f5`) |
| `--cta-primary` | `#141414` | Primary CTA fill (`18.31:1` with `#ffffff`) |
| `--cta-primary-hover` | `#2b2b2b` | Primary CTA hover |
| `--cta-primary-active` | `#383838` | Primary CTA active |
| `--accent` | `var(--red-500)` | Brand icon, Today column line, live progress fill, focus ring |
| `--accent-strong` | `var(--red-600)` | Solid red Today badge, active red text (`5.17:1` on `#ffffff`) |
| `--accent-ink` | `var(--red-700)` | Red ink on `--red-50` / `--bg-today` (`6.29:1` / `6.42:1`) |
| `--accent-soft` | `var(--red-50)` | Soft accent tint |
| `--accent-border` | `var(--red-200)` | Soft accent hairline border |

### 5.4 Category & meal colors
`EventCard` and `WeekBannerStrip` render crisp `--r-xs` (`4px`) tinted blocks with a `3px` category left bar (`--cat-{name}-accent`), `1px` border (`--cat-{name}-border`), and flat `--cat-{name}-bg-hover` on hover. `LunchMealList` uses `--bg-surface` with `--n-700` left accent for standard `Lounas` and `--meal-veg-bg` / `--meal-veg-bg-hover` with `--cat-holiday-accent` for `Kasvislounas`.

| Category | Accent (left bar) | Bg (rest) | Bg (hover) | Border | Ink (text on bg) |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `yo` YTL gold | `#d6ae66` | `#f9f1df` | `#f3e6c8` | `#c99b49` | `#5c4112` |
| `exam` amber | `#d97706` | `#fffbeb` | `#fef3c7` | `#fde68a` | `#92400e` |
| `abi` indigo | `#4f46e5` | `#eef2ff` | `#e0e7ff` | `#c7d2fe` | `#3730a3` |
| `holiday` emerald | `#059669` | `#ecfdf5` | `#d1fae5` | `#a7f3d0` | `#065f46` |
| `event` magenta | `#c026d3` | `#fdf4ff` | `#fae8ff` | `#f5d0fe` | `#86198f` |
| `general` sky | `#0284c7` | `#f0f9ff` | `#e0f2fe` | `#bae6fd` | `#075985` |

### 5.5 Status & special tokens
- **Status:** `--ok: #059669` (pair with `--cat-holiday-bg` / `--cat-holiday-ink`) · `--warn: #d97706` (pair with `--cat-exam-bg` / `--cat-exam-ink`) · `--danger: var(--red-600)` (pair with `--red-50` / `--red-700`).
- **KTD Intro Gradient (`KioskFadeInOverlay`):** `--ktd-grad-1`..`--ktd-grad-5` live in `globals.css`.

---

## 6. Elevation, frosted glass & hairline borders
```css
--shadow-1: 0 1px 2px rgb(0 0 0 / 0.06), 0 0 1px rgb(0 0 0 / 0.04);                 /* primary CTA, active segmented slider */
--shadow-2: 0 6px 16px -4px rgb(0 0 0 / 0.10), 0 2px 6px -1px rgb(0 0 0 / 0.05);   /* spotlight panel, tooltip */
--shadow-3: 0 20px 44px -12px rgb(0 0 0 / 0.20), 0 4px 12px -2px rgb(0 0 0 / 0.06);/* modals & popovers */
```
- Standard sheets, tables, and cards rely on `1px` borders (`--border-subtle` outer, `--border-hairline` internal) with zero resting shadows and flat `--bg-hover` hover states.
- Sticky/kiosk glass headers use `background: var(--bg-glass); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);`.

---

## 7. Motion & accessibility

### 7.1 Motion curve & restraint
- `--ease: cubic-bezier(0.2, 0, 0, 1)` — fast, unbouncy deceleration (`120ms`–`160ms`) for hover washes, segmented tab slider glides (`160ms`), modal/popover open (`140ms`), and kiosk `LiveWeekBoard` week crossfades (`0.72s`).
- Disallowed: upward-float entrances (`pageEnter`, `weekSlideIn`, `stripSlideIn`, `ktdFadeIn`), spring overshoot (`--ease-pop`), card hover lifts (`translateY`), button press scale (`scale(0.97)`), pulsing dots (`badgePulse`), and infinite gradient shimmers (`ytlGoldShimmer`).

### 7.2 Accessibility media queries
- `@media (prefers-reduced-motion: reduce)`: `globals.css` sets `scroll-behavior: auto; transition-property: opacity;` and disables animations/transforms across modules.
- `@media (prefers-reduced-transparency: reduce)`: `globals.css` overrides `--bg-glass: #ffffff; --glass-blur: none;`.
- `@media (prefers-contrast: more)`: `globals.css` strengthens `--border-hairline` (`rgb(0 0 0 / 0.22)`), `--border-subtle` (`0.30`), `--border-strong` (`0.48`), `--ink-secondary` (`#333333`), and `--ink-muted` (`#404040`).
- `@media (pointer: coarse)`: interactive buttons, nav tabs, and close buttons maintain `>= 44px` (`--s-11` / `--s-12`) touch targets.

---

## 8. Component inventory

| Component | File | Geometry & Visual Pattern |
| :-- | :-- | :-- |
| `calendar-ui` | `calendar-ui.ts` | Shared UI helpers (`CATEGORY_LABELS`, `formatOffsetBadgeLabel`, `translateRoleToEn`, `getStaffDensity`, `getEventStatuses`, `formatTimeLabel`, `getActiveStudentNavTab`, `normalizeStudentPathname`) |
| `Badge` | `Badge/Badge.tsx` | Cap-trimmed tag (`--r-xs` `4px` default, `--r-sm` `6px`, `--r-pill` circle); `brandSolid` uses `--red-600` + `--n-0`; hairline border |
| `SiteFooter` | `SiteFooter/SiteFooter.tsx` | Editorial footer (`student` & `launcher` variants) with `border-top: 1px solid var(--border-hairline)`, `KtdLogo`, Finnish disclaimer, `/ehdot` link, `hello@ktd.one`, and `/kiosk` link |
| `ModalDialog` | `ModalDialog/ModalDialog.tsx` | Portal modal (`Escape`, `Tab`/`Shift+Tab` trap, `aria-modal="true"`) over flat `--bg-scrim`; `--r-xl` (`12px`) `--bg-surface`, `--shadow-3`, `140ms` crisp reveal, edge-to-edge header divider, `32px` (`44px` coarse) `--r-sm` `.closeBtn` |
| `WeekBannerStrip` | `WeekBannerStrip/WeekBannerStrip.tsx` | Compact all-day strip band (`--bg-subtle` + bottom hairline on student sheet; `--r-md` shell on kiosk) holding `--r-xs` (`4px`) category-tinted all-day bars with semantic `--cat-*-ink` |
| `EventCard` | `EventCard/EventCard.tsx` | Category-tinted `<button>` block (`--r-xs` `4px` student / `--r-sm` `6px` kiosk, `3px` left accent bar, semantic `--cat-*-ink`, `--font-mono` timed labels, flat `--cat-*-bg-hover` hover, no chevron or shimmer) |
| `DayCard` | `DayCard/DayCard.tsx` | `variant="column"` (default) zero-gap shared-border day column inside `.calendarSheet`/`.menuSheet`; on `< 1024px` mobile stack, couples header directly to events without an inner border, collapses `.dayEmpty` into a single horizontal row (`Ei tapahtumia`), steps back `.dayPast` onto `--bg-subtle`, and prefixes Today's `--red-600` `--r-sm` monospace date badge with `Tänään · ` (hidden at `>= 1024px`); `variant="panel"` (`--kiosk-panel-radius` `10px`) for `LiveWeekBoard` |
| `KansliaCards` | `KansliaCards/KansliaCards.tsx` | `KansliaStatusCard` (`--r-md` status bar, `--r-xs` open/closed tag, static dot), `KansliaScheduleCard` (flat shared-border split cells on student; `--r-md` cards on kiosk), `StaffContactCard` (flat shared-border grid cells with unboxed inline contact rows on student; `--r-md` cards on kiosk; `--r-sm` `.copyBtn`) |
| `StudentShell` | `StudentShell/StudentShell.tsx` | Full-width sticky frosted glass `<header>` (`--bg-glass` + `--glass-blur`, `border-bottom: 1px solid var(--border-hairline)`), inner `.headerInner` aligned to `1360px`; Skiff segmented `.nav` (`--r-md` `8px`, `2px` inset) + sliding `.navIndicator` (`--r-sm` `6px`, `160ms var(--ease)`); 4-column stacked mobile grid `< 640px` |
| `StudentCalendarPage` | `StudentCalendarPage/StudentCalendarPage.tsx` | Flush canvas `.toolbar` + Skiff segmented `.viewSwitch` (`Viikko` / `Kuukausi`, `--r-md` track, `--r-sm` `160ms var(--ease)` `.viewIndicator`) + joined `--r-md` (`8px`) `< | Tänään | >` `ButtonGroup` + charcoal `--cta-primary` `Tilaa kalenteri` CTA; unified `--r-md` `.calendarSheet` (`150ms var(--ease)` `.viewFade` crossfade) combining `WeekBannerStrip` + `DayCard` columns (week) or `StudentMonthGrid` (month) |
| `StudentMonthGrid` | `StudentMonthGrid/StudentMonthGrid.tsx` | Student monthly Skiff grid inside `.calendarSheet`: desktop `Vko` + 7-column layout (`--bg-subtle` weekend/outside, `--bg-today` + `--red-600` `--r-xs` `.dayNumToday`, `--r-2xs` `.eventPill` strips inside mouse-scrollable `overflow-y: auto` day cells); mobile compact 7-column dot grid + shared-border selected-day `EventCard` agenda |
| `StaffDirectoryPage` | `StaffDirectoryPage/StaffDirectoryPage.tsx` | Flush canvas sections (`Kanslian aukioloajat` + `Henkilökunta`); `8px`-radius 2-column shared-border `.hoursGrid`; search input (`--r-md`, `--ink-muted` AA placeholder); `8px`-radius shared-border `.staffGrid` |
| `RuokavuorotPage` | `RuokavuorotPage/RuokavuorotPage.tsx` | Flush header + `--r-md` search input + `--r-md` `.tableFrame` (`--bg-subtle` header, typographic time, `--font-mono` `--r-xs` `.courseChip`, `--red-600` match); mobile `--r-md` `.dayTabs` (`--r-sm` `.dayTab`) + shared-border `.mobileCardList` |
| `RuokalistatPage`, `LunchBoard`, `LunchMealList` | `RuokalistatPage/RuokalistatPage.tsx`, `LunchBoard/LunchBoard.tsx`, `LunchMealList/LunchMealList.tsx` | Current-week views filter out past days (`dateKey < todayKey`) so Today renders first (with weekend auto-advance to next week and a `Koko viikko` / `Piilota menneet` toggle on `/ruokalistat`); `LunchMealList` renders distinct `3px`-accented meal blocks (`Lounas` charcoal / `Kasvislounas` sage `--meal-veg-bg`), hairline-separated dishes (`--t-sm` `--w-semibold`), and quiet inline monospace dietary codes (`M · KM · G · S · L`, with `VEG` in an emerald `4px` chip); `MealDetailModal` (unboxed hairline-divided dishes, `--r-sm` nutrition table, `--r-sm` copy button) |
| `HomeLauncher` | `HomeLauncher/HomeLauncher.tsx` | Flush editorial sections separated by `1px` hairlines, compact `--bg-subtle` `--r-md` control strips (`--r-sm` inputs/presets), `--r-md` route cards with `1px` `--border-subtle` borders and flat hover, shared-border `Today on the Calendar` list |
| `WeekBoard`, `LiveWeekBoard` | `WeekBoard/WeekBoard.tsx`, `LiveWeekBoard/LiveWeekBoard.tsx` | `WeekBoard`: unified `--kiosk-panel-radius` (`10px`) shared-border week sheet; `LiveWeekBoard`: `variant="panel"` `DayCard` spotlight frames (`0.72s var(--ease)` layer glide) + `2px` bottom `.progressTrack` |
| `MonthBoard` | `MonthBoard/MonthBoard.tsx` | `.calendarShell` (`--kiosk-panel-radius` `10px`, `--border-subtle`), weekday `--bg-surface`, weekend/outside `--bg-subtle`, today `--bg-today` + `--r-xs` `--red-600` `.dayNumToday`, `--r-2xs` (`2px`) `.eventPill` |
| `KansliaBoard` | `KansliaBoard/KansliaBoard.tsx` | `.panel` (`--kiosk-panel-radius` `10px`, `--bg-surface`, `--border-subtle`), hairline dividers, max 2-column `.secretaryList` inside `AutoScrollList` |
| `DisplayHeader`, `HomeQrBadge` | `DisplayHeader/DisplayHeader.tsx`, `HomeQrBadge/HomeQrBadge.tsx` | Frosted glass kiosk header (`--kiosk-panel-radius` `10px`, `--bg-glass` + `--glass-blur`, `--border-subtle`), `--t-3xl` / `--w-semibold` clock; `HomeQrBadge` (`--r-md` outer, `--r-xs` inner, `QR_QUIET_ZONE = 2`) |
| `KioskFrame` | `KioskFrame/KioskFrame.tsx` | Pure white `#ffffff` canvas (`--bg-canvas`), applies `.kiosk` fluid-type scope, `--kiosk-safe-border`, `--kiosk-pad-*`, `--kiosk-gap` |
| `EventDetailModal`, `SubscribeModal` | `EventDetailModal/*`, `SubscribeModal/*` | `--r-xl` (`12px`) desktop anchored popover / centered mobile dialog over `--bg-scrim`, edge-to-edge header divider, `--r-sm` (`6px`) close button; `EventDetailModal` places category badge inline in header with unboxed location row; `SubscribeModal` renders a 2-row `--r-md` shared-border calendar link list + joined monospace ICS URL copy bar |
| `StudentSkeleton` | `StudentSkeleton/StudentSkeleton.tsx` | Flush toolbar skeleton + `--r-md` shared-border 5-column / table / directory skeleton matching final layout |
| `TiluLogo`, `KtdLogo`, `AutoScrollList`, `BilingualText`, `KioskFadeInOverlay` | `TiluLogo/*`, `KtdLogo/*`, `AutoScrollList/*`, `BilingualText/*`, `KioskFadeInOverlay/*` | Brand wordmarks (`/tilu-unofficial.svg` for `TiluLogo`, inline SVG for `KtdLogo`), auto-scroll, bilingual helper, `?fadein` curtain |

---

## 9. Checklist and audits
Before merging any UI change, check:
- [ ] Every `border-radius` uses a `--r-*` token, `--kiosk-panel-radius`, `calc()`, `max()`, `50%` (true circles only), or `0`.
- [ ] Zero `corner-shape: squircle` or `.squircle` rules remain in CSS.
- [ ] Zero decorative slop animations (`pageEnter`, `weekSlideIn`, `stripSlideIn`, `badgePulse`, `ytlGoldShimmer`, `--ease-pop`).
- [ ] No `font-family` other than `var(--font)` / `var(--font-mono)`; no `Poppins`, `Inter`, or `Plus_Jakarta_Sans`.
- [ ] `font-weight` uses `--w-*` only (`400`/`500`/`600`/`700`); `font-size` uses `--t-*` only.
- [ ] No raw hex outside `globals.css` (except `viewport.themeColor: "#ffffff"` in `src/app/layout.tsx`).
- [ ] Padding/margin/gap use `--s-*` tokens (and `1px` borders/dividers).
- [ ] No `!important` in CSS; no synchronous `setState` inside `useEffect`.
- [ ] WCAG AA contrast verified (`>= 4.5:1` normal text, `>= 3:1` large/bold); focus ring visible; `prefers-reduced-motion`, `prefers-reduced-transparency`, and `prefers-contrast: more` honored; touch targets `>= 44px` under `@media (pointer: coarse)`.
- [ ] Verified at `360px` / `390×844`, `768×1024`, `1440×900`, `1920×1080`, and `1080×1920` (portrait kiosk) with zero text clipping or horizontal overflow.

Quick audit commands:
```bash
cd src
grep -rnE "border-radius:" --include="*.css" . | grep -vE "var\(--r|var\(--kiosk-panel-radius|calc\(|max\(|50%|0\s*;"
grep -rnE "font-weight:" --include="*.css" . | grep -vE "var\(--w"
grep -rnE "font-size:" --include="*.css" . | grep -v "var(--t"
grep -rnE "#[0-9a-fA-F]{3,8}\b" --include="*.css" --include="*.tsx" --include="*.ts" components app | grep -v globals.css | grep -v layout.tsx
grep -rnE "Poppins|Inter|Plus_Jakarta|--ease-pop" .
grep -rn "!important" --include="*.css" .
grep -rnE "corner-shape:\s*squircle|\.squircle" --include="*.css" .
```
