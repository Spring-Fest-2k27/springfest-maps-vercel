# Production readiness handoff

## Architecture

Next.js App Router serves the Crimson Coruscation map UI and API routes. MapLibre renders the IIT Kharagpur GeoJSON campus extract. PostgreSQL/PostGIS stores venues, events, categories, pedestrian nodes/edges, entrances, saved events, and audit history. Zustand stores only interactive client state. Server-side status calculation is authoritative.

## Data and attribution

The campus extract is a bounded OpenStreetMap import in `data/sources/iitkgp-map.osm`, converted to `data/geo/iitkgp-campus.geojson`. The map displays OSM attribution and keeps imported features marked as source-imported. They require IIT Kharagpur review before being called verified. OSM data is used under the ODbL 1.0 license.

## Setup

1. Install PostgreSQL with PostGIS.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET`.
3. Run `npm run db:migrate`.
4. Use `MAPS_SEED_MODE=illustrative npm run db:seed` only in development.
5. Run `npm run dev`, or `npm run build && npm run start` for production.
6. Check `/api/health` before accepting traffic.

## Testing completed

- TypeScript validation.
- ESLint.
- Event status tests.
- Timeline time-zone and midnight-crossing tests.
- Production webpack build.
- Desktop and mobile browser screenshots.
- Manual map rendering check with the imported campus geometry.

## Known limitations before public launch

- The included pedestrian graph is a schema and routing engine; verified IIT Kharagpur pedestrian nodes, edges, and entrances still need to be imported before routing can be certified.
- The public event feed is empty or degraded until PostgreSQL is configured and published events exist.
- Admin currently manages events; venue/category CRUD, GIS review UI, binary poster storage, and multi-role identity integration remain future work.
- SSE uses an in-process broadcaster. For multiple production instances, replace it with Redis, PostgreSQL `LISTEN/NOTIFY`, or a managed realtime service. Client polling remains the fallback.
- Guest saved events use browser storage. Authenticated account synchronization needs the wider Spring Fest identity system.
- Backups, monitoring, rate limiting, and deployment secrets must be configured by the hosting team.
