-- A manually reviewed four-corner area belongs to a venue, even when several
-- venues share one OSM building footprint. It does not replace that footprint.
ALTER TABLE venues ADD COLUMN IF NOT EXISTS venue_area geometry(Polygon, 4326);
ALTER TABLE venues ADD COLUMN IF NOT EXISTS parent_osm_id text;
CREATE INDEX IF NOT EXISTS venues_area_gix ON venues USING GIST (venue_area);
