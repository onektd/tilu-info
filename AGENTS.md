<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI & Design System Rules

- Always read and follow `UI.md` before creating or modifying any UI component, page, or stylesheet.
- **Everything must be Squircle**: Every card, button, badge, modal, input, and container with a `border-radius` (other than `50%` circular status dots and `0`) must declare `corner-shape: squircle` and follow the depth-indexed concentric geometry (`--r0`/`--p0` → `--r1`/`--p1`, clamped to `--r-min`) defined in `UI.md`.
- **Reuse shared modular UI primitives**: Use `EventCard`, `DayCard`, `WeekBannerStrip`, `KansliaCards`, `ModalDialog`, `SiteFooter`, `Badge`, and `src/components/calendar-ui.ts` rather than duplicating student/kiosk cards, footers, modals, or helpers. Kiosk routes share the same interactive `EventCard` / `KansliaCards` / `EventDetailModal` primitives as student routes.
- **Tokens & scales only**: Use Poppins (`400/500/600/700`) via `--font`, `--w-*` weights, `--t-*` type tokens (student fixed in `:root`, kiosk fluid `clamp()` via `.kiosk` on `KioskFrame`), `--s-*` 4px spacing, `--r-*` radii, and semantic color tokens in `globals.css`. No `!important`, no raw hex colors outside `globals.css`.
- **Badge / pill vertical centering**: Badges, pills, and chips use `display: inline-flex; align-items: center; justify-content: center; line-height: 1; text-box: trim-both cap alphabetic;` with symmetric vertical padding (`--s-1` / `--s-1_5`), propagated into `BilingualText` (`line-height: inherit; text-box: inherit;`) with `--bilingual-en-opacity: 1` for Poppins optical centering and AA contrast.
- **Never make kiosk UI dense**: Kiosk views must always be easy to read from a distance across a room (generous `--t-*` kiosk type steps, roomy `--s-*` spacing/row heights, max 2 columns on `/kanslia` staff cards, and minimal `QR_QUIET_ZONE = 2` on `HomeQrBadge` so the QR stays large and scannable).
- **Kiosk `DisplayHeader` & `HomeQrBadge`**: Keep `.timeCluster` placing the single-line bilingual date (`.todayText` in `.clockMeta`) to the left of the cap-trimmed `600` (`--w-semibold`) clock (`--t-3xl`) on one horizontal row, vertically centered beside `HomeQrBadge` and the KTD brand (stacking right-aligned in portrait), and keep `HomeQrBadge`'s `.qrInner` (`--r2` 16px squircle white frame from `--p0: var(--s-2)` / `--p1: var(--s-1)` + `QR_QUIET_ZONE = 2` modules) around the `<svg>` so the full QR + quiet zone stays unclipped and large.
- **Verify with `UI.md` §9 audits**: Run the audit grep checks in `UI.md` §9 plus `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build` before finishing any UI change.
- **Keep `UI.md` up to date**: Whenever you create a new UI component, pattern, token, or animation, update `UI.md` in the same change so the UI remains 100% consistent.
