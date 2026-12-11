# Tilu Info — UI Design System (`UI.md`)

> **Rule:** Read this file before creating or changing any UI. When you add a token, component, pattern or animation, update this file in the same change.
> **Stack:** Next.js 16 (App Router), CSS Modules, `next/font/google`. Read `node_modules/next/dist/docs/` before using Next APIs.

Contents: 1 Principles · 2 Concentric border-radius geometry · 3 Spacing & nested-box symmetry · 4 Typography (Poppins) · 5 Color palette · 6 Elevation · 7 Motion · 8 Components · 9 Checklist · 10 Redesign prompt

---

## 1. Principles
1. **Fixed, deterministic border-radius.** Cards, buttons, badges, inputs, modals, banners, and images use fixed `px` `--r-*` tokens (never `corner-shape: squircle`, percentage radii, or viewport-scaled radii) so corner rounding looks identical across all screen sizes.
2. **Nested surfaces are concentric.** Outer radius = inner radius + padding gap (`inner radius = max(outer radius − padding, --r-min)`). Never pick a nested radius by eye.
3. **Nested-box padding is symmetric.** Containers that hold nested pills, badges, inputs, or inner cards use equal padding on all sides (`padding: var(--pN)`) so left/right gaps match top/bottom gaps.
4. **Tokens only.** No raw `px` radii, no raw hex colors, no raw `font-weight`/`font-size` numbers in component CSS. The only exceptions are 1px borders and `50%` for circles (avatars, status dots).
5. **One font, four weights.** Poppins 400/500/600/700, all loaded. Never use a weight that is not loaded.
6. **Tilu red is the only brand accent.** Category colors are semantic and must never be confused with it.
7. **Two surfaces, one system.** The student site (mobile first, fixed type scale) and the kiosk (`/live /viikko /kuukausi /kanslia`, fluid type scale) share every token. They differ only in the type and spacing scale they pick.
8. **Never make kiosk UI dense.** Kiosk displays (`/live /viikko /kuukausi /kanslia`) must always be easy to look at from a distance — generous `--t-*` type steps, roomy `--s-*` spacing and row heights, max 2 columns on `/kanslia` staff cards, and minimal `QR_QUIET_ZONE = 2` so the QR code stays large and scannable.

---

## 2. Concentric border-radius geometry

### 2.1 The rule
```
outer radius = inner radius + padding
inner radius = max( outer radius − padding , --r-min )
```
`padding` is the distance from the outer edge to the inner box. With this rule, nested corners curve in parallel instead of pinching or looking uneven. Never use `corner-shape: squircle`, percentage radii (except `50%` on true circles), or viewport-scaled radii.

When `outer radius ≤ padding`, the inner box would get a negative radius. Clamp it to `--r-min` (`4px`). If the clamp triggers, prefer reducing the padding or using a larger outer token.

### 2.2 Radius tokens (`globals.css`)
| Token | Value | Typical role |
| :-- | :-- | :-- |
| `--r-xl` | `20px` | Page panels, kiosk panels, modals, hero banners, popovers |
| `--r-lg` | `16px` | Cards (day, staff, launcher tile), sheet sections |
| `--r-md` | `12px` | Standard buttons, inputs, segmented control tracks, interactive rows |
| `--r-sm` | `8px` | Active segmented tabs, multi-line badges, QR frames, secondary nested items |
| `--r-xs` | `4px` | Inline code chips, compact tags, focusable text links |
| `--r-min` | `4px` | Floor for computed inner radii |
| `--r-pill` | `9999px` | Compact status/category pills (`Tänään`, `Periodi 3`, `Suljettu`) & pill triggers |

The scale steps by `4px` (`--s-1`), so subtracting standard `4px` / `8px` / `12px` / `16px` paddings lands directly on another token:
`20 − 4 = 16` · `20 − 8 = 12` · `20 − 12 = 8` · `20 − 16 = 4` · `16 − 4 = 12` · `16 − 8 = 8` · `16 − 12 = 4` · `12 − 4 = 8` · `12 − 8 = 4` · `8 − 4 = 4`.

### 2.2.1 Component-Tier Rounding Rules
To keep interactive controls soft and modern without sacrificing concentric nesting:

| UI Role | Radius Token | Examples & Notes |
| :-- | :-- | :-- |
| **Outer Cards, Boards & Popovers** | `--r-xl` (`20px`) or `--r-lg` (`16px`) | Page panels, kiosk columns, modals, popovers (`--r-xl`); student day cards (`--r-lg`) |
| **Standard Buttons & Interactive Controls** | `--r-md` (`12px`) or `--r-pill` (`9999px`) | `← Edellinen`, `Seuraava →`, `Tänään`, `+ Tilaa kalenteri`, `Kopioi`, modal/popover action & `×` close buttons, search & form inputs (never sharp `4px`–`6px` corners) |
| **Segmented Navigation & Tab Tracks** | Track `--r-md` (`12px`) → Tab `--r-sm` (`8px`) (or both `--r-pill`) | `Kalenteri \| Ruokavuorot \| Henkilökunta` (`StudentShell`), mobile day tabs (`RuokavuorotPage`); concentric `12px − 4px = 8px` |
| **Status Badges & Metadata Pills** | `--r-pill` (`9999px`) or `--r-sm` (`8px`) | `--r-pill` for compact status/category pills (`Tänään`, `Periodi 3`, `Suljettu`); `--r-sm` for multi-line badges (staff role tags) |
| **Nested Concentric Elements** | `max(outer − padding, --r-min)` | Whenever a button, tab, icon box, or card sits inside a tight container, keep `outer-radius = inner-radius + padding` (floored at `--r-min` `4px`) |

### 2.3 Nesting recipe (depth-indexed variables)
CSS custom properties can't reference themselves, so each nesting level has its own variable. A surface declares its radius and padding, and the next level reads them.

```css
/* globals.css */
:root { --r-min: 4px; }

/* Level 0: outermost surface */
.panel {
  --r0: var(--r-xl);
  --p0: var(--s-2);                           /* 8px */
  padding: var(--p0);
  border-radius: var(--r0);
}

/* Level 1: surface directly inside .panel */
.card {
  --r1: max(calc(var(--r0) - var(--p0)), var(--r-min));   /* 18 − 8 = 10 */
  --p1: var(--s-1);                                        /* 4px */
  padding: var(--p1);
  border-radius: var(--r1);
}

/* Level 2: surface inside .card */
.row {
  --r2: max(calc(var(--r1) - var(--p1)), var(--r-min));   /* 10 − 4 = 6 */
  border-radius: var(--r2);
}
```
Rules:
- A level reads only the previous level's `--rN` and `--pN`. It never hard-codes a token for its own radius.
- If an element is nested in a flex or grid wrapper with its own padding, add that padding into the `calc()`.
- A child that touches the parent's edge (no padding) simply inherits the parent's `--rN` and radius, so it uses `border-radius: var(--rN)` of the same level.
- Only the outermost surface picks a token (`--r-xl` … `--r-xs`). Everything inside is computed.
- Keep `--pN` on the standard paddings (`--s-1`, `--s-1_5`, `--s-2`, `--s-3`, `--s-4`). Don't invent in-between values.

**Worked example: event card inside a day panel**
```
panel   r=20  pad 8   →  card   r=12 (20−8)
card    r=12  pad 4   →  row    r=8  (12−4)
```
Pre-computed pairs live in the table below, so you can also use tokens directly when the pair appears in this table.

| Outer | Padding | Inner |
| :-- | :-- | :-- |
| `--r-xl` 20 | `--s-1` 4 | `--r-lg` 16 |
| `--r-xl` 20 | `--s-2` 8 | `--r-md` 12 |
| `--r-xl` 20 | `--s-3` 12 | `--r-sm` 8 |
| `--r-xl` 20 | `--s-4` 16 | `--r-min` 4 |
| `--r-lg` 16 | `--s-1` 4 | `--r-md` 12 |
| `--r-lg` 16 | `--s-1_5` 6 | 10 → computed |
| `--r-lg` 16 | `--s-2` 8 | `--r-sm` 8 |
| `--r-lg` 16 | `--s-3` 12 | `--r-min` 4 |
| `--r-md` 12 | `--s-1` 4 | `--r-sm` 8 |
| `--r-md` 12 | `--s-1_5` 6 | 6 → computed |
| `--r-md` 12 | `--s-2` 8 | `--r-min` 4 |
| `--r-sm` 8 | `--s-1` 4 | `--r-xs` 4 |

If a design needs a pair that is not in the table, use the computed form. Do not add an off-scale token.

### 2.4 Focus rings & borders
- **Focus ring:** `outline: 2px solid var(--red-500); outline-offset: 2px;` — with `outline-offset: 2px` the ring is concentric automatically, because browsers offset the radius by the same amount.
- **Borders:** a 1px border counts as padding. If a bordered surface has `padding: 12px`, its content sits at 13px from the outer edge. Use the 13 in the `calc()` when the difference matters, or use `box-shadow: inset 0 0 0 1px` for the border so it adds nothing to layout.

---

## 3. Spacing & nested-box symmetry
4px grid. Tokens (`globals.css`):

| Token | px | Token | px |
| :-- | :-- | :-- | :-- |
| `--s-0_5` | 2 | `--s-6` | 24 |
| `--s-1` | 4 | `--s-8` | 32 |
| `--s-1_5` | 6 | `--s-10` | 40 |
| `--s-2` | 8 | `--s-12` | 48 |
| `--s-3` | 12 | `--s-16` | 64 |
| `--s-4` | 16 | | |
| `--s-5` | 20 | | |

Roles: panel padding `--s-2`…`--s-4` · card padding `--s-3`…`--s-4` · row/item padding `--s-2`…`--s-3` · component gap `--s-2`/`--s-3` · section gap `--s-6`. Kiosk frame tokens (`--kiosk-pad-*`, `--kiosk-gap`) are built from these and keep their orientation and viewport overrides.

**Nested-box symmetry rule:** Whenever a container holds a nested pill, badge, input, button, or inner card (such as `.statusCard` holding `.statusBadge`, `.contactRow` holding `.copyBtn`, `.weekBannerBtn` holding `.bannerDatePill`, or `.card` holding badges), set equal padding on all sides (`padding: var(--pN);`) rather than wider horizontal padding (`padding: var(--pN) var(--s-3)`), and center items vertically with `display: flex; align-items: center;`. Top-level navigation and display headers (`DisplayHeader`, `StudentShell`) may use wider horizontal optical inset (`padding-inline: var(--s-5)` / `var(--s-4)`) so shorter brand marks have balanced left/right breathing room beside taller controls (`HomeQrBadge`, `.nav`).

---

## 4. Typography (Poppins)

### 4.1 Loading
```tsx
// src/app/layout.tsx
import { Poppins } from "next/font/google";

const poppins = Poppins({
  subsets: ["latin", "latin-ext"],       // latin-ext for ä ö å š ž
  weight: ["400", "500", "600", "700"],  // Poppins has no variable font; list every weight used
  style: ["normal"],
  display: "swap",
  variable: "--font-poppins",
});
// <html lang="fi" className={poppins.variable}>
```
Remove `Inter` and `Plus_Jakarta_Sans`. Remove all `--font-display` / `--font-sans` usages. Use only `var(--font)`:
```css
:root { --font: var(--font-poppins), system-ui, -apple-system, "Segoe UI", sans-serif;
        --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace; }   /* ICS URLs only */
body { font-family: var(--font); font-weight: var(--w-regular); font-optical-sizing: auto; }
```
Verify that Finnish characters (ä, ö, å) render from Poppins, not the fallback, and that no weight outside 400/500/600/700 appears in the final CSS.

### 4.2 Weight tokens and roles
| Token | Weight | Use |
| :-- | :-- | :-- |
| `--w-regular` | 400 | Body text, descriptions, meta, timestamps, helper text |
| `--w-medium` | 500 | Labels, nav tabs, buttons, badges, form inputs, table headers |
| `--w-semibold` | 600 | Card titles, event titles, section headings, modal titles, staff names, kiosk clock |
| `--w-bold` | 700 | Hero/page title, big numerals (date numbers, counts). Nothing else. |

Never use 300, 800 or 900 (not loaded). Weight steps only by role; don't use bold for emphasis within body text (use 500 or 600).

### 4.3 Size and line-height scale
Poppins is wide and has a tall x-height. It needs more leading than Inter and less letter-spacing on titles.

| Token | Student (fixed) | Kiosk (fluid) | Line-height | Letter-spacing | Typical role |
| :-- | :-- | :-- | :-- | :-- | :-- |
| `--t-xs` | 12px | `clamp(0.75rem, 0.85vw, 0.9rem)` | 1.4 | `0.01em` | Badges, meta |
| `--t-sm` | 14px | `clamp(0.85rem, 1vw, 1.05rem)` | 1.5 | 0 | Secondary text, buttons |
| `--t-base` | 16px | `clamp(0.95rem, 1.15vw, 1.2rem)` | 1.5 | 0 | Body |
| `--t-lg` | 18px | `clamp(1.05rem, 1.35vw, 1.4rem)` | 1.4 | `-0.005em` | Card titles |
| `--t-xl` | 22px | `clamp(1.25rem, 1.8vw, 1.8rem)` | 1.3 | `-0.01em` | Section headings |
| `--t-2xl` | 28px | `clamp(1.6rem, 2.4vw, 2.4rem)` | 1.2 | `-0.015em` | Page titles |
| `--t-3xl` | 36px | `clamp(2rem, 3.4vw, 3.6rem)` | 1.1 | `-0.02em` | Kiosk clock, hero numerals |

No other font sizes. Replace the ~40 ad-hoc values with the nearest token. Use `font-variant-numeric: tabular-nums` on times, dates and counts.

**Kiosk fluid-type mechanism:** `:root` defines the fixed student `--t-*` tokens, and `globals.css` defines a `.kiosk` scope class that overrides `--t-xs`…`--t-3xl` with the fluid `clamp()` values above. `KioskFrame.tsx` applies `className="kiosk ..."` on `<main>`, so all four wall-display routes (`/live`, `/viikko`, `/kuukausi`, `/kanslia`) and shared components inside them automatically scale fluidly while student routes (`/`, `/henkilokunta`, `/kiosk`) and portaled modals (`ModalDialog` mounted on `document.body`) stay on the fixed scale.

**Bilingual labels (`BilingualText`):** Sub-label sizing uses the `subSize?: "xs" | "sm" | "base" | "lg"` prop (default `"xs"`) mapped to `--t-xs`…`--t-lg` utility classes rather than `em` units.

### 4.4 Badge / Pill / Chip Vertical Centering with Poppins
Poppins has asymmetric ascender/descender metrics above cap height, so normal `line-height` boxes shift pills downward. All badges, pills, and chips (`Badge`, `WeekBannerStrip` `.bannerDatePill`, `MonthBoard` `.dayNum` / `.todayTag` / `.eventPill`, and kiosk clock) use:
```css
display: inline-flex;
align-items: center;
justify-content: center;
line-height: 1;
text-box: trim-both cap alphabetic;
```
paired with symmetric vertical padding (`--s-1` / `--s-1_5`). `BilingualText` propagates `line-height: inherit; text-box: inherit;` onto `.bilingual`, `.fi`, `.sep`, and `.en`, and badges/pills set `--bilingual-en-opacity: 1` (with `--bilingual-sep-opacity: 0.85`) so bilingual labels stay both optically centered and WCAG AA compliant.

Minimum text size is 12px (student) and `--t-xs` fluid (kiosk). Kiosk body copy should be at least `--t-sm`, so it stays legible from a distance. Never make kiosk UI dense: kiosk views must always be easy to read from across a room with generous type, spacing, and minimum sizes.

---

## 5. Color palette (derived from Tilu red `#eb3b32`)

### 5.1 Brand ramp
| Token | Hex | Use |
| :-- | :-- | :-- |
| `--red-50` | `#fff1f0` | Today tint, soft backgrounds |
| `--red-100` | `#ffe0dd` | Hover tint, selected row |
| `--red-200` | `#ffc6c1` | Brand borders |
| `--red-300` | `#ff9d95` | Disabled brand |
| `--red-400` | `#f76e64` | Hover on dark surfaces |
| **`--red-500`** | **`#eb3b32`** | **Tilu red: primary accent, links, active tab indicator, focus ring** |
| `--red-600` | `#d12a22` | Pressed / hover on primary buttons |
| `--red-700` | `#ae211b` | Text on red-50/100 (AA) |
| `--red-800` | `#8c1f1a` | Dark accents |
| `--red-900` | `#741f1b` | Deepest |

Primary button: bg `--red-500`, text `--n-0`; hover `--red-600`. Red text on white must be `--red-600` (`--accent-strong`) or `--red-700` (`--accent-ink`) for AA (`--red-500` on white is 3.9:1, which is OK for ≥18px or bold text only). Small solid red pills/badges (`Badge` `variant="brandSolid"`, `--t-xs`) use `--red-600` background with `--n-0` text (`5.17:1` AA).

### 5.2 Neutral ramp (red-tinted, so it sits well with the brand)
| Token | Hex | Token | Hex |
| :-- | :-- | :-- | :-- |
| `--n-0` | `#ffffff` | `--n-500` | `#7d7474` |
| `--n-50` | `#faf8f8` | `--n-600` | `#5c5454` |
| `--n-100` | `#f3f0f0` | `--n-700` | `#433d3d` |
| `--n-200` | `#e7e2e2` | `--n-800` | `#2b2727` |
| `--n-300` | `#d4cdcd` | `--n-900` | `#181515` |
| `--n-400` | `#a69d9d` | | |

### 5.3 Semantic aliases (use these in components)
| Token | → | Role |
| :-- | :-- | :-- |
| `--bg-canvas` | `--n-50` | Page background |
| `--bg-surface` | `--n-0` | Cards, panels, modals |
| `--bg-subtle` | `--n-100` | Inner rows, inputs, segmented control track |
| `--bg-today` | `--red-50` | Today column / card |
| `--border-subtle` | `--n-200` | Default borders |
| `--border-strong` | `--n-300` | Hover/active borders |
| `--ink-primary` | `--n-900` | Titles, body |
| `--ink-secondary` | `--n-600` | Descriptions |
| `--ink-muted` | `--n-500` | Meta, placeholders (≥14px only) |
| `--accent` | `--red-500` | Brand accent |
| `--accent-strong` | `--red-600` | Accent text on light backgrounds, button hover |
| `--accent-soft` | `--red-50` | Accent backgrounds |
| `--accent-border` | `--red-200` | Accent borders |

### 5.4 Category colors
Each has `accent` (text/dot/stripe), `bg`, `border`. Text on `bg` uses the `ink` column and must pass AA.

| Category | Accent | Bg | Border | Ink (text on bg) |
| :-- | :-- | :-- | :-- | :-- |
| `exam` amber | `#d97706` | `#fffbeb` | `#fde68a` | `#92400e` |
| `abi` indigo | `#4f46e5` | `#eef2ff` | `#c7d2fe` | `#3730a3` |
| `holiday` emerald | `#059669` | `#ecfdf5` | `#a7f3d0` | `#065f46` |
| `event` magenta | `#c026d3` | `#fdf4ff` | `#f5d0fe` | `#86198f` |
| `general` sky | `#0284c7` | `#f0f9ff` | `#bae6fd` | `#075985` |

Tokens: `--cat-{name}-accent|bg|border|ink`. The event category is magenta so that it never reads as the brand red. Red is reserved for brand, "today", destructive/closed status and focus.

### 5.5 Status & Special Tokens
- **Status:** `--ok` `#059669` (open; pair with `--cat-holiday-bg` / `--cat-holiday-ink` for AA text) · `--warn` `#d97706` (pair with `--cat-exam-bg` / `--cat-exam-ink`) · `--danger` `--red-600` (closed; pair with `--red-50` / `--red-700`).
- **Scrim:** `--bg-scrim: rgb(24 21 21 / 0.45);` for modal backdrops.
- **KTD Intro Gradient (`KioskFadeInOverlay`):** `--ktd-grad-1: #e96a35`, `--ktd-grad-2: #d95960`, `--ktd-grad-3: #cf4a74`, `--ktd-grad-4: #bd31a4`, `--ktd-grad-5: #ae15dc` live in `globals.css` so SVG stops never hard-code hexes outside `globals.css`.

---

## 6. Elevation
```css
--shadow-1: 0 1px 2px rgb(24 21 21 / .05), 0 2px 8px rgb(24 21 21 / .04);   /* cards */
--shadow-2: 0 4px 16px rgb(24 21 21 / .08);                                   /* hover, sticky header */
--shadow-3: 0 12px 40px rgb(24 21 21 / .16);                                  /* modals */
```
Inner surfaces (level ≥ 1) use a border, not a shadow. Shadows only on level 0 surfaces.

---

## 7. Motion
Easing token `--ease: cubic-bezier(0.22, 1, 0.36, 1)`.
- Page / view entry: `pageEnter 260ms var(--ease) both`
- Week turn: `key={mondayKey}` + `weekSlideIn 240ms var(--ease) both`
- Button press: `:active:not(:disabled) { transform: scale(0.97); }`
- Accordion: chevron rotation `200ms var(--ease)`, grid `0fr → 1fr` `220ms var(--ease)`
- Modal: `backdropFade 180ms` + `modalPop 220ms var(--ease)`
- Event popover: `140ms var(--ease)` directional entrance (`popoverInRight` / `popoverInLeft` / `popoverInDown` / `popoverInUp`) and `140ms var(--ease)` `left`/`top` re-anchoring
- Footer brand (`KtdLogo`): `ktdFadeIn 600ms ease-out both`
- Respect `prefers-reduced-motion: reduce` (disable transforms and slides, keep opacity).

---

## 8. Component inventory
Radius column shows the chain: outer token (`--r0`, `--p0`) → inner computed (`--r1`…).

| Component | File | Geometry |
| :-- | :-- | :-- |
| `calendar-ui` | `calendar-ui.ts` | Shared UI helpers (`CATEGORY_LABELS`, `formatOffsetBadgeLabel`, `translateRoleToEn`, `getStaffDensity`, `getEventStatuses`, `formatTimeLabel`) |
| `Badge` | `Badge/Badge.tsx` | Unified concentric pill (`neutral`, `brand`, `brandSolid` `--red-600`, `inverse`, `ok`, `warn`, `danger`, `category`) with `line-height: 1; text-box: trim-both cap alphabetic;` + `--bilingual-en-opacity: 1`; `radiusLevel`: `pill` (`--r-pill` 9999px, default for compact pills), `sm` (`--r-sm` 8px for multi-line badges), `xs` (`--r-xs` 4px), or `r1`/`r2`/`r3` computed (floored at `--r-min` 4px); `pulseDot` uses `50%` circle |
| `SiteFooter` | `SiteFooter/SiteFooter.tsx` | Shared footer (`student` & `launcher` variants) with `KtdLogo`, `hello@ktd.one`, `tikkurilanlukio@vantaa.fi`, `/kiosk` link, and `/ehdot` link (`--r-xs` focusable links) |
| `ModalDialog` | `ModalDialog/ModalDialog.tsx` | Shared portal modal (`Escape`, `Tab` focus-trap, scroll lock, focus restore, `prefers-reduced-transparency` backdrop); `--r0: var(--r-xl)` 20 (pad `--s-4` 16), `.closeBtn` `--r-md` 12 (`--s-10`, `--s-12` on coarse pointers) |
| `WeekBannerStrip` | `WeekBannerStrip/WeekBannerStrip.tsx` | Interactive ≥3-day all-day event strip; `--r0: var(--r-md)` 12 (symmetric pad `--s-2` 8) → `--r1` (`--r-min` 4) cap-trimmed `.bannerDatePill` |
| `EventCard` | `EventCard/EventCard.tsx` | Shared interactive `<button>` card used across student & kiosk week views; reads `--r0`/`--p0` → `--r1` (8 student / 8 kiosk), symmetric `--p1: var(--s-2)` 8 → `Badge` (`pill`); supports `descriptionMode` (`none` / `snippet` / `expandable`) |
| `DayCard` | `DayCard/DayCard.tsx` | Shared day card/column; `surface="student"` (`--r-lg` 16, symmetric pad `--s-2` 8 → `--r1` 8, header `--p1: var(--s-2)` → `Badge` `pill`) or `surface="kiosk"` (`--kiosk-panel-radius` 20, pad `--s-3` 12 → `--r1` 8, header `--p1: var(--p0)` → `Badge` `pill`), optional `AutoScrollList` |
| `KansliaCards` | `KansliaCards/KansliaCards.tsx` | Shared `KansliaStatusCard`, `KansliaScheduleCard`, `StaffContactCard`; reads `--r0: var(--r-xl)` (20), `--p0: var(--s-3)` (12) → `--r1` (8); student `.statusCard` (symmetric `--p1: var(--s-2)` 8 → `.statusBadge` `--r-pill`), `.staffCard` (symmetric `--p1: var(--s-3)` 12 → `.rolePill` `sm` 8, `.contactRow` `--r-sm` 8, `.copyBtn` `--r-md` 12) and `.scheduleBox` (`--p1: var(--s-3)` 12 → `Badge` `pill`); `surface="kiosk"` scales up (`.statusCard` symmetric `--p1: var(--s-3)` 12, `.staffCard` `--p1: var(--s-4)` 16, `.contactRow` symmetric `--p2: var(--s-3)` 12); `.statusDot` uses `50%` circle |
| `StudentShell` | `StudentShell/StudentShell.tsx` | Header `--r0: var(--r-xl)` (20), `--p0: var(--s-3)` (12, `padding-inline: var(--s-4)` on desktop) → `.brandLink` `--r1` (8); segmented `.nav` `--r-md` (12), `--p1: var(--s-1)` (4) → `.navTab` `--r-sm` (8) (elevated `--bg-surface` active pill with `--shadow-1`); uses `SiteFooter` |
| `StudentCalendarPage` | `StudentCalendarPage/StudentCalendarPage.tsx` | Toolbar `--r0: var(--r-xl)` (20), `--p0: var(--s-4)` (16), action buttons (`.navBtn`, `.todayBtn`, `.subscribeBtn`) `--r-md` (12), period `Badge` `pill`; composes `WeekBannerStrip`, `DayCard`, `EventCard`, `EventDetailModal`, `SubscribeModal` |
| `StaffDirectoryPage` | `StaffDirectoryPage/StaffDirectoryPage.tsx` | Status/staff panels `--r0: var(--r-xl)` (20), `--p0: var(--s-3)` (12) → `.searchInput` `--r-md` (12), `KansliaCards` `--r1` (8) → rows `--r-sm` (8) → `.copyBtn` `--r-md` (12); header badges `pill` |
| `HomeLauncher` | `HomeLauncher/HomeLauncher.tsx` | Hero/sections `--r0: var(--r-xl)` (20), `--p0: var(--s-3)` (12) → `.navCard`/`.liveCard`/`.todayItem`/`.liveGenerator` `--r1` (8), `.generatorInputWrap` & `.presetBtn` `--r-md` (12), badges `pill`; uses `SiteFooter` |
| `WeekBoard`, `LiveWeekBoard` | `WeekBoard/WeekBoard.tsx`, `LiveWeekBoard/LiveWeekBoard.tsx` | Composes `KioskFrame`, `WeekBannerStrip`, `DayCard` (kiosk + `AutoScrollList`), `EventCard` + `EventDetailModal`; `LiveWeekBoard` bounds inactive layer to `--s-4` (`16px`) with `inert`, insets `.progressTrack` by `--kiosk-safe-border`, and uses adaptive week-progress rotation (`src/lib/live-timeline.ts`) that shifts focus toward next week on Thu–Sun / sparse days |
| `MonthBoard` | `MonthBoard/MonthBoard.tsx` | `.calendarShell` `--r0: var(--kiosk-panel-radius)` (20) `overflow: hidden` clips corner grid cells; interior cells `border-radius: 0`; cap-trimmed `.dayNum`/`.eventPill` `--r-xs` (4); interactive `.eventPill` opens `EventDetailModal`; stacked vertical day agenda `<768px` |
| `KansliaBoard` | `KansliaBoard/KansliaBoard.tsx` | Omits `periodLabel` from `DisplayHeader`; panels `--r0: var(--kiosk-panel-radius)` (20), `--p0: var(--s-3)` (12) → `KansliaCards` (`surface="kiosk"`, `--r1` 8 → `--r-sm` 8 / `Badge` `pill`); limits `.secretaryList` to 1–2 roomy columns (never 3 dense columns) inside `AutoScrollList` |
| `DisplayHeader`, `HomeQrBadge` | `DisplayHeader/DisplayHeader.tsx`, `HomeQrBadge/HomeQrBadge.tsx` | Header `--r0: var(--r-xl)` (20), `--p0: var(--s-2)` (8, `padding-inline: var(--s-5)` desktop/portrait, `var(--s-4)` mobile) → `--r1` (12), `min-height: clamp(82px, 9.4dvh, 106px)` (portrait `clamp(88px, 5.8dvh, 108px)`); `.brandBadge`/`.qrCard` `--r1` (12), TV-scannable `HomeQrBadge` (`clamp(72px, 8.2dvh, 90px)` landscape, `clamp(76px, 5.0dvh, 92px)` portrait) with `--p1: var(--s-1)` (4) → `.qrInner` (`--r2` 8 white frame wrapping `<svg>` with `QR_QUIET_ZONE = 2` modules); `.timeCluster` places the single-line bilingual date (`.todayText` in `.clockMeta`) to the left of the cap-trimmed `--t-3xl` / `--w-semibold` (`600`) clock on one horizontal row, vertically centered beside `HomeQrBadge` and the KTD brand (stacking right-aligned in portrait) |
| `KioskFrame` | `KioskFrame/KioskFrame.tsx` | Applies `.kiosk` fluid-type scope, `--kiosk-safe-border` (`?border=`), `--kiosk-pad-*`, `--kiosk-gap`, `DisplayHeader` |
| `EventDetailModal` | `EventDetailModal/EventDetailModal.tsx` | Anchored calendar popover (`--r0: var(--r-xl)` 20, `--p0: var(--s-4)` 16; `.closeBtn`/`.infoBlock`/`.attachmentLink` `--r-md` 12, `Badge` `pill`, `.categoryDot` `--r-min` 4); flips right/left/vertical on desktop, bottom sheet `<640px` |
| `SubscribeModal` | `SubscribeModal/SubscribeModal.tsx` | Uses `ModalDialog` (`--r0: var(--r-xl)` 20, `--p0: var(--s-4)` 16) → `.optionBtn` `--r-md` (12), `--p1: var(--s-1_5)` (6) → `.optionIcon` `--r2` (6) |
| `StudentSkeleton` | `StudentSkeleton/StudentSkeleton.tsx` | Route loading skeleton (`calendar`, `ruokavuorot`, `staff`) inside `StudentShell`; `.panel` `--r0: var(--r-xl)` (20), `--p0: var(--s-4)` (16) → `--r1` (4) and `.dayCard` `--r0: var(--r-lg)` (16), `--p0: var(--s-2)` (8) → `--r1` (8); respects `prefers-reduced-motion` |
| `TiluLogo`, `KtdLogo` | `TiluLogo/TiluLogo.tsx`, `KtdLogo/KtdLogo.tsx` | Brand wordmarks; no radius |
| `AutoScrollList`, `BilingualText`, `KioskFadeInOverlay` | `AutoScrollList/AutoScrollList.tsx`, `BilingualText/BilingualText.tsx`, `KioskFadeInOverlay/KioskFadeInOverlay.tsx` | Auto-scroll utility, `BilingualText` (`subSize` `--t-*` mapping), `?fadein` curtain using `--n-0` and `--ktd-grad-1`..`5` |

Keep this table in sync when a component is added or changed.

---

## 9. Checklist and audits
Before merging any UI change, check:
- [ ] Every `border-radius` uses a `--r-*` token or a `calc()` from `--rN`/`--pN` (grep: `border-radius:\s*\d` must return nothing, except `50%`).
- [ ] Zero `corner-shape: squircle` or `.squircle` rules remain in CSS.
- [ ] Nested surfaces: radius = parent radius − parent padding (clamped to `--r-min`).
- [ ] Nested-box containers holding pills, badges, inputs, or inner cards use symmetric padding (`padding: var(--pN)`).
- [ ] No `font-family` other than `var(--font)` / `var(--font-mono)`; no `Inter`, no `Plus Jakarta`.
- [ ] `font-weight` uses `--w-*` only; no 800, 300 or 900.
- [ ] `font-size` uses `--t-*` only.
- [ ] No raw hex outside `globals.css`.
- [ ] Padding/margin/gap use `--s-*`.
- [ ] Contrast AA on text; focus ring visible; `prefers-reduced-motion`, `prefers-reduced-transparency`, and `prefers-contrast: more` honoured; touch targets ≥ 44px under `@media (pointer: coarse)`.
- [ ] Looks right at 360px, 768px, 1920×1080 and portrait kiosk.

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

---

## 10. Massive redesign prompt

Copy everything inside the block below into a new agent session at the repo root.

````text
ROLE
You are a senior front-end engineer and design-systems specialist. You are performing a full UI refactor and redesign of "Tilu Info" (Next.js 16 App Router, React 19, CSS Modules, no Tailwind) in /home/ktd/Documents/tilu-info. The site serves two audiences with one design system: (a) a mobile-first student site (/, /henkilokunta) and (b) wall-mounted kiosk screens (/live, /viikko, /kuukausi, /kanslia, /kiosk). The UI is bilingual FI/EN.

READ FIRST (mandatory)
1. AGENTS.md. This is NOT the Next.js you know: read the relevant guides in node_modules/next/dist/docs/ before writing Next code (especially next/font and CSS handling).
2. UI.md, entirely. It is the spec; sections 2 to 7 are normative. If this prompt and UI.md disagree, UI.md wins, and you update UI.md in the same change if you find that the spec is wrong.
3. src/app/globals.css, src/app/layout.tsx and every *.module.css under src/components.

GOALS
G1. Concentric squircles: every nested surface has radius = parent radius − parent padding (clamped to --r-min 4px), via the depth-indexed variable recipe in UI.md §2.3. Every rounded element also has corner-shape: squircle.
G2. Poppins only (next/font/google, weights 400/500/600/700, subsets latin + latin-ext), replacing Inter and Plus Jakarta Sans. Weights follow UI.md §4.2 exactly. No weight 800/300/900.
G3. A single type scale (UI.md §4.3): student site fixed sizes, kiosk fluid clamp() sizes. Collapse the ~40 ad-hoc font sizes to the --t-* tokens.
G4. A single spacing scale on the 4px grid (--s-*), replacing raw paddings, margins and gaps.
G5. The new palette (UI.md §5): red ramp from #eb3b32, red-tinted neutral ramp, semantic aliases, category colors with an `ink` text color; the event category becomes magenta so it is never confused with brand red.
G6. Keep all behavior, data flow, routes, ICS/kanslia logic, kiosk query params (fadein, border, QR badge), animations and accessibility. This is a visual refactor, not a functional one.

NON-GOALS
No new features, no dependency changes besides next/font usage, no dark mode, no changes under src/lib except if a type import must be adjusted. Do not touch public/ assets.

PHASES (do them in order; after each phase run `npm run lint` and `npm run build`, and fix anything that fails before moving on; run `npm test` at the end)

PHASE 0: Baseline
- Run `npm run build` and `npm test` and record they pass.
- Start `npm run dev`. Capture baseline screenshots of /, /henkilokunta, /live, /viikko, /kuukausi, /kanslia at 360×800, 768×1024, 1920×1080 and 1080×1920 (portrait kiosk). Store them in /tmp/tilu-before/.
- Run the audit commands in UI.md §9 and save the counts.

PHASE 1: Foundations
1. layout.tsx: replace Inter and Plus_Jakarta_Sans with Poppins ({ subsets:["latin","latin-ext"], weight:["400","500","600","700"], display:"swap", variable:"--font-poppins" }). Update the <html> className. Update viewport themeColor to the new --bg-canvas (#faf8f8).
2. globals.css: replace the :root block with the full token set from UI.md: --red-50..900, --n-0..900, semantic aliases, --cat-*-accent|bg|border|ink, status colors, --r-xl|lg|md|sm|xs|min, --s-*, --t-* (student) and kiosk fluid values chosen through a `.kiosk`-scoped or media-query-scoped override (decide the cleanest mechanism; document it in UI.md), --w-*, --font, --font-mono, shadows, --ease. Keep --kiosk-pad-*, --kiosk-gap and --kiosk-safe-border, rebuilt from --s-* tokens, with --kiosk-panel-radius = var(--r-xl).
3. Add the global squircle rule and a base reset: body font, weights, tabular-nums utility, :focus-visible ring (outline 2px solid var(--red-500), offset 2px), prefers-reduced-motion block.
4. Keep legacy aliases (--radius-sm|md|lg, --ink-*, --bg-*, --tilu-red*, old --space-*) temporarily, pointing to the new tokens, so the build stays green while components migrate. They must be REMOVED in Phase 6.

PHASE 2: Shared shell and overlays
Files: StudentShell, TiluLogo, KtdLogo, EventDetailModal, SubscribeModal, HomeQrBadge, DisplayHeader, KioskFrame, KioskFadeInOverlay, BilingualText.
For each file:
- Draw its nesting tree (outermost surface → every nested surface) on paper (a comment in the PR, not in code).
- Assign the outermost surface a --r-* token and a --pN; assign every nested level computed radii with the recipe in UI.md §2.3. Add pairs to the UI.md §2.3 table if a new standard pair appears.
- Replace every font-family / font-weight / font-size / color / spacing literal with tokens.
- Verify that the focus ring and overflow:hidden clips match the radius. Images and QR codes inside rounded wrappers get the computed inner radius.
- Weights: headings 600, labels/buttons/nav 500, body 400, hero/clock/numerals 700.

PHASE 3: Student pages
Files: StudentCalendarPage, StaffDirectoryPage, HomeLauncher (+ page.tsx files under src/app if they have styling).
- Day card → event row → badge chain must be concentric (see worked example in UI.md §2.3).
- Week banner strip: pill dates use --r-xs inside a --r-md strip with correct padding math.
- Staff cards: card → contact row → copy button concentric; status card for open/closed uses --ok/--danger with soft backgrounds.
- Category stripes/dots use --cat-*-accent; text on category backgrounds uses --cat-*-ink.
- "Today" uses --bg-today and --red-* accents only.
- Mobile first: verify at 360px that nothing overflows with Poppins's wider glyphs (Finnish compound words!). Fix with hyphens:auto, overflow-wrap:anywhere or tighter clamp, not by reducing below the type scale.

PHASE 4: Kiosk views
Files: WeekBoard, LiveWeekBoard, MonthBoard, KansliaBoard, AutoScrollList (+ app/live, viikko, kuukausi, kanslia, kiosk page styles).
- Use kiosk fluid type tokens; minimum body size --t-sm fluid.
- Day column (--kiosk-panel-radius) → event card → badge: concentric.
- Preserve the Week Banner Strip behavior, auto-scroll, clocks and safe-border handling.
- Check that nothing is clipped at 1920×1080 and 1080×1920, and with ?border=120 safe-border.

PHASE 5: Sweep
- Run every audit in UI.md §9; each must return 0 offending lines (except 50% on circles).
- Search for stray `999px`, `50%` on non-circles, `calc(var(--radius-lg) + 4px)`, `7px`, `6px`, `4px` radii, and replace with tokens/computed values.
- Confirm that only weights 400/500/600/700 are used and that all four are loaded in the network tab (no synthesized bold). Check "ä ö å" render in Poppins.
- Contrast check: ink on category bg, ink-muted on surface, red text on red-50.

PHASE 6: Cleanup and docs
- Remove legacy aliases from Phase 1; fix any fallout.
- Update UI.md: the final token values if you tuned any, the component table (§8) with the real radius chains, any new pair in §2.3, notes on the kiosk fluid-type mechanism.
- Update README.md only if it references fonts or the design system.

PHASE 7: Verification and report
- `npm run lint`, `npm run build`, `npm test` all pass.
- Capture "after" screenshots to /tmp/tilu-after/ with the same matrix as Phase 0 and compare them with the baseline. Specifically zoom into three nested-corner areas (day card, modal, staff card) and confirm the gap between curves is uniform.
- Final report: list of files changed, before/after audit counts, a table of every nested chain with radii, deviations from UI.md with reasons, and anything you could not verify.

QUALITY BAR AND RULES
- Never hard-code a nested radius. If you are tempted to, you have the wrong padding value: fix the padding or the outer token.
- Don't add new off-scale tokens to fix a one-off. Pick the nearest scale value.
- Do not use `!important`.
- Keep class names; keep CSS Modules; keep component APIs.
- Commit in logical steps per phase if git is in use.
- If a choice is ambiguous, prefer consistency with UI.md over local visual preference, and note it in the final report.
````

### Reconciliation Notes (Implemented Architecture)
- **Shared Modular Consolidation:** Duplicated card, banner, footer, modal, and badge markup across student and kiosk views was consolidated into `calendar-ui.ts`, `Badge`, `SiteFooter`, `ModalDialog`, `WeekBannerStrip`, `EventCard`, `DayCard`, and `KansliaCards`. Kiosk views (`/viikko`, `/live`, `/kuukausi`, `/kanslia`) share the exact same interactive card and detail-modal components as student views.
- **Kiosk Fluid Scale Scope:** `KioskFrame.tsx` applies `.kiosk` to `<main>` to override `--t-xs`…`--t-3xl` with fluid `clamp()` tokens while keeping portaled `ModalDialog` instances on the fixed scale.
- **AA Contrast & `themeColor`:** `Viewport.themeColor` in `src/app/layout.tsx` uses `"#faf8f8"` (the only hex outside `globals.css`, matching `--bg-canvas` for `<meta name="theme-color">`), and `brandSolid` badges (`--t-xs`) use `--red-600` (`#d12a22`) + `--n-0` (`5.17:1` AA). True circular status dots (`pulseDot`, `.statusDot`) use `border-radius: 50%`.
