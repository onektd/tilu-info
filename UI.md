# Tilu Info — UI Design System (`UI.md`)

> **Rule:** Read this file before creating or changing any UI. When you add a token, component, pattern, or animation, update this file in the same change.
> **Stack:** Next.js 16 (App Router), React 19, CSS Modules, `next/font/google`. Read `node_modules/next/dist/docs/` before using Next APIs.

Contents: 1 Principles · 2 Border-radius hierarchy & surface geometry · 3 Spacing & nested-box symmetry · 4 Typography (Poppins) · 5 Color palette & contrast · 6 Elevation, frosted glass & hairline rings · 7 Motion & accessibility · 8 Component inventory · 9 Checklist and audits

---

## 1. Principles
1. **Pure white canvas + tonal layering.** The application sits on `#ffffff` (`--bg-canvas`) with Apple tonal grey `#f5f5f7` (`--bg-tonal`) structural panels, crisp white `#ffffff` (`--bg-surface`) inner cards, and frosted glass sticky/kiosk headers (`--bg-glass` + `--glass-blur`).
2. **Hairline rings over heavy boxes.** Avoid heavy `border + drop-shadow` stacks on inner cards. Leaf cards/buttons/pills with internal padding use `border: none; box-shadow: inset 0 0 0 1px var(--border-hairline);` so borders never add layout thickness; containers with `overflow: hidden` or edge-touching child backgrounds (`DayCard`, `MonthBoard`, `KansliaBoard`, `RuokavuorotPage` `.tableFrame`, `HomeLauncher` `.liveCard`) use `border: 1px solid var(--border-hairline);` so child backgrounds never paint over the outer ring.
3. **Intentional radius hierarchy (no pinched `4px` inner corners).** Outer panels, toolbars, and modals use `20px`–`24px` (`--r-xl` / `--r-2xl`); inner cards use `12px`–`16px` (`--r-md` / `--r-lg`) with matched `12px`–`16px` padding; all interactive buttons, segmented tabs, search inputs, and status/category pills use true capsules (`--r-pill: 9999px`). Never use `corner-shape: squircle`, percentage radii (except `50%` on true circles), or viewport-scaled radii.
4. **Tokens only.** No raw `px` radii, no raw hex colors, and no raw `font-weight`/`font-size` numbers in component CSS. The only exceptions are `1px` borders/dividers, `3px` progress track height, `50%` for circular dots, and `viewport.themeColor` (`"#ffffff"`) in `src/app/layout.tsx`.
5. **One font, four weights.** Poppins `400` / `500` / `600` / `700` (`latin` + `latin-ext`), all loaded via `next/font/google`. Never use `300`, `800`, `900`, `Inter`, or `Plus_Jakarta_Sans`.
6. **Tilu red is the only brand accent.** Category colors (`yo`, `exam`, `abi`, `holiday`, `event`, `general`) are semantic and delivered via category-tinted calendar cards (`--cat-{name}-bg`, `--cat-{name}-border`, `--cat-{name}-accent` left bar; `--ytl-gold-*` animated metallic gold gradient for `yo` matriculation exams) and `MonthBoard` / `EventDetailModal` accents — without redundant wrapping category badges on week cards.
7. **Two surfaces, one system.** The student site (mobile-first, fixed type scale) and the wall-mounted kiosk displays (`/kiosk/live`, `/kiosk/viikko`, `/kiosk/kuukausi`, `/kiosk/kanslia`, `/kiosk/misc`, fluid `.kiosk` type scale) share every color, radius, motion, and spacing token.
8. **Never make kiosk UI dense.** Kiosk displays must stay effortless to read from across a room: minimum `--t-sm` fluid body copy, generous `--s-*` spacing, max 2 columns on `/kiosk/kanslia` staff cards, and `QR_QUIET_ZONE = 2` on `HomeQrBadge`.

---

## 2. Border-radius hierarchy & surface geometry

### 2.1 Radius tokens (`globals.css`)
| Token | Value | Typical role |
| :-- | :-- | :-- |
| `--r-2xl` | `24px` | Bento section groups, hero panels, large modals (`ModalDialog`) |
| `--r-xl` | `20px` | Toolbars, page panels, kiosk panels (`--kiosk-panel-radius`), kiosk `DisplayHeader`, anchored popovers (`EventDetailModal`) |
| `--r-lg` | `16px` | Student `DayCard`, `WeekBannerStrip`, `StaffContactCard`, `HomeLauncher` feature tiles, kiosk `KansliaCards` boxes, `RuokavuorotPage` table frames |
| `--r-md` | `12px` | Inner cards (`EventCard`, `ScheduleBox`, `KansliaStatusCard`), `.contactRow`, modal info blocks/options, `HomeQrBadge` outer frame, mobile cards, empty states |
| `--r-sm` | `10px` | Multi-line role tags, `SubscribeModal` option icon badges, `HomeQrBadge` inner frame, split-pill inner corners |
| `--r-xs` | `6px` | Compact `MonthBoard` `.eventPill`, inline code chips, focusable text links |
| `--r-min` | `6px` | Floor for computed inner radii (never `4px`) |
| `--r-pill` | `9999px` | All buttons, segmented nav tracks & tabs, search inputs, status/category badges, date chips, circular `44px` close buttons |

### 2.2 Component-tier rounding & nesting pairs
Instead of subtracting large paddings down to a pinched `4px` floor, pair outer and inner radius tiers intentionally with matched `12px`–`16px` (`--s-3`–`--s-4`) padding:

| Surface / Role | Outer Radius | Inner Card / Control Radius | Notes |
| :-- | :-- | :-- | :-- |
| **Bento Sections & Modals** | `--r-2xl` (`24px`) | `--r-lg` (`16px`) / `--r-md` (`12px`) / `--r-pill` | `HomeLauncher` `.sectionGroup`, `ModalDialog` `.modal` (`--p0: var(--s-4)`) |
| **Toolbars, Panels & Kiosk Columns** | `--r-xl` (`20px`) | `--r-lg` (`16px`) / `--r-md` (`12px`) / `--r-pill` | `StudentCalendarPage` `.toolbar`, `StaffDirectoryPage`, `RuokavuorotPage`, `DayCard` kiosk, `KansliaBoard` |
| **Student Day Cards & Staff Cards** | `--r-lg` (`16px`) | `--r-md` (`12px`) / `--r-pill` | `DayCard` `.surface_student` (`--p0: var(--s-3)`) → `EventCard` (`--r-md`); `StaffContactCard` → `.contactRow` (`--r-md`) |
| **Buttons, Tabs, Inputs & Pills** | `--r-pill` (`9999px`) | `--r-pill` (`9999px`) | `StudentShell` `.nav` & `.navTab`, `RuokavuorotPage` `.dayTabs` & `.dayTab`, `.searchInput`, `.copyBtn`, `.closeBtn`, `Badge` |
| **Compact Grid Pills** | `--r-xl` (`20px`, `overflow: hidden`) | `--r-xs` (`6px`) | `MonthBoard` `.eventPill` inside square grid cells |

When a component uses depth-indexed variables (`--r0`, `--p0`, `--r1`, `--p1`, `--r2`), keep explicit `--r-md` (`12px`) or `--r-lg` (`16px`) tokens on inner cards whenever `calc(var(--rN) - var(--pN))` would clamp to `--r-min` (`6px`).

### 2.3 Focus rings & borders
- **Focus ring:** `outline: 2px solid var(--red-500); outline-offset: 2px;` — browsers automatically offset the focus outline radius concentrically.
- **Hairline inset rings:** Prefer `border: none; box-shadow: inset 0 0 0 1px var(--border-hairline);` on cards, panels, pills, and buttons so borders never add `1px` of layout padding or cause sub-pixel corner mismatch.

---

## 3. Spacing & nested-box symmetry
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

- **Roles:** modal/panel padding `--s-4` (`16px`) · card padding `--s-3` (`12px`) · row/item padding `--s-2`…`--s-3` (`8px`–`12px`) · component gap `--s-2` / `--s-3` · section gap `--s-6` · Apple HIG touch targets `--s-11` (`44px`) on circular close buttons and `--s-12` (`48px`) under `@media (pointer: coarse)`.
- **Kiosk frame tokens:** `--kiosk-pad-y`, `--kiosk-pad-x`, `--kiosk-gap`, `--kiosk-panel-radius: var(--r-xl)`, and `--kiosk-safe-border` (`?border=`) keep their orientation (`portrait`) and mobile (`<= 768px`) overrides.
- **Nested-box symmetry rule:** Whenever a container holds a nested pill, badge, input, button, or inner card (such as `.statusCard`, `.contactRow`, `.weekBannerBtn`, or `EventCard` `.card`), set equal padding on all sides (`padding: var(--pN);`) rather than wider horizontal padding, and align items vertically with `display: flex; align-items: center;`. Top-level navigation and display headers (`StudentShell`, `DisplayHeader`) may use wider horizontal optical inset (`padding-inline: var(--s-5)` / `var(--s-6)`).

---

## 4. Typography (Poppins)

### 4.1 Loading (`src/app/layout.tsx`)
```tsx
import { Poppins } from "next/font/google";

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],       // latin-ext for ä ö å š ž
  weight: ["400", "500", "600", "700"],
  style: ["normal"],
  display: "swap",
  variable: "--font-poppins",
});
// <html lang="fi" className={poppins.variable}>
```
Use only `var(--font)` (and `var(--font-mono)` for ICS URLs). Verify that Finnish characters (`ä`, `ö`, `å`) render in Poppins and never introduce weights outside `400`, `500`, `600`, `700`.

### 4.2 Weight tokens and roles
| Token | Weight | Use |
| :-- | :-- | :-- |
| `--w-regular` | `400` | Body text, descriptions, meta, timestamps, helper text |
| `--w-medium` | `500` | Labels, nav tabs, buttons, badges, form inputs, table headers |
| `--w-semibold` | `600` | Card titles, event titles, section headings, modal titles, staff names, kiosk clock |
| `--w-bold` | `700` | Hero/page titles, large numerals (date numbers, counts) |

### 4.3 Size and line-height scale
| Token | Student (fixed) | Kiosk (fluid `.kiosk`) | Line-height | Letter-spacing | Typical role |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `--t-2xs` | `11px` | — | `1.2` | `0` | Compact mobile nav labels |
| `--t-xs` | `12px` | `clamp(0.75rem, 0.85vw, 0.9rem)` | `1.4` | `0.01em` | Badges, meta |
| `--t-sm` | `14px` | `clamp(0.85rem, 1vw, 1.05rem)` | `1.5` | `0` | Secondary text, buttons |
| `--t-base` | `16px` | `clamp(0.95rem, 1.15vw, 1.2rem)` | `1.5` | `0` | Body |
| `--t-lg` | `18px` | `clamp(1.05rem, 1.35vw, 1.4rem)` | `1.4` | `-0.005em` | Card titles |
| `--t-xl` | `22px` | `clamp(1.25rem, 1.8vw, 1.8rem)` | `1.3` | `-0.01em` | Section headings |
| `--t-2xl` | `28px` | `clamp(1.6rem, 2.4vw, 2.4rem)` | `1.2` | `-0.015em` | Page titles |
| `--t-3xl` | `36px` | `clamp(2rem, 3.4vw, 3.6rem)` | `1.1` | `-0.02em` | Kiosk clock, hero numerals |

- Use `font-variant-numeric: tabular-nums` (or `.tabular-nums`) on times, dates, course chips, and counts.
- **Kiosk fluid-type mechanism:** `:root` defines the fixed student `--t-*` tokens, and `globals.css` defines `.kiosk` overriding `--t-xs`…`--t-3xl` with the fluid `clamp()` scale. `KioskFrame.tsx` applies `className="kiosk ..."` on `<main>`, keeping portaled `ModalDialog` instances on the fixed student scale.
- **Finnish compound word wrapping:** Flex/grid title elements (such as `DayCard` `.dayName` and `KansliaCards` `.staffName`) must include `min-width: 0; max-width: 100%; overflow-wrap: anywhere; hyphens: auto;` so long Finnish words never cause horizontal overflow at `360px` or `390×844`.

### 4.4 Badge / pill vertical centering with Poppins
All badges, pills, and chips use cap-height trimming to stay optically centered in Poppins:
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
| `--red-50` | `#fff1f0` | Soft red badge tint, error/closed chip surface |
| `--red-100` | `#ffe0dd` | Hover tint, selected row |
| `--red-200` | `#ffc6c1` | Accent border (`--accent-border`) |
| `--red-300` | `#ff9d95` | Disabled brand accents |
| `--red-400` | `#f76e64` | Hover on dark surfaces |
| **`--red-500`** | **`#eb3b32`** | **Tilu red: brand mark, live progress bar, focus ring, pulsing live dots** |
| `--red-600` | `#d12a22` | Primary red buttons & solid red badges (`5.17:1` with `#ffffff`), active red text |
| `--red-700` | `#ae211b` | AA accent text on `--bg-today` (`6.42:1`) and `--red-50` (`6.29:1`) |
| `--red-800` | `#8c1f1a` | Dark red accents |
| `--red-900` | `#741f1b` | Deepest red |

> **AA contrast rule:** `#eb3b32` (`--red-500`) with `#ffffff` is `4.04:1` (large/bold text or graphical accents only). Small solid red buttons and `brandSolid` badges MUST use `--red-600` (`#d12a22`) with `--n-0` (`#ffffff`) for `5.17:1` WCAG AA contrast.

### 5.2 Neutral ramp (Apple-aligned)
| Token | Hex | Token | Hex |
| :-- | :-- | :-- | :-- |
| `--n-0` | `#ffffff` | `--n-500` | `#6e6e73` |
| `--n-50` | `#f5f5f7` | `--n-600` | `#515154` |
| `--n-100` | `#e8e8ed` | `--n-700` | `#424245` |
| `--n-200` | `#d2d2d7` | `--n-800` | `#2c2c2e` |
| `--n-300` | `#b8b8bf` | `--n-900` | `#1d1d1f` |
| `--n-400` | `#86868b` | | |

### 5.3 Semantic surface, border & ink tokens
| Token | Value | Role & Verified AA Contrast |
| :-- | :-- | :-- |
| `--bg-canvas` | `#ffffff` | Page canvas (`viewport.themeColor` = `"#ffffff"`) |
| `--bg-tonal` | `#f5f5f7` | Tonal panels, day columns, segmented nav tracks, subtle chips |
| `--bg-surface` | `#ffffff` | Elevated white cards, modals, active segmented pill, inputs |
| `--bg-subtle` | `#f5f5f7` | Legacy alias for tonal subtle surfaces |
| `--bg-today` | `#fff4f3` | Today highlight column / cell / active schedule row |
| `--bg-glass` | `rgb(255 255 255 / 0.82)` | Sticky student header & kiosk `DisplayHeader` translucent fill |
| `--glass-blur` | `saturate(180%) blur(20px)` | Frosted glass backdrop filter |
| `--bg-scrim` | `rgb(24 21 21 / 0.45)` | Modal backdrop scrim |
| `--border-hairline` | `rgb(24 21 21 / 0.07)` | Default hairline inset ring & `1px` structural dividers |
| `--border-subtle` | `rgb(24 21 21 / 0.10)` | Hover hairline ring & input border |
| `--border-strong` | `rgb(24 21 21 / 0.18)` | Emphasized control ring |
| `--ink-primary` | `#1d1d1f` | Titles & body (`16.83:1` on `#ffffff`, `15.46:1` on `#f5f5f7`, `15.62:1` on `#fff4f3`) |
| `--ink-secondary` | `#6e6e73` | Secondary text, labels (`5.07:1` on `#ffffff`, `4.66:1` on `#f5f5f7`, `4.71:1` on `#fff4f3`) |
| `--ink-muted` | `#6e6e73` | Meta, placeholders (`5.07:1` on `#ffffff`, `4.66:1` on `#f5f5f7`) |
| `--accent` | `var(--red-500)` | Brand icon, live progress fill, focus ring |
| `--accent-strong` | `var(--red-600)` | Solid red buttons/badges, active red text (`5.17:1` on `#ffffff`) |
| `--accent-ink` | `var(--red-700)` | Red ink on `--red-50` / `--bg-today` (`6.29:1` / `6.42:1`) |
| `--accent-soft` | `var(--red-50)` | Soft accent tint |
| `--accent-border` | `var(--red-200)` | Soft accent hairline border (`--bg-today`) |

### 5.4 Category colors
`EventCard` and `WeekBannerStrip` render crisp white cards (`#ffffff`) with an `8px` (`--s-2`) circular category dot (`--cat-{name}-accent`) and a subtle category pill (`--cat-{name}-bg` + `--cat-{name}-ink`), rather than full-pastel fills or thick `4px` left borders.

| Category | Accent (dot) | Bg (pill) | Border | Ink (text on bg) | Contrast |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `yo` YTL gold | `#d6ae66` | `#f9f1df` / `#eed9ab` / `#f3e2bc` | `#c99b49` | `#5c4112` | `~8.0:1` / `~6.5:1` |
| `exam` amber | `#d97706` | `#fffbeb` | `#fde68a` | `#92400e` | `6.84:1` |
| `abi` indigo | `#4f46e5` | `#eef2ff` | `#c7d2fe` | `#3730a3` | `8.88:1` |
| `holiday` emerald | `#059669` | `#ecfdf5` | `#a7f3d0` | `#065f46` | `7.29:1` |
| `event` magenta | `#c026d3` | `#fdf4ff` | `#f5d0fe` | `#86198f` | `7.67:1` |
| `general` sky | `#0284c7` | `#f0f9ff` | `#bae6fd` | `#075985` | `7.09:1` |

### 5.5 Status & special tokens
- **Status:** `--ok: #059669` (pair with `--cat-holiday-bg` / `--cat-holiday-ink`) · `--warn: #d97706` (pair with `--cat-exam-bg` / `--cat-exam-ink`) · `--danger: var(--red-600)` (pair with `--red-50` / `--red-700`).
- **KTD Intro Gradient (`KioskFadeInOverlay`):** `--ktd-grad-1`..`--ktd-grad-5` live in `globals.css`.
- **YTL Gold (`yo` matriculation exams):** `--ytl-gold`, `--ytl-gold-light`, `--ytl-gold-mid`, `--ytl-gold-highlight`, `--ytl-gold-border`, `--ytl-gold-ink`, `--ytl-gold-shadow`, `--ytl-gold-shadow-hover` live in `globals.css`.

---

## 6. Elevation, frosted glass & hairline rings
```css
--shadow-1: 0 1px 2px rgb(24 21 21 / 0.05), 0 2px 8px rgb(24 21 21 / 0.04);   /* elevated pills, today panel, card hover */
--shadow-2: 0 4px 16px rgb(24 21 21 / 0.08);                                   /* launcher card hover */
--shadow-3: 0 12px 40px rgb(24 21 21 / 0.16);                                  /* modals & popovers */
```
- Standard tonal panels (`#f5f5f7`) and white inner cards (`#ffffff`) rely on tonal contrast + `box-shadow: inset 0 0 0 1px var(--border-hairline);` at rest, reserving `--shadow-1` for hover lift, active segmented pill, and `Today` highlight, `--shadow-2` for lifted bento tiles, and `--shadow-3` for portaled overlays.
- Sticky/kiosk glass headers use `background: var(--bg-glass); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);`.

---

## 7. Motion & accessibility

### 7.1 Motion curves & roles
- `--ease: cubic-bezier(0.22, 1, 0.36, 1)` — snappy deceleration for layout transitions, accordions, popover re-anchoring (`left`/`top` `180ms`), and kiosk week-layer glides (`transform 0.72s`, `opacity 0.6s`).
- `--ease-pop: cubic-bezier(0.34, 1.56, 0.64, 1)` — tactile spring-overshoot curve for interactive pops:
  - `StudentShell` sliding active nav pill (`320ms var(--ease-pop)`)
  - `ModalDialog` entrance (`modalPop 340ms var(--ease-pop) both`)
  - `EventDetailModal` directional popover entrance (`280ms var(--ease-pop) both`)
  - Circular `.closeBtn` hover (`scale(1.04)`) and press (`scale(0.94)`)
  - Interactive cards & buttons (`:hover` `translateY(-1px)`/`-2px`, `:active:not(:disabled)` `scale(0.97)`)
  - Inline confirmation pop (`copyPop 280ms var(--ease-pop)` on `'Kopioitu!'` / `'Copied!'`)
- Live status indicators (`'Tänään'`, `'Avoinna nyt'`, `'Käynnissä nyt'`, `'Live'` / `'Animated Kiosk View'`) use a `6px` (`--s-1_5`; `8px` `--s-2` on kiosk `KansliaCards`) circular dot animated with `badgePulse` (`1.6s ease-in-out infinite`).

### 7.2 Accessibility media queries
- `@media (prefers-reduced-motion: reduce)`:
  - `globals.css` sets `scroll-behavior: auto; transition-property: opacity;` and `button:active:not(:disabled) { transform: none; }`.
  - Every CSS Module using `--ease-pop` transforms or `@keyframes` (`modalPop`, `popoverIn*`, `copyPop`, `badgePulse`, `ytlGoldShimmer`, hover/active `translateY`/`scale`) MUST also provide explicit `@media (prefers-reduced-motion: reduce)` overrides (`transform: none; animation: none; transition: none;` as appropriate).
- `@media (prefers-reduced-transparency: reduce)`:
  - `globals.css` overrides `--bg-glass: #ffffff; --glass-blur: none;`, automatically making sticky/kiosk headers opaque.
- `@media (prefers-contrast: more)`:
  - `globals.css` strengthens `--border-hairline` (`rgb(24 21 21 / 0.22)`), `--border-subtle` (`0.28`), `--border-strong` (`0.45`), and darkens `--ink-secondary` / `--ink-muted` to `#424245`.
- `@media (pointer: coarse)`:
  - Interactive buttons, nav tabs, and circular close buttons maintain `>= 44px` (`--s-11` / `--s-12`) touch targets.

---

## 8. Component inventory

| Component | File | Geometry & Visual Pattern |
| :-- | :-- | :-- |
| `calendar-ui` | `calendar-ui.ts` | Shared UI helpers (`CATEGORY_LABELS`, `formatOffsetBadgeLabel`, `translateRoleToEn`, `getStaffDensity`, `getEventStatuses`, `formatTimeLabel`, `getActiveStudentNavTab`, `normalizeStudentPathname`) |
| `Badge` | `Badge/Badge.tsx` | Cap-trimmed pill (`--r-pill` default, `--r-sm` `10px`, `--r-xs` `6px`); `brandSolid` uses `--red-600` + `--n-0`; hairline border; `pulseDot` renders `6px` (`--s-1_5`) `50%` animated dot |
| `SiteFooter` | `SiteFooter/SiteFooter.tsx` | Non-card editorial footer (`student` & `launcher` variants) with `border-top: 1px solid var(--border-hairline)`, `KtdLogo`, Finnish disclaimer, `/ehdot` link (`--r-xs`), `hello@ktd.one`, and subtle inline `/kiosk` link (`--r-xs`); `< 640px` collapses wrappers via `display: contents` into a compact inline-wrap action row (`--t-xs`, `--s-10` tap targets) |
| `ModalDialog` | `ModalDialog/ModalDialog.tsx` | Portal modal (`Escape`, `Tab`/`Shift+Tab` trap, `aria-modal="true"`); `--r-2xl` (`24px`) `--bg-surface`, `--p0: var(--s-4)` (`16px`), `modalPop` (`340ms var(--ease-pop)`), `44px` (`--s-11`) circular `--r-pill` `.closeBtn` |
| `WeekBannerStrip` | `WeekBannerStrip/WeekBannerStrip.tsx` | Clean white card (`--bg-surface`, `--r-lg` `16px`, symmetric `--p0: var(--s-3)` `12px`, hairline inset ring + `--shadow-1`), `8px` category dot + category `Badge`, `--r-pill` `.bannerDatePill`, wraps below `1024px`, `--ease-pop` press |
| `EventCard` | `EventCard/EventCard.tsx` | Category-tinted `<button>` card (`--r-md` `12px`, symmetric `--p1: var(--s-3)` `12px`, `--s-1` left accent bar); `yo` variant uses `--ytl-gold-*` tokens with `ytlGoldShimmer` (`7s ease-in-out infinite`, static under `prefers-reduced-motion`), `--ytl-gold-shadow`, and `--ytl-gold-ink` text; hover lift (`translateY(-1px)` + `--shadow-1`) and `--ease-pop` press (`scale(0.97)`) |
| `DayCard` | `DayCard/DayCard.tsx` | Clean `#f5f5f7` (`--bg-tonal`) panel (`--r-lg` `16px` student / `--kiosk-panel-radius` `20px` kiosk, `--p0: var(--s-3)` `12px`, hairline inset ring); `.dayWeekend` stays `#f5f5f7`; `.dayToday` uses `--bg-today` (`#fff4f3`) + hairline `--accent-border` + pulsing `6px` dot on `'Tänään'` |
| `KansliaCards` | `KansliaCards/KansliaCards.tsx` | Shared `KansliaStatusCard` (`--r-md` student / `--r-lg` kiosk, symmetric `--p1`, `6px`/`8px` pulsing `.statusDot`), `KansliaScheduleCard` (`--bg-surface`, `--r-md`/`--r-lg`, `--bg-today` active), `StaffContactCard` (`--bg-surface`, `--r-lg` `16px`) → `.contactRow` (`--bg-tonal`, `--r-md` `12px`, symmetric `--p2`) → `.copyBtn` (`--r-pill` + `copyPop` `280ms var(--ease-pop)`) |
| `StudentShell` | `StudentShell/StudentShell.tsx` | Full-width sticky frosted glass `<header>` (`--bg-glass` + `--glass-blur`, `border-bottom: 1px solid var(--border-hairline)`), inner `.headerInner` aligned to `1360px`; desktop (`>= 640px`) 5-tab segmented `.nav` (`--r-pill`, `--bg-tonal`) with `16px` inline SVG tab icons and JS-measured sliding `.navIndicator` (`--bg-surface`, `--shadow-1`, `320ms var(--ease-pop)`); mobile (`< 640px`) top header shows only Tilu logo on the left and a fixed frosted-glass 5-column `.bottomNav` (`Tänään`, `Kalenteri`, `Vuorot`, `Lounas`, `Kanslia`, `20px` icons, `--t-2xs` single-line labels, `calc(var(--s-12) + var(--s-1))` touch targets, `env(safe-area-inset-bottom)` clearance) |
| `TodayDashboardPage` | `TodayDashboardPage/TodayDashboardPage.tsx` | Live `/` "Tänään" dashboard: tonal `.statusBar` (`--bg-tonal`, `--r-xl`, Finnish date + ISO week + active period on left, clickable `.kansliaPill` on right), 3→2→1 column responsive `.dashboardGrid` (`>= 1100px` 3 cols, `680px–1099px` 2 cols, `< 680px` 1 col with `minmax(0, 1fr)` + `min-width: 0; max-width: 100%` on panels/items; Events + upcoming, Vantti `LunchMealList`, live `Ruokavuorot` active/next shift cards), and `--bg-today` `.fallbackBanner` on weekends/holidays |
| `StudentCalendarPage` | `StudentCalendarPage/StudentCalendarPage.tsx` | Tonal `.toolbar` (`--bg-tonal`, `--r-xl` `20px`, `--p0: var(--s-4)` `16px`), `--r-pill` action buttons (3-segment `.navSplitGroup` pill: `.navBtn` white + always-present `.todayBtn` center segment `--bg-today` when active / muted when disabled, `--s-0_5` `2px` gaps & `--r-sm` `10px` inner corners; `.subscribeBtn` `--red-600`) with `--ease-pop` press |
| `StaffDirectoryPage` | `StaffDirectoryPage/StaffDirectoryPage.tsx` | Tonal `.hoursCard` & `.staffSection` (`--bg-tonal`, `--r-xl` `20px`, `--p0: var(--s-4)`), `.searchInput` (`--r-pill`, `--bg-surface`), `.emptyState` (`--r-md` `12px`), `KansliaCards` |
| `RuokavuorotPage` | `RuokavuorotPage/RuokavuorotPage.tsx` | Tonal `.section` (`--bg-tonal`, `--r-xl` `20px`, `--p0: var(--s-4)`), `--r-pill` `.openLink`, `.searchInput`, `.dayTabs`/`.dayTab` (`--bg-surface` active pill), `.courseChip` (`tabular-nums`, `--red-600` match), `--r-md`/`--r-lg` inner cards/tables |
| `RuokalistatPage`, `LunchBoard` | `RuokalistatPage/RuokalistatPage.tsx`, `LunchBoard/LunchBoard.tsx` | `RuokalistatPage` mirrors `StudentCalendarPage`'s tonal `.toolbar` (`--r-xl`), 3-segment `.navSplitGroup` (`← Edellinen \| Tänään \| Seuraava →`), and `DayCard` Ma–Pe grid; `LunchMealList` (`--r-md` `--bg-surface` clickable meal cards with top-right `›` chevron and `--r-pill` dietary badges + CSS hover tooltips); `MealDetailModal` (`ModalDialog` with `--r-md` dish cards, nutrition table, and `Kopioi ravintosisältö` pill button) |
| `HomeLauncher` | `HomeLauncher/HomeLauncher.tsx` | White editorial `.hero` (`--bg-surface` + bottom hairline), `#f5f5f7` bento `.sectionGroup`/`.todaySection` (`--r-2xl` `24px`, `--p0: var(--s-4)`), white inner cards (`--r-lg` `16px` / `--r-md` `12px`, `--shadow-2` hover lift), `--r-pill` presets/inputs, `copyPop` copy buttons, `pulseDot` on Live & Auto-Updated badges |
| `WeekBoard`, `LiveWeekBoard` | `WeekBoard/WeekBoard.tsx`, `LiveWeekBoard/LiveWeekBoard.tsx` | Composes `KioskFrame`, `WeekBannerStrip`, `DayCard` (kiosk + `AutoScrollList`), `EventCard` + `EventDetailModal`; `LiveWeekBoard` glides layers (`0.72s var(--ease)`) with `3px` `--r-pill` `.progressTrack` inset by `--kiosk-safe-border` |
| `MonthBoard` | `MonthBoard/MonthBoard.tsx` | `.calendarShell` (`--kiosk-panel-radius` `20px`, `--bg-surface`, hairline ring, `overflow: hidden`); weekday cells `--bg-surface`, weekend/outside `--bg-tonal`, today `--bg-today` with `--r-pill` `--red-600` `.dayNumToday` and `6px` pulsing `.todayTag` dot; `.eventPill` (`--r-xs` `6px`, hairline ring, inline `6px` category dot) |
| `KansliaBoard` | `KansliaBoard/KansliaBoard.tsx` | Tonal `.panel` (`--kiosk-panel-radius` `20px`, `--p0: var(--s-4)` `16px`, hairline ring), hairline dividers, `--r-md` `.emptyNotice`, max 2-column `.secretaryList` inside `AutoScrollList` |
| `DisplayHeader`, `HomeQrBadge` | `DisplayHeader/DisplayHeader.tsx`, `HomeQrBadge/HomeQrBadge.tsx` | Frosted glass kiosk header (`--r-xl` `20px`, `--bg-glass` + `--glass-blur`, `--p0: var(--s-2)` `padding-inline: var(--s-5)`), hairline dividers, `--t-3xl` / `--w-semibold` clock; `HomeQrBadge` (`--r-md` outer, `--r-sm` inner, `QR_QUIET_ZONE = 2`) |
| `KioskFrame` | `KioskFrame/KioskFrame.tsx` | Pure white `#ffffff` canvas (`--bg-canvas`), applies `.kiosk` fluid-type scope, `--kiosk-safe-border` (`?border=`), `--kiosk-pad-*`, `--kiosk-gap`, `DisplayHeader` |
| `EventDetailModal` | `EventDetailModal/EventDetailModal.tsx` | Anchored popover (`--r-xl` `20px`, `--bg-surface`, `--shadow-3`, `280ms var(--ease-pop)` entrance, `180ms var(--ease)` re-anchor); `44px` circular `--r-pill` `.closeBtn`; `--r-md` `--bg-tonal` `.infoBlock` (gold-tinted for `yo`) & `.attachmentLink`; `8px` circular `.categoryDot` |
| `SubscribeModal` | `SubscribeModal/SubscribeModal.tsx` | Uses `ModalDialog` (`--r-2xl` `24px`) → `.optionBtn` (`--bg-tonal`, `--r-md` `12px`, `copyPop` feedback) → `.optionIcon` (`--bg-surface`, `--r-sm` `10px`) |
| `StudentSkeleton` | `StudentSkeleton/StudentSkeleton.tsx` | Route skeleton inside `StudentShell`; tonal `.panel` (`--r-xl` `20px`) & `.dayCard` (`--r-lg` `16px`) with explicit `--r-md` (`12px`) / `--r-pill` skeleton blocks; respects `prefers-reduced-motion` |
| `TiluLogo`, `KtdLogo` | `TiluLogo/TiluLogo.tsx`, `KtdLogo/KtdLogo.tsx` | Brand wordmarks; no radius |
| `AutoScrollList`, `BilingualText`, `KioskFadeInOverlay` | `AutoScrollList/AutoScrollList.tsx`, `BilingualText/BilingualText.tsx`, `KioskFadeInOverlay/KioskFadeInOverlay.tsx` | Auto-scroll utility, `BilingualText` (`subSize` `--t-*` mapping), `?fadein` curtain using `--n-0` and `--ktd-grad-1`..`5` |

---

## 9. Checklist and audits
Before merging any UI change, check:
- [ ] Every `border-radius` uses a `--r-*` token, `--kiosk-panel-radius`, `calc()`, `50%` (true circles only), or `0` (grep: `border-radius:\s*\d` returns nothing except `50%` / `0`).
- [ ] Zero `corner-shape: squircle` or `.squircle` rules remain in CSS.
- [ ] Outer panels (`--r-2xl` / `--r-xl`) and inner cards (`--r-lg` / `--r-md`) have matched `12px`–`16px` padding so inner cards never pinch down to `4px`; controls, buttons, segmented tabs, inputs, and status/category pills use `--r-pill` (`9999px`).
- [ ] Nested-box containers holding pills, badges, inputs, or inner cards use symmetric padding (`padding: var(--pN)`).
- [ ] No `font-family` other than `var(--font)` / `var(--font-mono)`; no `Inter`, no `Plus_Jakarta_Sans`.
- [ ] `font-weight` uses `--w-*` only (`400`/`500`/`600`/`700`); no `300`, `800`, or `900`.
- [ ] `font-size` uses `--t-*` only.
- [ ] No raw hex outside `globals.css` (except `viewport.themeColor: "#ffffff"` in `src/app/layout.tsx`).
- [ ] Padding/margin/gap use `--s-*` tokens (and `1px` borders/dividers).
- [ ] No `!important` in CSS; no synchronous `setState` inside `useEffect`.
- [ ] WCAG AA contrast verified (`>= 4.5:1` normal text, `>= 3:1` large/bold); focus ring visible; `prefers-reduced-motion`, `prefers-reduced-transparency`, and `prefers-contrast: more` honored; touch targets `>= 44px` under `@media (pointer: coarse)`.
- [ ] Verified at `360px` / `390×844`, `768×1024`, `1440×900`, `1920×1080`, and `1080×1920` (portrait kiosk) with zero text clipping or horizontal overflow.

Quick audit commands:
```bash
cd src
grep -rnE "border-radius:" --include=*.css . | grep -vE "var\(--r|var\(--kiosk-panel-radius|calc\(|50%|0\s*;"
grep -rnE "font-weight:" --include=*.css . | grep -vE "var\(--w"
grep -rnE "font-size:" --include=*.css . | grep -v "var(--t"
grep -rnE "#[0-9a-fA-F]{3,8}\b" --include=*.css --include=*.tsx --include=*.ts components app | grep -v globals.css
grep -rnE "\bInter\b|Plus_Jakarta|--font-display|--font-sans" .
grep -rn "!important" --include=*.css .
grep -rnE "corner-shape:\s*squircle|\.squircle" --include=*.css .
```
