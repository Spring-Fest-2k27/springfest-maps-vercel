import { NextResponse, connection } from "next/server";
import { apiError } from "@maps/server/http";
import { query } from "@maps/server/db";

export const dynamic = "force-dynamic";

// Drawn areas are read from the venue table so new venues appear without rebuilding GeoJSON files.
export async function GET() {
  try {
    await connection();
    if (!process.env.DATABASE_URL) return NextResponse.json({ items: [] }, { headers: { "Cache-Control": "no-store" } });
    const result = await query(`SELECT id, name, category, verification_status AS "verificationStatus",
      area_review_status AS "areaReviewStatus", ST_AsGeoJSON(venue_area)::json AS geometry
      FROM venues WHERE is_active = true AND venue_area IS NOT NULL AND area_review_status <> 'rejected'`);
    return NextResponse.json({ items: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return apiError(error); }
}
