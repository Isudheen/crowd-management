# Kloudspot — Crowd Management System

Single-page analytics and live occupancy monitoring dashboard built with **Modern Angular (v22)**, **Tailwind CSS**, and **Vitest**, targeting the Kloudspot staging backend and Netlify static hosting.

## Tech Stack

- **Framework:** Angular 22 (standalone components, Signals, `OnPush`, functional routing & HTTP)
- **Styling:** Tailwind CSS v4
- **Testing:** Vitest (`@angular/build:unit-test`)
- **Hosting:** Netlify (`netlify.toml` SPA fallback)

## Local Development

```bash
npm install
npm start
```

Open `http://localhost:4200/`.

## Scripts

- `npm start` — Run local dev server
- `npm run build` — Production build (`dist/crowd-management/browser`)
- `npm test` — Run unit tests via Vitest

## Incremental Feature Roadmap

1. **Step 1 (Done):** Angular 22 + Tailwind + Vitest workspace scaffold, environments, typed API models, and Netlify SPA config
2. **Step 2:** Authentication (`AuthService`, `authInterceptor`, `authGuard`, Login screen)
3. **Step 3:** App shell, site selector, and timezone-aware date window utilities
4. **Step 4:** Overview Dashboard KPIs & Occupancy / Demographics charts
5. **Step 5:** Paginated Crowd Entries table
6. **Step 6:** Real-time Socket.IO live occupancy & alerts feed
7. **Step 7:** Figma visual polish, QA, and Netlify production deployment
