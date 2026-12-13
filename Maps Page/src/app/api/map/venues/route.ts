import { NextResponse } from "next/server";
import { apiError } from "@maps/server/http";
import { listVenues } from "@maps/server/maps-repository";

export async function GET() { try { const result = await listVenues({ page: 1, limit: 100 }); return NextResponse.json({ items: result.items }); } catch (error) { return apiError(error); } }
