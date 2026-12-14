import { NextResponse } from "next/server";
import { uuidSchema } from "@maps/server/contracts";
import { apiError } from "@maps/server/http";
import { getVenue } from "@maps/server/maps-repository";

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
  try { const { id } = await context.params; uuidSchema.parse(id); return NextResponse.json(await getVenue(id)); } catch (error) { return apiError(error); }
}
