CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE venue_category AS ENUM ('academic', 'hostel', 'auditorium', 'sports', 'ground', 'landmark', 'other');
CREATE TYPE event_status AS ENUM ('upcoming', 'live', 'completed', 'cancelled', 'rescheduled');
CREATE TYPE publication_status AS ENUM ('draft', 'published', 'archived');

CREATE TABLE venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  alternative_names text[] NOT NULL DEFAULT '{}',
  category venue_category NOT NULL DEFAULT 'other',
  description text NOT NULL DEFAULT '',
  building_geometry geometry(MultiPolygon, 4326),
  representative_point geometry(Point, 4326),
  floor_info text,
  entrance_info jsonb NOT NULL DEFAULT '[]'::jsonb,
  accessibility_info jsonb NOT NULL DEFAULT '{}'::jsonb,
  verification_status text NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending_review', 'verified', 'rejected')),
  is_active boolean NOT NULL DEFAULT true,
  source_provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX venues_point_gix ON venues USING GIST (representative_point);
CREATE INDEX venues_geometry_gix ON venues USING GIST (building_geometry);
CREATE INDEX venues_active_category_idx ON venues (is_active, category);

CREATE TABLE event_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9-]+$'),
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category_id uuid NOT NULL REFERENCES event_categories(id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  venue_id uuid NOT NULL REFERENCES venues(id),
  status event_status NOT NULL DEFAULT 'upcoming',
  poster_url text,
  registration_url text,
  organiser_name text,
  organiser_contact text,
  publication_status publication_status NOT NULL DEFAULT 'draft',
  cancelled_at timestamptz,
  rescheduled_from_event_id uuid REFERENCES events(id),
  last_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_valid_window CHECK (ends_at > starts_at)
);

CREATE INDEX events_time_idx ON events (starts_at, ends_at);
CREATE INDEX events_venue_time_idx ON events (venue_id, starts_at, ends_at);
CREATE INDEX events_category_time_idx ON events (category_id, starts_at);
CREATE INDEX events_publication_idx ON events (publication_status, starts_at);

CREATE TABLE pedestrian_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  point geometry(Point, 4326) NOT NULL,
  is_accessible boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE pedestrian_edges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_node_id uuid NOT NULL REFERENCES pedestrian_nodes(id),
  to_node_id uuid NOT NULL REFERENCES pedestrian_nodes(id),
  path geometry(LineString, 4326) NOT NULL,
  distance_m numeric(10, 2) NOT NULL CHECK (distance_m >= 0),
  traversal_cost_s numeric(10, 2) NOT NULL CHECK (traversal_cost_s >= 0),
  is_accessible boolean NOT NULL DEFAULT true,
  is_restricted boolean NOT NULL DEFAULT false,
  restriction_reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  CONSTRAINT pedestrian_edges_distinct_nodes CHECK (from_node_id <> to_node_id)
);

CREATE INDEX pedestrian_nodes_point_gix ON pedestrian_nodes USING GIST (point);
CREATE INDEX pedestrian_edges_path_gix ON pedestrian_edges USING GIST (path);
CREATE INDEX pedestrian_edges_from_idx ON pedestrian_edges (from_node_id);
CREATE INDEX pedestrian_edges_to_idx ON pedestrian_edges (to_node_id);

CREATE TABLE venue_entrances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  venue_id uuid NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  node_id uuid REFERENCES pedestrian_nodes(id),
  point geometry(Point, 4326) NOT NULL,
  label text NOT NULL,
  floor_info text,
  is_accessible boolean NOT NULL DEFAULT true,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX venue_entrances_point_gix ON venue_entrances USING GIST (point);
CREATE INDEX venue_entrances_venue_idx ON venue_entrances (venue_id);

CREATE TABLE user_preferences (
  user_id text PRIMARY KEY,
  preferred_categories uuid[] NOT NULL DEFAULT '{}',
  location_preference geometry(Point, 4326),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE saved_events (
  user_id text NOT NULL,
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_id)
);

CREATE INDEX saved_events_user_idx ON saved_events (user_id, saved_at DESC);

CREATE TABLE data_imports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name text NOT NULL,
  source_uri text,
  checksum text,
  importer_version text NOT NULL,
  validation_result jsonb NOT NULL DEFAULT '{}'::jsonb,
  verification_status text NOT NULL DEFAULT 'pending_review',
  imported_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER venues_set_updated_at BEFORE UPDATE ON venues FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER events_set_updated_at BEFORE UPDATE ON events FOR EACH ROW EXECUTE FUNCTION set_updated_at();

INSERT INTO event_categories (slug, name, sort_order) VALUES
  ('competitions', 'Competitions', 10),
  ('performances', 'Performances', 20),
  ('workshops', 'Workshops', 30),
  ('literary-events', 'Literary events', 40),
  ('cultural-events', 'Cultural events', 50),
  ('informal-events', 'Informal events', 60),
  ('other', 'Other', 70)
ON CONFLICT (slug) DO NOTHING;
