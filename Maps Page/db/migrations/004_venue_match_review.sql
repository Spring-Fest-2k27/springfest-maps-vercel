-- Review the shared OSM parent separately from an exact, manually marked area.
-- A room can be confirmed inside Main Building without claiming its floor shape is known.
ALTER TABLE venues ADD COLUMN IF NOT EXISTS parent_review_status text NOT NULL DEFAULT 'pending_review'
  CHECK (parent_review_status IN ('pending_review', 'accepted', 'rejected'));
ALTER TABLE venues ADD COLUMN IF NOT EXISTS area_review_status text NOT NULL DEFAULT 'pending_review'
  CHECK (area_review_status IN ('pending_review', 'accepted', 'rejected'));
