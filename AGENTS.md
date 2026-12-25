# travelog - Agent Context

A web app for tracking countries visited (primary) and flights taken (secondary), shown on a globe that can be shared publicly. Read `README.md`, `be/README.md` and `fe/README.md` for setup, endpoints, layout and deployment.

## Structure
```
be/     Express + TypeScript + Prisma (PostgreSQL) + Better Auth
fe/     Vite + React (JSX) + Tailwind v4 + Shadcn/UI, tests in fe/tests
```
The structure, environment variable names and Dockerfile mirror the sibling project `whatstheirtime_v2`. Check how it does something before introducing a new pattern. Unlike it, this app has no `shared/` folder.

## Rules
- **Privacy**: `/api/public/:handle` must never send exact dates, upcoming travel, emails, names or record ids. Every other data route must filter by the signed-in user's id. `be/test/api.test.mjs` checks this.
- **Offline**: the service worker caches only the app's own files, never API responses, which hold exact dates and upcoming travel. `fe/tests/pwa.spec.js` checks this.
- **Borders**: the map must show India's official boundaries, including Pakistan-occupied Kashmir and Aksai Chin. `fe/tests/borders.spec.js` checks this. Don't swap the border source.
- **Logging**: the backend logs with `logger` from `be/src/lib/logger.ts`, not `console`. Never log emails, travel dates, request bodies, ids or query strings. `be/test/api.test.mjs` checks this.
- **Emails**: never commit anyone's email address. The history import takes it as an argument.
- **Legacy data**: keep every file in `be/data/legacy/`. Some still have to be imported.
- **Naming**: data fields use `snake_case` (`country_code`, `start_date`); ids and timestamps use `camelCase` (`userId`, `createdAt`).
- **Dates**: plain `YYYY-MM-DD` strings in the API and frontend, to avoid time zone shifts.
- **Versions**: use the latest major of every dependency. Prisma stays on 7 until Better Auth's adapter supports 8.

## Design
White page, near-black `#111111` text, one red `#D6000E` accent, navy `#1A365D` for countries lived in only, `#F2F2F2` fills. Inter, with heavy, tight Inter Tight headings. Square corners, a thick black header rule, thin row dividers and boxed country codes. No gradients, shadows or extra colours. Red means visited and navy means lived there. The globe has no outline, because country borders make one look uneven.

## Before finishing a change
- `fe/`: `npm run lint && npm test`
- `be/`: `npm run build && npm test` (needs a local test database, see `be/README.md`)
- Add or update tests for behaviour you change.
