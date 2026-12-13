import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { Pool } from "pg";

type Landmark = { id: string; geometry: { type: string; coordinates: unknown }; properties: { venue_keys?: string[] } };
const venues = [
  ["netaji", "Netaji Auditorium", "auditorium"], ["raman", "Raman Auditorium", "auditorium"], ["bhatnagar", "Bhatnagar Auditorium", "auditorium"],
  ["gymkhana-front", "Gymkhana Frontside", "ground"], ["gymkhana-back", "Gymkhana Backside", "ground"], ["table-tennis", "Table Tennis Court", "sports"],
  ["vikramshila-v1", "Vikramshila V1", "auditorium"], ["vikramshila-v2", "Vikramshila V2", "auditorium"], ["vikramshila-v3", "Vikramshila V3", "auditorium"], ["vikramshila-v4", "Vikramshila V4", "auditorium"],
  ["gargi-maitri", "Gargi Maitri Foyer", "other"], ["toat", "Tagore Open Air Theatre", "ground"], ["cse", "CSE Department", "academic"], ["mg-ground", "MG Ground", "ground"],
] as const;
// Explicitly fictional Day 0–3 program for local UI rehearsal.
const program = [
  [["Welcome desk","gymkhana-front","informal-events","10:00","12:00"],["Creative writing","vikramshila-v1","literary-events","11:00","12:30"],["Stagecraft","raman","workshops","12:00","14:00"],["Rhythm rehearsal","netaji","performances","14:00","16:00"],["Photo walk briefing","cse","workshops","15:00","16:00"],["Courtyard gathering","gymkhana-back","cultural-events","16:00","18:00"],["Music showcase","toat","performances","18:00","20:00"],["Lantern poetry","gargi-maitri","literary-events","19:00","21:00"],["Open mic","mg-ground","informal-events","20:00","22:00"],["Late film club","bhatnagar","cultural-events","22:30","00:30"]],
  [["Campus trail","gymkhana-front","competitions","09:00","11:00"],["Story circle","vikramshila-v2","literary-events","10:00","11:30"],["Lantern making","cse","workshops","11:00","13:00"],["Student theatre","raman","performances","12:00","14:00"],["Quiz prelims","vikramshila-v3","competitions","14:00","16:00"],["Dance exchange","netaji","cultural-events","16:00","18:00"],["Courtyard games","gymkhana-back","informal-events","17:00","19:00"],["Acoustic evening","toat","performances","19:00","21:00"],["Ground art walk","mg-ground","cultural-events","20:00","22:00"],["Midnight melodies","netaji","performances","23:00","01:00"]],
  [["Morning movement","gymkhana-front","workshops","09:00","10:30"],["Debate heats","vikramshila-v4","literary-events","10:00","12:00"],["Short film lab","bhatnagar","workshops","11:00","13:00"],["Table tennis exhibition","table-tennis","informal-events","12:00","14:00"],["Foyer sketching","gargi-maitri","cultural-events","13:00","15:00"],["Creative coding","cse","workshops","15:00","17:00"],["Band finals","netaji","competitions","17:00","19:00"],["Open air drama","toat","performances","19:00","21:00"],["Art under stars","mg-ground","cultural-events","21:00","23:00"],["Poetry after dark","raman","literary-events","23:30","01:00"]],
  [["Memories wall","gymkhana-front","informal-events","09:00","11:00"],["Creative futures","cse","workshops","10:00","12:00"],["Wordplay final","vikramshila-v1","competitions","11:00","13:00"],["Art awards","gargi-maitri","cultural-events","13:00","15:00"],["Comedy hour","raman","performances","15:00","17:00"],["Dance finale","netaji","performances","17:00","19:00"],["Community picnic","gymkhana-back","informal-events","18:00","20:00"],["Closing concert","toat","performances","19:30","22:00"],["Lantern reflections","mg-ground","cultural-events","21:00","23:00"],["Farewell gathering","bhatnagar","informal-events","22:30","00:15"]],
] as const;
function uuid(value: string) { const h = createHash("sha256").update(`spring-fest-demo:${value}`).digest("hex"); return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`; }
function day(date: string, offset: number) { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0,10); }
function at(date: string, time: string) { return `${date}T${time}:00+05:30`; }
async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  else if (existsSync("../.env.local")) process.loadEnvFile("../.env.local");
  if (process.env.NODE_ENV === "production" || process.env.MAPS_SEED_MODE !== "illustrative") throw new Error("Demo seed requires MAPS_SEED_MODE=illustrative and a non-production environment.");
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
  const publish = process.env.MAPS_SEED_PUBLISH === "1";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const startDate = process.env.MAPS_SEED_START_DATE ?? today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(Date.parse(`${startDate}T00:00:00Z`))) throw new Error("MAPS_SEED_START_DATE must be YYYY-MM-DD.");
  const landmarks = JSON.parse(readFileSync("public/data/festival-landmarks.geojson", "utf8")).features as Landmark[];
  const pool = new Pool({ connectionString: process.env.DATABASE_URL }); const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const categories = new Map((await client.query<{ id: string; slug: string }>("SELECT id,slug FROM event_categories")).rows.map((row) => [row.slug, row.id]));
    for (const [key, name, category] of venues) {
      const feature = landmarks.find((item) => item.properties.venue_keys?.includes(key));
      const polygon = feature && ["Polygon", "MultiPolygon"].includes(feature.geometry.type) ? JSON.stringify(feature.geometry) : null;
      const point = feature?.geometry.type === "Point" ? JSON.stringify(feature.geometry) : null;
      await client.query(`INSERT INTO venues (id,name,category,description,building_geometry,representative_point,verification_status,source_provenance,parent_osm_id)
        VALUES ($1,$2,$3,$4,CASE WHEN $5::text IS NULL OR $7 = 'ground' THEN NULL ELSE ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON($5),4326)) END,
        CASE WHEN $6::text IS NOT NULL THEN ST_SetSRID(ST_GeomFromGeoJSON($6),4326) WHEN $5::text IS NOT NULL THEN ST_PointOnSurface(ST_SetSRID(ST_GeomFromGeoJSON($5),4326)) ELSE NULL END,
        'pending_review',$8,$9) ON CONFLICT (id) DO NOTHING`, [uuid(`venue:${key}`), name, category, `DEMO VENUE · ${feature ? "OSM location needs campus review." : "Exact location is unknown; mark four corners in admin."}`, polygon, point, category, JSON.stringify({ illustrative: true, sourceFeatureId: feature?.id ?? null }), feature?.id ?? null]);
    }
    for (let d=0; d<4; d++) for (let i=0; i<program[d].length; i++) {
      const [title, venueKey, category, begin, finish] = program[d][i]; const date = day(startDate,d);
      const cancelled = d===2 && i===3;
      await client.query(`INSERT INTO events (id,title,description,category_id,starts_at,ends_at,venue_id,status,publication_status,organiser_name,cancelled_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Spring Fest demo data',$10) ON CONFLICT (id) DO NOTHING`, [uuid(`event:${startDate}:${d}:${i}`), `DEMO · ${title}`, `Illustrative Day ${d} event for testing. This is not an official Spring Fest schedule.`, categories.get(category), at(date,begin), at(finish<=begin?day(startDate,d+1):date,finish), uuid(`venue:${venueKey}`), cancelled?"cancelled":"upcoming", publish?"published":"draft", cancelled?at(date,begin):null]);
    }
    await client.query("COMMIT");
    console.log(`Seeded 14 demo venues and 40 demo events over Day 0–3 from ${startDate} IST. ${publish ? "Published for local preview" : "Draft only"}. Table tennis remains unlocated.`);
  } catch(error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); await pool.end(); }
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
