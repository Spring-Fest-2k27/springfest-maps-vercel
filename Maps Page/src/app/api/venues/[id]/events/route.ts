import { NextResponse } from "next/server";
import { uuidSchema } from "@maps/server/contracts";
import { apiError } from "@maps/server/http";
import { getVenueEvents } from "@maps/server/maps-repository";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) { try { const { id } = await context.params; uuidSchema.parse(id); return NextResponse.json({ items: await getVenueEvents(id) }); } catch (error) { return apiError(error); } }
