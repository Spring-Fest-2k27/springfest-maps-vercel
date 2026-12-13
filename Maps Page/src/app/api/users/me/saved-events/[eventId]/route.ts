import { NextResponse } from "next/server";
import { uuidSchema } from "@maps/server/contracts";
import { apiError } from "@maps/server/http";
import { query } from "@maps/server/db";

export async function DELETE(request: Request, context: { params: Promise<{ eventId: string }> }) { try { const userId = request.headers.get("x-user-id"); if (!userId) throw new Error("AUTH_REQUIRED"); const { eventId } = await context.params; uuidSchema.parse(eventId); await query("DELETE FROM saved_events WHERE user_id=$1 AND event_id=$2", [userId, eventId]); return NextResponse.json({ deleted: true, eventId }); } catch (error) { return apiError(error); } }
