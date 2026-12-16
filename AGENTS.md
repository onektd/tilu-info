<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Project Map

- `src/app/` — Next.js App Router pages (`/`, `/kalenteri`, `/ruokavuorot`, `/ruokalistat`, `/henkilokunta`, `/kiosk`, `/kiosk/live`, `/kiosk/viikko`, `/kiosk/kuukausi`, `/kiosk/kanslia`, `/kiosk/misc`, `/ehdot`, plus legacy aliases `/live` and `/kanslia`), `/api/aromi`, `/api/ruokavuorot-pdf`, the generated `/robots.txt`, `layout.tsx`, and `globals.css`.
- `src/components/` — Per-component folders (`src/components/<ComponentName>/<ComponentName>.tsx` and co-located `<ComponentName>.module.css`): shared primitives and dialogs (`AutoScrollList`, `Badge`, `BilingualText`, `DayCard`, `EventCard`, `EventDetailModal`, `LunchMealList`, `ModalDialog`, `SiteFooter`, `StudentSkeleton`, `SubscribeModal`, `WeekBannerStrip`); student, staff, and lunch views (`TodayDashboardPage`, `StudentCalendarPage`, `StaffDirectoryPage`, `RuokavuorotPage`, `RuokalistatPage`, `StudentShell`); kiosk views and frame (`HomeLauncher`, `HomeQrBadge`, `LiveWeekBoard`, `WeekBoard`, `MonthBoard`, `KansliaBoard`, `KansliaCards`, `LunchBoard`, `KioskFrame`, `DisplayHeader`, `KioskFadeInOverlay`); logos (`TiluLogo`, `KtdLogo`); and shared helper `calendar-ui.ts`.
- `src/lib/` — Domain types, parsers, and cached data services:
  - Calendar ICS: `calendar-types.ts`, `ics-parser.ts`, `ics-service.ts`, `date-utils.ts`, `student-client-cache.ts`
  - Kanslia & staff: `kanslia-types.ts`, `kanslia-parser.ts`, `kanslia-service.ts`
  - Ruokavuorot (lunch shifts): `ruokavuorot-parser.ts`, `ruokavuorot-service.ts`, `ruokavuorot-client-cache.ts`, `google-drive.ts`, `classroom-parser.ts`
  - Ruokalistat (CGI Aromi lunch menu): `lunch-types.ts`, `lunch-parser.ts`, `lunch-service.ts`
  - Kiosk state: `use-kiosk-clock.ts`
- `src/lib/__tests__/` — Unit tests (`*.test.ts`) executed with `tsx --test`.
- `scripts/copy-pdf-worker.mjs` — Copies `pdfjs-dist` worker to `public/pdf.worker.min.mjs` on `postinstall`/`prebuild`.
- `UI.md` — UI & design system specification.

## Commands

- Single test (quiet): `npx tsx --test --test-reporter=dot src/lib/__tests__/<file>.test.ts`
- Full test suite (only when requested): `npm test`
- Typecheck: `npx tsc --noEmit`
- Lint: `npm run lint`
- Build: `npm run build`

## Efficiency Rules

- Read only the specific files needed for a task; never scan unrelated directories (such as `public/favify-icons/` or `node_modules/`).
- Run targeted, single-file tests with `--test-reporter=dot`; never run the full test suite unless explicitly requested.
- Follow `UI.md` when creating or modifying any UI component, page, or stylesheet.

## Documentation Rules

- After adding or modifying any feature, check `README.md` to verify it is up to date and update it with any new features, configuration options, or usage changes.
- Update `AGENTS.md` if you add, move, or remove top-level directories or key entry points.
