import { calculateEventStatus } from "./status";
import { query } from "./db";

type EventRow = Record<string, unknown>;

const eventSelect = `
  SELECT e.id, e.title, e.description, e.starts_at, e.ends_at, e.venue_id, e.status,
         e.poster_url, e.registration_url, e.organiser_name, e.organiser_contact,
         e.publication_status, e.cancelled_at, e.last_updated_at,
         c.slug AS category, c.name AS category_name, v.name AS venue_name,
         CASE WHEN v.parent_review_status = 'rejected' AND (v.venue_area IS NULL OR v.area_review_status <> 'accepted') THEN NULL ELSE ST_AsGeoJSON(v.representative_point)::json END AS representative_point
  FROM events e
  JOIN event_categories c ON c.id = e.category_id
  JOIN venues v ON v.id = e.venue_id
`;

function normalizeEvent(row: EventRow) {
  const event = { id: String(row.id), title: String(row.title), description: String(row.description ?? ""), startsAt: new Date(String(row.starts_at)).toISOString(), endsAt: new Date(String(row.ends_at)).toISOString(), venueId: String(row.venue_id), category: String(row.category), status: String(row.status) as "upcoming" | "live" | "ended" | "cancelled", publicationStatus: String(row.publication_status), cancelledAt: row.cancelled_at ? String(row.cancelled_at) : null, venueName: String(row.venue_name), categoryName: String(row.category_name), posterUrl: row.poster_url ? String(row.poster_url) : null, registrationUrl: row.registration_url ? String(row.registration_url) : null, organiserName: row.organiser_name ? String(row.organiser_name) : null, organiserContact: row.organiser_contact ? String(row.organiser_contact) : null, lastUpdatedAt: new Date(String(row.last_updated_at)).toISOString(), representativePoint: row.representative_point ?? null };
  return { ...event, status: calculateEventStatus({ startsAt: event.startsAt, endsAt: event.endsAt, status: event.status, publicationStatus: event.publicationStatus as "draft" | "published" | "archived", cancelledAt: event.cancelledAt }) };
}

export async function listEvents(input: { page: number; limit: number; category?: string; venueId?: string; q?: string; from?: string; to?: string; mode?: "live" | "upcoming" }) {
  const values: unknown[] = [];
  const where = ["e.publication_status = 'published'", "v.is_active = true"];
  if (input.category) { values.push(input.category); where.push(`c.slug = $${values.length}`); }
  if (input.venueId) { values.push(input.venueId); where.push(`e.venue_id = $${values.length}`); }
  if (input.q) { values.push(`%${input.q}%`); where.push(`(e.title ILIKE $${values.length} OR e.description ILIKE $${values.length} OR v.name ILIKE $${values.length} OR c.name ILIKE $${values.length} OR c.slug ILIKE $${values.length})`); }
  if (input.from) { values.push(input.from); where.push(`e.ends_at >= $${values.length}`); }
  if (input.to) { values.push(input.to); where.push(`e.starts_at <= $${values.length}`); }
  if (input.mode === "live") where.push("e.starts_at <= now() AND e.ends_at > now() AND e.cancelled_at IS NULL");
  if (input.mode === "upcoming") where.push("e.starts_at > now() AND e.cancelled_at IS NULL");
  const count = await query<{ count: string }>(`SELECT count(*)::text AS count FROM events e JOIN event_categories c ON c.id=e.category_id JOIN venues v ON v.id=e.venue_id WHERE ${where.join(" AND ")}`, values);
  values.push(input.limit, (input.page - 1) * input.limit);
  const result = await query<EventRow>(`${eventSelect} WHERE ${where.join(" AND ")} ORDER BY e.starts_at ASC LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
  return { items: result.rows.map(normalizeEvent), total: Number(count.rows[0]?.count ?? 0) };
}

export async function getEvent(id: string) {
  const result = await query<EventRow>(`${eventSelect} WHERE e.id = $1 AND e.publication_status = 'published'`, [id]);
  if (!result.rows[0]) throw new Error("NOT_FOUND");
  return normalizeEvent(result.rows[0]);
}

export async function listVenues(input: { page: number; limit: number; q?: string }) {
  const values: unknown[] = [];
  const where = ["v.is_active = true"];
  if (input.q) { values.push(`%${input.q}%`); where.push(`(v.name ILIKE $${values.length} OR $${values.length} = ANY(v.alternative_names))`); }
  const count = await query<{ count: string }>(`SELECT count(*)::text AS count FROM venues v WHERE ${where.join(" AND ")}`, values);
  values.push(input.limit, (input.page - 1) * input.limit);
  const result = await query<EventRow>(`SELECT v.id, v.name, v.alternative_names, v.category, v.description, v.floor_info, v.entrance_info, v.accessibility_info, v.verification_status, ST_AsGeoJSON(v.representative_point)::json AS representative_point, ST_AsGeoJSON(v.building_geometry)::json AS building_geometry FROM venues v WHERE ${where.join(" AND ")} ORDER BY v.name LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
  return { items: result.rows, total: Number(count.rows[0]?.count ?? 0) };
}

export async function getVenue(id: string) {
  const result = await query<EventRow>(`SELECT v.id, v.name, v.alternative_names, v.category, v.description, v.floor_info, v.entrance_info, v.accessibility_info, v.verification_status, ST_AsGeoJSON(v.representative_point)::json AS representative_point, ST_AsGeoJSON(v.building_geometry)::json AS building_geometry FROM venues v WHERE v.id = $1 AND v.is_active = true`, [id]);
  if (!result.rows[0]) throw new Error("NOT_FOUND");
  return result.rows[0];
}

export async function getVenueEvents(id: string) { const result = await listEvents({ page: 1, limit: 100, venueId: id }); return result.items; }

export async function listCategories() { const result = await query<EventRow>("SELECT id, slug, name, sort_order AS \"sortOrder\" FROM event_categories WHERE is_active = true ORDER BY sort_order, name"); return result.rows; }

export async function getMapFeatures() {
  const result = await query<EventRow>("SELECT id, name, category, verification_status AS \"verificationStatus\", ST_AsGeoJSON(building_geometry)::json AS geometry, ST_AsGeoJSON(representative_point)::json AS representative_point FROM venues WHERE is_active = true AND verification_status = 'verified'");
  return result.rows.map((row) => ({ type: "Feature", id: row.id, properties: { name: row.name, category: row.category, verificationStatus: row.verificationStatus, representativePoint: row.representative_point }, geometry: row.geometry }));
}

export async function getMapBounds() { const result = await query<{ bounds: unknown }>("SELECT ST_AsGeoJSON(ST_Envelope(ST_Collect(geom)))::json AS bounds FROM (SELECT building_geometry AS geom FROM venues WHERE is_active = true AND building_geometry IS NOT NULL) features"); return result.rows[0]?.bounds ?? null; }
