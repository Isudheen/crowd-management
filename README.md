# Kloudspot Crowd Management System

Responsive single-page analytics and live occupancy dashboard built with Angular 22, Tailwind CSS, Chart.js, and Socket.IO.

## Features

- **Authentication:** JWT login with password visibility toggle, inline validation/error handling, HTTP Bearer interceptor, and route guards (`/login`, `/dashboard`, `/entries`).
- **Site & Time Context:** Multi-site selector with timezone-aware date windows (`Today`, `Last 24 Hours`, `Last 7 Days`) and period-over-period comparisons.
- **Overview Dashboard:** Live Occupancy, Footfall, and Average Dwell Time KPIs alongside an hourly Occupancy timeline and Male/Female Demographics doughnut + timeline charts.
- **Crowd Entries:** Server-paginated visitor entry/exit table showing zone severity, active (`Still Inside`) status, and dwell durations.
- **Real-Time Updates:** Socket.IO integration for live occupancy counts (`live_occupancy`) and zone entry/exit alerts (`alert`) in a slide-over drawer.

## Tech Stack

- Angular 22 (standalone components, Signals, `httpResource`, `linkedSignal`, functional guards/interceptors)
- Tailwind CSS v4
- Chart.js
- Socket.IO Client
- Vitest (`@angular/build:unit-test`)

## Local Development

```bash
npm install
npm start
```

Open `http://localhost:4200/`.

## Testing & Build

```bash
npx ng test --watch=false
npm run build
```

Production output is generated in `dist/crowd-management/browser`.

## Netlify Deployment

`netlify.toml` is configured for static SPA hosting:

- **Build command:** `npm run build`
- **Publish directory:** `dist/crowd-management/browser`
- **SPA fallback:** `/* -> /index.html` (`200`)

Connect the GitHub repository in Netlify (or deploy via `npx netlify-cli deploy --prod`) with the settings above.
