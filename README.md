# Spring Fest website

This is the Spring Fest Next.js website. The campus Maps implementation lives in [`Maps Page`](Maps%20Page/README.md); the root `app/maps`, `app/admin`, and `app/api` entries connect it to this website. Other page routes remain in `app/`.

## Run locally

```bash
npm ci
cp .env.example .env.local
# Edit .env.local with your own PostgreSQL/PostGIS and administrator credentials.
npm run maps:db:migrate
npm run maps:db:check
npm run dev
```

Open `http://localhost:3000/maps` for the map and `http://localhost:3000/admin` for venue and event management. The campus map uses checked-in, locally served OpenStreetMap-derived GeoJSON. Event listings require a reachable database and published events. The app displays an empty schedule when none are published.

To check the full app before deployment:

```bash
npm run lint -- --quiet
npx tsc --noEmit
npm run build
```

## Maps setup and data

The Maps database migrations are in `Maps Page/db/migrations`. `npm run maps:db:migrate` reads the root `.env.local` and applies them in order. The Maps source has its own `.gitignore`, and `.env.local` must never be committed.

After reviewing or editing venue locations, run `npm run maps:geo:landmarks` to regenerate the local map caches. Commit the changed GeoJSON files under both `Maps Page/public/data` and root `public/data` together. Do not run online venue lookups as part of a public request.

The four-day demo schedule is **fictional** and for local development only. Official event data must be entered or imported by administrators before launch. The route engine requires a verified pedestrian graph before it can provide trustworthy directions. Source-imported OSM geometry still needs campus verification. See [`Maps Page/docs/PRODUCTION_READINESS.md`](Maps%20Page/docs/PRODUCTION_READINESS.md) and [`Maps Page/docs/VENUE_RESOLUTION.md`](Maps%20Page/docs/VENUE_RESOLUTION.md).

For hosted deployment, configure `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` in the hosting platform. `localhost` in `DATABASE_URL` only works when the database is on the same machine as the server; the hosted website needs a reachable PostgreSQL/PostGIS service. Run migrations against that database before opening the Maps page to attendees. The current SSE broadcaster is local to one server process; multi-instance deployment needs a shared realtime channel for immediate cross-instance updates.
