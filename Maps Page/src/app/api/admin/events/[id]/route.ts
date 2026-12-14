import { NextResponse } from "next/server";
import { adminEventPatchSchema, uuidSchema } from "@maps/server/contracts";
import { getAdminActor } from "@maps/server/admin-auth";
import { apiError } from "@maps/server/http";
import { query } from "@maps/server/db";
import { publishEventUpdate } from "@maps/server/realtime";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await getAdminActor();
    if (!actor) return NextResponse.json({ error: "Administrator authentication required" }, { status: 401 });
    const id = uuidSchema.parse((await context.params).id);
    const body = adminEventPatchSchema.parse(await request.json());
    const previous = await query("SELECT * FROM events WHERE id=$1", [id]);
    if (!previous.rows[0]) throw new Error("NOT_FOUND");
    const allowed: Record<string, string> = { title: "title", description: "description", categoryId: "category_id", startsAt: "starts_at", endsAt: "ends_at", venueId: "venue_id", status: "status", posterUrl: "poster_url", registrationUrl: "registration_url", organiserName: "organiser_name", organiserContact: "organiser_contact", publicationStatus: "publication_status" };
    const sets: string[] = []; const values: unknown[] = [];
    for (const [key, value] of Object.entries(body)) { const column = allowed[key]; if (column) { values.push(value); sets.push(`${column}=$${values.length}`); } }
    if (!sets.length) return NextResponse.json({ ok: true });
    values.push(id);
    const result = await query<{ id: string; version: number }>(`UPDATE events SET ${sets.join(", ")}, version=version+1, last_updated_at=now() WHERE id=$${values.length} RETURNING id, version`, values);
    await query("INSERT INTO admin_audit_log (actor, action, entity_type, entity_id, previous_value, new_value) VALUES ($1,'updated','event',$2,$3,$4)", [actor, id, JSON.stringify(previous.rows[0]), JSON.stringify(body)]);
    publishEventUpdate({ action: "updated", entityType: "event", entityId: id, version: result.rows[0].version });
    return NextResponse.json({ ok: true, version: result.rows[0].version });
  } catch (error) { return apiError(error); }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await getAdminActor();
    if (!actor) return NextResponse.json({ error: "Administrator authentication required" }, { status: 401 });
    const id = uuidSchema.parse((await context.params).id);
    const previous = await query("SELECT * FROM events WHERE id=$1", [id]);
    if (!previous.rows[0]) throw new Error("NOT_FOUND");
    await query("UPDATE events SET publication_status='archived', version=version+1, last_updated_at=now() WHERE id=$1", [id]);
    await query("INSERT INTO admin_audit_log (actor, action, entity_type, entity_id, previous_value) VALUES ($1,'archived','event',$2,$3)", [actor, id, JSON.stringify(previous.rows[0])]);
    publishEventUpdate({ action: "archived", entityType: "event", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (error) { return apiError(error); }
}
