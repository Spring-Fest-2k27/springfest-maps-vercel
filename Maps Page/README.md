# Spring Fest 2026 Maps

Foundation for the IIT Kharagpur Spring Fest 2026 Maps experience, themed **Crimson Coruscation**.

## Current status

The integrated Maps experience is implemented. Public event data remains database-backed, and imported campus features are visibly marked as source-imported until campus administrators verify them.

## Local setup

Copy `.env.example` to `.env.local`, provide PostgreSQL/PostGIS and administrator values, then run:

```bash
npm install
npm run db:migrate
npm run dev
```

Open `http://localhost:3000/maps` for the public map and `http://localhost:3000/admin` for the protected control room. The demo schedule is optional and must be labelled as illustrative:

```bash
MAPS_SEED_MODE=illustrative MAPS_SEED_PUBLISH=1 npm run db:seed
npm run geo:landmarks
```

This adds 40 **DEMO** events across four days starting on the current Asia/Kolkata date. To choose a stable preview date, set `MAPS_SEED_START_DATE=YYYY-MM-DD`. Run these commands only against a local development database. The seed is repeatable for the same start date and never claims to be the official festival program.

The health endpoint is `/api/health`. It returns `503` when the database is missing or unavailable.

Walking routes between selected starting points and the bundled festival venues use a checked-in OpenStreetMap road/path graph. They do not require PostgreSQL. Run `npm run geo:landmarks` after updating the campus map to regenerate the graph and venue areas. Venues inside a shared building or complex route to one estimated road access point for that containing feature; rooms in the same feature need no outdoor route. These points are not verified gates. Routes and entrances are approximate, and mapped steps are the only accessibility attribute currently used.

## Geographical data

Prompt 4 imports a bounded OpenStreetMap extract for the IIT Kharagpur area. Run `npm run geo:import` after refreshing `data/sources/iitkgp-map.osm` to regenerate `data/geo/iitkgp-campus.geojson`, then `npm run geo:landmarks` to regenerate the locally served map caches. Imported features are source-attributed and remain `source_imported_requires_review` until campus verification. Generic imports can use `node scripts/import-geodata.mjs` with GeoJSON, KML, Shapefile (via GDAL `ogr2ogr`), or CSV latitude/longitude input.

Four source-backed footprints are highlighted with distinct photo-informed miniature facades: Main Building, Vikramshila Complex, Technology Student Gymkhana and CSE. These miniatures are illustrative, not architectural measurements. The outdoor TOAT and MG Ground are highlighted as areas. The venue resolution report and four-corner marking procedure are in [`docs/VENUE_RESOLUTION.md`](docs/VENUE_RESOLUTION.md).

See [`docs/API.md`](docs/API.md) and [`docs/SPRING_FEST_MAPS_ARCHITECTURE.md`](docs/SPRING_FEST_MAPS_ARCHITECTURE.md) for the API and architecture details.
