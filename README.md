# travelog

Track the countries you've been to and the flights you've taken, see them on a globe, and share your map with a link.

- **Your map**: a globe (or flat map) with visited countries raised in red and places you've lived in navy. Zoom with the buttons, the mouse wheel or a pinch, click a country for its trips, or replay your travels year by year. On a phone, the list sits on a sheet you can drag over the map.
- **Trips**: country, first and last day, and optional places and flights.
- **Flights**: a secondary layer, hidden until you switch it on.
- **Sharing**: profiles are private by default. A public profile lives at `/u/your-handle`. Visitors can't edit, and see months instead of exact dates.
- **App**: installable on a phone. On Android, use Chrome's Install option; on an iPhone, use Share > Add to Home Screen. Seeing your map needs a connection.

## Stack
- **Backend (`be/`)**: Express, TypeScript, Prisma (PostgreSQL), Better Auth with Google sign-in.
- **Frontend (`fe/`)**: Vite, React (JSX), Tailwind CSS v4, Shadcn/UI. The globe is drawn on a canvas without a map library.

## Local development

### Prerequisites
- Node.js 24
- PostgreSQL with a database named `travelog_db`
- Google OAuth credentials from Google Cloud Console, with `http://localhost:3001/api/auth/callback/google` as an authorized redirect URI

### Setup
1. **Backend**: in `be/`, copy `.env.example` to `.env` and fill it in. Then run `npm install`, `npm run migrate`, and `npm run dev`. It serves on port 3001.
2. **Frontend**: in `fe/`, run `npm install` and `npm run dev`. It serves on port 8100.

See `be/README.md` and `fe/README.md` for details.

### Checks
- `fe/`: `npm run lint` and `npm test` (Playwright, with a fake API, so no backend is needed)
- `be/`: `npm run build` and `npm test` (needs a throwaway local database)
- Both: `npx knip` reports unused files, exports and dependencies

## Deployment

| | Address | How |
|---|---|---|
| Frontend | `https://travelog.shadowlanes.com` | Static site from `fe/`: build with `npm run build`, serve `dist/` |
| Backend | `https://api.travelog.shadowlanes.com` | Coolify, from `be/Dockerfile`, port 3001, health check `/api/health` |

**Backend variables** (all in `be/.env.example`):

```
DATABASE_URL=postgresql://<user>:<password>@<host>:5432/travelog_db?schema=public
FRONTEND_URL=https://travelog.shadowlanes.com
BETTER_AUTH_URL=https://api.travelog.shadowlanes.com
BETTER_AUTH_SECRET=<openssl rand -base64 32>
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

**Frontend variable**, set when building: `VITE_API_URL=https://api.travelog.shadowlanes.com`

- In Google Cloud Console, add `https://api.travelog.shadowlanes.com/api/auth/callback/google` as an authorized redirect URI.
- Unknown paths must serve `index.html`, or `/u/...` links return 404. `fe/public/_redirects` does this on Cloudflare Pages. On a Coolify static site, turn on the single-page app option.
- `/sw.js` must be served with `Cache-Control: no-cache`, so installed apps update promptly. `fe/public/_headers` does this on Cloudflare Pages.
- Migrations run each time the backend container starts.

## Importing old travel history

The JSON files from the previous version are in `be/data/legacy/` and are part of the backend image. In the backend container's terminal, run:

```bash
npm run import-history -- <dataset> <email>
```

`<dataset>` is `sd`, `easita`, `anjani`, `bala` or `alex`. The history is stored against that email, and its owner receives it once, the next time they sign in with Google. `sd` and `easita` have countries and flights; `anjani`, `bala` and `alex` have countries only.

## Data sources
- Country borders: [Natural Earth](https://github.com/nvkelso/natural-earth-vector), India-view edition (public domain)
- Airports: [OurAirports](https://ourairports.com/data/) (public domain)
