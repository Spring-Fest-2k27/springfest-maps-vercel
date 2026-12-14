import { NextResponse } from "next/server";
import { savedEventRequestSchema } from "@maps/server/contracts";
import { apiError } from "@maps/server/http";
import { query } from "@maps/server/db";

function userId(request: Request) { const value = request.headers.get("x-user-id"); if (!value) throw new Error("AUTH_REQUIRED"); return value; }
export async function GET(request: Request) { try { const rows = await query("SELECT event_id AS \"eventId\", saved_at AS \"savedAt\" FROM saved_events WHERE user_id = $1 ORDER BY saved_at DESC", [userId(request)]); return NextResponse.json({ items: rows.rows }); } catch (error) { return apiError(error); } }
export async function POST(request: Request) { try { const id = userId(request); const body = savedEventRequestSchema.parse(await request.json()); await query("INSERT INTO saved_events (user_id, event_id) SELECT $1, $2 WHERE EXISTS (SELECT 1 FROM events WHERE id=$2 AND publication_status='published') ON CONFLICT DO NOTHING", [id, body.eventId]); return NextResponse.json({ saved: true, eventId: body.eventId }, { status: 201 }); } catch (error) { return apiError(error); } }
