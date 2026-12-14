import { NextResponse } from "next/server";
import { getAdminActor } from "@maps/server/admin-auth";
import { uuidSchema, venueReviewSchema } from "@maps/server/contracts";
import { getDb } from "@maps/server/db";
import { apiError } from "@maps/server/http";
import { publishEventUpdate } from "@maps/server/realtime";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await getAdminActor();
    if (!actor) return NextResponse.json({ error: "Administrator authentication required" }, { status: 401 });
    const id = uuidSchema.parse((await context.params).id);
    const { scope, decision } = venueReviewSchema.parse(await request.json());
    const client = await getDb().connect();
    try {
      await client.query("BEGIN");
      const result = await client.query<{ parent_osm_id: string | null; venue_area: unknown; parent_review_status: string; area_review_status: string; verification_status: string }>(
        "SELECT parent_osm_id, venue_area, parent_review_status, area_review_status, verification_status FROM venues WHERE id=$1 AND is_active=true FOR UPDATE", [id],
      );
      const previous = result.rows[0];
      if (!previous) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Venue not found" }, { status: 404 }); }
      if (scope === "parent" && !previous.parent_osm_id) { await client.query("ROLLBACK"); return NextResponse.json({ error: "No building match exists for this venue" }, { status: 409 }); }
      if (scope === "area" && !previous.venue_area) { await client.query("ROLLBACK"); return NextResponse.json({ error: "No four-corner area exists for this venue" }, { status: 409 }); }
      const field = scope === "parent" ? "parent_review_status" : "area_review_status";
      const verificationStatus = scope === "area" ? decision === "accepted" ? "verified" : "pending_review" : previous.verification_status;
      await client.query(`UPDATE venues SET ${field}=$1,verification_status=$2 WHERE id=$3`, [decision, verificationStatus, id]);
      await client.query("INSERT INTO admin_audit_log (actor,action,entity_type,entity_id,previous_value,new_value) VALUES ($1,$2,'venue',$3,$4,$5)", [actor, `review_${scope}`, id, JSON.stringify({ status: previous[field], verificationStatus: previous.verification_status }), JSON.stringify({ status: decision, verificationStatus })]);
      await client.query("COMMIT");
    } catch (error) { await client.query("ROLLBACK"); throw error; }
    finally { client.release(); }
    publishEventUpdate({ action: "venue.reviewed", entityType: "venue", entityId: id, scope, decision });
    return NextResponse.json({ ok: true, scope, decision });
  } catch (error) { return apiError(error); }
}
