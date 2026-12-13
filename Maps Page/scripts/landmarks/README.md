# Festival landmark cache

Run `npm run geo:landmarks` from the project root to regenerate the offline map cache and resolution report. It reads the existing OSM based GeoJSON and the raw OSM export. If `DATABASE_URL` is available, it also reads active backend venues; a database login failure is reported and leaves those IDs unmatched.

Run `npm run geo:landmarks -- --refresh-online` only when updating the source data. This optional mode asks Overpass for missing named venues and caches responses in `data/sources/landmark-online-cache.json`. Nominatim is used only for a targeted fallback, at least 1.1 seconds after the preceding request. Add `--force-online` to refresh cached responses. The website itself never calls either service.

Outputs:

- `public/data/iitkgp-campus-styled.geojson`: original campus geometry with `important`, `render_height`, `render_color`, and optional `venue_id` on buildings.
- `public/data/festival-landmarks.geojson`: deduplicated selected geometry and provenance. An outdoor venue is an area or point, never an extruded building.
- `data/geo/festival-landmark-resolution.json`: result and ambiguities for every requested venue.

The registry in `registry.mjs` contains names, aliases, categories, and fallback heights. Heights from OSM `height` override estimates, followed by `building:levels × 3.2 m`. All source imported geometry still needs campus verification. The resolver deliberately leaves missing or conflicting venues unresolved; add verified source geometry or correct backend venue data, then rerun the command. Do not mark a visually nearby but differently named building as verified without a campus check.

The [IIT Kharagpur room assignment document](https://cse.iitkgp.ac.in/pds/semester/2018a/files/ct1_sitting.pdf) places Raman and Bhatnagar auditoriums inside the Main Building. Both retain separate venue entries but use one OSM building footprint. Their exact rooms and entrances are not mapped. Netaji Auditorium has an OSM point but its distinct building outline is not proven, so it remains a marker rather than an extrusion.

OSM data and derived GeoJSON: © OpenStreetMap contributors, ODbL 1.0.
