import { NextResponse } from "next/server";
import { query } from "@maps/server/db";
import { apiError } from "@maps/server/http";
export async function GET() {
  try {
    const result = await query<{ featureId: string; name: string }>(
      `SELECT DISTINCT ON (new_value->>'featureId') new_value->>'featureId' AS "featureId", new_value->>'name' AS name
       FROM admin_audit_log WHERE entity_type='campus_feature_name' AND action='named'
       ORDER BY new_value->>'featureId', created_at DESC, id DESC`);
    return NextResponse.json({ items: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return apiError(error); }
}
