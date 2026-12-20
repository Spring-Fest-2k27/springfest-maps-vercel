import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminActor } from "@maps/server/admin-auth";
import { query } from "@maps/server/db";
import { apiError } from "@maps/server/http";

export async function POST(request: Request) {
  try {
    const actor = await getAdminActor();
    if (!actor) return NextResponse.json({ error: "Administrator authentication required" }, { status: 401 });
    const body = z.object({ featureId: z.string().min(1).max(240), name: z.string().trim().min(1).max(120) }).parse(await request.json());
    await query("INSERT INTO admin_audit_log (actor,action,entity_type,new_value) VALUES ($1,'named','campus_feature_name',$2::jsonb)", [actor, JSON.stringify(body)]);
    return NextResponse.json({ ok: true });
  } catch (error) { return apiError(error); }
}
