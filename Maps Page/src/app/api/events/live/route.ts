import { NextResponse } from "next/server";
import { apiError } from "@maps/server/http";
import { listEvents } from "@maps/server/maps-repository";

export async function GET() { try { const result = await listEvents({ page: 1, limit: 100, mode: "live" }); return NextResponse.json({ items: result.items }); } catch (error) { return apiError(error); } }
