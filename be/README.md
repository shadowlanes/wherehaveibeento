# Backend

Express + TypeScript API with Prisma (PostgreSQL) and Better Auth (Google sign-in).

## Setup

1. Install dependencies (this also generates the Prisma client into `src/generated/`):
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and fill it in:

   | Variable | Purpose |
   |---|---|
   | `DATABASE_URL` | PostgreSQL connection string (database `travelog_db`) |
   | `PORT` | Port to listen on (default 3001) |
   | `FRONTEND_URL` | Frontend origin, used for CORS and as a trusted auth origin |
   | `LOG_LEVEL` | Least severe log level to write: `debug`, `info` (default), `warn` or `error` |
   | `BETTER_AUTH_URL` | Public URL of this backend, used for the OAuth callback |
   | `BETTER_AUTH_SECRET` | Secret used to sign sessions |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth credentials |

3. Apply migrations:
   ```bash
   npm run migrate
   ```
   To create a new migration after editing `prisma/schema.prisma`, run `npx prisma migrate dev --name <name>`.

4. Start the dev server:
   ```bash
   npm run dev
   ```

## Scripts
- `npm run dev`: run from source with `tsx`, restarting on changes
- `npm run build` / `npm start`: compile to `dist/` and run it
- `npm run migrate`: apply pending migrations (`prisma migrate deploy`)
- `npm run import-history -- <dataset> <email>`: store an old history for someone's next sign-in (needs a build first)
- `npm test`: API tests. They refuse to run against anything but a local database:
  ```bash
  docker run -d --name travelog-test-db -e POSTGRES_PASSWORD=test -e POSTGRES_DB=travelog_db -p 127.0.0.1:5433:5432 postgres:17-alpine
  export DATABASE_URL="postgresql://postgres:test@127.0.0.1:5433/travelog_db?schema=public"
  npm run build && npm run migrate && npm test
  ```

## Endpoints
All routes are in `src/index.ts`. Routes marked 🔒 need a signed-in session, return 401 otherwise, and only reach the user's own records.

| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Healthcheck |
| ALL | `/api/auth/*` | Better Auth (sign-in, session, sign-out) |
| GET 🔒 | `/api/trips` | List trips, newest first |
| POST 🔒 | `/api/trips` | Add a trip: `country_code`, `start_date`, `end_date`, optional `places` and `stay_type` (`trip` or `stay`) |
| PUT, DELETE 🔒 | `/api/trips/:id` | Replace or delete a trip. Deleting keeps its flights. |
| GET 🔒 | `/api/flights` | List flights, newest first |
| POST 🔒 | `/api/flights` | Add a flight: `flight_date`, `from_airport`, `to_airport`, optional `flight_number` and `tripId` |
| PUT, DELETE 🔒 | `/api/flights/:id` | Replace or delete a flight |
| GET, PUT 🔒 | `/api/user/profile` | Sharing settings: `handle`, `is_public`, `show_flights` |
| GET | `/api/public/:handle` | Read-only public profile |

Dates are `YYYY-MM-DD`. The public endpoint sends only `YYYY-MM`, leaves out upcoming travel, and returns the same 404 for private and unknown handles.

## Logging
The server writes one JSON object per line to stdout with [Pino](https://getpino.io), so Docker, Coolify and Dozzle can filter by `level`.

- `info`: requests that succeeded, except health checks
- `warn`: requests answered with 4xx, with the `reason` for invalid input, and lost database connections
- `error`: requests answered with 5xx, with the error and stack in `err`, and Better Auth errors
- `fatal`: a crash, just before the process exits

Use `logger` from `src/lib/logger.ts` instead of `console`, and pass errors as `logger.error({ err }, "message")`. Never log emails, travel dates, request bodies, ids or query strings. For readable logs while developing, run `npm run dev | npx pino-pretty`.

Prisma's migration output at startup and the `import-history` command print plain text.

## Versions
Dependencies are on their latest major version, except Prisma. Better Auth's Prisma adapter doesn't support Prisma 8 yet, so Prisma stays on 7.
