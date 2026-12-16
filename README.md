<div align="center">

<img src="public/favify-icons/assets/favicon.svg" alt="Tilu Info logo" width="64" height="64" />

# Tilu Info

### Student portal and Info-TV kiosk for Tikkurilan lukio

<p>
  <img alt="Next.js 16.5.0" src="https://img.shields.io/badge/Next.js-16.5.0-000000?style=for-the-badge&logo=nextdotjs" />
  <img alt="Zero tracking cookies" src="https://img.shields.io/badge/Tracking%20cookies-zero-2EA44F?style=for-the-badge" />
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-2EA44F?style=for-the-badge" />
</p>

</div>

## Overview

Tilu Info brings school calendar, lunch, staff, and office information into one self-updating web app for students and school displays. It is hosted on Vercel and uses public school sources; no paid third-party API credentials are required.

> [!IMPORTANT]
> Calendar events, lunch schedules, and office information are automatically fetched and parsed from public school sources. Data may be delayed or inaccurate; **Wilma remains the official source of truth.**

## Features

<table>
<tr>
<td width="50%" valign="top">

### Student Web App

<ul>
  <li>Week and month calendar views on <code>/</code>.</li>
  <li>Event details in anchored desktop popovers, with a mobile bottom-sheet layout.</li>
  <li><code>.ics</code> calendar subscription modal for Apple Calendar, Outlook, and Google Calendar.</li>
  <li>Searchable lunch shifts (<code>/ruokavuorot</code>) from calendar-linked PDFs, with direct image display where available.</li>
  <li>Weekly school lunch menu (<code>/ruokalistat</code>) fetched from CGI Aromi, automatically focusing on today and upcoming weekdays.</li>
  <li>School office and published staff contacts (<code>/henkilokunta</code>).</li>
</ul>

</td>
<td width="50%" valign="top">

### Info-TV Kiosk Displays

<ul>
  <li>Large-screen live, week, month, and office boards; <code>/kiosk</code> is the display launcher.</li>
  <li>Adaptive live-board rotation (shifting focus toward next week late in the week), a Helsinki-time clock, and the active period indicator.</li>
  <li>Live open/closed status and opening hours on the <code>/kiosk/kanslia</code> board.</li>
  <li>QR shortcut from the launcher to the student-facing site.</li>
  <li>Finnish/English labels with the shared <code>BilingualText</code> component.</li>
</ul>

</td>
</tr>
</table>

## Routes and endpoints

| Route | Purpose |
| --- | --- |
| `/` | Student calendar and `.ics` subscription options |
| `/ruokavuorot` | Lunch-shift schedule and search |
| `/ruokalistat` | Weekly school lunch menu from CGI Aromi |
| `/henkilokunta` | Staff directory and office information |
| `/kiosk` | GRID (General Realtime Info Display) kiosk launcher and QR shortcut |
| `/kiosk/live` | Adaptive automatically cycling live calendar board (legacy alias: `/live`) |
| `/kiosk/viikko` | Week calendar board |
| `/kiosk/kuukausi` | Month calendar board |
| `/kiosk/kanslia` | Office contacts, hours, and live open/closed status (legacy alias: `/kanslia`) |
| `/kiosk/misc` | Kiosk weekly lunch menu display |
| `/ehdot` | Data sources, privacy, cookies, and terms |
| `/api/aromi` | Allowlisted proxy for CGI Aromi lunch menu and nutrition JSON endpoints |
| `/api/ruokavuorot-pdf` | Validated PDF proxy for the active lunch-shift attachment |
| `/robots.txt` | Generated crawler policy; indexing is disallowed |

## Architecture and data pipeline

Calendar events are fetched and parsed on the server and cached via Next.js, backed by functional browser caches. Public staff contacts are fetched from the municipal Palvelukartta / Toimipisterekisteri REST JSON API (`api.hel.fi/servicemap/v2/unit/19274/`), while kanslia opening hours are parsed from `tikkurilanlukio.vantaa.fi` on build and refreshed at most every 30 days. Lunch-shift PDFs (`/api/ruokavuorot-pdf`) and Vantti CGI Aromi lunch menus and nutrients (`/api/aromi`) are fetched in the browser through allowlisted, stateless proxy endpoints, parsed client-side, and cached in `localStorage` (`student-client-cache`, `ruokavuorot-client-cache`, and the `lunch-service` week/nutrient caches).

```mermaid
flowchart LR
  ICS[Public school ICS feed]
  ServiceMap[Palvelukartta REST JSON API]
  Vantaa[School office webpage<br/>opening hours only]
  Drive[Google Drive lunch attachments]
  Aromi[Vantti CGI Aromi API]

  subgraph Server["Next.js server"]
    ICSService[ics-service]
    ICSParser[ics-parser]
    ClassroomParser[classroom-parser<br/>room-name matching]
    KansliaService[kanslia-service]
    KansliaParser[kanslia-parser]
    FoodService["/api/ruokavuorot-pdf<br/>allowlisted PDF proxy"]
    AromiProxy["/api/aromi<br/>allowlisted JSON proxy"]
    Cache[Next.js data cache]
  end

  subgraph Browser["Browser"]
    PDFParser[ruokavuorot-parser<br/>PDF.js text extraction]
    LunchClient[lunch-service & lunch-parser<br/>client menu & nutrient parsing]
    StudentCache[student-client-cache]
    FoodCache[ruokavuorot-client-cache]
    LunchCache[lunch-menu & nutrients<br/>localStorage cache]
  end

  subgraph Pages["Next.js App Router"]
    CalendarPages["/, /kiosk/live, /kiosk/viikko, /kiosk/kuukausi"]
    OfficePages["/henkilokunta, /kiosk/kanslia"]
    LunchPage["/ruokavuorot"]
    MenuPages["/ruokalistat, /kiosk/misc"]
  end

  ICS --> ICSService --> ICSParser
  ICSParser --> ClassroomParser
  ICSParser --> Cache
  ServiceMap --> KansliaService --> KansliaParser --> Cache
  Vantaa -. 30d hours cache .-> KansliaService
  Cache --> CalendarPages
  Cache --> OfficePages
  ICSParser --> FoodService
  Drive --> FoodService --> PDFParser --> LunchPage
  PDFParser --> FoodCache
  Aromi --> AromiProxy --> LunchClient --> MenuPages
  LunchClient --> LunchCache
  CalendarPages --> StudentCache
  OfficePages --> StudentCache
```

`classroom-parser` matches physical school classroom names and room numbers from a predefined room list in calendar event text. `ruokavuorot-parser` extracts schedule tables from PDF text fetched through the allowlisted `/api/ruokavuorot-pdf` proxy. `lunch-service` and `lunch-parser` handle dynamic `TikkurilaKO` restaurant ID resolution, `Lukio 2.aste` diner-group filtering, dietary legend mapping, and on-demand per-100g nutrient fetching via `/api/aromi`, caching weekly menus (`tilu:lunch-menu:v2:`) and meal nutrients (`tilu:lunch-nutrients:v1:`) in `localStorage`.

### Design system

The interface uses CSS Modules and shared components. [UI.md](./UI.md) documents the Skiff-inspired light-theme design system (`#ffffff` canvas, `#fafafa` / `#f5f5f5` subtle tonal layers, continuous shared-border grids with `1px` hairline rules), architectural `2px`–`12px` border-radius hierarchy, frosted glass headers, 4px spacing scale, `Geist` and `Geist Mono` typography, charcoal primary CTAs with Tilu Red (`#eb3b32`) calendar highlights, and restrained `--ease` motion.

## Project structure

```text
tilu-info/
├── src/
│   ├── app/                         # App Router pages, API, layout, robots policy
│   │   ├── api/
│   │   │   ├── aromi/               # Allowlisted CGI Aromi JSON proxy
│   │   │   └── ruokavuorot-pdf/     # Validated PDF proxy endpoint
│   │   ├── ehdot/                   # Privacy and terms
│   │   ├── henkilokunta/            # Staff directory
│   │   ├── kanslia/                 # Legacy production shim for /kiosk/kanslia
│   │   ├── kiosk/                   # Kiosk launcher & display boards
│   │   │   ├── kanslia/             # Office kiosk board
│   │   │   ├── kuukausi/            # Month board
│   │   │   ├── live/                # Live rotating board
│   │   │   ├── misc/                # Kiosk weekly lunch menu board
│   │   │   └── viikko/              # Week board
│   │   ├── live/                    # Legacy production shim for /kiosk/live
│   │   ├── ruokalistat/             # Weekly school lunch menu
│   │   ├── ruokavuorot/             # Lunch shifts
│   │   ├── loading.tsx              # Root loading skeleton
│   │   ├── page.tsx                 # Student calendar
│   │   ├── robots.ts                # Crawler policy
│   │   ├── layout.tsx               # Root layout and metadata
│   │   └── globals.css              # Global design tokens and styles
│   ├── components/                  # Per-component folders (UI + CSS Modules)
│   └── lib/                         # Parsers, data services, and caches
├── scripts/
│   └── copy-pdf-worker.mjs          # Copies the PDF.js worker
├── AGENTS.md                        # Repository map and working commands
├── UI.md                            # UI and design-system guidance
└── package.json                     # Dependencies and npm scripts
```

## Getting started

### Prerequisites

- **Node.js 20.9 or later** (required by Next.js 16). `package.json` does not declare a separate `engines` range.
- **npm** (the repository includes `package-lock.json`).

### Install and run

```bash
git clone https://github.com/onektd/tilu-info.git
cd tilu-info
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The `postinstall` script automatically runs `scripts/copy-pdf-worker.mjs` to copy the `pdfjs-dist` worker. The same script is run before production builds.

### Environment variables

No environment file is required for the default public sources. To override them, create `.env.local`:

| Variable | Required? | Default | Purpose |
| --- | --- | --- | --- |
| `TILU_ICS_URL` | Optional | `https://calendar.google.com/calendar/ical/oppivantaa.fi_7f3lhu30ajgshfiss02pb6cqkk%40group.calendar.google.com/public/basic.ics` | Public school iCalendar feed |
| `TILU_KANSLIA_API_URL` | Optional | `https://api.hel.fi/servicemap/v2/unit/19274/` | Official Palvelukartta JSON API for Tikkurilan lukio staff contacts |
| `TILU_KANSLIA_HOURS_URL` | Optional | `https://tikkurilanlukio.vantaa.fi/fi/tikkurilan-lukion-yhteystiedot` | Public school page for kanslia opening hours (refreshed on build / 30d) |
| `TILU_KANSLIA_EXCLUDED` | Optional | `""` (empty) | Comma-separated staff names, role+name strings, or emails to exclude from the directory (GDPR opt-out) |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create the production build; automatically runs `prebuild` |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npx tsc --noEmit` | Type-check the project |
| `npm test` | Run `tsx --test src/lib/__tests__/*.test.ts` |

## Privacy and disclaimer

Tilu Info does not set tracking, analytics, or marketing cookies and does not use `sessionStorage`. Under Finnish law (*SVPL 917/2014 § 205*), `localStorage` is used solely for strictly functional caching to reduce network requests:

- `tilu:calendar:v1` — school calendar & period data (up to 7 days)
- `tilu:kanslia:v2` — office hours & public staff contacts (up to 24 hours)
- `tilu:ruokavuorot:v1:*` — parsed lunch shifts (up to 7 days)
- `tilu:lunch-menu:v2:*` — weekly CGI Aromi lunch menus (up to 1 hour)
- `tilu:lunch-nutrients:v1:*` — meal ingredients & per-100g nutrients (up to 24 hours)

As with any website, ordinary HTTP requests automatically expose technical metadata (IP address, `User-Agent`, requested path, and timestamp) to infrastructure providers (`ktd.one`, Cloudflare, and Vercel). External public data is fetched from Google (public calendar feed and Drive attachments; `Geist` and `Geist Mono` are self-hosted at build time via `next/font/google`), Palvelukartta / Toimipisterekisteri (`api.hel.fi/servicemap/v2/unit/19274/`), `tikkurilanlukio.vantaa.fi` (opening hours only), and Vantti Oy / CGI Suomi Oy (`aromimenu.cgisaas.fi` via `/api/aromi`). Global response headers in `next.config.ts` enforce `X-Robots-Tag`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `X-Frame-Options: SAMEORIGIN`.

All school information is provided *as is* without warranty and may be stale or incorrect. For official schedules, check **Wilma**; for severe food allergies, verify directly with school kitchen staff. Staff contact correction or removal requests can be sent to `hello@ktd.one`.

## License

This project is open-source software licensed under the [MIT License](./LICENSE).

---

### Independent & Educational Project Disclaimer

Tilu Info is an independent personal project created for educational, informational, and utility purposes. It is **not** an official system, service, or publication of the City of Vantaa or Tikkurilan lukio.

Use of this application is completely voluntary and optional—no student, staff member, or visitor is required or expected to use it. Official school channels (such as **Wilma**) always remain the primary and authoritative source of information.
