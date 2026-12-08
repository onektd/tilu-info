# Tilu Info — UI & Squircle Design System (`UI.md`)

> **Rule:** Every new or modified UI component must follow this document. Whenever a new UI pattern, token, or component is introduced, **update `UI.md`** in the same change.

---

## 1. Core Principle: Everything Is Squircle
All interactive and structural surfaces—cards, buttons, badges, modals, inputs, and containers—use **squircle geometry**:
- Use `corner-shape: squircle;` alongside `border-radius` on all rounded surfaces (progressive enhancement for modern Chromium/WebKit, with smooth `border-radius` fallback everywhere else).
- **Never** use sharp `0px` corners on cards, buttons, or badges.
- **Never** mix `999px` full-circle pills with boxy cards—use the squircle radius scale below so every element shares the same continuous curvature.

### Squircle Radius Scale
| Token / Role | `border-radius` | `corner-shape` | Usage |
| :--- | :--- | :--- | :--- |
| `--radius-lg` (`20px`) | `20px` | `squircle` | Page cards, day cards, header, modals, sections |
| `--radius-md` (`14px`) | `14px` | `squircle` | Event cards, staff cards, schedule boxes, modal options |
| `--radius-sm` (`10px`) | `10px` | `squircle` | Buttons, nav tabs, inputs, copy buttons |
| Badges / Chips | `8px` | `squircle` | Category badges, status badges, period/today tags |
| Icon / Close Buttons | `12px` | `squircle` | Square icon buttons (e.g. modal close `✕`) |

---

## 2. Color Tokens (`src/app/globals.css`)
Always use CSS variables from `globals.css` rather than hardcoded hex values:
- **Surfaces**: `--bg-canvas`, `--bg-surface`, `--bg-subtle`, `--bg-today`
- **Borders**: `--border-subtle`, `--border-strong`
- **Text**: `--ink-primary`, `--ink-secondary`, `--ink-muted`
- **Brand**: `--tilu-red`, `--tilu-red-soft`, `--tilu-red-border`
- **Categories**:
  - `exam`: `--cat-exam-accent`, `--cat-exam-bg`
  - `abi`: `--cat-abi-accent`, `--cat-abi-bg`
  - `holiday`: `--cat-holiday-accent`, `--cat-holiday-bg`
  - `event`: `--cat-event-accent`, `--cat-event-bg`
  - `general`: `--cat-general-accent`, `--cat-general-bg`

---

## 3. Motion & Micro-interactions
- **Page / View Entry**: `animation: pageEnter 260ms cubic-bezier(0.22, 1, 0.36, 1) both;`
- **Week Turn**: `key={mondayKey}` with `animation: weekSlideIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both;`
- **Button Press**: `:active:not(:disabled) { transform: scale(0.97); }`
- **Expandable Cards**: Smooth chevron rotation (`200ms cubic-bezier(0.22, 1, 0.36, 1)`) and CSS grid accordion (`grid-template-rows: 0fr -> 1fr`, `220ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Modals**: `backdropFade` (`180ms`) + `modalPop` (`220ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Footer Brand (`KtdLogo`)**: Default `ktdFadeIn` (`600ms ease-out both`).

---

## 4. Component Inventory
- `StudentShell` (`src/components/StudentShell.tsx`): Shared mobile-first + desktop (`max-width: 1360px`) layout with `TiluLogo`, single-line squircle nav tabs (`Kalenteri`, `Henkilökunta`), and footer (`KtdLogo`, `hello@ktd.one`, `tikkurilanlukio@vantaa.fi`, subtle `/kiosk` link).
- `StudentCalendarPage` (`src/components/StudentCalendarPage.tsx`): Interactive week calendar (`MIN_WEEK_OFFSET = -1`), clickable week-spanning banner strip for 3+ day all-day events, event cards opening `EventDetailModal`, and `SubscribeModal`.
- `WeekBoard` & `LiveWeekBoard` (`src/components/WeekBoard.tsx`, `src/components/LiveWeekBoard.tsx`): Kiosk week views hoisting 3+ day all-day events into a compact `--radius-md` squircle **Week Banner Strip** (with `8px` squircle date pills) above the day columns.
- `EventDetailModal` (`src/components/EventDetailModal.tsx`): Portal-rendered squircle modal displaying full event title, date/time, category, location, and untruncated multi-line description.
- `SubscribeModal` (`src/components/SubscribeModal.tsx`): 1-tap `webcal://`, Google Calendar, and Copy ICS link modal.
- `StaffDirectoryPage` (`src/components/StaffDirectoryPage.tsx`): Live kanslia open/closed status, normal & exam week hours, and staff contact cards with `mailto:`, `tel:`, and 1-tap `Kopioi`.
- `DisplayHeader` & `HomeQrBadge` (`src/components/DisplayHeader.tsx`, `src/components/HomeQrBadge.tsx`): Kiosk top bar across all kiosk views (`/live`, `/viikko`, `/kuukausi`, `/kanslia`) with the QR-only `--radius-sm` squircle badge (`showHomeQr`, default `true`) positioned between the clock and `ktd.one` brand badge, automatically picking up `window.location.origin` and linking to `/`.
