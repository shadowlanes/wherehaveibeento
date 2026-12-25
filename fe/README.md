# Frontend

Vite + React (JSX) single-page app with Tailwind CSS v4 and Shadcn/UI.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Optional: copy `.env.example` to `.env` and set `VITE_API_URL` if the backend isn't at `http://localhost:3001`.

3. Start the dev server on port 8100:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev`: dev server
- `npm run build` / `npm run preview`: production build into `dist/`, and a local preview of it
- `npm run lint`: ESLint (`eslint.config.js`)
- `npm test`: Playwright tests

## Tests
`npm test` builds the app and drives it in your installed Google Chrome at desktop and phone sizes. The backend is faked in `tests/fakeApi.js`, so no server, database or Google account is needed.

- `npm test -- --ui`: pick tests and watch them run
- `npm test -- -g "timeline"`: run tests by name
- `npx playwright show-report`: open the last report, with screenshots of failures

When you change what the app does, update `tests/dashboard.spec.js` or `tests/public.spec.js`. `tests/mobile.spec.js` covers the phone layout, and `tests/borders.spec.js` keeps India's borders correct. `tests/pwa.spec.js` covers installing and being offline; the service worker is blocked in all other tests.

## Layout
- `src/App.jsx`: picks the page; `/u/:handle` opens a public profile
- `src/components/Landing.jsx`: landing page and Google sign-in, with example trips from `src/data/sampleTrips.js`
- `src/components/Dashboard.jsx`: loads and saves the signed-in user's data
- `src/components/PublicProfile.jsx`: read-only page for visitors
- `src/components/TravelView.jsx`: globe, country and flight lists, and timeline, shared by both pages. It picks a layout by screen width:
  - `DesktopView.jsx`: 1024 pixels and wider
  - `MobileView.jsx`, `Sheet.jsx`, `MobileHeader.jsx`: anything narrower
  - `src/utils/useTravels.js`, `src/components/TravelRows.jsx`: the state and rows both layouts share. Put behaviour here, not in a layout.
- `src/components/Landmark.jsx`, `src/data/landmarks.js`: the light drawing shown with a selected country. Countries without one simply don't show it; add one in `landmarks.js`.
- `src/components/Globe.jsx`, `src/utils/globeRenderer.js`: the canvas globe and its drawing code
- `src/components/TripModal.jsx`, `FlightModal.jsx`, `ShareModal.jsx`: forms

## Installable app
`vite-plugin-pwa` generates the manifest and service worker at build time, from `vite.config.js`. They don't exist on the dev server, so use `npm run build && npm run preview` to try them. The service worker caches the app's own files, never API responses.

The icons in `public/icons/` are drawn from `public/favicon.svg`. After changing it, run `npm run icons`.

## Map and airport data
`src/data/` holds small files generated from public-domain sources. To rebuild them, follow the instructions at the top of each script:
- `scripts/build_countries.py`: shrinks 13 MB of Natural Earth borders to about 130 KB. It fails if any part of Kashmir or Aksai Chin falls outside India.
- `scripts/build_airports.py`: airports with scheduled flights. The app loads this list only when flights are used.
