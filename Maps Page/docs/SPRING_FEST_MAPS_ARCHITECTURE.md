# Spring Fest 2026 Maps — Prompt 1 technical report

## 1. Existing architecture discovered

The supplied repository was inspected before writing code. It contained no application source files, package manifest, framework configuration, styles, assets, database configuration, API routes, authentication, event data, GIS files, or deployment configuration. The `.git` directory also contained no usable project history. Therefore there is no existing architecture or design system to preserve yet.

The proposed foundation uses Next.js App Router, React, TypeScript, Tailwind CSS, MapLibre GL JS, Zustand, Zod, and a PostgreSQL/PostGIS backend. This is a proposed architecture, not a discovered one.

## 2. Existing assets and data

No campus maps, SVGs, GeoJSON, KML, shapefiles, building footprints, venue lists, event schedules, coordinates, or mapping libraries were available. No geographical data has been invented. The first data milestone must establish provenance for every rendered campus feature.

## 3. Proposed architecture

### Frontend

Use the Next.js App Router with server-rendered shells and client-only map interaction. Keep MapLibre initialization behind a client boundary. Use a feature-oriented structure:

```text
src/
  app/                 routes, layouts, API route handlers
  components/          shared UI primitives
  features/maps/       map canvas, layers, controls, legends
  features/events/     event cards, search, filters, status
  features/timeline/   slider and chronological list
  features/routing/    route request and route presentation
  lib/                 schemas, time utilities, API clients
  stores/              Zustand slices and selectors
```

### Map rendering

MapLibre GL JS will render a custom style backed by verified campus GeoJSON/vector tiles. Campus layers should be separate: boundaries, buildings, roads, pedestrian paths, water, grounds, venues, event overlays, and route overlays. The style must be owned by the project so the Crimson Coruscation palette can be applied without generic map tiles dominating the design.

### Geographical data

Store canonical geometries in PostGIS and publish validated GeoJSON/vector tiles to the frontend. Every feature needs a source, import timestamp, verification state, geometry type, and stable identifier. Unverified imports may be reviewed in an admin workflow but must not appear as verified production geography.

### Event and venue management

Events reference venues by stable ID rather than storing free-form coordinates. Server-side validation rejects missing venues, invalid time ranges, unsupported timezones, and overlapping updates that require review. Event status is calculated on the server in `Asia/Kolkata` and returned with each event.

### Timeline, search, and filters

The server returns a normalized event feed. Zustand stores the selected instant, active categories, search query, selected event, and saved event IDs. The timeline slider and chronological list consume the same filtered event selector, keeping map markers and list results synchronized.

### Routing

Pedestrian routing is an internal graph problem. PostGIS stores the source network; a routing service or server-side graph module returns a path between verified venue entrances. The UI must show route availability and data freshness rather than silently falling back to external navigation.

### Live updates

The backend is the source of truth. Use Server-Sent Events first for schedule/venue invalidation events, with polling fallback for clients that cannot maintain a stream. Client updates should invalidate event and venue queries and preserve the user’s current map view and saved schedule.

### User preferences

Saved events and schedule preferences should be anonymous-local first, with an authenticated sync path if the wider Spring Fest site introduces authentication. The storage contract must be versioned so local data survives schema changes safely.

## 4. Data model

Core tables:

- `venues`: identity, category, verified state, display metadata, entrance geometry.
- `events`: title, description, category, venue reference, start/end timestamps, status metadata.
- `campus_features`: canonical PostGIS geometry, source provenance, verification state.
- `pedestrian_nodes` and `pedestrian_edges`: routable graph with accessibility metadata.
- `event_revisions`: audit history for schedule and venue changes.
- `data_imports`: source file, checksum, importer version, validation result, reviewer.

All event timestamps should be stored as `timestamptz`, validated at the API boundary, and displayed/calculated in `Asia/Kolkata`. Midnight-crossing events must use an end timestamp on the following calendar day rather than a time-only comparison.

## 5. Initial API inventory

Planned endpoints:

- `GET /api/map/style` — project-owned MapLibre style metadata.
- `GET /api/map/features` — verified campus layers with viewport/category filters.
- `GET /api/venues` and `GET /api/venues/:venueId` — venue discovery/details.
- `GET /api/events` and `GET /api/events/:eventId` — normalized events and status.
- `GET /api/events/stream` — SSE invalidation/update stream.
- `POST /api/routes` — internal pedestrian route request.
- `GET /api/search` — buildings, venues, and events.
- `POST /api/admin/imports` — authenticated GIS/data import intake.

Admin endpoints require an authentication/authorization decision that is not present in the supplied repository.

## 6. State plan

Keep server data authoritative and client interaction local. Proposed slices:

- `map`: viewport, selected layer, map readiness.
- `discovery`: query, categories, selected venue/event.
- `timeline`: selected instant and playback state.
- `schedule`: saved event IDs and local schema version.
- `routing`: origin, destination, loading/error/result.

Selectors should derive event status and visible markers from one normalized feed; individual components must not implement their own time comparisons.

## 7. Data flow

```text
Verified GIS/event imports
          ↓
PostgreSQL + PostGIS  ←  admin review/audit
          ↓
Next.js API / SSE / route service
          ↓
MapLibre layers + Zustand interaction state
          ↕
Search · filters · timeline · event details · saved schedule
```

## 8. Milestones

1. Prompt 1: repository audit and foundation (current).
2. Establish verified GIS source and import/validation pipeline.
3. Define database migrations and event/venue API contracts.
4. Build the map canvas and campus layers from supplied data.
5. Add event discovery, status, search, filters, and synchronized timeline.
6. Add internal pedestrian graph and route presentation.
7. Add live updates, saved schedules, accessibility, and responsive polish.
8. Run spatial, time-zone, mobile, performance, and production deployment checks.

## 9. Dependencies

Initial package manifest includes Next.js, React, TypeScript, Tailwind CSS, MapLibre GL JS, Zustand, Zod, and Turf helpers. PostGIS, a migration tool, and an SSE/deployment strategy are intentionally not configured yet because no backend or hosting constraints were supplied.

## 10. Files created in Prompt 1

- `package.json`
- `tsconfig.json`
- `next-env.d.ts`
- `next.config.ts`
- `eslint.config.mjs`
- `postcss.config.mjs`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/maps/page.tsx`
- `src/app/globals.css`
- `src/lib/geo/schema.ts`
- `src/lib/geo/README.md`
- `README.md`
- `docs/SPRING_FEST_MAPS_ARCHITECTURE.md`

## 11. Commands

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

The first command installs dependencies. The remaining commands run the local app and validation checks.
